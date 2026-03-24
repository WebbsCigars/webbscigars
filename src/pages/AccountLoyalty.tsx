import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import AccountLayout from '@/components/AccountLayout';
import {
  Crown, Shield, Award, Star, Gift, Sparkles,
  TrendingUp, History, Mail, ShoppingBag, Loader2, ArrowRight, Zap,
  Camera, MessageSquare, Trophy, Target, ChevronDown, ChevronUp,
  PenLine, Medal, Flame
} from 'lucide-react';


interface LoyaltyData {
  balance: number;
  total_earned: number;
  total_redeemed: number;
  total_orders: number;
  tier: string;
  nextTier: string | null;
  pointsToNextTier: number;
  member_since: string | null;
}

interface PointsHistoryItem {
  id: string;
  points: number;
  type: string;
  description: string;
  created_at: string;
}

interface ReviewPointsData {
  reviews: Array<{
    id: string;
    product_id: string;
    product_name: string;
    product_handle: string;
    product_image: string | null;
    rating: number;
    title: string;
    has_photos: boolean;
    photo_count: number;
    loyalty_points_awarded: number;
    created_at: string;
  }>;
  unreviewedProducts: Array<{
    product_id: string;
    product_name: string;
    product_handle: string;
    product_image: string | null;
  }>;
  stats: {
    totalReviewPoints: number;
    totalReviews: number;
    photoReviews: number;
    textOnlyReviews: number;
    basePointsEarned: number;
    photoBonusEarned: number;
  };
  leaderboard: {
    rank: number;
    totalReviewers: number;
    percentile: number;
  };
  topContributor: {
    isTopContributor: boolean;
    needsMoreReviews: boolean;
    reviewCount: number;
    minReviewsRequired: number;
    currentPoints: number;
    thresholdPoints: number;
    pointsNeeded: number;
    progressPercent: number;
  };
}

const TIERS = [
  {
    name: 'Bronze', min: 0, max: 499, color: '#CD7F32',
    icon: <Shield size={24} />,
    benefits: ['1 point per $1 spent', '100 bonus points on first purchase', 'Redeem 100 pts = $1 off'],
  },
  {
    name: 'Silver', min: 500, max: 999, color: '#C0C0C0',
    icon: <Award size={24} />,
    benefits: ['All Bronze benefits', '10% member discount', 'Priority shipping', 'Birthday double points'],
  },
  {
    name: 'Gold', min: 1000, max: Infinity, color: '#C9A961',
    icon: <Crown size={24} />,
    benefits: ['All Silver benefits', '15% member discount', 'Limited edition access', 'VIP lounge access', 'Annual cigar sampler'],
  },
];

function StarRatingDisplay({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(s => (
        <Star
          key={s}
          size={12}
          className={s <= rating ? 'text-[#C9A961] fill-[#C9A961]' : 'text-[#3E2723]'}
        />
      ))}
    </div>
  );
}

