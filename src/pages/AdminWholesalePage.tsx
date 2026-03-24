import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { supabase } from '@/lib/supabase';
import WholesaleApplicationsPanel from '@/components/admin/WholesaleApplicationsPanel';
import WholesaleAccountsPanel from '@/components/admin/WholesaleAccountsPanel';
import WholesaleOrdersPanel from '@/components/admin/WholesaleOrdersPanel';
import WholesaleCreditPanel from '@/components/admin/WholesaleCreditPanel';
import {
  DollarSign, Users, FileText, ShoppingCart, TrendingUp,
  Building2, Clock, CheckCircle2, Truck, Package, Loader2,
  RefreshCw, ArrowUpRight, Crown, AlertCircle, CreditCard
} from 'lucide-react';

interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  activePartners: number;
  totalPartners: number;
  pendingApplications: number;
  totalApplications: number;
  pendingOrders: number;
  processingOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  avgOrderValue: number;
  topPartners: { name: string; total: number; count: number }[];
}

const tabs = [
  { id: 'dashboard', label: 'Dashboard', icon: TrendingUp },
  { id: 'applications', label: 'Applications', icon: FileText },
  { id: 'accounts', label: 'Accounts', icon: Users },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'credit', label: 'Credit', icon: CreditCard },
];


