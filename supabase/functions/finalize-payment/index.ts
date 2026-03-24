// @ts-expect-error Deno resolves std/http at edge-function runtime.
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { finalizeCheckout } from '../_shared/checkout.ts';

serve(async (request: Request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const body = await request.json();
    const checkoutId = typeof body?.checkoutId === 'string' ? body.checkoutId : null;
    const paymentIntentId = typeof body?.paymentIntentId === 'string' ? body.paymentIntentId : null;

    const result = await finalizeCheckout({ checkoutId, paymentIntentId });
    return jsonResponse(result, result.success ? 200 : 400);
  } catch (error) {
    return jsonResponse({ error: error instanceof Error ? error.message : 'Unexpected error' }, 500);
  }
});