export default function AccountLoyalty() {
  const { customer } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<LoyaltyData | null>(null);
  const [history, setHistory] = useState<PointsHistoryItem[]>([]);
  const [reviewData, setReviewData] = useState<ReviewPointsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewLoading, setReviewLoading] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [showReviewSection, setShowReviewSection] = useState(true);
  const [showUnreviewed, setShowUnreviewed] = useState(false);

  useEffect(() => {
    if (!customer) return;
    fetchLoyalty();
    fetchReviewPoints();
  }, [customer]);

  const fetchLoyalty = async () => {
    if (!customer) return;
    setLoading(true);

    const { data: balanceData } = await supabase.functions.invoke('award-loyalty-points', {
      body: { action: 'get-balance', email: customer.email }
    });

    if (balanceData?.success) {
      setData({
        balance: balanceData.balance || 0,
        total_earned: balanceData.total_earned || 0,
        total_redeemed: balanceData.total_redeemed || 0,
        total_orders: balanceData.total_orders || 0,
        tier: balanceData.tier || 'Bronze',
        nextTier: balanceData.nextTier || null,
        pointsToNextTier: balanceData.pointsToNextTier || 0,
        member_since: balanceData.member_since || null,
      });
    }

    const { data: histData } = await supabase.functions.invoke('award-loyalty-points', {
      body: { action: 'get-history', email: customer.email }
    });
    if (histData?.success) {
      setHistory(histData.history || []);
    }

    setLoading(false);
  };

  const fetchReviewPoints = async () => {
    if (!customer) return;
    setReviewLoading(true);

    const { data: rpData } = await supabase.functions.invoke('award-loyalty-points', {
      body: { action: 'get-review-points-history', email: customer.email }
    });

    if (rpData?.success) {
      setReviewData(rpData);
    }
    setReviewLoading(false);
  };

  if (!customer) {
    navigate('/login?redirect=/account/loyalty');
    return null;
  }

  const currentTier = TIERS.find(t => t.name === (data?.tier || 'Bronze')) || TIERS[0];
  const nextTier = TIERS.find(t => t.name === data?.nextTier);

  const progressPercent = data
    ? currentTier.name === 'Gold'
      ? 100
      : currentTier.name === 'Silver'
        ? Math.min(100, ((data.total_earned - 500) / 500) * 100)
        : Math.min(100, (data.total_earned / 500) * 100)
    : 0;

  return (
    <AccountLayout title="Rewards & Loyalty" subtitle="Track your points, tier progress, and exclusive benefits">
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={28} className="animate-spin text-[#C9A961]" />
        </div>
      ) : !data ? (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-12 text-center">
          <Crown size={40} className="text-[#3E2723] mx-auto mb-4" />
          <h3 className="text-white font-serif text-lg mb-2">Start Earning Rewards</h3>
          <p className="text-[#5A4A3A] font-serif text-sm mb-6">Make your first purchase to start earning points!</p>
          <Link to="/shop" className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg">
            Shop Now <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Balance Card */}
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
            <div className="p-6 lg:p-8 bg-gradient-to-br from-[#1A1A1A] to-[#0D0D0D]">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: `${currentTier.color}15`, border: `2px solid ${currentTier.color}40` }}>
                    <span style={{ color: currentTier.color }}>{currentTier.icon}</span>
                  </div>
                  <div>
                    <p className="font-serif text-2xl text-white">
                      <span style={{ color: currentTier.color }}>{currentTier.name}</span> Member
                    </p>
                    {data.member_since && (
                      <p className="text-[#5A4A3A] font-serif text-xs mt-1">
                        Since {new Date(data.member_since).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-left lg:text-right">
                  <p className="text-[#8B7355] font-serif text-xs tracking-wider uppercase">Available Points</p>
                  <p className="font-serif text-4xl font-bold" style={{ color: currentTier.color }}>
                    {data.balance.toLocaleString()}
                  </p>
                  <p className="text-[#5A4A3A] font-serif text-xs">= ${(data.balance / 100).toFixed(2)} in rewards</p>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#3E2723]/20">
              {[
                { label: 'Total Earned', value: data.total_earned.toLocaleString(), suffix: ' pts', color: '#C9A961' },
                { label: 'Redeemed', value: data.total_redeemed.toLocaleString(), suffix: ' pts', color: '#D4C5A9' },
                { label: 'Orders', value: String(data.total_orders), suffix: '', color: '#D4C5A9' },
                { label: 'Reward Value', value: `$${(data.balance / 100).toFixed(2)}`, suffix: '', color: '#4ade80' },
              ].map((stat, i) => (
                <div key={i} className="bg-[#1A1A1A] p-4 text-center">
                  <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase">{stat.label}</p>
                  <p className="font-serif text-lg font-bold mt-1" style={{ color: stat.color }}>{stat.value}{stat.suffix}</p>
                </div>
              ))}
            </div>

            {/* Tier Progress */}
            {data.nextTier && (
              <div className="p-6 border-t border-[#3E2723]/30">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[#8B7355] font-serif text-sm">Progress to {data.nextTier}</span>
                  <span className="text-[#C9A961] font-serif text-sm font-bold">
                    {data.pointsToNextTier > 0 ? `${data.pointsToNextTier} pts to go` : 'Achieved!'}
                  </span>
                </div>
                <div className="w-full h-3 bg-[#3E2723]/30 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-1000 ease-out"
                    style={{
                      width: `${Math.max(5, progressPercent)}%`,
                      background: `linear-gradient(90deg, ${currentTier.color}, #C9A961)`
                    }}
                  />
                </div>
                <div className="flex justify-between mt-2">
                  <span className="text-[#5A4A3A] font-serif text-xs">{currentTier.name}</span>
                  <span className="text-[#5A4A3A] font-serif text-xs">{data.nextTier}</span>
                </div>
              </div>
            )}
          </div>

          {/* Tier Benefits */}
          <div className="grid lg:grid-cols-3 gap-4">
            {TIERS.map(tier => {
              const isCurrent = tier.name === data.tier;
              return (
                <div
                  key={tier.name}
                  className={`bg-[#1A1A1A] rounded-xl p-5 transition-all ${
                    isCurrent ? 'border-2' : 'border border-[#3E2723]/50'
                  }`}
                  style={isCurrent ? { borderColor: `${tier.color}40` } : {}}
                >
                  {isCurrent && (
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-serif font-bold tracking-wider uppercase mb-3"
                      style={{ backgroundColor: `${tier.color}15`, color: tier.color }}>
                      Your Tier
                    </span>
                  )}
                  <div className="flex items-center gap-3 mb-4">
                    <span style={{ color: tier.color }}>{tier.icon}</span>
                    <div>
                      <h3 className="text-white font-serif text-lg">{tier.name}</h3>
                      <p className="font-serif text-xs" style={{ color: tier.color }}>
                        {tier.max === Infinity ? `${tier.min.toLocaleString()}+ pts` : `${tier.min} – ${tier.max} pts`}
                      </p>
                    </div>
                  </div>
                  <ul className="space-y-2">
                    {tier.benefits.map((b, j) => (
                      <li key={j} className="flex items-start gap-2 text-[#D4C5A9] font-serif text-xs">
                        <Star size={10} className="mt-0.5 flex-shrink-0" style={{ color: tier.color }} />
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          {/* ====== REVIEW POINTS SECTION ====== */}
          <div className="bg-[#1A1A1A] border border-amber-500/20 rounded-xl overflow-hidden">
            {/* Section Header */}
            <button
              onClick={() => setShowReviewSection(!showReviewSection)}
              className="w-full flex items-center justify-between p-5 hover:bg-[#3E2723]/10 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                  <PenLine size={18} className="text-amber-400" />
                </div>
                <div className="text-left">
                  <span className="text-amber-400 font-serif text-sm tracking-wider uppercase font-bold block">
                    Review Points
                  </span>
                  <span className="text-[#5A4A3A] font-serif text-xs">
                    Earn bonus points by reviewing your purchases
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {reviewData && (
                  <span className="text-amber-400 font-serif text-lg font-bold">
                    {reviewData.stats.totalReviewPoints.toLocaleString()} pts
                  </span>
                )}
                {showReviewSection ? <ChevronUp size={16} className="text-[#5A4A3A]" /> : <ChevronDown size={16} className="text-[#5A4A3A]" />}
              </div>
            </button>

            {showReviewSection && (
              <div className="border-t border-amber-500/10">
                {reviewLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 size={24} className="animate-spin text-amber-400" />
                  </div>
                ) : !reviewData ? (
                  <div className="p-8 text-center">
                    <PenLine size={32} className="text-[#3E2723] mx-auto mb-3" />
                    <p className="text-[#5A4A3A] font-serif text-sm">Unable to load review data.</p>
                  </div>
                ) : (
                  <div className="p-5 space-y-5">
                    {/* Points Earning Guide */}
                    <div className="bg-gradient-to-r from-amber-500/5 to-orange-500/5 border border-amber-500/15 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <Sparkles size={14} className="text-amber-400" />
                        <span className="text-amber-400 font-serif text-xs tracking-wider uppercase font-bold">How to Earn Review Points</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex items-center gap-3 bg-[#0D0D0D]/50 rounded-lg p-3">
                          <div className="w-9 h-9 rounded-full bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                            <MessageSquare size={16} className="text-blue-400" />
                          </div>
                          <div>
                            <p className="text-white font-serif text-sm font-bold">50 pts</p>
                            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase">Text Review</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 bg-[#0D0D0D]/50 rounded-lg p-3">
                          <div className="w-9 h-9 rounded-full bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                            <Camera size={16} className="text-amber-400" />
                          </div>
                          <div>
                            <p className="text-white font-serif text-sm font-bold">100 pts</p>
                            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase">Photo Review</p>
                          </div>
                        </div>
                      </div>
                      <p className="text-[#8B7355] font-serif text-xs mt-3 leading-relaxed">
                        Every review earns 50 base points. Attach photos for a 50-point bonus — double your reward!
                      </p>
                    </div>

                    {/* Stats Row */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="bg-[#0D0D0D] rounded-lg p-3.5 border border-[#3E2723]/20 text-center">
                        <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase">Total Review Pts</p>
                        <p className="text-amber-400 font-serif text-xl font-bold mt-1">
                          {reviewData.stats.totalReviewPoints.toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-[#0D0D0D] rounded-lg p-3.5 border border-[#3E2723]/20 text-center">
                        <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase">Reviews Written</p>
                        <p className="text-[#D4C5A9] font-serif text-xl font-bold mt-1">
                          {reviewData.stats.totalReviews}
                        </p>
                      </div>
                      <div className="bg-[#0D0D0D] rounded-lg p-3.5 border border-[#3E2723]/20 text-center">
                        <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase">Photo Reviews</p>
                        <p className="text-blue-400 font-serif text-xl font-bold mt-1">
                          {reviewData.stats.photoReviews}
                        </p>
                      </div>
                      <div className="bg-[#0D0D0D] rounded-lg p-3.5 border border-[#3E2723]/20 text-center">
                        <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase">Photo Bonus</p>
                        <p className="text-emerald-400 font-serif text-xl font-bold mt-1">
                          +{reviewData.stats.photoBonusEarned}
                        </p>
                      </div>
                    </div>

                    {/* Leaderboard Rank & Top Contributor Progress */}
                    <div className="grid lg:grid-cols-2 gap-4">
                      {/* Leaderboard Rank Card */}
                      <div className="bg-[#0D0D0D] rounded-xl p-5 border border-[#3E2723]/20">
                        <div className="flex items-center gap-2 mb-4">
                          <Trophy size={16} className="text-[#C9A961]" />
                          <span className="text-[#C9A961] font-serif text-xs tracking-wider uppercase font-bold">Leaderboard Rank</span>
                        </div>
                        {reviewData.leaderboard.rank > 0 ? (
                          <div className="flex items-center gap-4">
                            <div className="relative">
                              <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
                                reviewData.leaderboard.rank === 1 ? 'bg-gradient-to-br from-[#C9A961] to-[#A8893D]' :
                                reviewData.leaderboard.rank === 2 ? 'bg-gradient-to-br from-[#C0C0C0] to-[#8A8A8A]' :
                                reviewData.leaderboard.rank === 3 ? 'bg-gradient-to-br from-[#CD7F32] to-[#A0622A]' :
                                'bg-gradient-to-br from-[#3E2723] to-[#2A1A17]'
                              }`}>
                                <span className={`font-serif text-2xl font-bold ${
                                  reviewData.leaderboard.rank <= 3 ? 'text-[#0D0D0D]' : 'text-[#C9A961]'
                                }`}>
                                  #{reviewData.leaderboard.rank}
                                </span>
                              </div>
                              {reviewData.leaderboard.rank <= 3 && (
                                <div className="absolute -top-1 -right-1">
                                  {reviewData.leaderboard.rank === 1 ? (
                                    <Crown size={16} className="text-[#C9A961]" />
                                  ) : (
                                    <Medal size={16} className={reviewData.leaderboard.rank === 2 ? 'text-[#C0C0C0]' : 'text-[#CD7F32]'} />
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="flex-1">
                              <p className="text-white font-serif text-lg">
                                Rank <span className="text-[#C9A961] font-bold">#{reviewData.leaderboard.rank}</span>
                                <span className="text-[#5A4A3A] text-sm"> of {reviewData.leaderboard.totalReviewers}</span>
                              </p>
                              {reviewData.leaderboard.percentile > 0 && (
                                <p className="text-emerald-400 font-serif text-xs mt-1 flex items-center gap-1">
                                  <Flame size={12} />
                                  Top {100 - reviewData.leaderboard.percentile}% of reviewers
                                </p>
                              )}
                              <p className="text-[#5A4A3A] font-serif text-xs mt-1">
                                {reviewData.stats.totalReviewPoints} review points earned
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center py-2">
                            <div className="w-16 h-16 rounded-full bg-[#3E2723]/30 flex items-center justify-center mx-auto mb-3">
                              <Trophy size={24} className="text-[#5A4A3A]" />
                            </div>
                            <p className="text-[#8B7355] font-serif text-sm">Write your first review to join the leaderboard!</p>
                          </div>
                        )}
                      </div>

                      {/* Top Contributor Progress Card */}
                      <div className="bg-[#0D0D0D] rounded-xl p-5 border border-[#3E2723]/20">
                        <div className="flex items-center gap-2 mb-4">
                          <Target size={16} className="text-amber-400" />
                          <span className="text-amber-400 font-serif text-xs tracking-wider uppercase font-bold">Top Contributor Status</span>
                        </div>

                        {reviewData.topContributor.isTopContributor ? (
                          <div>
                            <div className="flex items-center gap-3 mb-3">
                              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-500/20 to-orange-500/20 border-2 border-amber-500/40 flex items-center justify-center">
                                <Trophy size={24} className="text-amber-400" />
                              </div>
                              <div>
                                <p className="text-amber-400 font-serif text-lg font-bold flex items-center gap-2">
                                  Top Contributor
                                  <Sparkles size={14} className="text-amber-300" />
                                </p>
                                <p className="text-[#8B7355] font-serif text-xs">
                                  You're recognized as a top community reviewer!
                                </p>
                              </div>
                            </div>
                            <div className="bg-amber-500/5 border border-amber-500/10 rounded-lg p-3">
                              <p className="text-[#D4C5A9] font-serif text-xs leading-relaxed">
                                Your reviews display a special <span className="text-amber-400 font-bold">Top Contributor</span> badge,
                                helping other customers make informed decisions. Keep reviewing to maintain your status!
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div>
                            {/* Requirements Checklist */}
                            <div className="space-y-2.5 mb-4">
                              <div className="flex items-center gap-3">
                                <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                                  !reviewData.topContributor.needsMoreReviews
                                    ? 'bg-emerald-500/20 border border-emerald-500/40'
                                    : 'bg-[#3E2723]/30 border border-[#3E2723]/50'
                                }`}>
                                  {!reviewData.topContributor.needsMoreReviews ? (
                                    <svg className="w-3 h-3 text-emerald-400" viewBox="0 0 12 12" fill="none"><path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                  ) : (
                                    <span className="text-[#5A4A3A] text-[10px] font-bold">1</span>
                                  )}
                                </div>
                                <div className="flex-1">
                                  <p className={`font-serif text-sm ${!reviewData.topContributor.needsMoreReviews ? 'text-emerald-400' : 'text-[#D4C5A9]'}`}>
                                    Write at least {reviewData.topContributor.minReviewsRequired} reviews
                                  </p>
                                  <p className="text-[#5A4A3A] font-serif text-xs">
                                    {reviewData.topContributor.reviewCount} / {reviewData.topContributor.minReviewsRequired} reviews written
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                                  reviewData.topContributor.pointsNeeded <= 0 && !reviewData.topContributor.needsMoreReviews
                                    ? 'bg-emerald-500/20 border border-emerald-500/40'
                                    : 'bg-[#3E2723]/30 border border-[#3E2723]/50'
                                }`}>
                                  {reviewData.topContributor.pointsNeeded <= 0 && !reviewData.topContributor.needsMoreReviews ? (
                                    <svg className="w-3 h-3 text-emerald-400" viewBox="0 0 12 12" fill="none"><path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                  ) : (
                                    <span className="text-[#5A4A3A] text-[10px] font-bold">2</span>
                                  )}
                                </div>
                                <div className="flex-1">
                                  <p className={`font-serif text-sm ${
                                    reviewData.topContributor.pointsNeeded <= 0 && !reviewData.topContributor.needsMoreReviews ? 'text-emerald-400' : 'text-[#D4C5A9]'
                                  }`}>
                                    Reach top reviewer threshold
                                  </p>
                                  <p className="text-[#5A4A3A] font-serif text-xs">
                                    {reviewData.topContributor.currentPoints} / {Math.max(reviewData.topContributor.thresholdPoints, reviewData.topContributor.currentPoints + reviewData.topContributor.pointsNeeded)} review points
                                    {reviewData.topContributor.pointsNeeded > 0 && (
                                      <span className="text-amber-400"> ({reviewData.topContributor.pointsNeeded} more needed)</span>
                                    )}
                                  </p>
                                </div>
                              </div>
                            </div>

                            {/* Progress Bar */}
                            <div>
                              <div className="flex items-center justify-between mb-1.5">
                                <span className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase">Progress</span>
                                <span className="text-amber-400 font-serif text-xs font-bold">
                                  {reviewData.topContributor.progressPercent}%
                                </span>
                              </div>
                              <div className="w-full h-2.5 bg-[#3E2723]/30 rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-1000 ease-out"
                                  style={{
                                    width: `${Math.max(3, reviewData.topContributor.progressPercent)}%`,
                                    background: 'linear-gradient(90deg, #f59e0b, #f97316)'
                                  }}
                                />
                              </div>
                            </div>

                            {/* Tip */}
                            <div className="mt-3 bg-amber-500/5 border border-amber-500/10 rounded-lg p-2.5">
                              <p className="text-[#8B7355] font-serif text-xs leading-relaxed flex items-start gap-2">
                                <Zap size={12} className="text-amber-400 flex-shrink-0 mt-0.5" />
                                <span>
                                  <span className="text-amber-400 font-bold">Tip:</span> Photo reviews earn 100 pts each — the fastest way to reach Top Contributor status!
                                </span>
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Review History List */}
                    {reviewData.reviews.length > 0 ? (
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <History size={14} className="text-[#8B7355]" />
                          <span className="text-[#8B7355] font-serif text-xs tracking-wider uppercase font-bold">Your Review Points History</span>
                        </div>
                        <div className="space-y-2">
                          {reviewData.reviews.map((review) => {
                            const basePoints = 50;
                            const photoBonus = review.has_photos ? 50 : 0;
                            const totalPts = review.loyalty_points_awarded || (basePoints + photoBonus);

                            return (
                              <div key={review.id} className="bg-[#0D0D0D] rounded-lg border border-[#3E2723]/20 overflow-hidden">
                                <div className="flex items-center gap-4 p-4">
                                  {/* Product Image */}
                                  <Link
                                    to={review.product_handle ? `/product/${review.product_handle}` : '#'}
                                    className="flex-shrink-0"
                                  >
                                    {review.product_image ? (
                                      <img
                                        src={review.product_image}
                                        alt={review.product_name}
                                        className="w-14 h-14 rounded-lg object-cover border border-[#3E2723]/30 hover:border-[#C9A961]/40 transition-colors"
                                      />
                                    ) : (
                                      <div className="w-14 h-14 rounded-lg bg-[#3E2723]/20 flex items-center justify-center border border-[#3E2723]/30">
                                        <ShoppingBag size={18} className="text-[#5A4A3A]" />
                                      </div>
                                    )}
                                  </Link>

                                  {/* Review Info */}
                                  <div className="flex-1 min-w-0">
                                    <Link
                                      to={review.product_handle ? `/product/${review.product_handle}` : '#'}
                                      className="text-[#D4C5A9] font-serif text-sm font-bold hover:text-[#C9A961] transition-colors truncate block"
                                    >
                                      {review.product_name}
                                    </Link>
                                    <div className="flex items-center gap-2 mt-1">
                                      <StarRatingDisplay rating={review.rating} />
                                      {review.title && (
                                        <span className="text-[#5A4A3A] font-serif text-xs truncate">
                                          "{review.title}"
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-3 mt-1.5">
                                      <span className="text-[#5A4A3A] font-serif text-[10px]">
                                        {new Date(review.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                      </span>
                                      {review.has_photos && (
                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 text-[10px] font-serif font-bold">
                                          <Camera size={10} /> {review.photo_count} photo{review.photo_count !== 1 ? 's' : ''}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {/* Points Breakdown */}
                                  <div className="text-right flex-shrink-0">
                                    <p className="text-emerald-400 font-serif text-lg font-bold">
                                      +{totalPts}
                                    </p>
                                    <div className="space-y-0.5">
                                      <p className="text-[#5A4A3A] font-serif text-[10px] flex items-center justify-end gap-1">
                                        <MessageSquare size={9} /> {basePoints} base
                                      </p>
                                      {review.has_photos && (
                                        <p className="text-amber-400 font-serif text-[10px] flex items-center justify-end gap-1">
                                          <Camera size={9} /> +{photoBonus} photo
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Points Summary Bar */}
                        <div className="mt-3 bg-[#0D0D0D] rounded-lg border border-[#3E2723]/20 p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-6">
                              <div>
                                <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase">Base Points</p>
                                <p className="text-[#D4C5A9] font-serif text-sm font-bold">{reviewData.stats.basePointsEarned}</p>
                              </div>
                              <div className="text-[#3E2723]">+</div>
                              <div>
                                <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase">Photo Bonus</p>
                                <p className="text-amber-400 font-serif text-sm font-bold">{reviewData.stats.photoBonusEarned}</p>
                              </div>
                              <div className="text-[#3E2723]">=</div>
                              <div>
                                <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase">Total Review Pts</p>
                                <p className="text-emerald-400 font-serif text-sm font-bold">{reviewData.stats.totalReviewPoints}</p>
                              </div>
                            </div>
                            <div className="hidden sm:block">
                              <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase">Reward Value</p>
                              <p className="text-[#C9A961] font-serif text-sm font-bold">
                                ${(reviewData.stats.totalReviewPoints / 100).toFixed(2)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-[#0D0D0D] rounded-xl p-8 text-center border border-[#3E2723]/20">
                        <div className="w-16 h-16 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto mb-4">
                          <PenLine size={28} className="text-amber-400/50" />
                        </div>
                        <h4 className="text-white font-serif text-lg mb-2">No Reviews Yet</h4>
                        <p className="text-[#5A4A3A] font-serif text-sm mb-1">
                          Start reviewing your purchases to earn loyalty points!
                        </p>
                        <p className="text-[#8B7355] font-serif text-xs">
                          Earn <span className="text-blue-400 font-bold">50 pts</span> per text review or <span className="text-amber-400 font-bold">100 pts</span> per photo review.
                        </p>
                      </div>
                    )}

                    {/* Unreviewed Products CTA */}
                    {reviewData.unreviewedProducts.length > 0 && (
                      <div className="bg-gradient-to-r from-amber-500/5 to-orange-500/5 border border-amber-500/15 rounded-xl overflow-hidden">
                        <button
                          onClick={() => setShowUnreviewed(!showUnreviewed)}
                          className="w-full flex items-center justify-between p-4 hover:bg-amber-500/5 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-amber-500/15 flex items-center justify-center">
                              <Gift size={16} className="text-amber-400" />
                            </div>
                            <div className="text-left">
                              <p className="text-amber-400 font-serif text-sm font-bold">
                                {reviewData.unreviewedProducts.length} Product{reviewData.unreviewedProducts.length !== 1 ? 's' : ''} Waiting for Your Review
                              </p>
                              <p className="text-[#8B7355] font-serif text-xs">
                                Earn up to <span className="text-amber-400 font-bold">{reviewData.unreviewedProducts.length * 100} pts</span> with photo reviews!
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-amber-500/15 text-amber-400 font-serif text-xs font-bold">
                              Review & Earn
                            </span>
                            {showUnreviewed ? <ChevronUp size={16} className="text-amber-400" /> : <ChevronDown size={16} className="text-amber-400" />}
                          </div>
                        </button>

                        {showUnreviewed && (
                          <div className="border-t border-amber-500/10 p-4">
                            <div className="grid gap-2">
                              {reviewData.unreviewedProducts.map((product) => (
                                <Link
                                  key={product.product_id}
                                  to={product.product_handle ? `/product/${product.product_handle}` : '#'}
                                  className="flex items-center gap-4 bg-[#0D0D0D] rounded-lg p-3 border border-[#3E2723]/20 hover:border-amber-500/30 transition-all group"
                                >
                                  {product.product_image ? (
                                    <img
                                      src={product.product_image}
                                      alt={product.product_name}
                                      className="w-12 h-12 rounded-lg object-cover border border-[#3E2723]/30 group-hover:border-amber-500/30 transition-colors"
                                    />
                                  ) : (
                                    <div className="w-12 h-12 rounded-lg bg-[#3E2723]/20 flex items-center justify-center border border-[#3E2723]/30">
                                      <ShoppingBag size={16} className="text-[#5A4A3A]" />
                                    </div>
                                  )}
                                  <div className="flex-1 min-w-0">
                                    <p className="text-[#D4C5A9] font-serif text-sm font-bold group-hover:text-[#C9A961] transition-colors truncate">
                                      {product.product_name}
                                    </p>
                                    <p className="text-[#5A4A3A] font-serif text-xs">
                                      Earn up to <span className="text-amber-400 font-bold">100 pts</span> with photos
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2 flex-shrink-0">
                                    <span className="px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-400 font-serif text-xs font-bold group-hover:bg-amber-500/20 transition-colors flex items-center gap-1.5">
                                      <PenLine size={12} /> Review
                                    </span>
                                    <ArrowRight size={14} className="text-[#5A4A3A] group-hover:text-amber-400 transition-colors" />
                                  </div>
                                </Link>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* No Unreviewed Products but has reviews - encouragement */}
                    {reviewData.unreviewedProducts.length === 0 && reviewData.reviews.length > 0 && (
                      <div className="bg-gradient-to-r from-emerald-500/5 to-teal-500/5 border border-emerald-500/15 rounded-xl p-4 flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-emerald-500/15 flex items-center justify-center flex-shrink-0">
                          <svg className="w-5 h-5 text-emerald-400" viewBox="0 0 20 20" fill="none">
                            <path d="M4 10l4 4 8-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </div>
                        <div>
                          <p className="text-emerald-400 font-serif text-sm font-bold">All Caught Up!</p>
                          <p className="text-[#8B7355] font-serif text-xs">
                            You've reviewed all your purchased products. Make a new purchase to earn more review points!
                          </p>
                        </div>
                        <Link
                          to="/shop"
                          className="ml-auto flex-shrink-0 px-4 py-2 rounded-lg bg-emerald-500/10 text-emerald-400 font-serif text-xs font-bold hover:bg-emerald-500/20 transition-colors flex items-center gap-1.5"
                        >
                          <ShoppingBag size={12} /> Shop
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Points History */}
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="w-full flex items-center justify-between p-5 hover:bg-[#3E2723]/10 transition-colors"
            >
              <span className="text-[#C9A961] font-serif text-sm tracking-wider uppercase flex items-center gap-2">
                <History size={16} /> Points History
              </span>
              <span className="text-[#5A4A3A] font-serif text-xs">{showHistory ? 'Hide' : 'Show'}</span>
            </button>

            {showHistory && (
              <div className="border-t border-[#3E2723]/30">
                {history.length === 0 ? (
                  <div className="text-center py-8">
                    <History size={24} className="text-[#3E2723] mx-auto mb-2" />
                    <p className="text-[#5A4A3A] font-serif text-sm">No activity yet.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#3E2723]/20">
                    {history.map(item => (
                      <div key={item.id} className="flex items-center justify-between px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            item.type === 'redeemed' ? 'bg-red-500/10' :
                            item.type === 'bonus' ? 'bg-[#C9A961]/10' :
                            item.type === 'newsletter' ? 'bg-blue-500/10' :
                            item.type === 'review' ? 'bg-amber-500/10' :
                            'bg-emerald-500/10'
                          }`}>
                            {item.type === 'redeemed' ? <Gift size={14} className="text-red-400" /> :
                             item.type === 'bonus' ? <Sparkles size={14} className="text-[#C9A961]" /> :
                             item.type === 'newsletter' ? <Mail size={14} className="text-blue-400" /> :
                             item.type === 'review' ? <PenLine size={14} className="text-amber-400" /> :
                             <TrendingUp size={14} className="text-emerald-400" />}
                          </div>
                          <div>
                            <p className="text-[#D4C5A9] font-serif text-sm">{item.description}</p>
                            <p className="text-[#5A4A3A] font-serif text-xs">
                              {new Date(item.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </p>
                          </div>
                        </div>
                        <span className={`font-serif font-bold text-sm ${item.points > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {item.points > 0 ? '+' : ''}{item.points}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* CTA */}
          <div className="bg-gradient-to-r from-[#C9A961]/10 to-[#A8893D]/5 border border-[#C9A961]/20 rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-white font-serif text-lg">Earn More Points</h3>
              <p className="text-[#8B7355] font-serif text-sm">Every $1 spent earns you 1 point. Write reviews for bonus points!</p>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all"
            >
              <ShoppingBag size={14} /> Shop Now
            </Link>
          </div>
        </div>
      )}
    </AccountLayout>
  );
}
