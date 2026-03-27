import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import {
  Award, Crown, Star, Shield, Gift, Percent, Truck, Clock,
  ChevronRight, ArrowRight, Sparkles, TrendingUp, History,
  ShoppingBag, Mail, Zap, Check, Lock, Gem
} from 'lucide-react';

interface LoyaltyBalance {
  email: string;
  total_earned: number;
  total_redeemed: number;
  balance: number;
  total_orders: number;
  member_since: string | null;
  tier: string;
  nextTier: string | null;
  pointsToNextTier: number;
}

interface PointsHistory {
  id: string;
  points: number;
  type: string;
  description: string;
  created_at: string;
}

const TIERS = [
  {
    name: 'Bronze',
    range: '0 – 499 pts',
    minPoints: 0,
    maxPoints: 499,
    icon: <Shield size={32} />,
    color: '#CD7F32',
    bgGradient: 'from-[#CD7F32]/20 to-[#8B5E3C]/10',
    borderColor: 'border-[#CD7F32]/30',
    benefits: [
      { icon: <Star size={14} />, text: '1 point per $1 spent' },
      { icon: <Gift size={14} />, text: '100 bonus points on first purchase' },
      { icon: <Mail size={14} />, text: '50 points for newsletter signup' },
      { icon: <ShoppingBag size={14} />, text: 'Redeem 100 pts = $1 off' },
    ],
  },
  {
    name: 'Silver',
    range: '500 – 999 pts',
    minPoints: 500,
    maxPoints: 999,
    icon: <Award size={32} />,
    color: '#C0C0C0',
    bgGradient: 'from-[#C0C0C0]/20 to-[#808080]/10',
    borderColor: 'border-[#C0C0C0]/30',
    benefits: [
      { icon: <Star size={14} />, text: 'All Bronze benefits' },
      { icon: <Percent size={14} />, text: 'Exclusive 10% member discount' },
      { icon: <Truck size={14} />, text: 'Priority shipping on orders' },
      { icon: <Gift size={14} />, text: 'Birthday month double points' },
      { icon: <Zap size={14} />, text: 'Early access to new releases' },
    ],
  },
  {
    name: 'Gold',
    range: '1,000+ pts',
    minPoints: 1000,
    maxPoints: Infinity,
    icon: <Crown size={32} />,
    color: '#C9A961',
    bgGradient: 'from-[#C9A961]/20 to-[#A8893D]/10',
    borderColor: 'border-[#C9A961]/30',
    benefits: [
      { icon: <Star size={14} />, text: 'All Silver benefits' },
      { icon: <Percent size={14} />, text: 'Exclusive 15% member discount' },
      { icon: <Gem size={14} />, text: 'Access to limited edition cigars' },
      { icon: <Gift size={14} />, text: 'Annual complimentary cigar sampler' },
      { icon: <Crown size={14} />, text: 'VIP lounge access at events' },
      { icon: <Sparkles size={14} />, text: 'Personalized cigar recommendations' },
    ],
  },
];

const EARN_WAYS = [
  {
    icon: <ShoppingBag size={28} />,
    title: 'Make a Purchase',
    description: 'Earn 1 point for every $1 you spend on Webb\'s Cigars products.',
    points: '1 pt / $1',
    color: '#C9A961',
  },
  {
    icon: <Sparkles size={28} />,
    title: 'First Purchase Bonus',
    description: 'Get 100 bonus points automatically when you make your very first purchase.',
    points: '100 pts',
    color: '#C9A961',
  },
  {
    icon: <Mail size={28} />,
    title: 'Newsletter Signup',
    description: 'Join our Inner Circle newsletter and receive 50 bonus points instantly.',
    points: '50 pts',
    color: '#C9A961',
  },
];