export default function AdminWholesalePage() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [
        { data: applications },
        { data: accounts },
        { data: orders },
      ] = await Promise.all([
        supabase.from('wholesale_applications').select('id, status'),
        supabase.from('wholesale_accounts').select('id, business_name, is_active'),
        supabase.from('wholesale_orders').select('id, account_id, status, total'),
      ]);

      const apps = applications || [];
      const accts = accounts || [];
      const ords = orders || [];

      const activeOrders = ords.filter(o => o.status !== 'cancelled');
      const totalRevenue = activeOrders.reduce((sum, o) => sum + (o.total || 0), 0);
      const avgOrderValue = activeOrders.length > 0 ? totalRevenue / activeOrders.length : 0;

      // Top partners by revenue
      const partnerRevenue: Record<string, { name: string; total: number; count: number }> = {};
      activeOrders.forEach(o => {
        const acct = accts.find(a => a.id === o.account_id);
        const name = acct?.business_name || 'Unknown';
        if (!partnerRevenue[o.account_id]) partnerRevenue[o.account_id] = { name, total: 0, count: 0 };
        partnerRevenue[o.account_id].total += o.total || 0;
        partnerRevenue[o.account_id].count += 1;
      });
      const topPartners = Object.values(partnerRevenue)
        .sort((a, b) => b.total - a.total)
        .slice(0, 5);

      setStats({
        totalRevenue,
        totalOrders: activeOrders.length,
        activePartners: accts.filter(a => a.is_active).length,
        totalPartners: accts.length,
        pendingApplications: apps.filter(a => a.status === 'pending').length,
        totalApplications: apps.length,
        pendingOrders: ords.filter(o => o.status === 'pending').length,
        processingOrders: ords.filter(o => o.status === 'processing').length,
        shippedOrders: ords.filter(o => o.status === 'shipped').length,
        deliveredOrders: ords.filter(o => o.status === 'delivered').length,
        avgOrderValue,
        topPartners,
      });
    } catch (err) {
      console.error('Failed to fetch wholesale stats:', err);
    }

    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const formatCents = (cents: number) => '$' + (cents / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const pendingBadge = stats?.pendingApplications ? (
    <span className="ml-2 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
      {stats.pendingApplications}
    </span>
  ) : null;

  return (
    <AdminLayout title="Wholesale Management" subtitle="Manage B2B partners, applications, and wholesale orders">
      {/* Tabs */}
      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-serif text-sm tracking-wider transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-[#C9A961]/10 text-[#C9A961] border border-[#C9A961]/30'
                : 'text-[#5A4A3A] hover:text-[#8B7355] hover:bg-[#1A1A1A] border border-transparent'
            }`}
          >
            <tab.icon size={16} />
            {tab.label}
            {tab.id === 'applications' && pendingBadge}
          </button>
        ))}
      </div>

      {/* Dashboard Tab */}
      {activeTab === 'dashboard' && (
        loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={28} className="text-[#C9A961] animate-spin" />
          </div>
        ) : stats ? (
          <div>
            {/* Refresh */}
            <div className="flex justify-end mb-4">
              <button
                onClick={() => fetchStats(true)}
                disabled={refreshing}
                className="flex items-center gap-2 px-3 py-2 rounded-lg border border-[#3E2723] text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-xs tracking-wider transition-all disabled:opacity-50"
              >
                <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
                {refreshing ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-[#C9A961]/20 transition-colors">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-lg bg-[#C9A961]/10 flex items-center justify-center">
                    <DollarSign size={20} className="text-[#C9A961]" />
                  </div>
                </div>
                <p className="text-[#C9A961] font-serif text-3xl font-bold">{formatCents(stats.totalRevenue)}</p>
                <p className="text-[#5A4A3A] font-serif text-xs tracking-wider mt-1">Total Wholesale Revenue</p>
              </div>

              <button
                onClick={() => setActiveTab('accounts')}
                className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-emerald-500/20 transition-colors text-left group"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                    <Users size={20} className="text-emerald-400" />
                  </div>
                  <ArrowUpRight size={16} className="text-[#3E2723] group-hover:text-emerald-400 transition-colors" />
                </div>
                <p className="text-emerald-400 font-serif text-3xl font-bold">{stats.activePartners}</p>
                <p className="text-[#5A4A3A] font-serif text-xs tracking-wider mt-1">
                  Active Partners <span className="text-[#3E2723]">/ {stats.totalPartners} total</span>
                </p>
              </button>

              <button
                onClick={() => setActiveTab('applications')}
                className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-amber-500/20 transition-colors text-left group"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                    <FileText size={20} className="text-amber-400" />
                  </div>
                  <ArrowUpRight size={16} className="text-[#3E2723] group-hover:text-amber-400 transition-colors" />
                </div>
                <p className="text-amber-400 font-serif text-3xl font-bold">{stats.pendingApplications}</p>
                <p className="text-[#5A4A3A] font-serif text-xs tracking-wider mt-1">
                  Pending Applications <span className="text-[#3E2723]">/ {stats.totalApplications} total</span>
                </p>
              </button>

              <button
                onClick={() => setActiveTab('orders')}
                className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-blue-500/20 transition-colors text-left group"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                    <ShoppingCart size={20} className="text-blue-400" />
                  </div>
                  <ArrowUpRight size={16} className="text-[#3E2723] group-hover:text-blue-400 transition-colors" />
                </div>
                <p className="text-blue-400 font-serif text-3xl font-bold">{stats.totalOrders}</p>
                <p className="text-[#5A4A3A] font-serif text-xs tracking-wider mt-1">Total Wholesale Orders</p>
              </button>
            </div>

            {/* Order Pipeline + Top Partners */}
            <div className="grid lg:grid-cols-3 gap-6 mb-8">
              {/* Order Pipeline */}
              <div className="lg:col-span-2 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-6">
                  <Package size={18} className="text-[#C9A961]" />
                  <h3 className="text-white font-serif text-lg tracking-wide">Order Pipeline</h3>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-[#0D0D0D] border border-[#C9A961]/10 rounded-xl p-4 text-center">
                    <div className="w-10 h-10 rounded-full bg-[#C9A961]/10 flex items-center justify-center mx-auto mb-3">
                      <Clock size={18} className="text-[#C9A961]" />
                    </div>
                    <p className="text-[#C9A961] font-serif text-2xl font-bold">{stats.pendingOrders}</p>
                    <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mt-1">Pending</p>
                  </div>
                  <div className="bg-[#0D0D0D] border border-amber-500/10 rounded-xl p-4 text-center">
                    <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto mb-3">
                      <AlertCircle size={18} className="text-amber-400" />
                    </div>
                    <p className="text-amber-400 font-serif text-2xl font-bold">{stats.processingOrders}</p>
                    <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mt-1">Processing</p>
                  </div>
                  <div className="bg-[#0D0D0D] border border-blue-500/10 rounded-xl p-4 text-center">
                    <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center mx-auto mb-3">
                      <Truck size={18} className="text-blue-400" />
                    </div>
                    <p className="text-blue-400 font-serif text-2xl font-bold">{stats.shippedOrders}</p>
                    <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mt-1">Shipped</p>
                  </div>
                  <div className="bg-[#0D0D0D] border border-emerald-500/10 rounded-xl p-4 text-center">
                    <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-3">
                      <CheckCircle2 size={18} className="text-emerald-400" />
                    </div>
                    <p className="text-emerald-400 font-serif text-2xl font-bold">{stats.deliveredOrders}</p>
                    <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mt-1">Delivered</p>
                  </div>
                </div>

                {/* Avg Order Value */}
                <div className="mt-6 pt-4 border-t border-[#3E2723]/30 flex items-center justify-between">
                  <div>
                    <p className="text-[#5A4A3A] font-serif text-xs tracking-wider">Average Order Value</p>
                    <p className="text-[#C9A961] font-serif text-xl font-bold">{formatCents(stats.avgOrderValue)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[#5A4A3A] font-serif text-xs tracking-wider">Orders Needing Action</p>
                    <p className="text-amber-400 font-serif text-xl font-bold">{stats.pendingOrders + stats.processingOrders}</p>
                  </div>
                </div>
              </div>

              {/* Top Partners */}
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
                <div className="flex items-center gap-3 p-5 border-b border-[#3E2723]/40">
                  <Crown size={18} className="text-[#C9A961]" />
                  <h3 className="text-white font-serif text-sm tracking-wide">Top Partners</h3>
                </div>

                {stats.topPartners.length === 0 ? (
                  <div className="p-8 text-center">
                    <Building2 size={28} className="text-[#3E2723] mx-auto mb-2" />
                    <p className="text-[#5A4A3A] font-serif text-xs">No wholesale orders yet</p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#3E2723]/20">
                    {stats.topPartners.map((partner, idx) => (
                      <div key={idx} className="flex items-center gap-3 p-4 hover:bg-[#0D0D0D]/30 transition-colors">
                        <div className="w-7 h-7 rounded-full bg-[#0D0D0D] border border-[#3E2723] flex items-center justify-center flex-shrink-0">
                          <span className={`font-serif text-xs font-bold ${idx < 3 ? 'text-[#C9A961]' : 'text-[#5A4A3A]'}`}>
                            {idx + 1}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[#D4C5A9] font-serif text-xs truncate">{partner.name}</p>
                          <p className="text-[#5A4A3A] font-serif text-[10px]">{partner.count} order{partner.count !== 1 ? 's' : ''}</p>
                        </div>
                        <span className="text-[#C9A961] font-serif text-xs font-bold flex-shrink-0">
                          {formatCents(partner.total)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={() => setActiveTab('applications')}
                className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-[#C9A961]/20 transition-all text-left group"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
                    <FileText size={16} className="text-amber-400" />
                  </div>
                  <ArrowUpRight size={14} className="text-[#3E2723] group-hover:text-[#C9A961] transition-colors ml-auto" />
                </div>
                <h4 className="text-[#D4C5A9] font-serif text-sm font-semibold mb-1">Review Applications</h4>
                <p className="text-[#5A4A3A] font-serif text-xs">
                  {stats.pendingApplications > 0
                    ? `${stats.pendingApplications} application${stats.pendingApplications !== 1 ? 's' : ''} waiting for review`
                    : 'All applications have been reviewed'}
                </p>
              </button>

              <button
                onClick={() => setActiveTab('orders')}
                className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-[#C9A961]/20 transition-all text-left group"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                    <Package size={16} className="text-blue-400" />
                  </div>
                  <ArrowUpRight size={14} className="text-[#3E2723] group-hover:text-[#C9A961] transition-colors ml-auto" />
                </div>
                <h4 className="text-[#D4C5A9] font-serif text-sm font-semibold mb-1">Process Orders</h4>
                <p className="text-[#5A4A3A] font-serif text-xs">
                  {stats.pendingOrders > 0
                    ? `${stats.pendingOrders} order${stats.pendingOrders !== 1 ? 's' : ''} need processing`
                    : 'No pending orders'}
                </p>
              </button>

              <button
                onClick={() => setActiveTab('accounts')}
                className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-[#C9A961]/20 transition-all text-left group"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                    <Users size={16} className="text-emerald-400" />
                  </div>
                  <ArrowUpRight size={14} className="text-[#3E2723] group-hover:text-[#C9A961] transition-colors ml-auto" />
                </div>
                <h4 className="text-[#D4C5A9] font-serif text-sm font-semibold mb-1">Manage Partners</h4>
                <p className="text-[#5A4A3A] font-serif text-xs">
                  {stats.activePartners} active partner{stats.activePartners !== 1 ? 's' : ''} in your network
                </p>
              </button>
            </div>
          </div>
        ) : null
      )}

      {/* Applications Tab */}
      {activeTab === 'applications' && <WholesaleApplicationsPanel />}

      {/* Accounts Tab */}
      {activeTab === 'accounts' && <WholesaleAccountsPanel />}
      {/* Orders Tab */}
      {activeTab === 'orders' && <WholesaleOrdersPanel />}

      {/* Credit Management Tab */}
      {activeTab === 'credit' && <WholesaleCreditPanel />}
    </AdminLayout>
  );
}
