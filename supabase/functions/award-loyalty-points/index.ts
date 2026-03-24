import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

serve(async (request: Request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  // Stub: return empty/default loyalty response
  const body = await request.json().catch(() => ({}));
  const action = body?.action || '';

  if (action === 'get-balance' || action === 'check-balance') {
    return jsonResponse({ success: true, points: 0, tier: 'Bronze', balance: 0 });
  }

  if (action === 'redeem') {
    return jsonResponse({ success: true, pointsRedeemed: 0, remaining: 0 });
  }

  if (action === 'award-purchase') {
    return jsonResponse({ success: true, pointsEarned: 0, bonusPoints: 0, totalAwarded: 0, message: '' });
  }

  if (action === 'get-redemption-info') {
    return jsonResponse({ success: true, pointsPerDollar: 100, minPoints: 100, tier: 'Bronze' });
  }

  if (action === 'get-history') {
    return jsonResponse({ success: true, history: [] });
  }

  return jsonResponse({ success: true, points: 0, tier: 'Bronze' });
});
