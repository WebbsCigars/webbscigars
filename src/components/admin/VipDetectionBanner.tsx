import React, { useState } from 'react';
import {
  Crown, Sparkles, ChevronDown, ChevronUp, X,
  Loader2, CheckCircle, UserPlus, Users, DollarSign,
  ShoppingBag, TrendingUp, ArrowRight
} from 'lucide-react';

export interface VipCandidate {
  customerId: string;
  name: string;
  email: string;
  totalSpent: number;
  totalOrders: number;
  avgOrderValue: number;
  matchedRules: string[];
}

interface VipDetectionBannerProps {
  candidates: VipCandidate[];
  onPromoteAll: () => Promise<void>;
  onPromoteOne: (customerId: string) => Promise<void>;
  onDismiss: () => void;
  formatCurrency: (cents: number) => string;
}

export default function VipDetectionBanner({
  candidates,
  onPromoteAll,
  onPromoteOne,
  onDismiss,
  formatCurrency,
}: VipDetectionBannerProps) {
  const [expanded, setExpanded] = useState(false);
  const [promoting, setPromoting] = useState(false);
  const [promotingId, setPromotingId] = useState<string | null>(null);
  const [promoted, setPromoted] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  if (candidates.length === 0 || promoted) return null;

  const handlePromoteAll = async () => {
    setPromoting(true);
    try {
      await onPromoteAll();
      setPromoted(true);
      setTimeout(() => onDismiss(), 3000);
    } finally {
      setPromoting(false);
      setShowConfirm(false);
    }
  };

  const handlePromoteOne = async (id: string) => {
    setPromotingId(id);
    try {
      await onPromoteOne(id);
    } finally {
      setPromotingId(null);
    }
  };

  const getRuleIcon = (rule: string) => {
    if (rule.includes('spent')) return <DollarSign size={10} />;
    if (rule.includes('order count')) return <ShoppingBag size={10} />;
    if (rule.includes('avg')) return <TrendingUp size={10} />;
    return <Crown size={10} />;
  };

  return (
    <div className="mb-6 animate-in slide-in-from-top-4 duration-300">
      {/* Main Banner */}
      <div className="bg-gradient-to-r from-amber-900/20 via-yellow-900/15 to-amber-900/20 border border-amber-500/30 rounded-xl overflow-hidden">
        {/* Top bar with sparkle animation */}
        <div className="h-1 bg-gradient-to-r from-transparent via-amber-400/60 to-transparent" />

        <div className="px-5 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              {/* Animated icon */}
              <div className="w-11 h-11 rounded-lg bg-gradient-to-br from-amber-500/30 to-yellow-500/30 border border-amber-500/40 flex items-center justify-center flex-shrink-0 relative">
                <Crown size={20} className="text-amber-400" />
                <Sparkles size={10} className="text-yellow-300 absolute -top-1 -right-1 animate-pulse" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-amber-300 font-serif text-sm font-bold tracking-wide">
                    New VIP Candidates Detected
                  </h3>
                  <span className="bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full font-serif text-[10px] font-bold tracking-wider">
                    {candidates.length} {candidates.length === 1 ? 'CUSTOMER' : 'CUSTOMERS'}
                  </span>
                </div>
                <p className="text-amber-200/50 font-serif text-xs mt-1">
                  {candidates.length === 1
                    ? `${candidates[0].name || candidates[0].email} meets your VIP criteria and hasn't been promoted yet.`
                    : `${candidates.length} customers meet your VIP criteria and haven't been promoted yet.`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              {/* Promote All Button */}
              {!showConfirm ? (
                <button
                  onClick={() => setShowConfirm(true)}
                  className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-500 text-[#1A1A1A] font-serif text-[10px] tracking-[0.15em] uppercase font-bold hover:from-amber-400 hover:to-yellow-400 transition-all flex items-center gap-2 shadow-lg shadow-amber-500/20"
                >
                  <UserPlus size={14} />
                  Promote All
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowConfirm(false)}
                    className="px-3 py-2 rounded-lg border border-[#3E2723] text-[#8B7355] font-serif text-[10px] tracking-wider uppercase hover:border-[#5A4A3A] transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handlePromoteAll}
                    disabled={promoting}
                    className="px-4 py-2 rounded-lg bg-amber-500 text-[#1A1A1A] font-serif text-[10px] tracking-wider uppercase font-bold hover:bg-amber-400 transition-all disabled:opacity-50 flex items-center gap-2"
                  >
                    {promoting ? (
                      <><Loader2 size={12} className="animate-spin" /> Promoting...</>
                    ) : (
                      <><CheckCircle size={12} /> Confirm</>
                    )}
                  </button>
                </div>
              )}

              {/* Dismiss */}
              <button
                onClick={onDismiss}
                className="p-2 rounded-lg text-amber-500/40 hover:text-amber-400 hover:bg-amber-500/10 transition-all"
                title="Dismiss"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Expand/Collapse toggle */}
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1.5 mt-3 text-amber-400/60 hover:text-amber-400 font-serif text-[10px] tracking-[0.15em] uppercase transition-colors"
          >
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            {expanded ? 'Hide Details' : 'View Candidates'}
          </button>
        </div>

        {/* Expanded Candidate List */}
        {expanded && (
          <div className="border-t border-amber-500/15 bg-[#0D0D0D]/40">
            <div className="px-5 py-3">
              {/* Table Header */}
              <div className="hidden sm:grid sm:grid-cols-[2fr_1fr_1fr_1fr_1fr_100px] gap-3 px-3 py-2 text-[#5A4A3A] font-serif text-[9px] tracking-[0.2em] uppercase">
                <span>Customer</span>
                <span className="text-center">Orders</span>
                <span className="text-center">Total Spent</span>
                <span className="text-center">Avg Order</span>
                <span className="text-center">Matched Rules</span>
                <span className="text-center">Action</span>
              </div>

              <div className="divide-y divide-[#3E2723]/15 max-h-[300px] overflow-y-auto">
                {candidates.map(candidate => (
                  <div
                    key={candidate.customerId}
                    className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1fr_1fr_1fr_100px] gap-2 sm:gap-3 px-3 py-3 hover:bg-amber-500/5 transition-colors rounded-lg"
                  >
                    {/* Customer */}
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center flex-shrink-0">
                        <span className="text-amber-400 font-serif text-[10px] font-bold">
                          {(candidate.name || candidate.email).slice(0, 2).toUpperCase()}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[#D4C5A9] font-serif text-xs font-semibold truncate">
                          {candidate.name || candidate.email.split('@')[0]}
                        </p>
                        <p className="text-[#5A4A3A] font-serif text-[10px] truncate">{candidate.email}</p>
                      </div>
                    </div>

                    {/* Orders */}
                    <div className="flex items-center justify-center">
                      <span className="text-[#D4C5A9] font-serif text-xs font-bold">{candidate.totalOrders}</span>
                    </div>

                    {/* Total Spent */}
                    <div className="flex items-center justify-center">
                      <span className="text-[#C9A961] font-serif text-xs font-bold">{formatCurrency(candidate.totalSpent)}</span>
                    </div>

                    {/* Avg Order */}
                    <div className="flex items-center justify-center">
                      <span className="text-[#8B7355] font-serif text-xs">{formatCurrency(candidate.avgOrderValue)}</span>
                    </div>

                    {/* Matched Rules */}
                    <div className="flex items-center justify-center gap-1 flex-wrap">
                      {candidate.matchedRules.map((rule, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded-full text-[8px] font-serif tracking-wider uppercase"
                          title={rule}
                        >
                          {getRuleIcon(rule)}
                        </span>
                      ))}
                    </div>

                    {/* Action */}
                    <div className="flex items-center justify-center">
                      <button
                        onClick={() => handlePromoteOne(candidate.customerId)}
                        disabled={promotingId === candidate.customerId}
                        className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/25 text-amber-400 font-serif text-[9px] tracking-wider uppercase font-bold hover:bg-amber-500/25 transition-all disabled:opacity-50 flex items-center gap-1"
                      >
                        {promotingId === candidate.customerId ? (
                          <Loader2 size={10} className="animate-spin" />
                        ) : (
                          <Crown size={10} />
                        )}
                        VIP
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Success banner after promotion */}
      {promoted && (
        <div className="mt-3 bg-emerald-900/20 border border-emerald-500/30 text-emerald-400 px-5 py-3 rounded-xl font-serif text-sm flex items-center gap-2 animate-in fade-in duration-200">
          <CheckCircle size={16} />
          <span>
            Successfully promoted {candidates.length} {candidates.length === 1 ? 'customer' : 'customers'} to VIP status!
          </span>
        </div>
      )}
    </div>
  );
}
