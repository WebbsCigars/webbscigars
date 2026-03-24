import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import AccountLayout from '@/components/AccountLayout';
import {
  Package, MapPin, Crown, CreditCard, ArrowRight, Loader2,
  ShoppingBag, Mail, Shield, Check, AlertCircle, Truck, Clock, User, Edit2,
  Users, Gift, UserPlus
} from 'lucide-react';

interface DashboardData {
  recentOrders: any[];
  totalOrders: number;
  totalSpent: number;
  loyaltyPoints: number;
  loyaltyTier: string;
  giftCardBalance: number;
  giftCardCount: number;
  addressCount: number;
  referralTotal: number;
  referralPending: number;
  referralCompleted: number;
  referralPointsEarned: number;
}

export default function AccountDashboard() {
  const { customer, verifyEmail, resendVerification, updateProfile } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData>({
    recentOrders: [], totalOrders: 0, totalSpent: 0,
    loyaltyPoints: 0, loyaltyTier: 'Bronze', giftCardBalance: 0,
    giftCardCount: 0, addressCount: 0,
    referralTotal: 0, referralPending: 0, referralCompleted: 0, referralPointsEarned: 0,
  });
  const [loading, setLoading] = useState(true);

  // Verification
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [verifySuccess, setVerifySuccess] = useState('');
  const [resendLoading, setResendLoading] = useState(false);

  // Profile edit
  const [editProfile, setEditProfile] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');

  useEffect(() => {
    if (!customer) return;
    setProfileName(customer.name || '');
    setProfilePhone(customer.phone || '');
    fetchDashboardData();
  }, [customer]);

  const fetchDashboardData = async () => {
    if (!customer) return;
    setLoading(true);

    try {
      // Fetch orders
      const { data: customerData } = await supabase
        .from('ecom_customers')
        .select('id')
        .eq('email', customer.email)
        .single();

      let recentOrders: any[] = [];
      let totalOrders = 0;
      let totalSpent = 0;

      if (customerData) {
        const { data: orders, count } = await supabase
          .from('ecom_orders')
          .select('*', { count: 'exact' })
          .eq('customer_id', customerData.id)
          .order('created_at', { ascending: false })
          .limit(3);

        recentOrders = orders || [];
        totalOrders = count || 0;
        totalSpent = (orders || []).reduce((sum: number, o: any) => sum + (o.total || 0), 0);

        // Fetch addresses count
        const { count: addrCount } = await supabase
          .from('customer_addresses')
          .select('id', { count: 'exact', head: true })
          .eq('customer_id', customerData.id);

        setData(prev => ({ ...prev, addressCount: addrCount || 0 }));
      }

      // Fetch loyalty
      const { data: loyaltyData } = await supabase.functions.invoke('award-loyalty-points', {
        body: { action: 'get-balance', email: customer.email }
      });

      // Fetch gift cards
      const { data: gcData } = await supabase.functions.invoke('manage-gift-cards', {
        body: { action: 'get-by-email', email: customer.email }
      });

      // Fetch referral stats
      let referralTotal = 0;
      let referralPending = 0;
      let referralCompleted = 0;
      let referralPointsEarned = 0;

      try {
        const { data: referrals } = await supabase
          .from('referral_codes')
          .select('*')
          .eq('referrer_email', customer.email);

        if (referrals) {
          const actualReferrals = referrals.filter(r => r.referred_email || r.referred_name);
          referralTotal = actualReferrals.length;
          referralPending = actualReferrals.filter(r => r.status === 'pending').length;
          referralCompleted = actualReferrals.filter(r => r.status === 'completed').length;
          referralPointsEarned = actualReferrals
            .filter(r => r.status === 'completed')
            .reduce((sum, r) => sum + (r.reward_points || 0), 0);
        }
      } catch (err) {
        console.error('Referral fetch error:', err);
      }

      setData(prev => ({
        ...prev,
        recentOrders,
        totalOrders,
        totalSpent,
        loyaltyPoints: loyaltyData?.balance || 0,
        loyaltyTier: loyaltyData?.tier || 'Bronze',
        giftCardBalance: gcData?.success ? (gcData.giftCards || []).reduce((sum: number, gc: any) => sum + (gc.current_balance || 0), 0) : 0,
        giftCardCount: gcData?.success ? (gcData.giftCards || []).length : 0,
        referralTotal,
        referralPending,
        referralCompleted,
        referralPointsEarned,
      }));
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    }
    setLoading(false);
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyCode || !customer) return;
    setVerifyLoading(true);
    setVerifyError('');
    const result = await verifyEmail(customer.email, verifyCode);
    if (result.success) {
      setVerifySuccess('Email verified successfully!');
    } else {
      setVerifyError(result.error || 'Verification failed.');
    }
    setVerifyLoading(false);
  };

  const handleResend = async () => {
    if (!customer) return;
    setResendLoading(true);
    const result = await resendVerification(customer.email);
    if (result.success) {
      setVerifySuccess('New code sent! Check your email.');
    }
    setResendLoading(false);
  };

  const handleProfileSave = async () => {
    setProfileLoading(true);
    setProfileMsg('');
    const result = await updateProfile(profileName, profilePhone);
    if (result.success) {
      setProfileMsg('Profile updated!');
      setEditProfile(false);
    } else {
      setProfileMsg(result.error || 'Update failed.');
    }
    setProfileLoading(false);
  };

  const statusColors: Record<string, string> = {
    paid: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    shipped: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    delivered: 'bg-[#C9A961]/10 text-[#C9A961] border-[#C9A961]/20',
    pending: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    cancelled: 'bg-red-500/10 text-red-400 border-red-500/20',
    refunded: 'bg-gray-500/10 text-gray-400 border-gray-500/20',
  };

  const tierColors: Record<string, string> = {
    Bronze: '#CD7F32',
    Silver: '#C0C0C0',
    Gold: '#C9A961',
  };

  if (!customer) {
    navigate('/login?redirect=/account');
    return null;
  }

  return (
    <AccountLayout title="My Account" subtitle={`Welcome back, ${customer.name}`}>
      {/* Email Verification Banner */}
      {!customer.email_verified && !verifySuccess && (
        <div className="bg-amber-900/10 border border-amber-500/20 rounded-xl p-5 mb-6">
          <div className="flex items-start gap-3">
            <AlertCircle size={20} className="text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="text-amber-400 font-serif text-sm font-bold mb-1">Verify Your Email</h3>
              <p className="text-amber-400/70 font-serif text-xs mb-3">
                We sent a 6-digit code to <strong>{customer.email}</strong>. Enter it below to verify your account.
              </p>
              <form onSubmit={handleVerify} className="flex gap-2">
                <input
                  type="text"
                  value={verifyCode}
                  onChange={e => { setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setVerifyError(''); }}
                  placeholder="Enter 6-digit code"
                  maxLength={6}
                  className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-mono text-sm px-4 py-2.5 rounded-lg focus:outline-none focus:border-amber-500/50 tracking-[0.3em] w-48"
                />
                <button
                  type="submit"
                  disabled={verifyLoading || verifyCode.length !== 6}
                  className="px-4 py-2.5 bg-amber-500/20 border border-amber-500/30 text-amber-400 font-serif text-xs tracking-wider uppercase rounded-lg hover:bg-amber-500/30 transition-all disabled:opacity-40"
                >
                  {verifyLoading ? <Loader2 size={14} className="animate-spin" /> : 'Verify'}
                </button>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resendLoading}
                  className="px-4 py-2.5 text-[#5A4A3A] font-serif text-xs hover:text-amber-400 transition-colors"
                >
                  {resendLoading ? 'Sending...' : 'Resend'}
                </button>
              </form>
              {verifyError && <p className="text-red-400 font-serif text-xs mt-2">{verifyError}</p>}
            </div>
          </div>
        </div>
      )}

      {verifySuccess && (
        <div className="bg-emerald-900/10 border border-emerald-500/20 rounded-xl p-4 mb-6 flex items-center gap-3">
          <Check size={18} className="text-emerald-400" />
          <p className="text-emerald-400 font-serif text-sm">{verifySuccess}</p>
        </div>
      )}

      {/* Profile Card */}
      <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[#C9A961] font-serif text-sm tracking-wider uppercase flex items-center gap-2">
            <User size={16} /> Profile
          </h2>
          <button
            onClick={() => { setEditProfile(!editProfile); setProfileMsg(''); }}
            className="text-[#5A4A3A] hover:text-[#C9A961] transition-colors"
          >
            <Edit2 size={16} />
          </button>
        </div>
        {editProfile ? (
          <div className="space-y-3">
            <input
              value={profileName}
              onChange={e => setProfileName(e.target.value)}
              placeholder="Full Name"
              className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60"
            />
            <input
              value={profilePhone}
              onChange={e => setProfilePhone(e.target.value)}
              placeholder="Phone Number"
              className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60"
            />
            <div className="flex gap-2">
              <button
                onClick={handleProfileSave}
                disabled={profileLoading}
                className="px-6 py-2.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-wider uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50"
              >
                {profileLoading ? 'Saving...' : 'Save'}
              </button>
              <button onClick={() => setEditProfile(false)} className="px-4 py-2.5 text-[#5A4A3A] font-serif text-xs hover:text-[#8B7355]">
                Cancel
              </button>
            </div>
            {profileMsg && <p className={`font-serif text-xs ${profileMsg.includes('updated') ? 'text-emerald-400' : 'text-red-400'}`}>{profileMsg}</p>}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider">Name</p>
              <p className="text-[#D4C5A9] font-serif text-sm mt-1">{customer.name}</p>
            </div>
            <div>
              <p className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider">Email</p>
              <p className="text-[#D4C5A9] font-serif text-sm mt-1">{customer.email}</p>
            </div>
            <div>
              <p className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider">Phone</p>
              <p className="text-[#D4C5A9] font-serif text-sm mt-1">{customer.phone || 'Not set'}</p>
            </div>
          </div>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <Link to="/account/orders" className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-[#C9A961]/30 transition-all group">
          <Package size={20} className="text-[#C9A961] mb-3" />
          <p className="text-2xl font-serif font-bold text-white">{loading ? '-' : data.totalOrders}</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">Total Orders</p>
          <p className="text-[#8B7355] font-serif text-xs mt-0.5">
            ${loading ? '...' : (data.totalSpent / 100).toFixed(2)} spent
          </p>
        </Link>

        <Link to="/account/subscription" className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-[#C9A961]/30 transition-all group relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-[#C9A961]/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <Crown size={20} className="text-[#C9A961] mb-3 relative" />
          <p className="text-lg font-serif font-bold text-white relative">72 Club</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">Subscription</p>
          <p className="text-[#C9A961] font-serif text-xs mt-0.5">Manage &rarr;</p>
        </Link>

        {/* Referral Stats Card */}
        <Link to="/account/referral" className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-[#C9A961]/30 transition-all group relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-[#C9A961]/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <Users size={20} className="text-[#C9A961] mb-3 relative" />
          <p className="text-2xl font-serif font-bold text-white relative">{loading ? '-' : data.referralTotal}</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">Referrals</p>
          <div className="flex items-center gap-2 mt-1">
            {data.referralPending > 0 && (
              <span className="text-amber-400 font-serif text-[10px]">{data.referralPending} pending</span>
            )}
            {data.referralCompleted > 0 && (
              <span className="text-emerald-400 font-serif text-[10px]">{data.referralCompleted} completed</span>
            )}
            {data.referralTotal === 0 && (
              <span className="text-[#C9A961] font-serif text-xs">Earn rewards &rarr;</span>
            )}
          </div>
          {data.referralPointsEarned > 0 && (
            <p className="text-[#C9A961] font-serif text-[10px] mt-0.5 flex items-center gap-1">
              <Gift size={9} /> {data.referralPointsEarned.toLocaleString()} pts earned
            </p>
          )}
        </Link>

        <Link to="/account/loyalty" className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-[#C9A961]/30 transition-all group">
          <Crown size={20} style={{ color: tierColors[data.loyaltyTier] || '#C9A961' }} className="mb-3" />
          <p className="text-2xl font-serif font-bold text-white">{loading ? '-' : data.loyaltyPoints.toLocaleString()}</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">Reward Points</p>
          <p className="font-serif text-xs mt-0.5" style={{ color: tierColors[data.loyaltyTier] || '#C9A961' }}>
            {data.loyaltyTier} Member
          </p>
        </Link>

        <Link to="/account/gift-cards" className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-[#C9A961]/30 transition-all group">
          <CreditCard size={20} className="text-[#C9A961] mb-3" />
          <p className="text-2xl font-serif font-bold text-white">
            ${loading ? '...' : (data.giftCardBalance / 100).toFixed(2)}
          </p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">Gift Card Balance</p>
          <p className="text-[#8B7355] font-serif text-xs mt-0.5">
            {data.giftCardCount} card{data.giftCardCount !== 1 ? 's' : ''}
          </p>
        </Link>

        <Link to="/account/addresses" className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-[#C9A961]/30 transition-all group">
          <MapPin size={20} className="text-[#C9A961] mb-3" />
          <p className="text-2xl font-serif font-bold text-white">{loading ? '-' : data.addressCount}</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">Saved Addresses</p>
          <p className="text-[#8B7355] font-serif text-xs mt-0.5">Manage addresses</p>
        </Link>
      </div>


      {/* Recent Orders */}
      <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-[#3E2723]/50">
          <h2 className="text-[#C9A961] font-serif text-sm tracking-wider uppercase flex items-center gap-2">
            <Package size={16} /> Recent Orders
          </h2>
          <Link to="/account/orders" className="text-[#8B7355] hover:text-[#C9A961] font-serif text-xs flex items-center gap-1 transition-colors">
            View All <ArrowRight size={12} />
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={24} className="animate-spin text-[#C9A961]" />
          </div>
        ) : data.recentOrders.length === 0 ? (
          <div className="text-center py-12">
            <ShoppingBag size={32} className="text-[#3E2723] mx-auto mb-3" />
            <p className="text-[#5A4A3A] font-serif">No orders yet.</p>
            <Link to="/shop" className="inline-flex items-center gap-2 mt-4 text-[#C9A961] font-serif text-sm hover:text-[#D4B872] transition-colors">
              Start Shopping <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[#3E2723]/30">
            {data.recentOrders.map(order => (
              <Link
                key={order.id}
                to={`/account/orders?order=${order.id}`}
                className="flex items-center justify-between p-5 hover:bg-[#3E2723]/10 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-[#0D0D0D] border border-[#3E2723]/30 flex items-center justify-center">
                    {order.status === 'shipped' ? <Truck size={16} className="text-blue-400" /> :
                     order.status === 'delivered' ? <Check size={16} className="text-emerald-400" /> :
                     <Clock size={16} className="text-[#C9A961]" />}
                  </div>
                  <div>
                    <p className="text-[#D4C5A9] font-serif text-sm">
                      Order #{order.id?.slice(0, 8).toUpperCase()}
                    </p>
                    <p className="text-[#5A4A3A] font-serif text-xs">
                      {new Date(order.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-serif font-bold tracking-wider uppercase border ${statusColors[order.status] || statusColors.pending}`}>
                    {order.status}
                  </span>
                  <span className="text-[#C9A961] font-serif text-sm font-bold">
                    ${((order.total || 0) / 100).toFixed(2)}
                  </span>
                  <ArrowRight size={14} className="text-[#3E2723]" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AccountLayout>
  );
}
