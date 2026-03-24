import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import AccountLayout from '@/components/AccountLayout';
import {
  Crown, Package, Loader2, Check, AlertTriangle, Pause, Play,
  XCircle, ArrowRight, CreditCard, Calendar, Repeat, RefreshCw,
  ChevronDown, ChevronUp, Sparkles, Shield, ArrowUpRight
} from 'lucide-react';

interface Subscription {
  id: string;
  tier: string;
  status: string;
  cigars_per_month: number;
  price_cents: number;
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  paused_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  payment_method?: {
    brand: string;
    last4: string;
    exp_month: number;
    exp_year: number;
  };
}

interface TierInfo {
  name: string;
  priceId: string;
  cigars: number;
  priceCents: number;
}

const tierFeatures: Record<string, string[]> = {
  Rider: ['3 premium cigars monthly', 'Tasting notes card', 'Free shipping', 'Member pricing on shop'],
  Collector: ['5 premium cigars monthly', 'Tasting notes card', 'Free shipping', 'Member pricing on shop', 'Early access to new releases', 'Quarterly limited edition cigar', 'Priority event registration'],
  Connoisseur: ['10 premium cigars monthly', 'Tasting notes card', 'Free shipping', 'Member pricing on shop', 'Early access to new releases', 'Monthly limited edition cigar', 'Exclusive merchandise included', 'VIP event invitations', 'Personal cigar concierge', 'Annual humidor gift'],
};