export default function RewardsPage() {
  const [email, setEmail] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [balance, setBalance] = useState<LoyaltyBalance | null>(null);
  const [history, setHistory] = useState<PointsHistory[]>([]);
  const [loading, setLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState('');

  // Check if user has a stored email
  useEffect(() => {
    const stored = localStorage.getItem('webbs_rewards_email');
    if (stored) {
      setLookupEmail(stored);
      fetchBalance(stored);
    }
  }, []);

  const fetchBalance = async (emailToLookup: string) => {
    if (!emailToLookup) return;
    setLoading(true);
    setError('');

    const { data, error: fnError } = await supabase.functions.invoke('award-loyalty-points', {
      body: { action: 'get-balance', email: emailToLookup }
    });

    if (fnError || !data?.success) {
      setError('Unable to fetch points balance. Please try again.');
      setLoading(false);
      return;
    }

    setBalance(data);
    localStorage.setItem('webbs_rewards_email', emailToLookup.toLowerCase().trim());
    setLoading(false);

    // Fetch history
    const { data: histData } = await supabase.functions.invoke('award-loyalty-points', {
      body: { action: 'get-history', email: emailToLookup }
    });
    if (histData?.success) {
      setHistory(histData.history || []);
    }
  };

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setLookupEmail(email.trim());
    fetchBalance(email.trim());
  };

  const currentTier = TIERS.find(t => t.name === (balance?.tier || 'Bronze')) || TIERS[0];
  const progressPercent = balance
    ? currentTier.name === 'Gold'
      ? 100
      : currentTier.name === 'Silver'
        ? Math.min(100, (((balance.total_earned || 0) - 500) / 500) * 100)
        : Math.min(100, (((balance.total_earned || 0)) / 500) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <Header />
      <CartDrawer />

      {/* Hero */}
      <section className="relative pt-28 lg:pt-36 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#1A1A1A] to-[#0D0D0D]" />
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0" style={{
            backgroundImage: 'radial-gradient(circle at 20% 50%, #C9A961 1px, transparent 1px), radial-gradient(circle at 80% 20%, #C9A961 1px, transparent 1px)',
            backgroundSize: '60px 60px'
          }} />
        </div>
        <div className="relative max-w-5xl mx-auto px-6 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 mb-6">
            <Crown size={14} className="text-[#C9A961]" />
            <span className="text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase">Loyalty Program</span>
          </div>
          <h1 className="font-serif text-4xl lg:text-6xl text-white tracking-wide mb-6">
            Webb's <span className="text-[#C9A961]">Rewards</span>
          </h1>
          <p className="font-serif text-lg text-[#8B7355] max-w-2xl mx-auto leading-relaxed">
            Every cigar tells a story. Every purchase earns you points toward exclusive rewards, rare releases, and VIP experiences.
          </p>
        </div>
      </section>

      {/* Points Lookup / Dashboard */}
      <section className="py-16 bg-[#0D0D0D]">
        <div className="max-w-5xl mx-auto px-6">
          {!balance ? (
            <div className="max-w-lg mx-auto">
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-8">
                <div className="text-center mb-6">
                  <div className="w-16 h-16 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center mx-auto mb-4">
                    <Award size={28} className="text-[#C9A961]" />
                  </div>
                  <h2 className="font-serif text-xl text-white mb-2">Check Your Points</h2>
                  <p className="font-serif text-sm text-[#8B7355]">
                    Enter the email you use for purchases to view your rewards balance.
                  </p>
                </div>
                <form onSubmit={handleLookup} className="space-y-4">
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A4A3A]" size={18} />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); setError(''); }}
                      placeholder="your@email.com"
                      className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] pl-12 pr-4 py-3.5 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60 transition-all"
                    />
                  </div>
                  {error && <p className="text-red-400 font-serif text-xs">{error}</p>}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50"
                  >
                    {loading ? 'Looking up...' : 'View My Rewards'}
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Balance Dashboard */}
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
                {/* Tier Header */}
                <div className={`bg-gradient-to-r ${currentTier.bgGradient} p-6 lg:p-8 border-b border-[#3E2723]/30`}>
                  <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ backgroundColor: `${currentTier.color}15`, border: `2px solid ${currentTier.color}40` }}>
                        <span style={{ color: currentTier.color }}>{currentTier.icon}</span>
                      </div>
                      <div>
                        <p className="text-[#8B7355] font-serif text-xs tracking-[0.3em] uppercase">{lookupEmail}</p>
                        <h2 className="font-serif text-2xl text-white">
                          <span style={{ color: currentTier.color }}>{currentTier.name}</span> Member
                        </h2>
                        {balance.member_since && (
                          <p className="text-[#5A4A3A] font-serif text-xs mt-1">
                            Member since {new Date(balance.member_since).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-left lg:text-right">
                      <p className="text-[#8B7355] font-serif text-xs tracking-wider uppercase">Available Points</p>
                      <p className="font-serif text-4xl font-bold" style={{ color: currentTier.color }}>
                        {(balance.balance || 0).toLocaleString()}
                      </p>
                      <p className="text-[#5A4A3A] font-serif text-xs">
                        = ${((balance.balance || 0) / 100).toFixed(2)} in rewards
                      </p>
                    </div>
                  </div>
                </div>

                {/* Stats + Progress */}
                <div className="p-6 lg:p-8">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
                      <p className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider">Total Earned</p>
                      <p className="text-[#C9A961] font-serif text-xl font-bold mt-1">{(balance.total_earned || 0).toLocaleString()}</p>
                    </div>
                    <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
                      <p className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider">Redeemed</p>
                      <p className="text-[#D4C5A9] font-serif text-xl font-bold mt-1">{(balance.total_redeemed || 0).toLocaleString()}</p>
                    </div>
                    <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
                      <p className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider">Orders</p>
                      <p className="text-[#D4C5A9] font-serif text-xl font-bold mt-1">{balance.total_orders || 0}</p>
                    </div>
                    <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
                      <p className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider">Reward Value</p>
                      <p className="text-emerald-400 font-serif text-xl font-bold mt-1">${((balance.balance || 0) / 100).toFixed(2)}</p>
                    </div>
                  </div>

                  {/* Tier Progress */}
                  {balance.nextTier && (
                    <div className="bg-[#0D0D0D] rounded-lg p-5 border border-[#3E2723]/30">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[#8B7355] font-serif text-sm">Progress to {balance.nextTier}</span>
                        <span className="text-[#C9A961] font-serif text-sm font-bold">
                          {balance.pointsToNextTier > 0 ? `${balance.pointsToNextTier} pts to go` : 'Achieved!'}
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
                        <span className="text-[#5A4A3A] font-serif text-xs">{balance.nextTier}</span>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap gap-3 mt-6">
                    <Link
                      to="/shop"
                      className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.15em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all"
                    >
                      <ShoppingBag size={14} /> Earn More Points
                    </Link>
                    <button
                      onClick={() => setShowHistory(!showHistory)}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-xs tracking-[0.15em] uppercase rounded-lg hover:border-[#C9A961]/50 hover:text-[#C9A961] transition-all"
                    >
                      <History size={14} /> {showHistory ? 'Hide' : 'View'} History
                    </button>
                    <button
                      onClick={() => { setBalance(null); setLookupEmail(''); localStorage.removeItem('webbs_rewards_email'); }}
                      className="inline-flex items-center gap-2 px-6 py-3 text-[#5A4A3A] font-serif text-xs tracking-[0.15em] uppercase hover:text-[#8B7355] transition-colors"
                    >
                      Switch Account
                    </button>
                  </div>
                </div>
              </div>

              {/* Points History */}
              {showHistory && (
                <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6 lg:p-8">
                  <h3 className="font-serif text-lg text-[#C9A961] tracking-wider mb-6">Points History</h3>
                  {history.length === 0 ? (
                    <div className="text-center py-8">
                      <History size={32} className="text-[#3E2723] mx-auto mb-3" />
                      <p className="text-[#5A4A3A] font-serif">No points activity yet.</p>
                      <p className="text-[#3E2723] font-serif text-sm mt-1">Make a purchase to start earning!</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {history.map((item) => (
                        <div key={item.id} className="flex items-center justify-between py-3 border-b border-[#3E2723]/20 last:border-0">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              item.type === 'redeemed' ? 'bg-red-500/10' : item.type === 'bonus' ? 'bg-[#C9A961]/10' : item.type === 'newsletter' ? 'bg-blue-500/10' : 'bg-emerald-500/10'
                            }`}>
                              {item.type === 'redeemed' ? <Gift size={14} className="text-red-400" /> :
                               item.type === 'bonus' ? <Sparkles size={14} className="text-[#C9A961]" /> :
                               item.type === 'newsletter' ? <Mail size={14} className="text-blue-400" /> :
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
                            {item.points > 0 ? '+' : ''}{item.points} pts
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* How to Earn */}
      <section className="py-20 bg-[#1A1A1A]">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-14">
            <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">EARN POINTS</p>
            <h2 className="font-serif text-3xl lg:text-4xl text-white tracking-wide">
              Ways to <span className="text-[#C9A961]">Earn</span>
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {EARN_WAYS.map((way, i) => (
              <div key={i} className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-xl p-8 text-center hover:border-[#C9A961]/30 transition-all duration-500 group">
                <div className="w-16 h-16 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center mx-auto mb-5 group-hover:bg-[#C9A961]/20 transition-colors">
                  <span className="text-[#C9A961]">{way.icon}</span>
                </div>
                <div className="inline-block px-3 py-1 rounded-full bg-[#C9A961]/10 mb-4">
                  <span className="text-[#C9A961] font-serif text-xs font-bold tracking-wider">{way.points}</span>
                </div>
                <h3 className="text-white font-serif text-lg mb-3">{way.title}</h3>
                <p className="text-[#8B7355] font-serif text-sm leading-relaxed">{way.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tier Benefits */}
      <section className="py-20 bg-[#0D0D0D]">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-14">
            <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">MEMBERSHIP TIERS</p>
            <h2 className="font-serif text-3xl lg:text-4xl text-white tracking-wide">
              Unlock <span className="text-[#C9A961]">Exclusive Benefits</span>
            </h2>
            <p className="font-serif text-[#8B7355] mt-4 max-w-2xl mx-auto">
              The more you earn, the higher you climb. Each tier unlocks premium perks designed for the discerning cigar aficionado.
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {TIERS.map((tier, i) => {
              const isCurrentTier = balance?.tier === tier.name;
              return (
                <div
                  key={tier.name}
                  className={`relative bg-[#1A1A1A] rounded-xl overflow-hidden transition-all duration-500 hover:scale-[1.02] ${
                    isCurrentTier ? `border-2 ${tier.borderColor} shadow-lg` : 'border border-[#3E2723]/50'
                  }`}
                  style={isCurrentTier ? { boxShadow: `0 0 30px ${tier.color}15` } : {}}
                >
                  {isCurrentTier && (
                    <div className="absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-serif font-bold tracking-wider" style={{ backgroundColor: `${tier.color}20`, color: tier.color }}>
                      YOUR TIER
                    </div>
                  )}

                  {/* Tier Header */}
                  <div className={`bg-gradient-to-br ${tier.bgGradient} p-8 text-center border-b border-[#3E2723]/30`}>
                    <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: `${tier.color}15`, border: `2px solid ${tier.color}30` }}>
                      <span style={{ color: tier.color }}>{tier.icon}</span>
                    </div>
                    <h3 className="font-serif text-2xl text-white mb-1">{tier.name}</h3>
                    <p className="font-serif text-sm" style={{ color: tier.color }}>{tier.range}</p>
                  </div>

                  {/* Benefits */}
                  <div className="p-8">
                    <ul className="space-y-4">
                      {tier.benefits.map((benefit, j) => (
                        <li key={j} className="flex items-start gap-3">
                          <span className="mt-0.5 flex-shrink-0" style={{ color: tier.color }}>{benefit.icon}</span>
                          <span className="text-[#D4C5A9] font-serif text-sm">{benefit.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How Redemption Works */}
      <section className="py-20 bg-[#1A1A1A]">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-14">
            <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">REDEEM REWARDS</p>
            <h2 className="font-serif text-3xl lg:text-4xl text-white tracking-wide">
              How to <span className="text-[#C9A961]">Redeem</span>
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Earn Points',
                desc: 'Accumulate points through purchases, newsletter signup, and first-purchase bonuses.',
                icon: <TrendingUp size={24} />,
              },
              {
                step: '02',
                title: 'Reach 100 Points',
                desc: 'Once you have at least 100 points, you can start redeeming. 100 points = $1.00 off.',
                icon: <Zap size={24} />,
              },
              {
                step: '03',
                title: 'Apply at Checkout',
                desc: 'Enter your email at checkout to see your balance and apply points as a discount.',
                icon: <Check size={24} />,
              },
            ].map((item, i) => (
              <div key={i} className="relative text-center">
                {i < 2 && (
                  <div className="hidden md:block absolute top-12 left-[60%] w-[80%]">
                    <div className="border-t border-dashed border-[#3E2723]/50" />
                  </div>
                )}
                <div className="relative z-10">
                  <div className="w-16 h-16 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center mx-auto mb-4">
                    <span className="text-[#C9A961]">{item.icon}</span>
                  </div>
                  <p className="text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-2">{item.step}</p>
                  <h3 className="text-white font-serif text-lg mb-3">{item.title}</h3>
                  <p className="text-[#8B7355] font-serif text-sm leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-10 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all group"
            >
              Start Earning <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 bg-[#0D0D0D]">
        <div className="max-w-3xl mx-auto px-6">
          <div className="text-center mb-14">
            <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">FAQ</p>
            <h2 className="font-serif text-3xl text-white tracking-wide">
              Common <span className="text-[#C9A961]">Questions</span>
            </h2>
          </div>

          <div className="space-y-4">
            {[
              { q: 'How do I earn points?', a: 'You earn 1 point for every $1 spent on purchases. You also get 100 bonus points on your first purchase and 50 points for signing up for our newsletter.' },
              { q: 'How do I redeem my points?', a: 'At checkout, enter the email address associated with your rewards account. If you have 100+ points, you can apply them as a discount (100 points = $1.00 off).' },
              { q: 'Do my points expire?', a: 'No! Your Webb\'s Rewards points never expire. Earn at your own pace and redeem whenever you\'re ready.' },
              { q: 'How do I move up tiers?', a: 'Tiers are based on your total lifetime points earned. Bronze: 0-499 pts, Silver: 500-999 pts, Gold: 1,000+ pts. Higher tiers unlock better benefits.' },
              { q: 'Can I use points with promo codes?', a: 'Yes! Points discounts can be combined with promo codes for maximum savings on your order.' },
            ].map((faq, i) => (
              <div key={i} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6 hover:border-[#3E2723] transition-colors">
                <h4 className="text-white font-serif text-sm mb-2">{faq.q}</h4>
                <p className="text-[#8B7355] font-serif text-sm leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
