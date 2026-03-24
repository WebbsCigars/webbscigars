/**
 * Local dev server — serves all Edge Functions without Docker.
 *
 * Usage:
 *   deno run --allow-net --allow-env --allow-read --node-modules-dir=auto \
 *     --env=supabase/functions/.env supabase/functions/serve-all.ts
 *
 * Endpoints:
 *   POST http://localhost:8000/functions/v1/create-payment-intent
 *   POST http://localhost:8000/functions/v1/finalize-payment
 *   POST http://localhost:8000/functions/v1/stripe-webhook
 */

import { normalizeCheckoutPayload, finalizeCheckout, updateCheckoutStatusFromWebhook } from './_shared/checkout.ts';
import { corsHeaders, jsonResponse } from './_shared/cors.ts';
import { createServiceClient, getProjectUrl, getServiceRoleKey } from './_shared/supabase.ts';
import { getStripeAccountId, getStripeClient, getStripePublishableKey, getStripeWebhookSecret } from './_shared/stripe.ts';
// @ts-expect-error Deno resolves Stripe at edge-function runtime.
import Stripe from 'npm:stripe@17.7.0';

// ─── create-payment-intent ───
async function handleCreatePaymentIntent(request: Request): Promise<Response> {
  try {
    const payload = normalizeCheckoutPayload(await request.json());
    const supabase = createServiceClient();
    const stripe = getStripeClient();
    const stripeAccount = getStripeAccountId();

    const { data: pendingCheckout, error: insertError } = await supabase
      .from('ecom_pending_checkouts')
      .insert({
        status: payload.totalCents > 0 ? 'payment_required' : 'no_payment_required',
        email: payload.customer.email,
        customer_name: payload.customer.name,
        phone: payload.customer.phone,
        currency: payload.currency,
        subtotal: payload.subtotalCents,
        shipping: payload.shippingCents,
        tax: payload.taxCents,
        total: payload.totalCents,
        cart_items: payload.cartItems,
        shipping_address: payload.shippingAddress,
        discount: payload.discount,
        rewards: payload.rewards,
        gift_card: payload.giftCard,
        member_discount: payload.memberDiscount,
        metadata: payload.metadata,
      })
      .select('*')
      .single();

    if (insertError || !pendingCheckout) {
      return jsonResponse({ error: insertError?.message ?? 'Failed to create pending checkout' }, 500);
    }

    if (payload.totalCents === 0) {
      return jsonResponse({ success: true, noPaymentRequired: true, checkoutId: pendingCheckout.id });
    }

    if (payload.totalCents < 50) {
      await supabase
        .from('ecom_pending_checkouts')
        .update({ status: 'failed', last_error: 'Stripe requires a minimum charge amount of $0.50' })
        .eq('id', pendingCheckout.id);
      return jsonResponse({ error: 'Stripe requires a minimum charge amount of $0.50' }, 400);
    }

    const customer = await stripe.customers.create({
      email: payload.customer.email,
      name: payload.customer.name,
      phone: payload.customer.phone ?? undefined,
      shipping: {
        name: payload.customer.name,
        address: {
          line1: String(payload.shippingAddress.address ?? ''),
          city: String(payload.shippingAddress.city ?? ''),
          state: String(payload.shippingAddress.state ?? ''),
          postal_code: String(payload.shippingAddress.zip ?? ''),
          country: String(payload.shippingAddress.country ?? 'US'),
        },
      },
    }, stripeAccount ? { stripeAccount } : undefined);

    const paymentIntent = await stripe.paymentIntents.create({
      amount: payload.totalCents,
      currency: payload.currency,
      customer: customer.id,
      receipt_email: payload.customer.email,
      automatic_payment_methods: { enabled: true },
      metadata: {
        checkout_id: pendingCheckout.id,
        customer_email: payload.customer.email,
        customer_name: payload.customer.name,
      },
    }, stripeAccount ? { stripeAccount } : undefined);

    await supabase
      .from('ecom_pending_checkouts')
      .update({ stripe_customer_id: customer.id, stripe_payment_intent_id: paymentIntent.id })
      .eq('id', pendingCheckout.id);

    return jsonResponse({
      success: true,
      checkoutId: pendingCheckout.id,
      clientSecret: paymentIntent.client_secret,
      publishableKey: getStripePublishableKey(),
      stripeAccount,
    });
  } catch (error) {
    return jsonResponse({ error: error instanceof Error ? error.message : 'Unexpected error' }, 500);
  }
}

