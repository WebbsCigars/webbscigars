import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

serve(async (request: Request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const body = await request.json().catch(() => ({}));
  const subtotal = body?.subtotalCents || body?.subtotal || 0;
  // Default ~9.25% tax rate for testing
  const taxCents = Math.round(subtotal * 0.0925);

  return jsonResponse({ success: true, taxCents, taxRate: 0.0925 });
});
