import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

serve(async (request: Request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const body = await request.json().catch(() => ({}));
  const action = body?.action || '';

  if (action === 'check-balance') {
    return jsonResponse({ success: true, balance: 0 });
  }

  if (action === 'validate') {
    return jsonResponse({ valid: false, error: 'Gift card not found' });
  }

  return jsonResponse({ success: true });
});
