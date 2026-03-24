// @ts-expect-error Deno resolves std/http at edge-function runtime.
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { normalizeCheckoutPayload } from '../_shared/checkout.ts';
import { createServiceClient } from '../_shared/supabase.ts';
import { getStripeAccountId, getStripeClient, getStripePublishableKey } from '../_shared/stripe.ts';

serve(async (request: Request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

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
      return jsonResponse({
        success: true,
        noPaymentRequired: true,
        checkoutId: pendingCheckout.id,
      });
    }

    if (payload.totalCents < 50) {
      await supabase
        .from('ecom_pending_checkouts')
        .update({
          status: 'failed',
          last_error: 'Stripe requires a minimum charge amount of $0.50',
        })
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
      .update({
        stripe_customer_id: customer.id,
        stripe_payment_intent_id: paymentIntent.id,
      })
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
});
