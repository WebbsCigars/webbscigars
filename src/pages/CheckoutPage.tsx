import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import type { Stripe } from '@stripe/stripe-js';
import { supabase } from '@/lib/supabase';
import { createStripeInstance, stripeAppearance, clearStripeCache } from '@/lib/stripe';

import { useCart } from '@/contexts/CartContext';
import { useSubscription } from '@/contexts/SubscriptionContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import { ArrowLeft, Truck, Lock, Tag, X, Check, Loader2, Crown, Sparkles, Gift, CreditCard, Coins, Info, ChevronDown, ChevronUp, Award, Minus, Plus, ShieldCheck, AlertTriangle, RefreshCw, Mail, Calendar } from 'lucide-react';

function PaymentForm({ onSuccess }: { onSuccess: (pi: any) => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // ── DEBUG: Log Stripe.js availability ──
  useEffect(() => {
    console.log('[PaymentForm] stripe instance:', stripe ? 'loaded' : 'null');
    console.log('[PaymentForm] elements instance:', elements ? 'loaded' : 'null');
  }, [stripe, elements]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) {
      console.error('[PaymentForm] Cannot submit — stripe or elements is null');
      return;
    }
    setLoading(true);
    setError('');

    console.log('[PaymentForm] Calling stripe.confirmPayment...');

    const { error: submitError, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
    });

    if (submitError) {
      console.error('[PaymentForm] confirmPayment error:', {
        type: submitError.type,
        message: submitError.message,
        code: submitError.code,
        decline_code: (submitError as any).decline_code,
      });
      setError(submitError.message || 'Payment failed');
      setLoading(false);
    } else if (paymentIntent?.status === 'succeeded') {
      console.log('[PaymentForm] Payment succeeded! PI:', paymentIntent.id);
      onSuccess(paymentIntent);
    } else {
      console.log('[PaymentForm] Unexpected paymentIntent status:', paymentIntent?.status);
      setError('Payment was not completed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement options={{ layout: 'tabs' }} />
      {error && <p className="text-red-400 text-sm font-serif mt-3">{error}</p>}
      <button
        type="submit"
        disabled={!stripe || loading}
        className="w-full mt-6 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-sm tracking-[0.2em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        <Lock size={16} />
        {loading ? 'Processing...' : 'Place Order'}
      </button>
    </form>
  );
}

interface DiscountInfo {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  description: string;
  discountAmount: number;
}

interface RedemptionInfo {
  balance: number;
  totalEarned: number;
  totalRedeemed: number;
  tier: string;
  maxRedeemable: number;
  dollarValue: number;
  minRedemption: number;
  conversionRate: number;
  breakdown: Record<string, number>;
  memberSince: string | null;
}

interface RewardsState {
  pointsToRedeem: number;
  discountCents: number;
  applied: boolean;
  validated: boolean;
  remainingBalance: number;
}

interface GiftCardInfo {
  id: string;
  code: string;
  balance: number;
  amountToUse: number;
  applied: boolean;
}

interface CheckoutFinalizeResponse {
  success: boolean;
  orderId?: string;
  pointsInfo?: {
    pointsEarned: number;
    bonusPoints: number;
    totalAwarded: number;
    message: string;
    pointsRedeemed?: number;
    redeemDiscount?: number;
  } | null;
  generatedGiftCards?: unknown[];
  subscriptionInfo?: {
    tier?: string;
    cigars?: number;
    nextBilling?: string | null;
    stripeSubscriptionId?: string | null;
  } | null;
  warnings?: string[];
  error?: string;
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cart, cartTotal, clearCart } = useCart();
  const { memberStatus, getMemberPrice, getMemberSavings } = useSubscription();
  const [clientSecret, setClientSecret] = useState('');
  const [checkoutId, setCheckoutId] = useState<string | null>(null);

  const [paymentError, setPaymentError] = useState('');
  const [isStripeSetupIssue, setIsStripeSetupIssue] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [shipping, setShipping] = useState(0);
  const [tax, setTax] = useState(0);
  const [step, setStep] = useState<'shipping' | 'payment'>('shipping');
  const [address, setAddress] = useState({
    name: '', email: '', phone: '', address: '', city: '', state: '', zip: '', country: 'US'
  });

  // ── Stripe initialization — FULLY DYNAMIC from backend response ──
  // Stripe.js is NOT pre-loaded. It is initialized ONLY after the backend
  // returns publishableKey (and optional stripeAccount) from create-payment-intent.
  // This prevents "Invalid API key" errors caused by key mismatches.
  const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null);

  // ── DEBUG: Log Stripe state on mount ──
  useEffect(() => {
    console.log('[Checkout] STRIPE CONFIG: Fully dynamic — no hardcoded keys.');
    console.log('[Checkout] Stripe.js will be initialized after create-payment-intent returns publishableKey + stripeAccount.');
  }, []);

  const persistCheckoutArtifacts = useCallback((result: CheckoutFinalizeResponse) => {
    if (result.pointsInfo) {
      localStorage.setItem('webbs_last_order_points', JSON.stringify(result.pointsInfo));
    }

    if (result.subscriptionInfo) {
      localStorage.setItem('webbs_last_subscription', JSON.stringify(result.subscriptionInfo));
    }

    if (result.generatedGiftCards && result.generatedGiftCards.length > 0) {
      localStorage.setItem('webbs_last_order_gift_cards', JSON.stringify(result.generatedGiftCards));
    }
  }, []);

  const finalizeCheckoutOnBackend = useCallback(async ({
    paymentIntentId,
    backendCheckoutId,
  }: {
    paymentIntentId?: string;
    backendCheckoutId?: string;
  }) => {
    const { data, error } = await supabase.functions.invoke('finalize-payment', {
      body: {
        paymentIntentId,
        checkoutId: backendCheckoutId,
      },
    });

    if (error || !data?.success || !data?.orderId) {
      throw new Error(data?.error || 'Unable to finalize order after payment.');
    }

    const result = data as CheckoutFinalizeResponse;
    persistCheckoutArtifacts(result);
    localStorage.removeItem('webbs_gift_card_details');
    window.dispatchEvent(new Event('webbs-points-updated'));
    clearCart();
    navigate(`/order-confirmation?order=${result.orderId}`);
  }, [clearCart, navigate, persistCheckoutArtifacts]);

  // Legal disclaimer state
  const [legalAgreed, setLegalAgreed] = useState(false);





  // Discount state
  const [promoInput, setPromoInput] = useState('');
  const [discount, setDiscount] = useState<DiscountInfo | null>(null);
  const [discountValidating, setDiscountValidating] = useState(false);
  const [discountError, setDiscountError] = useState('');
  const [discountSuccess, setDiscountSuccess] = useState('');

  // Enhanced Rewards state
  const [redemptionInfo, setRedemptionInfo] = useState<RedemptionInfo | null>(null);
  const [rewardsState, setRewardsState] = useState<RewardsState>({
    pointsToRedeem: 0, discountCents: 0, applied: false, validated: false, remainingBalance: 0
  });
  const [rewardsLoading, setRewardsLoading] = useState(false);
  const [rewardsLookupDone, setRewardsLookupDone] = useState(false);
  const [rewardsError, setRewardsError] = useState('');
  const [rewardsToggle, setRewardsToggle] = useState(false);
  const [rewardsSlider, setRewardsSlider] = useState(0);
  const [rewardsInput, setRewardsInput] = useState('');
  const [rewardsValidating, setRewardsValidating] = useState(false);
  const [rewardsExpanded, setRewardsExpanded] = useState(false);

  // Gift card state
  const [giftCardInput, setGiftCardInput] = useState('');
  const [giftCard, setGiftCard] = useState<GiftCardInfo | null>(null);
  const [giftCardValidating, setGiftCardValidating] = useState(false);
  const [giftCardError, setGiftCardError] = useState('');

  useEffect(() => {
    if (cart.length === 0) navigate('/cart');
  }, [cart, navigate]);

  // Auto-lookup rewards when email changes
  useEffect(() => {
    const email = address.email.trim().toLowerCase();
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      const timer = setTimeout(() => fetchRedemptionInfo(email), 600);
      return () => clearTimeout(timer);
    } else {
      setRewardsLookupDone(false);
      setRedemptionInfo(null);
      setRewardsState({ pointsToRedeem: 0, discountCents: 0, applied: false, validated: false, remainingBalance: 0 });
      setRewardsToggle(false);
      setRewardsSlider(0);
      setRewardsInput('');
    }
  }, [address.email]);

  useEffect(() => {
    const storedEmail = localStorage.getItem('webbs_rewards_email');
    if (storedEmail && !address.email) {
      setAddress(prev => ({ ...prev, email: storedEmail }));
    }
  }, []);

  const fetchRedemptionInfo = async (email: string) => {
    setRewardsLoading(true);
    setRewardsError('');
    const { data } = await supabase.functions.invoke('award-loyalty-points', {
      body: { action: 'get-redemption-info', email }
    });
    if (data?.success) {
      setRedemptionInfo({
        balance: data.balance || 0,
        totalEarned: data.totalEarned || 0,
        totalRedeemed: data.totalRedeemed || 0,
        tier: data.tier || 'Bronze',
        maxRedeemable: data.maxRedeemable || 0,
        dollarValue: data.dollarValue || 0,
        minRedemption: data.minRedemption || 100,
        conversionRate: data.conversionRate || 100,
        breakdown: data.breakdown || {},
        memberSince: data.memberSince || null,
      });
      setRewardsLookupDone(true);
      localStorage.setItem('webbs_rewards_email', email);
    } else {
      // Fallback to get-balance
      const { data: balData } = await supabase.functions.invoke('award-loyalty-points', {
        body: { action: 'get-balance', email }
      });
      if (balData?.success) {
        setRedemptionInfo({
          balance: balData.balance || 0,
          totalEarned: balData.total_earned || 0,
          totalRedeemed: balData.total_redeemed || 0,
          tier: balData.tier || 'Bronze',
          maxRedeemable: Math.floor((balData.balance || 0) / 100) * 100,
          dollarValue: Math.floor((balData.balance || 0) / 100),
          minRedemption: 100,
          conversionRate: 100,
          breakdown: {},
          memberSince: balData.member_since || null,
        });
        setRewardsLookupDone(true);
        localStorage.setItem('webbs_rewards_email', email);
      }
    }
    setRewardsLoading(false);
  };

  // Max redeemable points (capped by balance and cart total after other discounts)
  const discountAmount = discount?.discountAmount || 0;
  const giftCardDiscountAmount = giftCard?.amountToUse || 0;
  const maxRedeemableByCart = Math.floor((cartTotal - discountAmount - giftCardDiscountAmount) / 100) * 100;
  const maxRedeemablePoints = Math.max(0, Math.min(
    redemptionInfo?.maxRedeemable || 0,
    maxRedeemableByCart
  ));

  // Sync slider when toggle changes
  useEffect(() => {
    if (!rewardsToggle) {
      // When toggling off, remove applied rewards
      if (rewardsState.applied) {
        handleRemoveRewards();
      }
      setRewardsSlider(0);
      setRewardsInput('');
    } else if (rewardsToggle && maxRedeemablePoints >= 100) {
      // When toggling on, default to max redeemable
      const defaultPts = maxRedeemablePoints;
      setRewardsSlider(defaultPts);
      setRewardsInput(String(defaultPts));
    }
  }, [rewardsToggle]);

  // Sync input when slider changes
  const handleSliderChange = (val: number) => {
    const rounded = Math.floor(val / 100) * 100;
    setRewardsSlider(rounded);
    setRewardsInput(String(rounded));
    setRewardsError('');
    // If already applied, unapply since amount changed
    if (rewardsState.applied) {
      setRewardsState(prev => ({ ...prev, applied: false, validated: false }));
    }
  };

  // Sync slider when input changes
  const handleInputChange = (val: string) => {
    setRewardsInput(val);
    const num = parseInt(val, 10);
    if (!isNaN(num) && num >= 0) {
      const rounded = Math.min(Math.floor(num / 100) * 100, maxRedeemablePoints);
      setRewardsSlider(rounded);
    }
    setRewardsError('');
    if (rewardsState.applied) {
      setRewardsState(prev => ({ ...prev, applied: false, validated: false }));
    }
  };

  const handleInputBlur = () => {
    const num = parseInt(rewardsInput, 10);
    if (isNaN(num) || num < 0) {
      setRewardsInput('0');
      setRewardsSlider(0);
    } else {
      const rounded = Math.min(Math.floor(num / 100) * 100, maxRedeemablePoints);
      setRewardsInput(String(rounded));
      setRewardsSlider(rounded);
    }
  };

  const handleQuickAmount = (pts: number) => {
    const capped = Math.min(pts, maxRedeemablePoints);
    const rounded = Math.floor(capped / 100) * 100;
    setRewardsSlider(rounded);
    setRewardsInput(String(rounded));
    setRewardsError('');
    if (rewardsState.applied) {
      setRewardsState(prev => ({ ...prev, applied: false, validated: false }));
    }
  };

  // Server-side validation before applying
  const handleApplyRewards = async () => {
    const pointsToUse = Math.floor(rewardsSlider / 100) * 100;
    if (pointsToUse < 100) {
      setRewardsError('Minimum redemption is 100 points ($1.00).');
      return;
    }
    if (pointsToUse > maxRedeemablePoints) {
      setRewardsError(`Maximum redeemable is ${maxRedeemablePoints} points.`);
      return;
    }

    setRewardsValidating(true);
    setRewardsError('');

    const { data, error } = await supabase.functions.invoke('award-loyalty-points', {
      body: {
        action: 'validate-redeem',
        email: address.email.trim().toLowerCase(),
        pointsToRedeem: pointsToUse,
      }
    });

    if (error || !data?.success || !data?.valid) {
      setRewardsError(data?.error || 'Unable to validate points. Please try again.');
      setRewardsValidating(false);
      return;
    }

    // Server confirmed it's valid
    setRewardsState({
      pointsToRedeem: data.pointsToRedeem,
      discountCents: data.discountCents,
      applied: true,
      validated: true,
      remainingBalance: data.remainingBalance,
    });
    setRewardsError('');
    setRewardsValidating(false);

    // Recalculate tax with new discount
    if (address.state.length === 2) {
      const newSubtotal = Math.max(0, cartTotal - discountAmount - data.discountCents - giftCardDiscountAmount);
      calculateTax(address.state, newSubtotal);
    }
  };

  const handleRemoveRewards = () => {
    setRewardsState({ pointsToRedeem: 0, discountCents: 0, applied: false, validated: false, remainingBalance: 0 });
    setRewardsSlider(0);
    setRewardsInput('');
    setRewardsError('');
    if (address.state.length === 2) {
      calculateTax(address.state, Math.max(0, cartTotal - discountAmount - giftCardDiscountAmount));
    }
  };

  // Gift card validation
  const handleApplyGiftCard = async () => {
    const code = giftCardInput.trim().toUpperCase();
    if (!code) {
      setGiftCardError('Please enter a gift card code.');
      return;
    }
    setGiftCardValidating(true);
    setGiftCardError('');

    const { data, error } = await supabase.functions.invoke('manage-gift-cards', {
      body: { action: 'validate', code }
    });

    if (error || !data?.success) {
      setGiftCardError(data?.error || 'Unable to validate gift card.');
      setGiftCardValidating(false);
      return;
    }

    const gc = data.giftCard;
    const remainingAfterOtherDiscounts = cartTotal - (discount?.discountAmount || 0) - (rewardsState.discountCents || 0);
    const amountToUse = Math.min(gc.balance, Math.max(0, remainingAfterOtherDiscounts));

    setGiftCard({
      id: gc.id,
      code: gc.code,
      balance: gc.balance,
      amountToUse,
      applied: true,
    });
    setGiftCardInput('');
    setGiftCardValidating(false);
  };

  const handleRemoveGiftCard = () => {
    setGiftCard(null);
    setGiftCardError('');
    setGiftCardInput('');
  };

  const calculateTax = async (state: string, subtotalAfterDiscount?: number) => {
    if (!state) return 0;
    const taxableAmount = subtotalAfterDiscount ?? (cartTotal - discountAmount - (rewardsState.discountCents || 0) - giftCardDiscountAmount);
    const { data } = await supabase.functions.invoke('calculate-tax', {
      body: { state, subtotal: Math.max(0, taxableAmount) }
    });
    if (data?.success) {
      setTax(data.taxCents);
      return data.taxCents;
    }
    return 0;
  };

  const handleStateChange = (val: string) => {
    setAddress(prev => ({ ...prev, state: val }));
    if (val.length === 2) calculateTax(val);
  };

  // ─── 72 CLUB MEMBER DISCOUNT ───
  // Only applies to product items (not events, not subscriptions)
  const productItemsTotal = cart
    .filter(item => !item.item_type || item.item_type === 'product')
    .reduce((sum, item) => sum + item.price * item.quantity, 0);
  const memberDiscountPercent = memberStatus.isMember ? memberStatus.discount : 0;
  const memberDiscountAmount = memberStatus.isMember ? Math.round(productItemsTotal * (memberDiscountPercent / 100)) : 0;

  // Calculate totals (including member discount)
  const rewardsDiscountAmount = rewardsState.discountCents || 0;
  const allDiscounts = discountAmount + rewardsDiscountAmount + giftCardDiscountAmount + memberDiscountAmount;
  const subtotalAfterAllDiscounts = Math.max(0, cartTotal - allDiscounts);
  const total = subtotalAfterAllDiscounts + shipping + tax;


  // Validate promo code
  const handleApplyPromo = async () => {
    const code = promoInput.trim();
    if (!code) {
      setDiscountError('Please enter a promo code.');
      return;
    }
    setDiscountValidating(true);
    setDiscountError('');
    setDiscountSuccess('');

    const { data, error } = await supabase.functions.invoke('validate-discount', {
      body: { code, subtotal: cartTotal }
    });

    if (error) {
      setDiscountError('Unable to validate code. Please try again.');
      setDiscountValidating(false);
      return;
    }

    if (data?.valid && data.discount) {
      setDiscount(data.discount);
      setDiscountSuccess(
        data.discount.type === 'percentage'
          ? `${data.discount.value}% discount applied!`
          : `$${(data.discount.discountAmount / 100).toFixed(2)} discount applied!`
      );
      setDiscountError('');
      setPromoInput('');
      if (address.state.length === 2) {
        const newSubtotal = Math.max(0, cartTotal - data.discount.discountAmount - rewardsDiscountAmount - giftCardDiscountAmount);
        calculateTax(address.state, newSubtotal);
      }
    } else {
      setDiscountError(data?.error || 'Invalid promo code.');
      setDiscount(null);
    }
    setDiscountValidating(false);
  };

  const handleRemoveDiscount = () => {
    setDiscount(null);
    setDiscountSuccess('');
    setDiscountError('');
    setPromoInput('');
    if (address.state.length === 2) {
      calculateTax(address.state, Math.max(0, cartTotal - rewardsDiscountAmount - giftCardDiscountAmount));
    }
  };

  const handleContinueToPayment = async () => {
    if (!address.name || !address.email || !address.address || !address.city || !address.state || !address.zip) {
      alert('Please fill in all required fields.');
      return;
    }

    setPaymentLoading(true);
    setPaymentError('');
    setIsStripeSetupIssue(false);
    setClientSecret('');
    setCheckoutId(null);

    try {
      // Calculate shipping
      const { data: shipData } = await supabase.functions.invoke('calculate-shipping', {
        body: { cartItems: cart, subtotal: cartTotal }
      });
      const shippingCents = shipData?.shippingCents ?? 0;
      setShipping(shippingCents);

      // Recalculate tax (include member discount in taxable amount)

      const taxableSubtotal = Math.max(0, cartTotal - discountAmount - rewardsDiscountAmount - giftCardDiscountAmount - memberDiscountAmount);
      const taxResult = await supabase.functions.invoke('calculate-tax', {
        body: { state: address.state, subtotal: taxableSubtotal }
      });
      const taxCents = taxResult.data?.taxCents ?? 0;
      setTax(taxCents);

      // Create payment intent via direct fetch to payment service
      const finalTotal = taxableSubtotal + shippingCents + taxCents;
      const giftCardDetails = JSON.parse(localStorage.getItem('webbs_gift_card_details') || '{}');

      console.log('[Checkout] Creating payment intent for amount:', finalTotal, '(member discount:', memberDiscountAmount, ')');

      let piData: any = null;
      let piError: any = null;

      try {
        const result = await supabase.functions.invoke('create-payment-intent', {
          body: {
            customer: {
              name: address.name,
              email: address.email,
              phone: address.phone,
            },
            shippingAddress: address,
            cartItems: cart,
            subtotalCents: cartTotal,
            shippingCents,
            taxCents,
            totalCents: finalTotal,
            currency: 'usd',
            legalAcknowledged: legalAgreed,
            discount,
            rewards: rewardsState.applied ? {
              ...rewardsState,
              tier: redemptionInfo?.tier || 'Bronze',
            } : null,
            giftCard,
            memberDiscount: memberDiscountAmount > 0 ? {
              tier: memberStatus.tier || '',
              percent: memberDiscountPercent,
              amount: memberDiscountAmount,
            } : null,
            metadata: {
              source: 'web-checkout',
              giftCardDetails,
            },
          },
        });

        piData = result.data;
        piError = result.error;
      } catch (fetchErr: any) {
        piError = { message: fetchErr?.message || 'Failed to connect to payment service' };
      }






      console.log('[Checkout] Payment intent response:', { piData, piError, piErrorType: piError?.constructor?.name });

      // --- Robust error extraction ---
      // supabase.functions.invoke can return errors in multiple ways depending on version:
      //   1. piError is a FunctionsHttpError with .context containing the response body
      //   2. piError is a FunctionsHttpError with .message being a generic string
      //   3. piData contains {error: "..."} when the edge function returns non-2xx
      //   4. piData contains {error: "..."} when edge function returns 2xx but gateway failed
      // We need to handle ALL of these cases.

      const extractErrorMessage = (err: any, data: any): string | null => {
        // Check piData first — in newer supabase-js versions, data is populated even for error responses
        if (data?.error && typeof data.error === 'string') {
          return data.error;
        }
        if (data?.data?.error && typeof data.data.error === 'string') {
          return data.data.error;
        }

        if (!err) return null;

        // FunctionsHttpError stores the parsed response body in .context
        if (err.context) {
          if (typeof err.context === 'object' && err.context.error) {
            return err.context.error;
          }
          if (typeof err.context === 'string') {
            try {
              const parsed = JSON.parse(err.context);
              if (parsed.error) return parsed.error;
            } catch { /* not JSON */ }
            return err.context;
          }
        }

        // Try parsing .message as JSON (some versions put the body there)
        if (err.message) {
          try {
            const parsed = JSON.parse(err.message);
            if (parsed.error) return parsed.error;
            if (parsed.message) return parsed.message;
          } catch { /* not JSON */ }
          // Don't return generic "Edge Function returned a non-2xx status code" messages
          if (!err.message.includes('non-2xx') && !err.message.includes('Edge Function')) {
            return err.message;
          }
        }

        return null;
      };

      // Determine if there's an error
      const errorMsg = extractErrorMessage(piError, piData);

      if (errorMsg) {
        console.error('[Checkout] Payment error:', errorMsg);

        const isSetup = typeof errorMsg === 'string' && (
 errorMsg.includes('STRIPE_SECRET_KEY is missing') ||
  errorMsg.includes('Payment system not configured')
);
if (isSetup) setIsStripeSetupIssue(true);
        setPaymentError(errorMsg);
        setStep('payment');
        setPaymentLoading(false);
        return;
      }

      const backendCheckoutId = piData?.checkoutId || piData?.data?.checkoutId;
      if (backendCheckoutId) {
        setCheckoutId(backendCheckoutId);
      }

      if (piData?.noPaymentRequired || piData?.data?.noPaymentRequired) {
        await finalizeCheckoutOnBackend({ backendCheckoutId });
        return;
      }

      // Extract clientSecret — handle both direct and nested response formats
      const clientSecretValue = piData?.clientSecret || piData?.data?.clientSecret;
      // Extract publishable key and stripeAccount returned by backend
      const backendPK = piData?.publishableKey || piData?.data?.publishableKey;
      const backendStripeAccount = piData?.stripeAccount || piData?.data?.stripeAccount;

      console.log('[Checkout] PI response parsed:', {
        hasClientSecret: !!clientSecretValue,
        clientSecretPrefix: clientSecretValue?.substring(0, 25) + '...',
        backendPK: backendPK ? backendPK.substring(0, 25) + '...' : 'not returned',
        backendStripeAccount: backendStripeAccount || 'not returned',
      });

      if (clientSecretValue) {
        // ── DYNAMIC STRIPE INITIALIZATION ──
        // Use the publishableKey and stripeAccount from the backend response.
        // This ensures the frontend Stripe.js instance matches the PaymentIntent exactly.
        // No hardcoded keys — everything comes from the backend.

        if (!backendPK || !backendPK.startsWith('pk_')) {
          console.error('[Checkout] Backend did not return a valid publishableKey:', backendPK);
          setPaymentError('Payment system returned invalid configuration. Please try again.');
          setStep('payment');
          setPaymentLoading(false);
          return;
        }

        console.log('[Checkout] Initializing Stripe.js with backend keys:');
        console.log('[Checkout]   publishableKey:', backendPK.substring(0, 30) + '...');
        console.log('[Checkout]   stripeAccount:', backendStripeAccount || '(none — direct account)');

        // Clear any previous Stripe instance (in case keys changed between retries)
        clearStripeCache();

        // Create a new Stripe.js instance using the backend-provided keys
        const newStripePromise = createStripeInstance(backendPK, backendStripeAccount || null);

        // Verify Stripe.js loaded successfully before showing the payment form
        try {
          const stripeInstance = await newStripePromise;
          if (!stripeInstance) {
            console.error('[Checkout] Stripe.js loaded but returned null — publishableKey or stripeAccount may be invalid');
            console.error('[Checkout]   publishableKey:', backendPK.substring(0, 30) + '...');
            console.error('[Checkout]   stripeAccount:', backendStripeAccount || '(none)');
            setPaymentError('Payment system could not initialize. Please check your Stripe configuration.');
            setIsStripeSetupIssue(true);
            setStep('payment');
            setPaymentLoading(false);
            return;
          }
          console.log('[Checkout] Stripe.js verified OK — ready to accept payments');
        } catch (stripeErr: any) {
          console.error('[Checkout] Stripe.js initialization error:', stripeErr?.message || stripeErr);
          setPaymentError('Payment system could not initialize. Please refresh the page and try again.');
          setIsStripeSetupIssue(true);
          setStep('payment');
          setPaymentLoading(false);
          return;
        }

        // Store the Stripe promise in state — this triggers a re-render
        // and makes it available to the <Elements> component in JSX
        setStripePromise(newStripePromise);
        setClientSecret(clientSecretValue);
        setStep('payment');
        setPaymentLoading(false);
        return;
      }

      // No clientSecret and no recognized error — something unexpected happened
      console.error('[Checkout] No clientSecret and no error in response:', piData);
      setPaymentError('Unable to initialize payment. Please try again.');
      setStep('payment');

    } catch (err: any) {
      console.error('[Checkout] Unexpected error:', err);
      console.error('[Checkout] Unexpected error:', err);

      setPaymentError('An unexpected error occurred. Please try again.');
      setStep('payment');
    } finally {
      setPaymentLoading(false);
    }
  };











  const handlePaymentSuccess = async (paymentIntent: any) => {
    try {
      setPaymentLoading(true);
      await finalizeCheckoutOnBackend({
        paymentIntentId: paymentIntent.id,
        backendCheckoutId: checkoutId || undefined,
      });
    } catch (error: any) {
      setPaymentError(error?.message || 'Payment succeeded, but order finalization failed.');
    } finally {
      setPaymentLoading(false);
    }
  };

  // Tier badge colors
  const tierColors: Record<string, { bg: string; text: string; border: string }> = {
    Bronze: { bg: 'bg-amber-900/20', text: 'text-amber-600', border: 'border-amber-700/30' },
    Silver: { bg: 'bg-gray-400/10', text: 'text-gray-300', border: 'border-gray-500/30' },
    Gold: { bg: 'bg-[#C9A961]/10', text: 'text-[#C9A961]', border: 'border-[#C9A961]/30' },
  };

  const currentTierStyle = tierColors[redemptionInfo?.tier || 'Bronze'] || tierColors.Bronze;

  // Quick amount buttons
  const quickAmounts = [100, 250, 500, 1000].filter(a => a <= maxRedeemablePoints);

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <Header />
      <CartDrawer />

      <div className="pt-28 lg:pt-36 pb-20 max-w-6xl mx-auto px-6">
        <Link to="/cart" className="inline-flex items-center gap-2 text-[#8B7355] font-serif text-sm hover:text-[#C9A961] transition-colors mb-8">
          <ArrowLeft size={16} /> Back to Cart
        </Link>

        <h1 className="font-serif text-3xl text-white tracking-wide mb-8">Checkout</h1>

        <div className="grid lg:grid-cols-5 gap-8">
          {/* Form */}
          <div className="lg:col-span-3 space-y-8">
            {/* Shipping */}
            <div className={`bg-[#1A1A1A] rounded-lg border border-[#3E2723]/50 p-6 ${step === 'payment' ? 'opacity-60' : ''}`}>
              <h2 className="text-[#C9A961] font-serif text-lg tracking-wider mb-6">Shipping Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input placeholder="Full Name *" value={address.name} onChange={e => setAddress({ ...address, name: e.target.value })} disabled={step === 'payment'}
                  className="col-span-2 md:col-span-1 bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] disabled:opacity-50" />
                <input placeholder="Email *" type="email" value={address.email} onChange={e => setAddress({ ...address, email: e.target.value })} disabled={step === 'payment'}
                  className="col-span-2 md:col-span-1 bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] disabled:opacity-50" />
                <input placeholder="Phone" value={address.phone} onChange={e => setAddress({ ...address, phone: e.target.value })} disabled={step === 'payment'}
                  className="col-span-2 bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] disabled:opacity-50" />
                <input placeholder="Street Address *" value={address.address} onChange={e => setAddress({ ...address, address: e.target.value })} disabled={step === 'payment'}
                  className="col-span-2 bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] disabled:opacity-50" />
                <input placeholder="City *" value={address.city} onChange={e => setAddress({ ...address, city: e.target.value })} disabled={step === 'payment'}
                  className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] disabled:opacity-50" />
                <div className="grid grid-cols-2 gap-4">
                  <input placeholder="State *" maxLength={2} value={address.state} onChange={e => handleStateChange(e.target.value.toUpperCase())} disabled={step === 'payment'}
                    className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] disabled:opacity-50 uppercase" />
                  <input placeholder="ZIP *" value={address.zip} onChange={e => setAddress({ ...address, zip: e.target.value })} disabled={step === 'payment'}
                    className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] disabled:opacity-50" />
                </div>
              </div>

              {/* Legal Disclaimer & Age Verification */}
              <div className={`mt-6 rounded-lg border p-5 transition-all ${
                legalAgreed 
                  ? 'bg-[#C9A961]/5 border-[#C9A961]/20' 
                  : 'bg-[#0D0D0D] border-[#3E2723]/50'
              }`}>
                <div className="flex items-center gap-2.5 mb-4">
                  <ShieldCheck size={18} className={legalAgreed ? 'text-[#C9A961]' : 'text-[#8B7355]'} />
                  <h3 className="text-[#C9A961] font-serif text-sm tracking-wider uppercase">Customer Acknowledgment</h3>
                </div>

                <div className={`space-y-3 text-[11px] leading-relaxed font-serif ${step === 'payment' ? 'max-h-24 overflow-hidden relative' : ''}`}>
                  <p className="text-[#D4C5A9]/80">
                    By placing this order, I confirm that I am <span className="text-[#C9A961] font-bold">21 years of age or older</span> and legally permitted to purchase tobacco products in my jurisdiction.
                  </p>
                  <p className="text-[#D4C5A9]/80">
                    I certify that the name, billing address, and payment information provided are accurate and belong to me.
                  </p>
                  <p className="text-[#D4C5A9]/80">
                    I understand that Webb's Cigars Inc. sells tobacco products and that <span className="text-[#C9A961] font-semibold">all cigar sales are final and non-refundable</span> due to the nature of the product.
                  </p>
                  <p className="text-[#D4C5A9]/80">
                    I agree to the{' '}
                    <Link to="/terms" className="text-[#C9A961] underline underline-offset-2 hover:text-[#D4B872] transition-colors">Terms of Use</Link>,{' '}
                    <Link to="/privacy" className="text-[#C9A961] underline underline-offset-2 hover:text-[#D4B872] transition-colors">Privacy Policy</Link>,{' '}
                    <Link to="/shipping" className="text-[#C9A961] underline underline-offset-2 hover:text-[#D4B872] transition-colors">Shipping Policy</Link>, and{' '}
                    <Link to="/returns" className="text-[#C9A961] underline underline-offset-2 hover:text-[#D4B872] transition-colors">Return Policy</Link>{' '}
                    of Webb's Cigars Inc.
                  </p>
                  <p className="text-[#D4C5A9]/80">
                    I acknowledge that <span className="text-[#C9A961] font-semibold">adult signature may be required upon delivery</span> and that failure to receive the shipment does not qualify for a chargeback or refund.
                  </p>
                  <p className="text-[#D4C5A9]/80">
                    I understand that fraudulent disputes or chargebacks may result in account termination and may be reported to payment processors and fraud prevention services.
                  </p>
                  {step === 'payment' && (
                    <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-[#C9A961]/5 to-transparent pointer-events-none" />
                  )}
                </div>

                {/* Checkbox */}
                <div className="mt-5 pt-4 border-t border-[#3E2723]/30">
                  <label className={`flex items-start gap-3 cursor-pointer group ${step === 'payment' ? 'pointer-events-none' : ''}`}>
                    <div className="relative flex-shrink-0 mt-0.5">
                      <input
                        type="checkbox"
                        checked={legalAgreed}
                        onChange={e => setLegalAgreed(e.target.checked)}
                        disabled={step === 'payment'}
                        className="sr-only peer"
                      />
                      <div className={`w-5 h-5 rounded border-2 transition-all flex items-center justify-center ${
                        legalAgreed
                          ? 'bg-[#C9A961] border-[#C9A961]'
                          : 'border-[#5A4A3A] group-hover:border-[#8B7355] bg-transparent'
                      }`}>
                        {legalAgreed && (
                          <Check size={13} className="text-[#1A1A1A]" strokeWidth={3} />
                        )}
                      </div>
                    </div>
                    <span className={`font-serif text-sm leading-snug transition-colors ${
                      legalAgreed ? 'text-[#C9A961]' : 'text-[#D4C5A9]/70 group-hover:text-[#D4C5A9]'
                    }`}>
                      I confirm that I am <span className="font-bold">21+</span> and agree to the{' '}
                      <span className="font-bold">Terms and Conditions</span>.
                    </span>
                  </label>
                </div>

                {/* Warning if not agreed and trying to proceed */}
                {!legalAgreed && step === 'shipping' && (
                  <div className="flex items-center gap-2 mt-3 text-[#8B7355]">
                    <AlertTriangle size={12} className="flex-shrink-0" />
                    <p className="font-serif text-[10px]">You must agree to the terms above to continue.</p>
                  </div>
                )}
              </div>

              {step === 'shipping' && (
                <button
                  onClick={handleContinueToPayment}
                  disabled={!legalAgreed || paymentLoading}
                  className="w-full mt-6 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:from-[#C9A961] disabled:hover:to-[#A8893D] flex items-center justify-center gap-2"
                >
                  {paymentLoading ? <><Loader2 size={16} className="animate-spin" /> Processing...</> : !legalAgreed ? 'Please Agree to Terms Above' : 'Continue to Payment'}
                </button>
              )}

              {step === 'payment' && (
                <button onClick={() => setStep('shipping')} className="mt-4 text-[#C9A961] font-serif text-sm underline underline-offset-4">
                  Edit Shipping Info
                </button>
              )}

            </div>

            {/* Payment */}
            {step === 'payment' && (
              <div className="bg-[#1A1A1A] rounded-lg border border-[#3E2723]/50 p-6">
                <h2 className="text-[#C9A961] font-serif text-lg tracking-wider mb-6">Payment</h2>
                {isStripeSetupIssue ? (
                  /* Stripe account setup incomplete - show helpful guidance + retry */
                  <div className="space-y-5">
                    <div className="bg-gradient-to-br from-[#C9A961]/10 to-[#3E2723]/20 border border-[#C9A961]/30 rounded-xl p-6 relative overflow-hidden">
                      <div className="absolute -top-10 -right-10 w-32 h-32 bg-[#C9A961]/5 rounded-full" />
                      <div className="absolute -bottom-6 -left-6 w-24 h-24 bg-[#C9A961]/5 rounded-full" />
                      <div className="relative">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-12 h-12 rounded-full bg-[#C9A961]/20 border border-[#C9A961]/30 flex items-center justify-center flex-shrink-0">
                            <CreditCard size={22} className="text-[#C9A961]" />
                          </div>
                          <div>
                            <h3 className="text-[#C9A961] font-serif text-base font-bold">Almost There</h3>
                            <p className="text-[#8B7355] font-serif text-xs">Stripe account activation in progress</p>
                          </div>
                        </div>

                        <p className="text-[#D4C5A9]/80 font-serif text-sm leading-relaxed mb-4">
                          Your payment system is being activated. This typically completes within a few minutes after finishing your Stripe account setup.
                        </p>

                        <div className="bg-[#0D0D0D]/60 rounded-lg p-4 space-y-3 mb-5">
                          <p className="text-[#8B7355] font-serif text-[10px] uppercase tracking-[0.15em] mb-2">Setup Checklist</p>
                          <div className="flex items-center gap-3">
                            <div className="w-5 h-5 rounded-full bg-[#C9A961]/20 border border-[#C9A961]/40 flex items-center justify-center flex-shrink-0">
                              <Check size={10} className="text-[#C9A961]" />
                            </div>
                            <span className="text-[#D4C5A9]/70 font-serif text-xs">Stripe account created</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="w-5 h-5 rounded-full border border-[#C9A961]/30 flex items-center justify-center flex-shrink-0 animate-pulse">
                              <div className="w-2 h-2 rounded-full bg-[#C9A961]/60" />
                            </div>
                            <span className="text-[#D4C5A9]/70 font-serif text-xs">Accept Terms of Service</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="w-5 h-5 rounded-full border border-[#3E2723]/50 flex items-center justify-center flex-shrink-0">
                              <div className="w-2 h-2 rounded-full bg-[#3E2723]/40" />
                            </div>
                            <span className="text-[#5A4A3A] font-serif text-xs">Identity verification</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="w-5 h-5 rounded-full border border-[#3E2723]/50 flex items-center justify-center flex-shrink-0">
                              <div className="w-2 h-2 rounded-full bg-[#3E2723]/40" />
                            </div>
                            <span className="text-[#5A4A3A] font-serif text-xs">Card payments activated</span>
                          </div>
                        </div>

                        <button
                          onClick={handleContinueToPayment}
                          disabled={paymentLoading}
                          className="w-full py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                          {paymentLoading ? (
                            <><Loader2 size={16} className="animate-spin" /> Checking Status...</>
                          ) : (
                            <><RefreshCw size={14} /> Retry Payment</>
                          )}
                        </button>

                        <p className="text-[#5A4A3A] font-serif text-[10px] text-center mt-3">
                          Complete your Stripe setup in the <span className="text-[#8B7355]">Payments</span> tab, then click retry.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
                      <Mail size={16} className="text-[#5A4A3A] flex-shrink-0" />
                      <div>
                        <p className="text-[#8B7355] font-serif text-xs">Need help? Your order details are saved.</p>
                        <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5">Contact us and we'll assist with completing your purchase.</p>
                      </div>
                    </div>
                  </div>
                ) : !stripePromise ? (
                  <div className="bg-[#3E2723]/20 border border-[#C9A961]/20 p-6 rounded-lg text-center">
                    <Lock size={24} className="text-[#C9A961] mx-auto mb-3" />
                    <p className="text-[#D4C5A9] font-serif">Payment processing is being set up.</p>
                    <p className="text-[#8B7355] font-serif text-sm mt-2">Please check back soon.</p>
                  </div>
                ) : paymentError ? (
                  /* Generic payment error with retry */
                  <div className="space-y-4">
                    <div className="bg-red-900/10 border border-red-400/20 p-5 rounded-lg">
                      <div className="flex items-start gap-3">
                        <AlertTriangle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-red-400 font-serif text-sm font-semibold mb-1">Payment Error</p>
                          <p className="text-red-400/70 font-serif text-xs leading-relaxed">{paymentError}</p>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={handleContinueToPayment}
                      disabled={paymentLoading}
                      className="w-full py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {paymentLoading ? (
                        <><Loader2 size={16} className="animate-spin" /> Retrying...</>
                      ) : (
                        <><RefreshCw size={14} /> Try Again</>
                      )}
                    </button>
                  </div>
                ) : clientSecret ? (
                  <Elements stripe={stripePromise} options={{ clientSecret, appearance: stripeAppearance }}>
                    <PaymentForm onSuccess={handlePaymentSuccess} />
                  </Elements>
                ) : (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-8 h-8 border-2 border-[#C9A961] border-t-transparent rounded-full animate-spin" />
                    <span className="ml-3 text-[#8B7355] font-serif">Loading payment form...</span>
                  </div>
                )}
              </div>
            )}

          </div>

          {/* Order Summary */}
          <div className="lg:col-span-2">
            <div className="bg-[#1A1A1A] rounded-lg border border-[#3E2723]/50 p-6 sticky top-32">
              <h3 className="text-[#C9A961] font-serif text-lg tracking-wider mb-6">Order Summary</h3>

              {/* Cart Items */}
              <div className="space-y-4 pb-4 border-b border-[#3E2723]/50 max-h-64 overflow-y-auto">
                {cart.map((item, idx) => {
                  const isEvent = item.item_type === 'event';
                  const isSub = item.item_type === 'subscription';
                  return (
                    <div key={idx} className="flex gap-3">
                      {item.image ? (
                        <img src={item.image} alt={item.name} className="w-14 h-16 object-cover rounded" />
                      ) : (isEvent || isSub) ? (
                        <div className="w-14 h-16 rounded bg-[#0D0D0D] flex items-center justify-center flex-shrink-0">
                          {isEvent ? <Calendar size={18} className="text-purple-400/40" /> : <Crown size={18} className="text-[#C9A961]/40" />}
                        </div>
                      ) : null}
                      <div className="flex-1 min-w-0">
                        {(isEvent || isSub) && (
                          <span className={`text-[9px] font-serif tracking-[0.2em] uppercase ${isEvent ? 'text-purple-400' : 'text-[#C9A961]'}`}>
                            {isEvent ? 'Event Ticket' : 'Subscription'}
                          </span>
                        )}
                        <p className="text-[#D4C5A9] font-serif text-sm truncate">{item.name}</p>
                        {item.variant_title && <p className="text-[#8B7355] text-xs">{item.variant_title}</p>}
                        {isEvent && item.metadata?.event_date && (
                          <p className="text-[#5A4A3A] text-[10px] font-serif">
                            {new Date(item.metadata.event_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            {' · '}{item.quantity} {item.quantity === 1 ? 'guest' : 'guests'}
                          </p>
                        )}
                        {isSub && (
                          <p className="text-[#5A4A3A] text-[10px] font-serif">{item.metadata?.cigars_per_month} cigars/mo</p>
                        )}
                        {!isEvent && !isSub && <p className="text-[#8B7355] text-xs">Qty: {item.quantity}</p>}
                      </div>
                      <p className="text-[#C9A961] font-serif text-sm flex-shrink-0">
                        ${((item.price * item.quantity) / 100).toFixed(2)}
                        {isSub && <span className="text-[#5A4A3A] text-[9px] block text-right">/mo</span>}
                      </p>
                    </div>
                  );
                })}
              </div>


              {/* Promo Code Section */}
              <div className="py-4 border-b border-[#3E2723]/50">
                {discount ? (
                  <div className="bg-emerald-900/10 border border-emerald-500/20 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Tag size={14} className="text-emerald-400" />
                        <span className="font-mono text-sm text-emerald-400 tracking-wider font-bold">{discount.code}</span>
                      </div>
                      <button onClick={handleRemoveDiscount} className="text-[#5A4A3A] hover:text-red-400 transition-colors p-1" title="Remove discount">
                        <X size={14} />
                      </button>
                    </div>
                    <p className="text-emerald-400/80 text-xs font-serif mt-1.5">
                      {discount.type === 'percentage' ? `${discount.value}% off your order` : `$${(discount.discountAmount / 100).toFixed(2)} off your order`}
                    </p>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-2">Promo Code</label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Tag size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
                        <input value={promoInput} onChange={e => { setPromoInput(e.target.value.toUpperCase()); setDiscountError(''); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleApplyPromo(); } }}
                          placeholder="Enter code" disabled={discountValidating}
                          className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-mono text-sm pl-9 pr-3 py-2.5 rounded focus:outline-none focus:border-[#C9A961] disabled:opacity-50 uppercase tracking-wider placeholder:font-serif placeholder:normal-case placeholder:tracking-normal" />
                      </div>
                      <button onClick={handleApplyPromo} disabled={discountValidating || !promoInput.trim()}
                        className="px-4 py-2.5 bg-[#3E2723]/50 border border-[#3E2723] text-[#C9A961] font-serif text-xs tracking-wider uppercase rounded hover:bg-[#3E2723] hover:border-[#5A4A3A] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5">
                        {discountValidating ? <Loader2 size={14} className="animate-spin" /> : 'Apply'}
                      </button>
                    </div>
                    {discountError && <p className="text-red-400 text-xs font-serif mt-2 flex items-center gap-1.5"><X size={12} /> {discountError}</p>}
                    {discountSuccess && !discount && <p className="text-emerald-400 text-xs font-serif mt-2 flex items-center gap-1.5"><Check size={12} /> {discountSuccess}</p>}
                  </div>
                )}
              </div>

              {/* Gift Card Section */}
              <div className="py-4 border-b border-[#3E2723]/50">
                <div className="flex items-center gap-2 mb-3">
                  <CreditCard size={14} className="text-[#C9A961]" />
                  <label className="text-[#8B7355] font-serif text-xs tracking-wider uppercase">Gift Card</label>
                </div>

                {giftCard?.applied ? (
                  <div className="bg-[#C9A961]/5 border border-[#C9A961]/20 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Gift size={14} className="text-[#C9A961]" />
                        <span className="font-mono text-sm text-[#C9A961] tracking-wider font-bold">{giftCard.code}</span>
                      </div>
                      <button onClick={handleRemoveGiftCard} className="text-[#5A4A3A] hover:text-red-400 transition-colors p-1" title="Remove gift card">
                        <X size={14} />
                      </button>
                    </div>
                    <div className="flex justify-between mt-2">
                      <p className="text-[#C9A961]/70 text-xs font-serif">
                        -${(giftCard.amountToUse / 100).toFixed(2)} applied
                      </p>
                      <p className="text-[#5A4A3A] text-xs font-serif">
                        Balance: ${(giftCard.balance / 100).toFixed(2)}
                      </p>
                    </div>
                    {giftCard.balance > giftCard.amountToUse && (
                      <p className="text-[#5A4A3A] text-[10px] font-serif mt-1">
                        ${((giftCard.balance - giftCard.amountToUse) / 100).toFixed(2)} will remain on card
                      </p>
                    )}
                  </div>
                ) : (
                  <div>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Gift size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
                        <input
                          value={giftCardInput}
                          onChange={e => { setGiftCardInput(e.target.value.toUpperCase()); setGiftCardError(''); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleApplyGiftCard(); } }}
                          placeholder="WEBBS-XXXX-XXXX-XXXX"
                          disabled={giftCardValidating}
                          className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#C9A961] font-mono text-xs pl-9 pr-3 py-2.5 rounded focus:outline-none focus:border-[#C9A961] disabled:opacity-50 uppercase tracking-wider placeholder:text-[#3E2723]"
                        />
                      </div>
                      <button
                        onClick={handleApplyGiftCard}
                        disabled={giftCardValidating || !giftCardInput.trim()}
                        className="px-4 py-2.5 bg-[#3E2723]/50 border border-[#3E2723] text-[#C9A961] font-serif text-xs tracking-wider uppercase rounded hover:bg-[#3E2723] hover:border-[#5A4A3A] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
                      >
                        {giftCardValidating ? <Loader2 size={14} className="animate-spin" /> : 'Apply'}
                      </button>
                    </div>
                    {giftCardError && <p className="text-red-400 text-xs font-serif mt-2 flex items-center gap-1.5"><X size={12} /> {giftCardError}</p>}
                    <Link to="/gift-cards" className="text-[#5A4A3A] hover:text-[#C9A961] text-[10px] font-serif mt-2 inline-block transition-colors">
                      Buy a gift card
                    </Link>
                  </div>
                )}
              </div>

              {/* ============================================ */}
              {/* ENHANCED REWARDS POINTS REDEMPTION SECTION   */}
              {/* ============================================ */}
              <div className="py-4 border-b border-[#3E2723]/50">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Coins size={14} className="text-[#C9A961]" />
                    <label className="text-[#8B7355] font-serif text-xs tracking-wider uppercase">Redeem Loyalty Points</label>
                  </div>
                  {/* Info expand toggle */}
                  {rewardsLookupDone && redemptionInfo && redemptionInfo.balance > 0 && (
                    <button
                      onClick={() => setRewardsExpanded(!rewardsExpanded)}
                      className="text-[#5A4A3A] hover:text-[#C9A961] transition-colors p-0.5"
                      title="Point details"
                    >
                      {rewardsExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  )}
                </div>

                {rewardsLoading ? (
                  <div className="flex items-center gap-2 py-3">
                    <Loader2 size={14} className="animate-spin text-[#C9A961]" />
                    <span className="text-[#5A4A3A] font-serif text-xs">Looking up your rewards balance...</span>
                  </div>
                ) : !rewardsLookupDone ? (
                  <div className="bg-[#0D0D0D] rounded-lg p-3 border border-[#3E2723]/30">
                    <p className="text-[#5A4A3A] font-serif text-xs">Enter your email above to check your rewards balance.</p>
                    <p className="text-[#3E2723] font-serif text-[10px] mt-1">100 points = $1.00 off your order</p>
                  </div>
                ) : !redemptionInfo || redemptionInfo.balance < 100 ? (
                  /* Not enough points to redeem */
                  <div className="bg-[#0D0D0D] rounded-lg p-3 border border-[#3E2723]/30">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[#8B7355] font-serif text-xs">Your Balance</span>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-serif px-1.5 py-0.5 rounded ${currentTierStyle.bg} ${currentTierStyle.text} ${currentTierStyle.border} border`}>
                          {redemptionInfo?.tier || 'Bronze'}
                        </span>
                        <span className="text-[#C9A961] font-serif text-sm font-bold">{redemptionInfo?.balance || 0} pts</span>
                      </div>
                    </div>
                    <div className="bg-[#3E2723]/20 rounded p-2">
                      <p className="text-[#5A4A3A] font-serif text-xs">
                        {(redemptionInfo?.balance || 0) === 0
                          ? 'Start earning points with this purchase! You earn 1 point per $1 spent.'
                          : `You need ${100 - (redemptionInfo?.balance || 0)} more points to start redeeming. (Min: 100 pts = $1.00)`
                        }
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 mt-2">
                      <Info size={10} className="text-[#3E2723] flex-shrink-0" />
                      <p className="text-[#3E2723] font-serif text-[10px]">
                        Earn points: 1pt/$1 spent, 50pts per review, 100pts for photo reviews
                      </p>
                    </div>
                  </div>
                ) : rewardsState.applied ? (
                  /* Points Applied State */
                  <div className="space-y-3">
                    {/* Applied confirmation */}
                    <div className="bg-gradient-to-r from-[#C9A961]/10 to-[#A8893D]/5 border border-[#C9A961]/30 rounded-lg p-4 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-20 h-20 bg-[#C9A961]/5 rounded-full -translate-y-1/2 translate-x-1/2" />
                      <div className="flex items-start justify-between relative">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#C9A961]/20 border border-[#C9A961]/30 flex items-center justify-center flex-shrink-0">
                            <Sparkles size={18} className="text-[#C9A961]" />
                          </div>
                          <div>
                            <p className="text-[#C9A961] font-serif text-sm font-bold">
                              {rewardsState.pointsToRedeem.toLocaleString()} points applied
                            </p>
                            <p className="text-[#C9A961]/70 text-xs font-serif mt-0.5">
                              -${(rewardsState.discountCents / 100).toFixed(2)} discount
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={handleRemoveRewards}
                          className="text-[#5A4A3A] hover:text-red-400 transition-colors p-1 flex-shrink-0"
                          title="Remove points"
                        >
                          <X size={14} />
                        </button>
                      </div>

                      {/* Remaining balance */}
                      <div className="mt-3 pt-3 border-t border-[#C9A961]/10 flex items-center justify-between">
                        <span className="text-[#8B7355] font-serif text-[10px] uppercase tracking-wider">Remaining balance after purchase</span>
                        <span className="text-[#D4C5A9] font-serif text-xs font-bold">{rewardsState.remainingBalance.toLocaleString()} pts</span>
                      </div>
                    </div>

                    {/* Server validated badge */}
                    {rewardsState.validated && (
                      <div className="flex items-center gap-1.5 px-2">
                        <div className="w-3.5 h-3.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
                          <Check size={8} className="text-emerald-400" />
                        </div>
                        <span className="text-emerald-400/70 font-serif text-[10px]">Verified against your account balance</span>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Points Selection State */
                  <div className="space-y-3">
                    {/* Balance header with toggle */}
                    <div className="bg-[#0D0D0D] rounded-lg p-3 border border-[#3E2723]/30">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={`text-[10px] font-serif px-1.5 py-0.5 rounded ${currentTierStyle.bg} ${currentTierStyle.text} ${currentTierStyle.border} border flex items-center gap-1`}>
                            <Crown size={9} />
                            {redemptionInfo.tier}
                          </div>
                          <span className="text-[#8B7355] font-serif text-xs">Balance</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <span className="text-[#C9A961] font-serif text-sm font-bold">{redemptionInfo.balance.toLocaleString()}</span>
                            <span className="text-[#5A4A3A] font-serif text-xs ml-1">pts</span>
                          </div>
                          {/* Toggle switch */}
                          <button
                            onClick={() => setRewardsToggle(!rewardsToggle)}
                            className={`relative w-11 h-6 rounded-full transition-all duration-300 flex-shrink-0 ${
                              rewardsToggle
                                ? 'bg-gradient-to-r from-[#C9A961] to-[#A8893D]'
                                : 'bg-[#3E2723]/60'
                            }`}
                            aria-label="Toggle points redemption"
                          >
                            <div className={`absolute top-0.5 w-5 h-5 rounded-full transition-all duration-300 shadow-md ${
                              rewardsToggle
                                ? 'left-[22px] bg-[#1A1A1A]'
                                : 'left-0.5 bg-[#5A4A3A]'
                            }`} />
                          </button>
                        </div>
                      </div>

                      {/* Conversion info */}
                      <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-[#3E2723]/20">
                        <Coins size={10} className="text-[#5A4A3A]" />
                        <span className="text-[#5A4A3A] font-serif text-[10px]">
                          {redemptionInfo.balance.toLocaleString()} pts = <span className="text-[#8B7355] font-bold">${(redemptionInfo.dollarValue).toFixed(2)}</span> available to redeem
                        </span>
                      </div>
                    </div>

                    {/* Expanded details */}
                    {rewardsExpanded && (
                      <div className="bg-[#0D0D0D] rounded-lg p-3 border border-[#3E2723]/20 space-y-2">
                        <p className="text-[#8B7355] font-serif text-[10px] uppercase tracking-wider mb-2">Points Breakdown</p>
                        <div className="grid grid-cols-2 gap-2">
                          {redemptionInfo.breakdown.earned && (
                            <div className="flex justify-between">
                              <span className="text-[#5A4A3A] font-serif text-[10px]">Purchases</span>
                              <span className="text-[#8B7355] font-serif text-[10px] font-bold">+{redemptionInfo.breakdown.earned}</span>
                            </div>
                          )}
                          {redemptionInfo.breakdown.review && (
                            <div className="flex justify-between">
                              <span className="text-[#5A4A3A] font-serif text-[10px]">Reviews</span>
                              <span className="text-[#8B7355] font-serif text-[10px] font-bold">+{redemptionInfo.breakdown.review}</span>
                            </div>
                          )}
                          {redemptionInfo.breakdown.bonus && (
                            <div className="flex justify-between">
                              <span className="text-[#5A4A3A] font-serif text-[10px]">Bonuses</span>
                              <span className="text-[#8B7355] font-serif text-[10px] font-bold">+{redemptionInfo.breakdown.bonus}</span>
                            </div>
                          )}
                          {redemptionInfo.breakdown.newsletter && (
                            <div className="flex justify-between">
                              <span className="text-[#5A4A3A] font-serif text-[10px]">Newsletter</span>
                              <span className="text-[#8B7355] font-serif text-[10px] font-bold">+{redemptionInfo.breakdown.newsletter}</span>
                            </div>
                          )}
                          {redemptionInfo.totalRedeemed > 0 && (
                            <div className="flex justify-between">
                              <span className="text-[#5A4A3A] font-serif text-[10px]">Redeemed</span>
                              <span className="text-red-400/70 font-serif text-[10px] font-bold">-{redemptionInfo.totalRedeemed}</span>
                            </div>
                          )}
                        </div>
                        {redemptionInfo.memberSince && (
                          <p className="text-[#3E2723] font-serif text-[9px] pt-1 border-t border-[#3E2723]/20">
                            Member since {new Date(redemptionInfo.memberSince).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Redemption controls (visible when toggle is ON) */}
                    {rewardsToggle && maxRedeemablePoints >= 100 && (
                      <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#C9A961]/20 space-y-4">
                        {/* Points to redeem label */}
                        <div className="flex items-center justify-between">
                          <span className="text-[#8B7355] font-serif text-xs">Points to Redeem</span>
                          <span className="text-[#C9A961] font-serif text-xs">
                            = <span className="font-bold">${(rewardsSlider / 100).toFixed(2)}</span> off
                          </span>
                        </div>

                        {/* Numeric input with +/- buttons */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleQuickAmount(Math.max(0, rewardsSlider - 100))}
                            disabled={rewardsSlider <= 0}
                            className="w-8 h-8 rounded bg-[#3E2723]/40 border border-[#3E2723] text-[#8B7355] hover:text-[#C9A961] hover:border-[#5A4A3A] transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center flex-shrink-0"
                          >
                            <Minus size={12} />
                          </button>
                          <div className="relative flex-1">
                            <input
                              type="number"
                              min={0}
                              max={maxRedeemablePoints}
                              step={100}
                              value={rewardsInput}
                              onChange={e => handleInputChange(e.target.value)}
                              onBlur={handleInputBlur}
                              className="w-full bg-[#1A1A1A] border border-[#3E2723] text-[#C9A961] font-mono text-center text-lg font-bold py-2 rounded focus:outline-none focus:border-[#C9A961] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5A4A3A] font-serif text-xs">pts</span>
                          </div>
                          <button
                            onClick={() => handleQuickAmount(Math.min(maxRedeemablePoints, rewardsSlider + 100))}
                            disabled={rewardsSlider >= maxRedeemablePoints}
                            className="w-8 h-8 rounded bg-[#3E2723]/40 border border-[#3E2723] text-[#8B7355] hover:text-[#C9A961] hover:border-[#5A4A3A] transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center flex-shrink-0"
                          >
                            <Plus size={12} />
                          </button>
                        </div>

                        {/* Slider */}
                        <div>
                          <input
                            type="range"
                            min={0}
                            max={maxRedeemablePoints}
                            step={100}
                            value={rewardsSlider}
                            onChange={e => handleSliderChange(Number(e.target.value))}
                            className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-[#C9A961]"
                            style={{
                              background: `linear-gradient(to right, #C9A961 0%, #C9A961 ${maxRedeemablePoints > 0 ? (rewardsSlider / maxRedeemablePoints) * 100 : 0}%, #3E2723 ${maxRedeemablePoints > 0 ? (rewardsSlider / maxRedeemablePoints) * 100 : 0}%, #3E2723 100%)`
                            }}
                          />
                          <div className="flex justify-between mt-1">
                            <span className="text-[#5A4A3A] font-serif text-[10px]">0</span>
                            <span className="text-[#5A4A3A] font-serif text-[10px]">{maxRedeemablePoints.toLocaleString()} pts max</span>
                          </div>
                        </div>

                        {/* Quick amount buttons */}
                        {quickAmounts.length > 1 && (
                          <div className="flex flex-wrap gap-1.5">
                            {quickAmounts.map(amt => (
                              <button
                                key={amt}
                                onClick={() => handleQuickAmount(amt)}
                                className={`px-2.5 py-1 rounded text-[10px] font-serif font-bold transition-all border ${
                                  rewardsSlider === amt
                                    ? 'bg-[#C9A961]/20 border-[#C9A961]/40 text-[#C9A961]'
                                    : 'bg-[#3E2723]/20 border-[#3E2723]/40 text-[#5A4A3A] hover:text-[#8B7355] hover:border-[#5A4A3A]'
                                }`}
                              >
                                {amt} pts
                              </button>
                            ))}
                            <button
                              onClick={() => handleQuickAmount(maxRedeemablePoints)}
                              className={`px-2.5 py-1 rounded text-[10px] font-serif font-bold transition-all border ${
                                rewardsSlider === maxRedeemablePoints
                                  ? 'bg-[#C9A961]/20 border-[#C9A961]/40 text-[#C9A961]'
                                  : 'bg-[#3E2723]/20 border-[#3E2723]/40 text-[#5A4A3A] hover:text-[#8B7355] hover:border-[#5A4A3A]'
                              }`}
                            >
                              Max
                            </button>
                          </div>
                        )}

                        {/* Apply button */}
                        <button
                          onClick={handleApplyRewards}
                          disabled={rewardsSlider < 100 || rewardsValidating}
                          className="w-full py-2.5 bg-gradient-to-r from-[#C9A961]/20 to-[#A8893D]/10 border border-[#C9A961]/40 text-[#C9A961] font-serif text-xs tracking-wider uppercase rounded hover:from-[#C9A961]/30 hover:to-[#A8893D]/20 hover:border-[#C9A961]/60 transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                          {rewardsValidating ? (
                            <>
                              <Loader2 size={14} className="animate-spin" />
                              Validating...
                            </>
                          ) : (
                            <>
                              <Award size={14} />
                              Apply {rewardsSlider.toLocaleString()} Points (-${(rewardsSlider / 100).toFixed(2)})
                            </>
                          )}
                        </button>

                        {rewardsError && (
                          <p className="text-red-400 text-xs font-serif flex items-center gap-1.5">
                            <X size={12} className="flex-shrink-0" /> {rewardsError}
                          </p>
                        )}

                        {/* Conversion info */}
                        <div className="flex items-center gap-1.5 pt-1 border-t border-[#3E2723]/20">
                          <Info size={10} className="text-[#3E2723] flex-shrink-0" />
                          <p className="text-[#3E2723] font-serif text-[9px]">
                            100 pts = $1.00 off &middot; Min: 100 pts &middot; Rounded to nearest 100
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Toggle ON but not enough points for cart */}
                    {rewardsToggle && maxRedeemablePoints < 100 && (
                      <div className="bg-[#0D0D0D] rounded-lg p-3 border border-[#3E2723]/20">
                        <p className="text-[#5A4A3A] font-serif text-xs">
                          {redemptionInfo.balance >= 100
                            ? 'Other discounts have reduced the order enough. No additional points can be applied.'
                            : `You need at least 100 points to redeem. You have ${redemptionInfo.balance} points.`
                          }
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Totals */}
              <div className="space-y-3 pt-4">
                <div className="flex justify-between">
                  <span className="text-[#8B7355] font-serif text-sm">Subtotal</span>
                  <span className="text-[#D4C5A9] font-serif">${(cartTotal / 100).toFixed(2)}</span>
                </div>

                {/* ─── 72 CLUB MEMBER DISCOUNT LINE ─── */}
                {memberDiscountAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#C9A961] font-serif text-sm flex items-center gap-1.5">
                      <Crown size={12} />Member Discount ({memberDiscountPercent}%)
                    </span>
                    <span className="text-[#C9A961] font-serif">-${(memberDiscountAmount / 100).toFixed(2)}</span>
                  </div>
                )}

                {discount && discountAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-emerald-500 font-serif text-sm flex items-center gap-1.5"><Tag size={12} />Discount ({discount.code})</span>
                    <span className="text-emerald-400 font-serif">-${(discountAmount / 100).toFixed(2)}</span>
                  </div>
                )}

                {rewardsState.applied && rewardsDiscountAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#C9A961] font-serif text-sm flex items-center gap-1.5">
                      <Coins size={12} />Points ({rewardsState.pointsToRedeem.toLocaleString()} pts)
                    </span>
                    <span className="text-[#C9A961] font-serif">-${(rewardsDiscountAmount / 100).toFixed(2)}</span>
                  </div>
                )}

                {giftCard?.applied && giftCard.amountToUse > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#C9A961] font-serif text-sm flex items-center gap-1.5"><Gift size={12} />Gift Card ({giftCard.code.slice(-4)})</span>
                    <span className="text-[#C9A961] font-serif">-${(giftCard.amountToUse / 100).toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between items-center">
                  <span className="text-[#8B7355] font-serif text-sm">Shipping</span>
                  <span className="flex items-center gap-1 text-green-500 font-serif text-sm"><Truck size={14} /> Free</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8B7355] font-serif text-sm">Tax</span>
                  <span className="text-[#D4C5A9] font-serif">${(tax / 100).toFixed(2)}</span>
                </div>
                <div className="border-t border-[#3E2723]/50 pt-3">
                  <div className="flex justify-between">
                    <span className="text-[#C9A961] font-serif font-bold">Total</span>
                    <span className="text-[#C9A961] font-serif font-bold text-lg">${(total / 100).toFixed(2)}</span>
                  </div>
                  {allDiscounts > 0 && (
                    <p className="text-emerald-400/60 text-xs font-serif mt-1 text-right">
                      You're saving ${(allDiscounts / 100).toFixed(2)}!
                    </p>
                  )}
                </div>


                {/* Points earned callout */}
                {!rewardsState.applied && (
                  <div className="bg-[#C9A961]/5 border border-[#C9A961]/10 rounded-lg p-3 mt-2">
                    <div className="flex items-center gap-2">
                      <Gift size={14} className="text-[#C9A961] flex-shrink-0" />
                      <p className="text-[#8B7355] font-serif text-xs">
                        You'll earn <span className="text-[#C9A961] font-bold">{Math.floor(cartTotal / 100)} points</span> with this purchase!
                      </p>
                    </div>
                  </div>
                )}

                {/* Points earned + redeemed summary */}
                {rewardsState.applied && (
                  <div className="bg-[#C9A961]/5 border border-[#C9A961]/10 rounded-lg p-3 mt-2">
                    <div className="flex items-center gap-2">
                      <Sparkles size={14} className="text-[#C9A961] flex-shrink-0" />
                      <div>
                        <p className="text-[#8B7355] font-serif text-xs">
                          Redeeming <span className="text-[#C9A961] font-bold">{rewardsState.pointsToRedeem.toLocaleString()} pts</span> for <span className="text-[#C9A961] font-bold">${(rewardsState.discountCents / 100).toFixed(2)} off</span>
                        </p>
                        <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5">
                          + Earning ~{Math.floor(subtotalAfterAllDiscounts / 100)} new points from this order
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
