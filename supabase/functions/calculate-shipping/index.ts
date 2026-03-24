import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

serve(async (request: Request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  // Free shipping for testing
  return jsonResponse({ success: true, shippingCents: 0, method: 'standard', label: 'Free Shipping' });
});
