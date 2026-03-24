import { loadStripe, Stripe } from '@stripe/stripe-js';

/**
 * Stripe Configuration — Fully Dynamic
 *
 * Stripe.js is initialized ONLY using the publishableKey (and optional stripeAccount)
 * returned from the backend create-payment-intent edge function.
 *
 * This ensures:
 * - No hardcoded keys that can go stale or mismatch
 * - Works for both direct Stripe accounts and Stripe Connect (connected accounts)
 * - The frontend always uses the exact key that matches the PaymentIntent
 */

// ── Cache: keyed by "pk|acct" composite to avoid re-loading Stripe unnecessarily ──
let _cacheKey: string | null = null;
let _stripePromise: Promise<Stripe | null> | null = null;

/**
 * Create (or return cached) Stripe.js instance from dynamic backend keys.
 *
 * @param publishableKey - The pk_test_... or pk_live_... key from the backend
 * @param stripeAccount  - Optional connected account ID (acct_...) for Stripe Connect
 * @returns Promise<Stripe | null>
 */
export function createStripeInstance(
  publishableKey: string,
  stripeAccount?: string | null
): Promise<Stripe | null> {
  // ── Validate publishable key ──
  if (!publishableKey || !publishableKey.startsWith('pk_')) {
    console.error('[Stripe] Invalid publishable key — must start with "pk_". Received:', publishableKey?.substring(0, 15) || 'null/empty');
    return Promise.resolve(null);
  }

  // ── Build composite cache key ──
  const compositeKey = `${publishableKey}|${stripeAccount || ''}`;

  // ── Return cached instance if keys haven't changed ──
  if (_stripePromise && _cacheKey === compositeKey) {
    console.log('[Stripe] Returning cached Stripe.js instance (keys unchanged)');
    return _stripePromise;
  }

  // ── Log what we're loading ──
  console.log('[Stripe] Initializing Stripe.js with DYNAMIC backend keys:');
  console.log('[Stripe]   Publishable Key:', publishableKey.substring(0, 30) + '...');
  console.log('[Stripe]   Key mode:', publishableKey.startsWith('pk_live_') ? 'LIVE' : 'TEST');
  console.log('[Stripe]   stripeAccount:', stripeAccount || '(none — direct account)');

  // ── Build loadStripe options ──
  const options = stripeAccount ? { stripeAccount } : undefined;

  // ── Cache and load ──
  _cacheKey = compositeKey;
  _stripePromise = loadStripe(publishableKey, options)
    .then((stripe) => {
      if (stripe) {
        console.log('[Stripe] Stripe.js loaded successfully');
        console.log('[Stripe]   Using publishableKey:', publishableKey.substring(0, 30) + '...');
        if (stripeAccount) {
          console.log('[Stripe]   Connected to stripeAccount:', stripeAccount);
        }
      } else {
        console.error('[Stripe] loadStripe returned null — the publishable key or stripeAccount may be invalid');
        console.error('[Stripe]   publishableKey:', publishableKey.substring(0, 30) + '...');
        console.error('[Stripe]   stripeAccount:', stripeAccount || '(none)');
      }
      return stripe;
    })
    .catch((err) => {
      console.error('[Stripe] Failed to load Stripe.js:', err?.message || err);
      console.error('[Stripe]   publishableKey:', publishableKey.substring(0, 30) + '...');
      console.error('[Stripe]   stripeAccount:', stripeAccount || '(none)');
      // Clear cache so next attempt re-tries
      _cacheKey = null;
      _stripePromise = null;
      return null;
    });

  return _stripePromise;
}

/**
 * Clear the cached Stripe instance.
 * Call this if you need to force a fresh loadStripe on the next call.
 */
export function clearStripeCache(): void {
  console.log('[Stripe] Cache cleared — next createStripeInstance will re-load');
  _cacheKey = null;
  _stripePromise = null;
}

/**
 * Stripe Elements appearance theme — dark theme matching Webb's branding.
 */
export const stripeAppearance = {
  theme: 'night' as const,
  variables: {
    colorPrimary: '#C9A961',
    colorBackground: '#0D0D0D',
    colorText: '#D4C5A9',
    colorDanger: '#ef4444',
    fontFamily: 'Georgia, serif',
    borderRadius: '8px',
    spacingUnit: '4px',
  },
  rules: {
    '.Input': {
      border: '1px solid #3E2723',
      backgroundColor: '#0D0D0D',
    },
    '.Input:focus': {
      border: '1px solid rgba(201, 169, 97, 0.6)',
      boxShadow: '0 0 0 1px rgba(201, 169, 97, 0.2)',
    },
    '.Label': {
      color: '#8B7355',
    },
    '.Tab': {
      border: '1px solid #3E2723',
      backgroundColor: '#0D0D0D',
    },
    '.Tab--selected': {
      border: '1px solid #C9A961',
      backgroundColor: 'rgba(201, 169, 97, 0.1)',
    },
  },
};