// ─── finalize-payment ───
async function handleFinalizePayment(request: Request): Promise<Response> {
  try {
    const body = await request.json();
    const checkoutId = typeof body?.checkoutId === 'string' ? body.checkoutId : null;
    const paymentIntentId = typeof body?.paymentIntentId === 'string' ? body.paymentIntentId : null;
    const result = await finalizeCheckout({ checkoutId, paymentIntentId });
    return jsonResponse(result, result.success ? 200 : 400);
  } catch (error) {
    return jsonResponse({ error: error instanceof Error ? error.message : 'Unexpected error' }, 500);
  }
}

// ─── stripe-webhook ───
async function handleStripeWebhook(request: Request): Promise<Response> {
  const signature = request.headers.get('stripe-signature');
  if (!signature) {
    return jsonResponse({ error: 'Missing Stripe signature' }, 400);
  }

  try {
    const stripe = getStripeClient();
    const payload = await request.text();
    const event = await stripe.webhooks.constructEventAsync(
      payload,
      signature,
      getStripeWebhookSecret(),
      undefined,
      Stripe.createSubtleCryptoProvider(),
    );

    switch (event.type) {
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await finalizeCheckout({ paymentIntentId: paymentIntent.id });
        break;
      }
      case 'payment_intent.processing': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await updateCheckoutStatusFromWebhook(paymentIntent.id, 'processing', null);
        break;
      }
      case 'payment_intent.payment_failed':
      case 'payment_intent.canceled': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await updateCheckoutStatusFromWebhook(
          paymentIntent.id,
          'failed',
          paymentIntent.last_payment_error?.message ?? null,
        );
        break;
      }
      default:
        break;
    }

    return jsonResponse({ received: true });
  } catch (error) {
    return jsonResponse({ error: error instanceof Error ? error.message : 'Webhook error' }, 400);
  }
}

// ─── Router ───
const PORT = 8000;

Deno.serve({ port: PORT }, async (request: Request) => {
  const url = new URL(request.url);
  const path = url.pathname;

  // Handle CORS preflight for all routes
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  // Route to the correct function
  if (path === '/functions/v1/create-payment-intent') {
    if (request.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);
    return handleCreatePaymentIntent(request);
  }

  if (path === '/functions/v1/finalize-payment') {
    if (request.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);
    return handleFinalizePayment(request);
  }

  if (path === '/functions/v1/stripe-webhook') {
    if (request.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);
    return handleStripeWebhook(request);
  }

  // Health check
  if (path === '/' || path === '/health') {
    return jsonResponse({
      status: 'ok',
      functions: [
        'POST /functions/v1/create-payment-intent',
        'POST /functions/v1/finalize-payment',
        'POST /functions/v1/stripe-webhook',
      ],
    });
  }

  return jsonResponse({ error: 'Not found' }, 404);
});

console.log(`\n  Local Edge Functions server running on http://localhost:${PORT}`);
console.log(`  ─────────────────────────────────────────────────────`);
console.log(`  POST http://localhost:${PORT}/functions/v1/create-payment-intent`);
console.log(`  POST http://localhost:${PORT}/functions/v1/finalize-payment`);
console.log(`  POST http://localhost:${PORT}/functions/v1/stripe-webhook`);
console.log(`  GET  http://localhost:${PORT}/health\n`);
