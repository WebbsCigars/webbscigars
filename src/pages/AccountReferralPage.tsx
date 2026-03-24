import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { supabase } from '@/lib/supabase';
import AccountLayout from '@/components/AccountLayout';
import {
  Users, Gift, Copy, Check, Share2, Crown, ArrowRight,
  Loader2, Mail, Phone, MapPin, Send, UserPlus, Award,
  Clock, CheckCircle, XCircle, ExternalLink, Sparkles,
  Building2, Truck, Link2, ChevronDown
} from 'lucide-react';
import { toast } from 'sonner';

interface Referral {
  id: string;
  code: string;
  referred_email: string | null;
  referred_name: string | null;
  referral_type: 'club' | 'distributor';
  status: 'active' | 'pending' | 'completed' | 'expired';
  reward_claimed: boolean;
  reward_points: number;
  notes: string | null;
  created_at: string;
  completed_at: string | null;
}

interface ReferralStats {
  total: number;
  active: number;
  pending: number;
  completed: number;
  totalPointsEarned: number;
  clubReferrals: number;
  distributorReferrals: number;
}

const generateReferralCode = (email: string): string => {
  const prefix = email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 5);
  const random = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `WEBBS-${prefix}-${random}`;
};

export default function AccountReferralPage() {
  const { customer } = useAuth();
  const { memberStatus } = useSubscription();
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [stats, setStats] = useState<ReferralStats>({
    total: 0, active: 0, pending: 0, completed: 0,
    totalPointsEarned: 0, clubReferrals: 0, distributorReferrals: 0,
  });
  const [myCode, setMyCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'refer-club' | 'refer-distributor' | 'history'>('overview');

  // Direct referral form state
  const [directForm, setDirectForm] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zip: '',
    notes: '',
  });
  const [directSubmitting, setDirectSubmitting] = useState(false);

  // Distributor referral form state
  const [distForm, setDistForm] = useState({
    name: '',
    email: '',
    phone: '',
    businessName: '',
    address: '',
    city: '',
    state: '',
    zip: '',
    notes: '',
  });
  const [distSubmitting, setDistSubmitting] = useState(false);

  const fetchReferrals = useCallback(async () => {
    if (!customer?.email) return;
    setLoading(true);

    try {
      // Get or create referral code for this user
      const { data: existing } = await supabase
        .from('referral_codes')
        .select('*')
        .eq('referrer_email', customer.email)
        .order('created_at', { ascending: false });

      const allReferrals = existing || [];

      // Find the user's primary referral code (the active one with no referred email — their shareable code)
      let primaryCode = allReferrals.find(r => r.status === 'active' && !r.referred_email);

      if (!primaryCode) {
        // Create a new referral code
        const newCode = generateReferralCode(customer.email);
        const { data: created, error } = await supabase
          .from('referral_codes')
          .insert({
            code: newCode,
            referrer_email: customer.email,
            referral_type: 'club',
            status: 'active',
            reward_type: 'points',
          })
          .select()
          .single();

        if (created) {
          primaryCode = created;
          allReferrals.push(created);
        }
      }

      setMyCode(primaryCode?.code || '');

      // Filter out the primary code from the referral list (only show actual referrals)
      const actualReferrals = allReferrals.filter(r => r.referred_email || r.referred_name);
      setReferrals(actualReferrals);

      // Calculate stats
      const completed = actualReferrals.filter(r => r.status === 'completed');
      const pending = actualReferrals.filter(r => r.status === 'pending');
      const clubRefs = actualReferrals.filter(r => r.referral_type === 'club');
      const distRefs = actualReferrals.filter(r => r.referral_type === 'distributor');

      setStats({
        total: actualReferrals.length,
        active: actualReferrals.filter(r => r.status === 'active').length,
        pending: pending.length,
        completed: completed.length,
        totalPointsEarned: completed.reduce((sum, r) => sum + (r.reward_points || 0), 0),
        clubReferrals: clubRefs.length,
        distributorReferrals: distRefs.length,
      });
    } catch (err) {
      console.error('Error fetching referrals:', err);
    }
    setLoading(false);
  }, [customer?.email]);

  useEffect(() => {
    fetchReferrals();
  }, [fetchReferrals]);

  const referralLink = myCode
    ? `${window.location.origin}/subscribe?ref=${myCode}`
    : '';

  const handleCopyCode = () => {
    if (!myCode) return;
    navigator.clipboard.writeText(myCode);
    setCopied(true);
    toast.success('Referral code copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyLink = () => {
    if (!referralLink) return;
    navigator.clipboard.writeText(referralLink);
    setCopiedLink(true);
    toast.success('Referral link copied!');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleShareEmail = () => {
    const subject = encodeURIComponent("Join me at Webb's 72 Club — Get 10% off your first month!");
    const body = encodeURIComponent(
      `Hey!\n\nI've been loving my Webb's 72 Club membership and thought you'd enjoy it too. Use my referral code "${myCode}" or this link to get 10% off your first month:\n\n${referralLink}\n\nWebb's hand-rolls premium 72 ring gauge cigars right here in Houston. Trust me, you won't be disappointed.\n\nCheers!`
    );
    window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
  };

  const handleShareSMS = () => {
    const text = encodeURIComponent(
      `Check out Webb's 72 Club! Use my code "${myCode}" for 10% off your first month: ${referralLink}`
    );
    window.open(`sms:?body=${text}`, '_blank');
  };

  // Submit direct club referral
  const handleDirectReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer?.email || !directForm.name.trim() || !directForm.email.trim()) return;

    setDirectSubmitting(true);
    try {
      const newCode = generateReferralCode(customer.email);
      const { error } = await supabase
        .from('referral_codes')
        .insert({
          code: newCode,
          referrer_email: customer.email,
          referred_email: directForm.email.toLowerCase().trim(),
          referred_name: directForm.name.trim(),
          referred_phone: directForm.phone.trim() || null,
          referred_address: directForm.address.trim() ? {
            address: directForm.address.trim(),
            city: directForm.city.trim(),
            state: directForm.state.trim(),
            zip: directForm.zip.trim(),
          } : null,
          referral_type: 'club',
          status: 'pending',
          reward_type: 'points',
          reward_points: 500,
          notes: directForm.notes.trim() || null,
        });

      if (error) throw error;

      toast.success('Referral submitted!', {
        description: `We'll reach out to ${directForm.name} about The 72 Club.`,
      });

      setDirectForm({ name: '', email: '', phone: '', address: '', city: '', state: '', zip: '', notes: '' });
      fetchReferrals();
    } catch (err) {
      console.error('Direct referral error:', err);
      toast.error('Failed to submit referral. Please try again.');
    }
    setDirectSubmitting(false);
  };

  // Submit distributor referral
  const handleDistributorReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer?.email || !distForm.name.trim() || !distForm.email.trim()) return;

    setDistSubmitting(true);
    try {
      const newCode = generateReferralCode(customer.email);
      const { error } = await supabase
        .from('referral_codes')
        .insert({
          code: newCode,
          referrer_email: customer.email,
          referred_email: distForm.email.toLowerCase().trim(),
          referred_name: distForm.name.trim(),
          referred_phone: distForm.phone.trim() || null,
          referred_address: distForm.address.trim() ? {
            business_name: distForm.businessName.trim(),
            address: distForm.address.trim(),
            city: distForm.city.trim(),
            state: distForm.state.trim(),
            zip: distForm.zip.trim(),
          } : null,
          referral_type: 'distributor',
          status: 'pending',
          reward_type: 'points_gift',
          reward_points: 1000,
          notes: `Business: ${distForm.businessName.trim()}. ${distForm.notes.trim()}`.trim(),
        });

      if (error) throw error;

      toast.success('Distributor referral submitted!', {
        description: `We'll reach out to ${distForm.name}. You'll earn 1,000 pts + a free gift when they sign up!`,
      });

      setDistForm({ name: '', email: '', phone: '', businessName: '', address: '', city: '', state: '', zip: '', notes: '' });
      fetchReferrals();
    } catch (err) {
      console.error('Distributor referral error:', err);
      toast.error('Failed to submit referral. Please try again.');
    }
    setDistSubmitting(false);
  };

  const inputClass = 'w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60 focus:ring-1 focus:ring-[#C9A961]/20 transition-all';
  const labelClass = 'block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2';

  const statusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle size={14} className="text-emerald-400" />;
      case 'pending': return <Clock size={14} className="text-amber-400" />;
      case 'active': return <ExternalLink size={14} className="text-blue-400" />;
      case 'expired': return <XCircle size={14} className="text-[#5A4A3A]" />;
      default: return <Clock size={14} className="text-[#5A4A3A]" />;
    }
  };

  const statusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'pending': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'active': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'expired': return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
    }
  };

  if (!customer) return null;

  // Non-member gate
  if (!memberStatus.isMember) {
    return (
      <AccountLayout title="Referral Program" subtitle="Earn rewards by referring friends">
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-8 lg:p-12 text-center">
          <div className="w-20 h-20 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center mx-auto mb-6">
            <Crown size={32} className="text-[#C9A961]" />
          </div>
          <h2 className="font-serif text-2xl text-white mb-3">Join The 72 Club to Unlock Referrals</h2>
          <p className="text-[#8B7355] font-serif max-w-md mx-auto mb-6 leading-relaxed">
            The referral program is exclusively available to 72 Club members. Subscribe to start earning 500 points for every friend who joins, and 1,000 points + a free gift for distributor referrals.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/subscribe"
              className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all group"
            >
              <Crown size={16} /> Subscribe Now <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </AccountLayout>
    );
  }

  return (
    <AccountLayout title="Referral Program" subtitle="Earn rewards by referring friends & distributors">
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={28} className="animate-spin text-[#C9A961]" />
        </div>
      ) : (
        <>
          {/* Rewards Overview Banner */}
          <div className="bg-gradient-to-r from-[#1A1408] via-[#2A1F0F] to-[#1A1408] border border-[#C9A961]/30 rounded-xl p-6 mb-8 relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-[#C9A961]/5 rounded-full" />
            <div className="absolute -bottom-8 -left-8 w-24 h-24 bg-[#C9A961]/5 rounded-full" />
            <div className="relative">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#C9A961] to-[#8B7355] flex items-center justify-center shadow-lg shadow-[#C9A961]/20">
                  <Gift size={22} className="text-[#1A1A1A]" />
                </div>
                <div>
                  <h3 className="text-[#C9A961] font-serif text-sm font-bold tracking-[0.15em] uppercase">
                    Referral Rewards
                  </h3>
                  <p className="text-[#8B7355] font-serif text-xs mt-0.5">
                    72 Club {memberStatus.tier} Member
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-[#0D0D0D]/50 rounded-lg p-3 border border-[#3E2723]/30">
                  <p className="text-2xl font-serif font-bold text-white">{stats.total}</p>
                  <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">Total Referrals</p>
                </div>
                <div className="bg-[#0D0D0D]/50 rounded-lg p-3 border border-[#3E2723]/30">
                  <p className="text-2xl font-serif font-bold text-amber-400">{stats.pending}</p>
                  <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">Pending</p>
                </div>
                <div className="bg-[#0D0D0D]/50 rounded-lg p-3 border border-[#3E2723]/30">
                  <p className="text-2xl font-serif font-bold text-emerald-400">{stats.completed}</p>
                  <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">Completed</p>
                </div>
                <div className="bg-[#0D0D0D]/50 rounded-lg p-3 border border-[#3E2723]/30">
                  <p className="text-2xl font-serif font-bold text-[#C9A961]">{stats.totalPointsEarned.toLocaleString()}</p>
                  <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">Points Earned</p>
                </div>
              </div>
            </div>
          </div>

          {/* Referral Code & Link */}
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6 mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Link2 size={16} className="text-[#C9A961]" />
              <h3 className="text-[#C9A961] font-serif text-sm tracking-[0.15em] uppercase">Your Referral Code</h3>
            </div>

            {/* Code display */}
            <div className="flex items-center gap-3 mb-4">
              <div className="flex-1 bg-[#0D0D0D] border border-[#3E2723] rounded-lg px-4 py-3 font-mono text-[#C9A961] text-lg tracking-[0.2em] text-center">
                {myCode}
              </div>
              <button
                onClick={handleCopyCode}
                className={`px-4 py-3 rounded-lg border font-serif text-xs tracking-wider uppercase transition-all flex items-center gap-2 ${
                  copied
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-[#C9A961]/10 border-[#C9A961]/30 text-[#C9A961] hover:bg-[#C9A961]/20'
                }`}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            {/* Link display */}
            <div className="flex items-center gap-3 mb-5">
              <div className="flex-1 bg-[#0D0D0D] border border-[#3E2723] rounded-lg px-4 py-3 text-[#8B7355] font-serif text-xs truncate">
                {referralLink}
              </div>
              <button
                onClick={handleCopyLink}
                className={`px-4 py-3 rounded-lg border font-serif text-xs tracking-wider uppercase transition-all flex items-center gap-2 whitespace-nowrap ${
                  copiedLink
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'border-[#3E2723] text-[#8B7355] hover:border-[#C9A961]/30 hover:text-[#C9A961]'
                }`}
              >
                {copiedLink ? <Check size={14} /> : <Copy size={14} />}
                {copiedLink ? 'Copied' : 'Copy Link'}
              </button>
            </div>

            {/* Share buttons */}
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleShareEmail}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#0D0D0D] border border-[#3E2723] rounded-lg text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-xs tracking-wider uppercase transition-all"
              >
                <Mail size={14} /> Share via Email
              </button>
              <button
                onClick={handleShareSMS}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#0D0D0D] border border-[#3E2723] rounded-lg text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-xs tracking-wider uppercase transition-all"
              >
                <Phone size={14} /> Share via SMS
              </button>
            </div>

            {/* Reward info */}
            <div className="mt-5 pt-5 border-t border-[#3E2723]/50 grid sm:grid-cols-2 gap-4">
              <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Users size={14} className="text-[#C9A961]" />
                  <p className="text-[#C9A961] font-serif text-xs font-bold tracking-wider uppercase">Club Referral</p>
                </div>
                <p className="text-[#D4C5A9] font-serif text-sm mb-1">You earn <span className="text-[#C9A961] font-bold">500 points</span></p>
                <p className="text-[#8B7355] font-serif text-xs">They get <span className="text-emerald-400">10% off</span> their first month</p>
              </div>
              <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Truck size={14} className="text-[#C9A961]" />
                  <p className="text-[#C9A961] font-serif text-xs font-bold tracking-wider uppercase">Distributor Referral</p>
                </div>
                <p className="text-[#D4C5A9] font-serif text-sm mb-1">You earn <span className="text-[#C9A961] font-bold">1,000 points + free gift</span></p>
                <p className="text-[#8B7355] font-serif text-xs">Help us grow our wholesale network</p>
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex flex-wrap gap-2 mb-6">
            {[
              { id: 'overview' as const, label: 'Overview', icon: Award },
              { id: 'refer-club' as const, label: 'Refer a Friend', icon: UserPlus },
              { id: 'refer-distributor' as const, label: 'Refer a Distributor', icon: Building2 },
              { id: 'history' as const, label: 'Referral History', icon: Clock },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-serif text-xs tracking-[0.1em] uppercase transition-all ${
                  activeTab === tab.id
                    ? 'bg-[#C9A961]/10 border border-[#C9A961]/40 text-[#C9A961]'
                    : 'bg-[#1A1A1A] border border-[#3E2723]/50 text-[#8B7355] hover:text-[#D4C5A9] hover:border-[#3E2723]'
                }`}
              >
                <tab.icon size={14} />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* ═══════════════════════════════════════════════════════════ */}
          {/* OVERVIEW TAB                                               */}
          {/* ═══════════════════════════════════════════════════════════ */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* How It Works */}
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6">
                <h3 className="text-[#C9A961] font-serif text-sm tracking-[0.15em] uppercase mb-6 flex items-center gap-2">
                  <Sparkles size={16} /> How It Works
                </h3>
                <div className="grid md:grid-cols-3 gap-6">
                  {[
                    {
                      step: '01',
                      title: 'Share Your Code',
                      desc: 'Send your unique referral code or link to friends, family, or potential distributors.',
                      icon: Share2,
                    },
                    {
                      step: '02',
                      title: 'They Sign Up',
                      desc: 'When they subscribe to The 72 Club or apply as a distributor using your code, we track it.',
                      icon: UserPlus,
                    },
                    {
                      step: '03',
                      title: 'Earn Rewards',
                      desc: 'Get 500 loyalty points per club referral, or 1,000 points + a free gift for distributor referrals.',
                      icon: Gift,
                    },
                  ].map((item, i) => (
                    <div key={i} className="text-center">
                      <div className="w-14 h-14 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center mx-auto mb-4">
                        <item.icon size={22} className="text-[#C9A961]" />
                      </div>
                      <p className="text-[#C9A961]/40 font-serif text-3xl font-bold mb-2">{item.step}</p>
                      <h4 className="text-white font-serif text-sm mb-2">{item.title}</h4>
                      <p className="text-[#8B7355] font-serif text-xs leading-relaxed">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="grid sm:grid-cols-2 gap-4">
                <button
                  onClick={() => setActiveTab('refer-club')}
                  className="bg-[#1A1A1A] border border-[#3E2723]/50 hover:border-[#C9A961]/30 rounded-xl p-6 text-left transition-all group"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-[#C9A961]/10 flex items-center justify-center group-hover:bg-[#C9A961]/15 transition-colors">
                      <UserPlus size={18} className="text-[#C9A961]" />
                    </div>
                    <div>
                      <h4 className="text-white font-serif text-sm group-hover:text-[#C9A961] transition-colors">Refer a Friend</h4>
                      <p className="text-[#5A4A3A] font-serif text-xs">Earn 500 points</p>
                    </div>
                  </div>
                  <p className="text-[#8B7355] font-serif text-xs leading-relaxed">
                    Provide their details and we'll reach out about The 72 Club. They'll get 10% off their first month.
                  </p>
                </button>

                <button
                  onClick={() => setActiveTab('refer-distributor')}
                  className="bg-[#1A1A1A] border border-[#3E2723]/50 hover:border-[#C9A961]/30 rounded-xl p-6 text-left transition-all group"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-[#C9A961]/10 flex items-center justify-center group-hover:bg-[#C9A961]/15 transition-colors">
                      <Building2 size={18} className="text-[#C9A961]" />
                    </div>
                    <div>
                      <h4 className="text-white font-serif text-sm group-hover:text-[#C9A961] transition-colors">Refer a Distributor</h4>
                      <p className="text-[#5A4A3A] font-serif text-xs">Earn 1,000 pts + free gift</p>
                    </div>
                  </div>
                  <p className="text-[#8B7355] font-serif text-xs leading-relaxed">
                    Know a retailer, lounge, or distributor? Refer them and earn premium rewards when they partner with us.
                  </p>
                </button>
              </div>

              {/* Recent Referrals Preview */}
              {referrals.length > 0 && (
                <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
                  <div className="flex items-center justify-between p-5 border-b border-[#3E2723]/50">
                    <h3 className="text-[#C9A961] font-serif text-sm tracking-[0.15em] uppercase flex items-center gap-2">
                      <Clock size={14} /> Recent Referrals
                    </h3>
                    <button
                      onClick={() => setActiveTab('history')}
                      className="text-[#8B7355] hover:text-[#C9A961] font-serif text-xs flex items-center gap-1 transition-colors"
                    >
                      View All <ArrowRight size={12} />
                    </button>
                  </div>
                  <div className="divide-y divide-[#3E2723]/30">
                    {referrals.slice(0, 3).map(ref => (
                      <div key={ref.id} className="flex items-center justify-between p-4">
                        <div className="flex items-center gap-3">
                          {statusIcon(ref.status)}
                          <div>
                            <p className="text-[#D4C5A9] font-serif text-sm">{ref.referred_name || ref.referred_email || 'Unknown'}</p>
                            <p className="text-[#5A4A3A] font-serif text-xs">
                              {ref.referral_type === 'distributor' ? 'Distributor' : 'Club'} · {new Date(ref.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-serif font-bold tracking-wider uppercase border ${statusColor(ref.status)}`}>
                          {ref.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════ */}
          {/* REFER A FRIEND TAB                                         */}
          {/* ═══════════════════════════════════════════════════════════ */}
          {activeTab === 'refer-club' && (
            <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6 lg:p-8">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-[#C9A961]/10 flex items-center justify-center">
                  <UserPlus size={18} className="text-[#C9A961]" />
                </div>
                <div>
                  <h3 className="text-white font-serif text-lg">Refer a Friend to The 72 Club</h3>
                  <p className="text-[#8B7355] font-serif text-xs">Provide their info and we'll reach out on your behalf</p>
                </div>
              </div>

              <div className="bg-[#0D0D0D] border border-emerald-500/20 rounded-lg p-4 my-6">
                <div className="flex items-center gap-2 mb-1">
                  <Gift size={14} className="text-emerald-400" />
                  <p className="text-emerald-400 font-serif text-xs font-bold tracking-wider uppercase">Rewards</p>
                </div>
                <p className="text-[#D4C5A9] font-serif text-sm">
                  You earn <span className="text-[#C9A961] font-bold">500 loyalty points</span> when they subscribe. They get <span className="text-emerald-400 font-bold">10% off</span> their first month.
                </p>
              </div>

              <form onSubmit={handleDirectReferral} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Full Name *</label>
                    <input
                      value={directForm.name}
                      onChange={e => setDirectForm(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="John Smith"
                      required
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Email Address *</label>
                    <input
                      type="email"
                      value={directForm.email}
                      onChange={e => setDirectForm(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="john@example.com"
                      required
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Phone Number</label>
                    <input
                      type="tel"
                      value={directForm.phone}
                      onChange={e => setDirectForm(prev => ({ ...prev, phone: e.target.value }))}
                      placeholder="(555) 123-4567"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="border-t border-[#3E2723]/30 pt-4">
                  <p className="text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-3 flex items-center gap-2">
                    <MapPin size={12} /> Physical Address (Optional)
                  </p>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <input
                        value={directForm.address}
                        onChange={e => setDirectForm(prev => ({ ...prev, address: e.target.value }))}
                        placeholder="Street Address"
                        className={inputClass}
                      />
                    </div>
                    <input
                      value={directForm.city}
                      onChange={e => setDirectForm(prev => ({ ...prev, city: e.target.value }))}
                      placeholder="City"
                      className={inputClass}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <input
                        value={directForm.state}
                        onChange={e => setDirectForm(prev => ({ ...prev, state: e.target.value }))}
                        placeholder="State"
                        className={inputClass}
                      />
                      <input
                        value={directForm.zip}
                        onChange={e => setDirectForm(prev => ({ ...prev, zip: e.target.value }))}
                        placeholder="ZIP"
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Notes (Optional)</label>
                  <textarea
                    value={directForm.notes}
                    onChange={e => setDirectForm(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Any additional context about this referral..."
                    rows={3}
                    className={`${inputClass} resize-none`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={directSubmitting || !directForm.name.trim() || !directForm.email.trim()}
                  className="w-full py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {directSubmitting ? (
                    <><Loader2 size={14} className="animate-spin" /> Submitting...</>
                  ) : (
                    <><Send size={14} /> Submit Referral</>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════ */}
          {/* REFER A DISTRIBUTOR TAB                                     */}
          {/* ═══════════════════════════════════════════════════════════ */}
          {activeTab === 'refer-distributor' && (
            <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6 lg:p-8">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-[#C9A961]/10 flex items-center justify-center">
                  <Building2 size={18} className="text-[#C9A961]" />
                </div>
                <div>
                  <h3 className="text-white font-serif text-lg">Refer a Distributor or Retailer</h3>
                  <p className="text-[#8B7355] font-serif text-xs">Help us grow our wholesale network and earn premium rewards</p>
                </div>
              </div>

              <div className="bg-[#0D0D0D] border border-[#C9A961]/20 rounded-lg p-4 my-6">
                <div className="flex items-center gap-2 mb-1">
                  <Gift size={14} className="text-[#C9A961]" />
                  <p className="text-[#C9A961] font-serif text-xs font-bold tracking-wider uppercase">Premium Rewards</p>
                </div>
                <p className="text-[#D4C5A9] font-serif text-sm">
                  You earn <span className="text-[#C9A961] font-bold">1,000 loyalty points</span> + a <span className="text-[#C9A961] font-bold">free gift</span> when they become a wholesale partner.
                </p>
              </div>

              <form onSubmit={handleDistributorReferral} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Contact Name *</label>
                    <input
                      value={distForm.name}
                      onChange={e => setDistForm(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Jane Doe"
                      required
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Email Address *</label>
                    <input
                      type="email"
                      value={distForm.email}
                      onChange={e => setDistForm(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="jane@business.com"
                      required
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Phone Number</label>
                    <input
                      type="tel"
                      value={distForm.phone}
                      onChange={e => setDistForm(prev => ({ ...prev, phone: e.target.value }))}
                      placeholder="(555) 123-4567"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Business Name</label>
                    <input
                      value={distForm.businessName}
                      onChange={e => setDistForm(prev => ({ ...prev, businessName: e.target.value }))}
                      placeholder="Company or Store Name"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="border-t border-[#3E2723]/30 pt-4">
                  <p className="text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-3 flex items-center gap-2">
                    <MapPin size={12} /> Business Address (Optional)
                  </p>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <input
                        value={distForm.address}
                        onChange={e => setDistForm(prev => ({ ...prev, address: e.target.value }))}
                        placeholder="Street Address"
                        className={inputClass}
                      />
                    </div>
                    <input
                      value={distForm.city}
                      onChange={e => setDistForm(prev => ({ ...prev, city: e.target.value }))}
                      placeholder="City"
                      className={inputClass}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <input
                        value={distForm.state}
                        onChange={e => setDistForm(prev => ({ ...prev, state: e.target.value }))}
                        placeholder="State"
                        className={inputClass}
                      />
                      <input
                        value={distForm.zip}
                        onChange={e => setDistForm(prev => ({ ...prev, zip: e.target.value }))}
                        placeholder="ZIP"
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Notes (Optional)</label>
                  <textarea
                    value={distForm.notes}
                    onChange={e => setDistForm(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Tell us about this business — type of store, how you know them, etc."
                    rows={3}
                    className={`${inputClass} resize-none`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={distSubmitting || !distForm.name.trim() || !distForm.email.trim()}
                  className="w-full py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {distSubmitting ? (
                    <><Loader2 size={14} className="animate-spin" /> Submitting...</>
                  ) : (
                    <><Send size={14} /> Submit Distributor Referral</>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════ */}
          {/* REFERRAL HISTORY TAB                                       */}
          {/* ═══════════════════════════════════════════════════════════ */}
          {activeTab === 'history' && (
            <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
              <div className="p-5 border-b border-[#3E2723]/50">
                <h3 className="text-[#C9A961] font-serif text-sm tracking-[0.15em] uppercase flex items-center gap-2">
                  <Clock size={14} /> All Referrals
                </h3>
              </div>

              {referrals.length === 0 ? (
                <div className="text-center py-16">
                  <Users size={32} className="text-[#3E2723] mx-auto mb-3" />
                  <p className="text-[#5A4A3A] font-serif">No referrals yet</p>
                  <p className="text-[#3E2723] font-serif text-xs mt-1">Share your code or refer someone directly to get started</p>
                </div>
              ) : (
                <div className="divide-y divide-[#3E2723]/30">
                  {referrals.map(ref => (
                    <div key={ref.id} className="p-5 hover:bg-[#3E2723]/10 transition-colors">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5">{statusIcon(ref.status)}</div>
                          <div>
                            <p className="text-[#D4C5A9] font-serif text-sm font-semibold">
                              {ref.referred_name || 'Unknown'}
                            </p>
                            {ref.referred_email && (
                              <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">{ref.referred_email}</p>
                            )}
                            {ref.referred_phone && (
                              <p className="text-[#5A4A3A] font-serif text-xs">{ref.referred_phone}</p>
                            )}
                            <div className="flex items-center gap-3 mt-2">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-serif font-bold tracking-wider uppercase border ${
                                ref.referral_type === 'distributor'
                                  ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                                  : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                              }`}>
                                {ref.referral_type === 'distributor' ? 'Distributor' : 'Club'}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-serif font-bold tracking-wider uppercase border ${statusColor(ref.status)}`}>
                                {ref.status}
                              </span>
                              {ref.reward_points > 0 && (
                                <span className="text-[#C9A961] font-serif text-xs flex items-center gap-1">
                                  <Award size={10} /> {ref.reward_points} pts
                                  {ref.referral_type === 'distributor' && ' + gift'}
                                </span>
                              )}
                            </div>
                            {ref.notes && (
                              <p className="text-[#5A4A3A] font-serif text-xs mt-2 italic">"{ref.notes}"</p>
                            )}
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-[#5A4A3A] font-serif text-xs">
                            {new Date(ref.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                          {ref.completed_at && (
                            <p className="text-emerald-400/60 font-serif text-[10px] mt-0.5">
                              Completed {new Date(ref.completed_at).toLocaleDateString()}
                            </p>
                          )}
                          {ref.reward_claimed && (
                            <p className="text-[#C9A961] font-serif text-[10px] mt-0.5 flex items-center gap-1 justify-end">
                              <Check size={8} /> Reward Claimed
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </AccountLayout>
  );
}
