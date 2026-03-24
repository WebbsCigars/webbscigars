import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import WholesalePortalLayout from '@/components/WholesalePortalLayout';
import { useWholesaleAuth } from '@/contexts/WholesaleAuthContext';
import { supabase } from '@/lib/supabase';
import {
  Package, ShoppingCart, DollarSign, TrendingUp, Clock,
  ArrowRight, CheckCircle2, Truck, AlertCircle, BarChart3, CreditCard, AlertTriangle
} from 'lucide-react';

interface OrderSummary {
  total_orders: number;
  total_spent: number;
  pending_orders: number;
  recent_orders: any[];
}

export default function WholesaleDashboard() {
  const { account } = useWholesaleAuth();
  const [summary, setSummary] = useState<OrderSummary>({
    total_orders: 0,
    total_spent: 0,
    pending_orders: 0,
    recent_orders: [],
  });
  const [loading, setLoading] = useState(true);
  const [overdueCount, setOverdueCount] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      if (!account) return;

      const [{ data: orders }, { data: overdueOrders }] = await Promise.all([
        supabase
          .from('wholesale_orders')
          .select('*')
          .eq('account_id', account.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('wholesale_orders')
          .select('id')
          .eq('account_id', account.id)
          .eq('payment_status', 'overdue'),
      ]);

      if (orders) {
        setSummary({
          total_orders: orders.length,
          total_spent: orders.reduce((sum, o) => sum + (o.total || 0), 0),
          pending_orders: orders.filter(o => ['pending', 'processing'].includes(o.status)).length,
          recent_orders: orders.slice(0, 5),
        });
      }
      setOverdueCount(overdueOrders?.length || 0);
      setLoading(false);
    };
    fetchData();
  }, [account]);

  const formatCents = (cents: number) => '$' + (cents / 100).toFixed(2);

  const creditLimit = account?.credit_limit || 0;
  const creditBalance = account?.credit_balance || 0;
  const usedCredit = creditLimit - creditBalance;
  const utilizationPercent = creditLimit > 0 ? Math.round((usedCredit / creditLimit) * 100) : 0;
  const paymentTerms = account?.payment_terms_days || 30;

  const statusIcon = (status: string) => {
    switch (status) {
      case 'delivered': return <CheckCircle2 size={14} className="text-emerald-400" />;
      case 'shipped': return <Truck size={14} className="text-blue-400" />;
      case 'processing': return <Clock size={14} className="text-amber-400" />;
      case 'pending': return <AlertCircle size={14} className="text-[#C9A961]" />;
      default: return <Clock size={14} className="text-[#5A4A3A]" />;
    }
  };

  const statusColor = (status: string) => {
    switch (status) {
      case 'delivered': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'shipped': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'processing': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'pending': return 'bg-[#C9A961]/10 text-[#C9A961] border-[#C9A961]/20';
      case 'cancelled': return 'bg-red-500/10 text-red-400 border-red-500/20';
      default: return 'bg-[#3E2723]/50 text-[#8B7355] border-[#3E2723]';
    }
  };

  return (
    <WholesalePortalLayout>
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="font-serif text-2xl lg:text-3xl text-white tracking-wide mb-2">
            Welcome back, <span className="text-[#C9A961]">{account?.contact_name?.split(' ')[0]}</span>
          </h1>
          <p className="font-serif text-[#8B7355] text-sm">
            {account?.business_name} — {account?.pricing_tier?.charAt(0).toUpperCase()}{account?.pricing_tier?.slice(1)} Tier Partner
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Orders', value: summary.total_orders.toString(), icon: Package, color: 'text-[#C9A961]' },
            { label: 'Total Spent', value: formatCents(summary.total_spent), icon: DollarSign, color: 'text-emerald-400' },
            { label: 'Pending Orders', value: summary.pending_orders.toString(), icon: Clock, color: 'text-amber-400' },
            { label: 'Your Discount', value: `${account?.discount_percent || 0}%`, icon: TrendingUp, color: 'text-[#C9A961]' },
          ].map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div key={i} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-[#C9A961]/20 transition-all">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-[#0D0D0D] flex items-center justify-center">
                    <Icon size={18} className={stat.color} />
                  </div>
                </div>
                <p className="font-serif text-xl lg:text-2xl text-white font-bold">{stat.value}</p>
                <p className="font-serif text-[#5A4A3A] text-xs tracking-[0.1em] uppercase mt-1">{stat.label}</p>
              </div>
            );
          })}
        </div>

        {/* Credit Balance Card */}
        <Link
          to="/wholesale/portal/credit"
          className="block bg-gradient-to-br from-[#1A1A1A] to-[#141414] border border-[#C9A961]/20 rounded-xl p-6 mb-8 hover:border-[#C9A961]/40 transition-all group"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#C9A961]/10 flex items-center justify-center">
                <CreditCard size={20} className="text-[#C9A961]" />
              </div>
              <div>
                <h3 className="font-serif text-white text-lg">Credit Balance</h3>
                <p className="font-serif text-[#5A4A3A] text-xs">Net {paymentTerms} Payment Terms</p>
              </div>
            </div>
            {overdueCount > 0 && (
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 font-serif text-xs">
                <AlertTriangle size={12} /> {overdueCount} overdue
              </span>
            )}
            <ArrowRight size={16} className="text-[#3E2723] group-hover:text-[#C9A961] transition-colors" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-[#C9A961] font-serif text-2xl font-bold">{formatCents(creditBalance)}</p>
              <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mt-1">Available</p>
            </div>
            <div>
              <p className="text-[#D4C5A9] font-serif text-2xl font-bold">{formatCents(creditLimit)}</p>
              <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mt-1">Credit Limit</p>
            </div>
            <div>
              <p className="text-amber-400 font-serif text-2xl font-bold">{formatCents(usedCredit)}</p>
              <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mt-1">Outstanding</p>
            </div>
          </div>
          <div className="mt-4">
            <div className="flex justify-between text-[10px] font-serif text-[#5A4A3A] mb-1">
              <span>{utilizationPercent}% credit used</span>
              <span>{formatCents(creditLimit)} limit</span>
            </div>
            <div className="w-full h-2 bg-[#0D0D0D] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  utilizationPercent > 80 ? 'bg-red-500' : utilizationPercent > 50 ? 'bg-amber-500' : 'bg-[#C9A961]'
                }`}
                style={{ width: `${Math.min(utilizationPercent, 100)}%` }}
              />
            </div>
          </div>
        </Link>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          <Link to="/wholesale/portal/catalog" className="bg-gradient-to-br from-[#1A1A1A] to-[#141414] border border-[#3E2723]/50 rounded-xl p-6 hover:border-[#C9A961]/30 transition-all group">
            <Package size={24} className="text-[#C9A961] mb-3" />
            <h3 className="font-serif text-white text-lg mb-1">Browse Catalog</h3>
            <p className="font-serif text-[#5A4A3A] text-xs mb-3">View products with your wholesale pricing</p>
            <span className="inline-flex items-center gap-1 text-[#C9A961] font-serif text-xs tracking-[0.1em] group-hover:gap-2 transition-all">View Products <ArrowRight size={12} /></span>
          </Link>
          <Link to="/wholesale/portal/order" className="bg-gradient-to-br from-[#1A1A1A] to-[#141414] border border-[#C9A961]/20 rounded-xl p-6 hover:border-[#C9A961]/40 transition-all group">
            <ShoppingCart size={24} className="text-[#C9A961] mb-3" />
            <h3 className="font-serif text-white text-lg mb-1">Place New Order</h3>
            <p className="font-serif text-[#5A4A3A] text-xs mb-3">Order on credit — Net {paymentTerms} terms</p>
            <span className="inline-flex items-center gap-1 text-[#C9A961] font-serif text-xs tracking-[0.1em] group-hover:gap-2 transition-all">Start Order <ArrowRight size={12} /></span>
          </Link>
          <Link to="/wholesale/portal/orders" className="bg-gradient-to-br from-[#1A1A1A] to-[#141414] border border-[#3E2723]/50 rounded-xl p-6 hover:border-[#C9A961]/30 transition-all group">
            <BarChart3 size={24} className="text-[#C9A961] mb-3" />
            <h3 className="font-serif text-white text-lg mb-1">Order History</h3>
            <p className="font-serif text-[#5A4A3A] text-xs mb-3">Track and manage your wholesale orders</p>
            <span className="inline-flex items-center gap-1 text-[#C9A961] font-serif text-xs tracking-[0.1em] group-hover:gap-2 transition-all">View Orders <ArrowRight size={12} /></span>
          </Link>
        </div>

        {/* Account Info + Recent Orders */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6">
            <h3 className="font-serif text-white text-lg mb-4">Account Details</h3>
            <div className="space-y-3">
              {[
                { label: 'Business', value: account?.business_name },
                { label: 'Contact', value: account?.contact_name },
                { label: 'Email', value: account?.email },
                { label: 'Type', value: account?.business_type?.charAt(0).toUpperCase() + (account?.business_type?.slice(1) || '') },
                { label: 'Tier', value: (account?.pricing_tier?.charAt(0).toUpperCase() || '') + (account?.pricing_tier?.slice(1) || '') },
                { label: 'Discount', value: `${account?.discount_percent}% off retail` },
                { label: 'Payment', value: `Net ${paymentTerms}` },
                { label: 'Credit Limit', value: formatCents(creditLimit) },
              ].map((item, i) => (
                <div key={i} className="flex justify-between items-center">
                  <span className="text-[#5A4A3A] font-serif text-xs tracking-[0.1em] uppercase">{item.label}</span>
                  <span className="text-[#D4C5A9] font-serif text-sm">{item.value}</span>
                </div>
              ))}
            </div>
            <Link to="/wholesale/portal/settings" className="block mt-4 text-center text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase hover:text-[#D4B872] transition-colors">
              Manage Account
            </Link>
          </div>

          <div className="lg:col-span-2 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-white text-lg">Recent Orders</h3>
              <Link to="/wholesale/portal/orders" className="text-[#C9A961] font-serif text-xs tracking-[0.1em] hover:text-[#D4B872] transition-colors">View All</Link>
            </div>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin w-6 h-6 border-2 border-[#C9A961] border-t-transparent rounded-full" />
              </div>
            ) : summary.recent_orders.length === 0 ? (
              <div className="text-center py-12">
                <Package size={32} className="text-[#3E2723] mx-auto mb-3" />
                <p className="text-[#5A4A3A] font-serif text-sm mb-4">No orders yet</p>
                <Link to="/wholesale/portal/order" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C9A961]/10 border border-[#C9A961]/30 text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase rounded-lg hover:bg-[#C9A961]/15 transition-all">
                  Place First Order <ArrowRight size={12} />
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {summary.recent_orders.map(order => (
                  <div key={order.id} className="flex items-center justify-between bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-4 hover:border-[#3E2723] transition-all">
                    <div className="flex items-center gap-3">
                      {statusIcon(order.status)}
                      <div>
                        <p className="text-[#D4C5A9] font-serif text-sm font-semibold">{order.order_number || order.id.slice(0, 8)}</p>
                        <p className="text-[#5A4A3A] font-serif text-xs">
                          {new Date(order.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md border font-serif text-[10px] tracking-[0.15em] uppercase ${statusColor(order.status)}`}>
                        {order.status}
                      </span>
                      <p className="text-[#C9A961] font-serif text-sm font-bold">{formatCents(order.total)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </WholesalePortalLayout>
  );
}
