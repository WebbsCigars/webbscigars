# React + TypeScript + Vite

This project now includes a Supabase Edge Function checkout backend for Stripe.

## Stripe Backend Flow

- `supabase/functions/create-payment-intent`: validates checkout payload, stores a pending checkout, and creates the Stripe PaymentIntent.
- `supabase/functions/finalize-payment`: verifies a successful payment server-side and creates the order and follow-up records idempotently.
- `supabase/functions/stripe-webhook`: webhook fallback for `payment_intent.succeeded`, `payment_intent.processing`, and failure events.
- `supabase/migrations/20260317_create_ecom_pending_checkouts.sql`: creates the pending checkout table used by the backend flow.

## Required Supabase Function Secrets

Set these before deploying the functions:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `STRIPE_SECRET_KEY`
- `STRIPE_PUBLISHABLE_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_ACCOUNT_ID` or `STRIPE_CONNECTED_ACCOUNT_ID` if you are using Stripe Connect

## Deploy

```bash
supabase db push
supabase functions deploy create-payment-intent
supabase functions deploy finalize-payment
supabase functions deploy stripe-webhook
```

## Stripe Webhook

Point your Stripe webhook endpoint to:

```text
https://<your-project-ref>.supabase.co/functions/v1/stripe-webhook
```

Listen for at least:

- `payment_intent.succeeded`
- `payment_intent.processing`
- `payment_intent.payment_failed`
- `payment_intent.canceled`
