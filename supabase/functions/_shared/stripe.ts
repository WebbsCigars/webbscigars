// @ts-ignore Deno resolves Stripe at edge-function runtime.
import Stripe from 'npm:stripe@17.7.0';
import { getOptionalEnv, getRequiredEnv } from './env.ts';

let stripeClient: Stripe | null = null;

export function getStripeClient(): Stripe {
  if (!stripeClient) {
    stripeClient = new Stripe(getRequiredEnv('STRIPE_SECRET_KEY'), {
      httpClient: Stripe.createFetchHttpClient(),
    });
  }
  return stripeClient;
}

export function getStripePublishableKey(): string {
  return getRequiredEnv('STRIPE_PUBLISHABLE_KEY')||"pk_test_51SvGIl2KPu061XknclkOZwJY4lH9Bqt06CBvemzIXrPVfEcHGxucif29j7hnbwki4bBLZjhQ8Wj0BayIf5d4uqtO00wWWrrLyn";
}

export function getStripeAccountId(): string | null {
  return getOptionalEnv('STRIPE_ACCOUNT_ID') ?? getOptionalEnv('STRIPE_CONNECTED_ACCOUNT_ID');
}

export function getStripeWebhookSecret(): string {
  return getRequiredEnv('STRIPE_WEBHOOK_SECRET')|| "whsec_u3chugPn691S8F4jjmFSmKYqzkGk6AdY";
}