export default function AccountSubscription() {
  const { customer } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [activeSub, setActiveSub] = useState<Subscription | null>(null);
  const [history, setHistory] = useState<Subscription[]>([]);
  const [tiers, setTiers] = useState<TierInfo[]>([]);
  const [actionLoading, setActionLoading] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showChangeTier, setShowChangeTier] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    if (customer) fetchSubscription();
  }, [customer]);

  const fetchSubscription = async () => {
    if (!customer?.email) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('manage-club-subscription', {
        body: { action: 'get-subscription', email: customer.email }
      });
      if (data?.success) {
        setActiveSub(data.activeSub);
        setHistory(data.history || []);
        setTiers(data.tiers || []);
      }
    } catch (err) {
      console.error('Fetch subscription error:', err);
    }
    setLoading(false);
  };

  const handleAction = async (action: string, extra: Record<string, any> = {}) => {
    if (!customer?.email) return;
    setActionLoading(action);
    setMessage(null);
    try {
      const { data, error } = await supabase.functions.invoke('manage-club-subscription', {
        body: { action, email: customer.email, ...extra }
      });
      if (data?.success) {
        setMessage({ type: 'success', text: data.message || 'Action completed successfully.' });
        await fetchSubscription();
        setShowChangeTier(false);
        setShowCancelConfirm(false);
      } else {
        setMessage({ type: 'error', text: data?.error || 'Something went wrong.' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'An error occurred.' });
    }
    setActionLoading('');
  };

  const formatDate = (d: string) => {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };

  const statusConfig: Record<string, { label: string; color: string; bg: string; border: string }> = {
    active: { label: 'Active', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
    paused: { label: 'Paused', color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
    cancelled: { label: 'Cancelled', color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20' },
    past_due: { label: 'Past Due', color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20' },
    incomplete: { label: 'Incomplete', color: 'text-gray-400', bg: 'bg-gray-500/10', border: 'border-gray-500/20' },
  };

  if (!customer) {
    navigate('/login?redirect=/account/subscription');
    return null;
  }

  return (
    <AccountLayout title="My Subscription" subtitle="Manage your 72 Club membership">
      {/* Message Banner */}
      {message && (
        <div className={`rounded-xl p-4 mb-6 flex items-center gap-3 border ${
          message.type === 'success'
            ? 'bg-emerald-900/10 border-emerald-500/20'
            : 'bg-red-900/10 border-red-500/20'
        }`}>
          {message.type === 'success' ? (
            <Check size={18} className="text-emerald-400 flex-shrink-0" />
          ) : (
            <AlertTriangle size={18} className="text-red-400 flex-shrink-0" />
          )}
          <p className={`font-serif text-sm ${message.type === 'success' ? 'text-emerald-400' : 'text-red-400'}`}>
            {message.text}
          </p>
          <button onClick={() => setMessage(null)} className="ml-auto text-[#5A4A3A] hover:text-[#8B7355]">
            <XCircle size={16} />
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={32} className="animate-spin text-[#C9A961]" />
        </div>
      ) : activeSub ? (
        <div className="space-y-6">
          {/* Active Subscription Card */}
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-[#C9A961]/10 to-[#A8893D]/5 border-b border-[#3E2723]/50 p-6">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#C9A961] to-[#8B7355] flex items-center justify-center">
                    <Crown size={24} className="text-[#0D0D0D]" />
                  </div>
                  <div>
                    <h2 className="text-white font-serif text-xl">The 72 Club — <span className="text-[#C9A961]">{activeSub.tier}</span></h2>
                    <p className="text-[#8B7355] font-serif text-sm">{activeSub.cigars_per_month} cigars per month</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {activeSub.cancel_at_period_end && (
                    <span className="px-3 py-1.5 rounded-full text-[10px] font-serif font-bold tracking-wider uppercase border bg-amber-500/10 text-amber-400 border-amber-500/20">
                      Cancels {formatDate(activeSub.current_period_end)}
                    </span>
                  )}
                  <span className={`px-3 py-1.5 rounded-full text-[10px] font-serif font-bold tracking-wider uppercase border ${
                    statusConfig[activeSub.status]?.bg || ''
                  } ${statusConfig[activeSub.status]?.color || ''} ${statusConfig[activeSub.status]?.border || ''}`}>
                    {statusConfig[activeSub.status]?.label || activeSub.status}
                  </span>
                </div>
              </div>
            </div>

            {/* Details Grid */}
            <div className="p-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-6">
                <div>
                  <p className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider mb-1">Monthly Price</p>
                  <p className="text-white font-serif text-xl font-bold">${(activeSub.price_cents / 100).toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider mb-1">Next Billing</p>
                  <p className="text-[#D4C5A9] font-serif text-sm">
                    {activeSub.cancel_at_period_end ? 'N/A — Cancelling' :
                     activeSub.status === 'paused' ? 'Paused' :
                     formatDate(activeSub.current_period_end)}
                  </p>
                </div>
                <div>
                  <p className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider mb-1">Member Since</p>
                  <p className="text-[#D4C5A9] font-serif text-sm">{formatDate(activeSub.created_at)}</p>
                </div>
                <div>
                  <p className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider mb-1">Payment Method</p>
                  {activeSub.payment_method ? (
                    <p className="text-[#D4C5A9] font-serif text-sm flex items-center gap-1.5">
                      <CreditCard size={14} className="text-[#C9A961]" />
                      {activeSub.payment_method.brand?.charAt(0).toUpperCase()}{activeSub.payment_method.brand?.slice(1)} ····{activeSub.payment_method.last4}
                    </p>
                  ) : (
                    <p className="text-[#5A4A3A] font-serif text-sm">On file</p>
                  )}
                </div>
              </div>

              {/* Features */}
              <div className="bg-[#0D0D0D] rounded-lg p-5 mb-6">
                <p className="text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-4">Your {activeSub.tier} Benefits</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {(tierFeatures[activeSub.tier] || []).map((f, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Check size={12} className="text-[#C9A961] flex-shrink-0" />
                      <span className="text-[#8B7355] font-serif text-sm">{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3">
                {/* Change Tier */}
                {activeSub.status === 'active' && !activeSub.cancel_at_period_end && (
                  <button
                    onClick={() => setShowChangeTier(!showChangeTier)}
                    className="flex items-center gap-2 px-5 py-3 bg-[#C9A961]/10 border border-[#C9A961]/30 text-[#C9A961] font-serif text-xs tracking-wider uppercase rounded-lg hover:bg-[#C9A961]/20 transition-all"
                  >
                    <ArrowUpRight size={14} /> Change Tier
                  </button>
                )}

                {/* Pause / Resume */}
                {activeSub.status === 'active' && !activeSub.cancel_at_period_end && (
                  <button
                    onClick={() => handleAction('pause')}
                    disabled={actionLoading === 'pause'}
                    className="flex items-center gap-2 px-5 py-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 font-serif text-xs tracking-wider uppercase rounded-lg hover:bg-amber-500/20 transition-all disabled:opacity-50"
                  >
                    {actionLoading === 'pause' ? <Loader2 size={14} className="animate-spin" /> : <Pause size={14} />}
                    Pause
                  </button>
                )}

                {activeSub.status === 'paused' && (
                  <button
                    onClick={() => handleAction('resume')}
                    disabled={actionLoading === 'resume'}
                    className="flex items-center gap-2 px-5 py-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-serif text-xs tracking-wider uppercase rounded-lg hover:bg-emerald-500/20 transition-all disabled:opacity-50"
                  >
                    {actionLoading === 'resume' ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                    Resume
                  </button>
                )}

                {/* Cancel / Reactivate */}
                {activeSub.cancel_at_period_end ? (
                  <button
                    onClick={() => handleAction('reactivate')}
                    disabled={actionLoading === 'reactivate'}
                    className="flex items-center gap-2 px-5 py-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-serif text-xs tracking-wider uppercase rounded-lg hover:bg-emerald-500/20 transition-all disabled:opacity-50"
                  >
                    {actionLoading === 'reactivate' ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                    Keep Subscription
                  </button>
                ) : (
                  <button
                    onClick={() => setShowCancelConfirm(true)}
                    className="flex items-center gap-2 px-5 py-3 text-[#5A4A3A] font-serif text-xs tracking-wider uppercase rounded-lg hover:text-red-400 hover:bg-red-500/5 transition-all"
                  >
                    <XCircle size={14} /> Cancel
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Change Tier Panel */}
          {showChangeTier && (
            <div className="bg-[#1A1A1A] border border-[#C9A961]/20 rounded-xl p-6">
              <h3 className="text-[#C9A961] font-serif text-lg mb-2">Change Your Tier</h3>
              <p className="text-[#8B7355] font-serif text-sm mb-6">
                Upgrade or downgrade your subscription. Changes take effect on your next billing cycle. Prorated charges may apply for upgrades.
              </p>
              <div className="grid md:grid-cols-3 gap-4">
                {tiers.map(tier => {
                  const isCurrent = tier.name === activeSub.tier;
                  return (
                    <div
                      key={tier.name}
                      className={`rounded-lg border p-5 transition-all ${
                        isCurrent
                          ? 'border-[#C9A961] bg-[#C9A961]/5'
                          : 'border-[#3E2723]/50 hover:border-[#C9A961]/30'
                      }`}
                    >
                      <h4 className="text-white font-serif text-lg mb-1">{tier.name}</h4>
                      <p className="text-[#C9A961] font-serif text-2xl font-bold mb-1">
                        ${(tier.priceCents / 100).toFixed(2)}
                        <span className="text-[#5A4A3A] text-sm font-normal">/mo</span>
                      </p>
                      <p className="text-[#8B7355] font-serif text-sm mb-4">{tier.cigars} cigars per month</p>
                      {isCurrent ? (
                        <div className="flex items-center gap-2 text-[#C9A961] font-serif text-xs">
                          <Check size={14} /> Current Plan
                        </div>
                      ) : (
                        <button
                          onClick={() => handleAction('change-tier', { newTier: tier.name })}
                          disabled={actionLoading === 'change-tier'}
                          className="w-full py-2.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-wider uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                          {actionLoading === 'change-tier' ? <Loader2 size={14} className="animate-spin" /> : null}
                          {tier.priceCents > activeSub.price_cents ? 'Upgrade' : 'Downgrade'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              <button
                onClick={() => setShowChangeTier(false)}
                className="mt-4 text-[#5A4A3A] font-serif text-xs hover:text-[#8B7355] transition-colors"
              >
                Never mind
              </button>
            </div>
          )}

          {/* Cancel Confirmation */}
          {showCancelConfirm && (
            <div className="bg-[#1A1A1A] border border-red-500/20 rounded-xl p-6">
              <div className="flex items-start gap-3 mb-4">
                <AlertTriangle size={24} className="text-red-400 flex-shrink-0" />
                <div>
                  <h3 className="text-red-400 font-serif text-lg mb-1">Cancel Subscription?</h3>
                  <p className="text-[#8B7355] font-serif text-sm">
                    Are you sure you want to cancel your {activeSub.tier} subscription? You'll lose access to member benefits.
                  </p>
                </div>
              </div>
              <div className="bg-[#0D0D0D] rounded-lg p-4 mb-5">
                <p className="text-[#D4C5A9] font-serif text-sm mb-2">Choose how to cancel:</p>
                <div className="space-y-3">
                  <button
                    onClick={() => handleAction('cancel', { immediately: false })}
                    disabled={!!actionLoading}
                    className="w-full text-left px-4 py-3 rounded-lg border border-[#3E2723]/50 hover:border-amber-500/30 hover:bg-amber-500/5 transition-all disabled:opacity-50"
                  >
                    <p className="text-amber-400 font-serif text-sm font-bold">Cancel at end of period</p>
                    <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">
                      Keep your benefits until {formatDate(activeSub.current_period_end)}. No more charges after that.
                    </p>
                    {actionLoading === 'cancel' && <Loader2 size={14} className="animate-spin text-amber-400 mt-1" />}
                  </button>
                  <button
                    onClick={() => handleAction('cancel', { immediately: true })}
                    disabled={!!actionLoading}
                    className="w-full text-left px-4 py-3 rounded-lg border border-[#3E2723]/50 hover:border-red-500/30 hover:bg-red-500/5 transition-all disabled:opacity-50"
                  >
                    <p className="text-red-400 font-serif text-sm font-bold">Cancel immediately</p>
                    <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">
                      End your subscription right now. No refund for the current period.
                    </p>
                  </button>
                </div>
              </div>
              <button
                onClick={() => setShowCancelConfirm(false)}
                className="text-[#C9A961] font-serif text-sm hover:text-[#D4B872] transition-colors"
              >
                Keep my subscription
              </button>
            </div>
          )}

          {/* Subscription History */}
          {history.length > 1 && (
            <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
              <button
                onClick={() => setShowHistory(!showHistory)}
                className="w-full flex items-center justify-between p-5 hover:bg-[#3E2723]/10 transition-colors"
              >
                <h3 className="text-[#C9A961] font-serif text-sm tracking-wider uppercase flex items-center gap-2">
                  <Calendar size={16} /> Subscription History
                </h3>
                {showHistory ? <ChevronUp size={16} className="text-[#5A4A3A]" /> : <ChevronDown size={16} className="text-[#5A4A3A]" />}
              </button>
              {showHistory && (
                <div className="border-t border-[#3E2723]/50 divide-y divide-[#3E2723]/30">
                  {history.map(sub => (
                    <div key={sub.id} className="flex items-center justify-between p-5">
                      <div>
                        <p className="text-[#D4C5A9] font-serif text-sm">{sub.tier} — ${(sub.price_cents / 100).toFixed(2)}/mo</p>
                        <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">
                          {formatDate(sub.created_at)}
                          {sub.cancelled_at && ` — Cancelled ${formatDate(sub.cancelled_at)}`}
                        </p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-serif font-bold tracking-wider uppercase border ${
                        statusConfig[sub.status]?.bg || ''
                      } ${statusConfig[sub.status]?.color || ''} ${statusConfig[sub.status]?.border || ''}`}>
                        {statusConfig[sub.status]?.label || sub.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* No Active Subscription */
        <div className="text-center py-16">
          <div className="w-20 h-20 rounded-full bg-[#3E2723]/20 border border-[#3E2723]/30 flex items-center justify-center mx-auto mb-6">
            <Crown size={32} className="text-[#5A4A3A]" />
          </div>
          <h2 className="text-white font-serif text-2xl mb-3">No Active Subscription</h2>
          <p className="text-[#8B7355] font-serif text-sm max-w-md mx-auto mb-8">
            Join The 72 Club and receive premium hand-selected cigars delivered to your door every month. Choose from three exclusive tiers.
          </p>

          {/* Tier Preview */}
          <div className="grid md:grid-cols-3 gap-4 max-w-4xl mx-auto mb-8">
            {tiers.length > 0 ? tiers.map(tier => (
              <div key={tier.name} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6 text-left hover:border-[#C9A961]/30 transition-all">
                <h3 className="text-[#C9A961] font-serif text-lg mb-1">{tier.name}</h3>
                <p className="text-white font-serif text-2xl font-bold mb-1">
                  ${(tier.priceCents / 100).toFixed(2)}
                  <span className="text-[#5A4A3A] text-sm font-normal">/mo</span>
                </p>
                <p className="text-[#8B7355] font-serif text-sm mb-3">{tier.cigars} cigars per month</p>
                <ul className="space-y-1.5">
                  {(tierFeatures[tier.name] || []).slice(0, 4).map((f, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <Check size={10} className="text-[#C9A961] flex-shrink-0" />
                      <span className="text-[#5A4A3A] font-serif text-xs">{f}</span>
                    </li>
                  ))}
                  {(tierFeatures[tier.name] || []).length > 4 && (
                    <li className="text-[#5A4A3A] font-serif text-xs pl-4">
                      +{(tierFeatures[tier.name] || []).length - 4} more benefits
                    </li>
                  )}
                </ul>
              </div>
            )) : (
              <>
                {[
                  { name: 'Rider', price: '$49.99', cigars: 3 },
                  { name: 'Collector', price: '$79.99', cigars: 5 },
                  { name: 'Connoisseur', price: '$149.99', cigars: 10 },
                ].map(t => (
                  <div key={t.name} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6 text-left">
                    <h3 className="text-[#C9A961] font-serif text-lg mb-1">{t.name}</h3>
                    <p className="text-white font-serif text-2xl font-bold mb-1">
                      {t.price}<span className="text-[#5A4A3A] text-sm font-normal">/mo</span>
                    </p>
                    <p className="text-[#8B7355] font-serif text-sm">{t.cigars} cigars per month</p>
                  </div>
                ))}
              </>
            )}
          </div>

          <Link
            to="/cigar-club"
            className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-sm tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all hover:shadow-[0_0_20px_rgba(201,169,97,0.3)]"
          >
            <Sparkles size={16} /> Join The 72 Club
          </Link>

          {/* Past subscriptions */}
          {history.length > 0 && (
            <div className="mt-12 max-w-2xl mx-auto">
              <h3 className="text-[#8B7355] font-serif text-sm tracking-wider uppercase mb-4">Past Subscriptions</h3>
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl divide-y divide-[#3E2723]/30">
                {history.map(sub => (
                  <div key={sub.id} className="flex items-center justify-between p-4">
                    <div className="text-left">
                      <p className="text-[#D4C5A9] font-serif text-sm">{sub.tier} — ${(sub.price_cents / 100).toFixed(2)}/mo</p>
                      <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">{formatDate(sub.created_at)}</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-serif font-bold tracking-wider uppercase border ${
                      statusConfig[sub.status]?.bg || ''
                    } ${statusConfig[sub.status]?.color || ''} ${statusConfig[sub.status]?.border || ''}`}>
                      {statusConfig[sub.status]?.label || sub.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </AccountLayout>
  );
}
