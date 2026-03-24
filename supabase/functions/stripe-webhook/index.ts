// @ts-expect-error Deno resolves std/http at edge-function runtime.
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
// @ts-expect-error Deno resolves Stripe at edge-function runtime.
import Stripe from 'npm:stripe@17.7.0';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { finalizeCheckout, updateCheckoutStatusFromWebhook } from '../_shared/checkout.ts';
import { getStripeClient, getStripeWebhookSecret } from '../_shared/stripe.ts';

serve(async (request: Request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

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
});
