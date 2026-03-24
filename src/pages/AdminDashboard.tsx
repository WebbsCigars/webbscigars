import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/AdminLayout';
import {
  DollarSign, ShoppingCart, AlertTriangle, Star, TrendingUp,
  TrendingDown, Package, ArrowUpRight, Clock, CreditCard,
  Truck, CheckCircle, XCircle, RefreshCw, Eye, BarChart3,
  Users, Tag, Gift, Crown, ChevronRight, Loader2
} from 'lucide-react';

interface DashboardStats {
  todayOrders: number;
  todayRevenue: number;
  yesterdayOrders: number;
  yesterdayRevenue: number;
  lowStockCount: number;
  outOfStockCount: number;
  pendingReviewCount: number;
  totalCustomers: number;
  totalProducts: number;
  activeDiscounts: number;
}

interface RecentOrder {
  id: string;
  status: string;
  total: number;
  created_at: string;
  customer_name: string;
  customer_email: string;
  item_count: number;
}

interface DailyRevenue {
  date: string;
  revenue: number;
  orders: number;
}

interface TopProduct {
  product_id: string;
  product_name: string;
  total_sold: number;
  total_revenue: number;
  image?: string;
}

const STATUS_CONFIG: Record<string, { icon: React.ReactNode; label: string; color: string; bg: string; border: string }> = {
  pending: { icon: <Clock size={12} />, label: 'Pending', color: 'text-yellow-400', bg: 'bg-yellow-900/20', border: 'border-yellow-500/20' },
  paid: { icon: <CreditCard size={12} />, label: 'Paid', color: 'text-blue-400', bg: 'bg-blue-900/20', border: 'border-blue-500/20' },
  shipped: { icon: <Truck size={12} />, label: 'Shipped', color: 'text-purple-400', bg: 'bg-purple-900/20', border: 'border-purple-500/20' },
  delivered: { icon: <CheckCircle size={12} />, label: 'Delivered', color: 'text-green-400', bg: 'bg-green-900/20', border: 'border-green-500/20' },
  cancelled: { icon: <XCircle size={12} />, label: 'Cancelled', color: 'text-red-400', bg: 'bg-red-900/20', border: 'border-red-500/20' },
  refunded: { icon: <RefreshCw size={12} />, label: 'Refunded', color: 'text-orange-400', bg: 'bg-orange-900/20', border: 'border-orange-500/20' },
};

function StatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-serif font-semibold tracking-wider uppercase ${config.bg} border ${config.border} ${config.color}`}>
      {config.icon} {config.label}
    </span>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    todayOrders: 0, todayRevenue: 0, yesterdayOrders: 0, yesterdayRevenue: 0,
    lowStockCount: 0, outOfStockCount: 0, pendingReviewCount: 0,
    totalCustomers: 0, totalProducts: 0, activeDiscounts: 0,
  });
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [dailyRevenue, setDailyRevenue] = useState<DailyRevenue[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const LOW_STOCK_THRESHOLD = 5;

  const fetchDashboardData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const yesterdayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).toISOString();
      const thirtyDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30).toISOString();

      // Fetch all data in parallel
      const [
        ordersRes,
        productsRes,
        variantsRes,
        reviewsRes,
        customersRes,
        discountsRes,
        orderItemsRes,
      ] = await Promise.all([
        supabase.from('ecom_orders').select('id, status, total, subtotal, tax, shipping, created_at, customer_id, shipping_address').order('created_at', { ascending: false }),
        supabase.from('ecom_products').select('id, name, sku, price, inventory_qty, images, status, has_variants').eq('status', 'active'),
        supabase.from('ecom_product_variants').select('id, product_id, inventory_qty, price'),
        supabase.from('ecom_reviews').select('id, status').eq('status', 'pending'),

        supabase.from('ecom_customers').select('id, email, name'),
        supabase.from('ecom_discount_codes').select('id, active').eq('active', true),
        supabase.from('ecom_order_items').select('id, order_id, product_id, product_name, quantity, unit_price, total'),
      ]);

      const orders = ordersRes.data || [];
      const products = productsRes.data || [];
      const variants = variantsRes.data || [];
      const reviews = reviewsRes.data || [];
      const customers = customersRes.data || [];
      const discounts = discountsRes.data || [];
      const orderItems = orderItemsRes.data || [];

      // Today's stats
      const todayOrders = orders.filter(o => o.created_at >= todayStart && o.status !== 'cancelled' && o.status !== 'refunded');
      const yesterdayOrders = orders.filter(o => o.created_at >= yesterdayStart && o.created_at < todayStart && o.status !== 'cancelled' && o.status !== 'refunded');

      // Low stock calculation
      let lowStockCount = 0;
      let outOfStockCount = 0;

      products.forEach(p => {
        if (p.has_variants) {
          const pVariants = variants.filter(v => v.product_id === p.id);
          pVariants.forEach(v => {
            if (v.inventory_qty === 0) outOfStockCount++;
            else if (v.inventory_qty != null && v.inventory_qty > 0 && v.inventory_qty < LOW_STOCK_THRESHOLD) lowStockCount++;
          });
        } else {
          if (p.inventory_qty === 0) outOfStockCount++;
          else if (p.inventory_qty != null && p.inventory_qty > 0 && p.inventory_qty < LOW_STOCK_THRESHOLD) lowStockCount++;
        }
      });

      setStats({
        todayOrders: todayOrders.length,
        todayRevenue: todayOrders.reduce((sum, o) => sum + (o.total || 0), 0),
        yesterdayOrders: yesterdayOrders.length,
        yesterdayRevenue: yesterdayOrders.reduce((sum, o) => sum + (o.total || 0), 0),
        lowStockCount,
        outOfStockCount,
        pendingReviewCount: reviews.length,
        totalCustomers: customers.length,
        totalProducts: products.length,
        activeDiscounts: discounts.length,
      });

      // Recent orders (last 10)
      const recent = orders.slice(0, 10).map(order => {
        const addr = order.shipping_address;
        const custName = addr?.name || 'Unknown';
        const custEmail = addr?.email || '';
        const itemCount = orderItems.filter(i => i.order_id === order.id).length;
        return {
          id: order.id,
          status: order.status,
          total: order.total,
          created_at: order.created_at,
          customer_name: custName,
          customer_email: custEmail,
          item_count: itemCount,
        };
      });
      setRecentOrders(recent);

      // Daily revenue for last 30 days
      const dailyMap: Record<string, { revenue: number; orders: number }> = {};
      for (let i = 0; i < 30; i++) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (29 - i));
        const key = d.toISOString().split('T')[0];
        dailyMap[key] = { revenue: 0, orders: 0 };
      }

      orders.forEach(order => {
        if (order.status === 'cancelled' || order.status === 'refunded') return;
        const dateKey = order.created_at.split('T')[0];
        if (dailyMap[dateKey]) {
          dailyMap[dateKey].revenue += order.total || 0;
          dailyMap[dateKey].orders += 1;
        }
      });

      const dailyArr = Object.entries(dailyMap).map(([date, data]) => ({
        date,
        revenue: data.revenue,
        orders: data.orders,
      }));
      setDailyRevenue(dailyArr);

      // Top selling products
      const productSales: Record<string, { name: string; qty: number; revenue: number; image?: string }> = {};
      orderItems.forEach(item => {
        const key = item.product_id || item.product_name;
        if (!productSales[key]) {
          const prod = products.find(p => p.id === item.product_id);
          productSales[key] = {
            name: item.product_name,
            qty: 0,
            revenue: 0,
            image: prod?.images?.[0],
          };
        }
        productSales[key].qty += item.quantity;
        productSales[key].revenue += item.total;
      });

      const topProds = Object.entries(productSales)
        .map(([id, data]) => ({
          product_id: id,
          product_name: data.name,
          total_sold: data.qty,
          total_revenue: data.revenue,
          image: data.image,
        }))
        .sort((a, b) => b.total_revenue - a.total_revenue)
        .slice(0, 8);

      setTopProducts(topProds);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    }

    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Revenue chart calculations
  const maxRevenue = useMemo(() => Math.max(...dailyRevenue.map(d => d.revenue), 1), [dailyRevenue]);
  const totalRevenue30d = useMemo(() => dailyRevenue.reduce((s, d) => s + d.revenue, 0), [dailyRevenue]);
  const totalOrders30d = useMemo(() => dailyRevenue.reduce((s, d) => s + d.orders, 0), [dailyRevenue]);

  const revenueChange = stats.yesterdayRevenue > 0
    ? ((stats.todayRevenue - stats.yesterdayRevenue) / stats.yesterdayRevenue * 100).toFixed(0)
    : stats.todayRevenue > 0 ? '+100' : '0';

  const ordersChange = stats.yesterdayOrders > 0
    ? ((stats.todayOrders - stats.yesterdayOrders) / stats.yesterdayOrders * 100).toFixed(0)
    : stats.todayOrders > 0 ? '+100' : '0';

  if (loading) {
    return (
      <AdminLayout title="Dashboard" subtitle="Loading...">
        <div className="flex items-center justify-center py-32">
          <div className="text-center">
            <Loader2 size={32} className="text-[#C9A961] animate-spin mx-auto mb-4" />
            <p className="text-[#8B7355] font-serif">Loading dashboard data...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Dashboard" subtitle="Overview of your store performance">
      {/* Refresh button */}
      <div className="flex justify-end mb-6">
        <button
          onClick={() => fetchDashboardData(true)}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[#3E2723] text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-xs tracking-wider transition-all disabled:opacity-50"
        >
          <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh Data'}
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {/* Today's Orders */}
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-[#3E2723] transition-colors">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-lg bg-blue-900/20 flex items-center justify-center">
              <ShoppingCart size={20} className="text-blue-400" />
            </div>
            <div className={`flex items-center gap-1 text-xs font-serif ${Number(ordersChange) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {Number(ordersChange) >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {ordersChange}%
            </div>
          </div>
          <p className="text-white font-serif text-3xl font-bold">{stats.todayOrders}</p>
          <p className="text-[#5A4A3A] font-serif text-xs tracking-wider mt-1">Today's Orders</p>
        </div>

        {/* Today's Revenue */}
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-[#3E2723] transition-colors">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-lg bg-[#C9A961]/10 flex items-center justify-center">
              <DollarSign size={20} className="text-[#C9A961]" />
            </div>
            <div className={`flex items-center gap-1 text-xs font-serif ${Number(revenueChange) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {Number(revenueChange) >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {revenueChange}%
            </div>
          </div>
          <p className="text-[#C9A961] font-serif text-3xl font-bold">${(stats.todayRevenue / 100).toFixed(2)}</p>
          <p className="text-[#5A4A3A] font-serif text-xs tracking-wider mt-1">Today's Revenue</p>
        </div>

        {/* Low Stock Alerts */}
        <Link to="/admin/inventory" className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-amber-500/30 transition-colors group">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-lg bg-amber-900/20 flex items-center justify-center">
              <AlertTriangle size={20} className="text-amber-400" />
            </div>
            <ArrowUpRight size={16} className="text-[#3E2723] group-hover:text-amber-400 transition-colors" />
          </div>
          <p className="text-amber-400 font-serif text-3xl font-bold">{stats.lowStockCount + stats.outOfStockCount}</p>
          <p className="text-[#5A4A3A] font-serif text-xs tracking-wider mt-1">
            Stock Alerts <span className="text-red-400/70">({stats.outOfStockCount} out)</span>
          </p>
        </Link>

        {/* Pending Reviews */}
        <Link to="/admin/reviews" className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-purple-500/30 transition-colors group">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-lg bg-purple-900/20 flex items-center justify-center">
              <Star size={20} className="text-purple-400" />
            </div>
            <ArrowUpRight size={16} className="text-[#3E2723] group-hover:text-purple-400 transition-colors" />
          </div>
          <p className="text-purple-400 font-serif text-3xl font-bold">{stats.pendingReviewCount}</p>
          <p className="text-[#5A4A3A] font-serif text-xs tracking-wider mt-1">Pending Reviews</p>
        </Link>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
        {[
          { label: 'Orders', href: '/admin/orders', icon: ShoppingCart, color: 'text-blue-400', bg: 'bg-blue-900/10 hover:bg-blue-900/20 border-blue-500/10' },
          { label: 'Inventory', href: '/admin/inventory', icon: Package, color: 'text-emerald-400', bg: 'bg-emerald-900/10 hover:bg-emerald-900/20 border-emerald-500/10' },
          { label: 'Discounts', href: '/admin/discounts', icon: Tag, color: 'text-[#C9A961]', bg: 'bg-[#C9A961]/5 hover:bg-[#C9A961]/10 border-[#C9A961]/10' },
          { label: 'Reviews', href: '/admin/reviews', icon: Star, color: 'text-purple-400', bg: 'bg-purple-900/10 hover:bg-purple-900/20 border-purple-500/10' },
          { label: 'Gift Cards', href: '/admin/gift-cards', icon: Gift, color: 'text-pink-400', bg: 'bg-pink-900/10 hover:bg-pink-900/20 border-pink-500/10' },
          { label: 'Loyalty', href: '/admin/loyalty', icon: Crown, color: 'text-amber-400', bg: 'bg-amber-900/10 hover:bg-amber-900/20 border-amber-500/10' },
        ].map(action => (
          <Link
            key={action.href}
            to={action.href}
            className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all ${action.bg}`}
          >
            <action.icon size={22} className={action.color} />
            <span className="font-serif text-xs tracking-wider text-[#D4C5A9]">{action.label}</span>
          </Link>
        ))}
      </div>

      {/* Revenue Chart + Stats */}
      <div className="grid lg:grid-cols-3 gap-6 mb-8">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-white font-serif text-lg tracking-wide">Revenue</h3>
              <p className="text-[#5A4A3A] font-serif text-xs mt-1">Last 30 days</p>
            </div>
            <div className="text-right">
              <p className="text-[#C9A961] font-serif text-2xl font-bold">${(totalRevenue30d / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              <p className="text-[#5A4A3A] font-serif text-xs">{totalOrders30d} orders</p>
            </div>
          </div>

          {/* Bar Chart */}
          <div className="flex items-end gap-[2px] h-40">
            {dailyRevenue.map((day, idx) => {
              const height = maxRevenue > 0 ? (day.revenue / maxRevenue) * 100 : 0;
              const isToday = idx === dailyRevenue.length - 1;
              return (
                <div
                  key={day.date}
                  className="flex-1 group relative"
                  title={`${new Date(day.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: $${(day.revenue / 100).toFixed(2)} (${day.orders} orders)`}
                >
                  <div
                    className={`w-full rounded-t transition-all duration-300 ${
                      isToday
                        ? 'bg-gradient-to-t from-[#C9A961] to-[#D4B872]'
                        : day.revenue > 0
                        ? 'bg-gradient-to-t from-[#C9A961]/40 to-[#C9A961]/60 group-hover:from-[#C9A961]/60 group-hover:to-[#C9A961]/80'
                        : 'bg-[#3E2723]/30'
                    }`}
                    style={{ height: `${Math.max(height, 2)}%` }}
                  />
                  {/* Tooltip */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-10 pointer-events-none">
                    <div className="bg-[#0D0D0D] border border-[#3E2723] rounded-lg px-3 py-2 shadow-xl whitespace-nowrap">
                      <p className="text-[#D4C5A9] font-serif text-xs font-bold">
                        {new Date(day.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </p>
                      <p className="text-[#C9A961] font-serif text-xs">${(day.revenue / 100).toFixed(2)}</p>
                      <p className="text-[#5A4A3A] font-serif text-[10px]">{day.orders} order{day.orders !== 1 ? 's' : ''}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* X-axis labels */}
          <div className="flex justify-between mt-2">
            <span className="text-[#5A4A3A] font-serif text-[10px]">
              {dailyRevenue[0] && new Date(dailyRevenue[0].date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
            <span className="text-[#5A4A3A] font-serif text-[10px]">
              {dailyRevenue[14] && new Date(dailyRevenue[14].date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
            <span className="text-[#C9A961] font-serif text-[10px] font-bold">Today</span>
          </div>
        </div>

        {/* Side Stats */}
        <div className="space-y-4">
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-4">
              <BarChart3 size={18} className="text-[#C9A961]" />
              <h3 className="text-white font-serif text-sm tracking-wide">Store Overview</h3>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[#8B7355] font-serif text-sm">Total Products</span>
                <span className="text-[#D4C5A9] font-serif text-sm font-bold">{stats.totalProducts}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8B7355] font-serif text-sm">Total Customers</span>
                <span className="text-[#D4C5A9] font-serif text-sm font-bold">{stats.totalCustomers}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8B7355] font-serif text-sm">Active Discounts</span>
                <span className="text-[#D4C5A9] font-serif text-sm font-bold">{stats.activeDiscounts}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8B7355] font-serif text-sm">Low Stock Items</span>
                <span className="text-amber-400 font-serif text-sm font-bold">{stats.lowStockCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8B7355] font-serif text-sm">Out of Stock</span>
                <span className="text-red-400 font-serif text-sm font-bold">{stats.outOfStockCount}</span>
              </div>
            </div>
          </div>

          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-4">
              <Users size={18} className="text-[#C9A961]" />
              <h3 className="text-white font-serif text-sm tracking-wide">Yesterday</h3>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[#8B7355] font-serif text-sm">Orders</span>
                <span className="text-[#D4C5A9] font-serif text-sm font-bold">{stats.yesterdayOrders}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8B7355] font-serif text-sm">Revenue</span>
                <span className="text-[#C9A961] font-serif text-sm font-bold">${(stats.yesterdayRevenue / 100).toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Orders + Top Products */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-2 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-[#3E2723]/40">
            <div className="flex items-center gap-3">
              <ShoppingCart size={18} className="text-[#C9A961]" />
              <h3 className="text-white font-serif text-lg tracking-wide">Recent Orders</h3>
            </div>
            <Link
              to="/admin/orders"
              className="flex items-center gap-1 text-[#8B7355] hover:text-[#C9A961] font-serif text-xs tracking-wider transition-colors"
            >
              View All <ChevronRight size={14} />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="p-8 text-center">
              <ShoppingCart size={32} className="text-[#3E2723] mx-auto mb-3" />
              <p className="text-[#5A4A3A] font-serif text-sm">No orders yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#3E2723]/30">
                    <th className="text-left p-3 px-5 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Order</th>
                    <th className="text-left p-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Customer</th>
                    <th className="text-left p-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Status</th>
                    <th className="text-left p-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Date</th>
                    <th className="text-right p-3 px-5 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map(order => (
                    <tr key={order.id} className="border-b border-[#3E2723]/20 hover:bg-[#0D0D0D]/30 transition-colors">
                      <td className="p-3 px-5">
                        <span className="text-[#D4C5A9] font-mono text-xs">#{order.id.slice(0, 8).toUpperCase()}</span>
                      </td>
                      <td className="p-3">
                        <p className="text-[#D4C5A9] font-serif text-sm truncate max-w-[150px]">{order.customer_name}</p>
                        <p className="text-[#5A4A3A] font-serif text-[10px] truncate max-w-[150px]">{order.customer_email}</p>
                      </td>
                      <td className="p-3">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <p className="text-[#8B7355] font-serif text-xs">
                          {new Date(order.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </p>
                        <p className="text-[#3E2723] font-serif text-[10px]">
                          {new Date(order.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </td>
                      <td className="p-3 px-5 text-right">
                        <span className="text-[#C9A961] font-serif text-sm font-bold">${(order.total / 100).toFixed(2)}</span>
                        <p className="text-[#5A4A3A] font-serif text-[10px]">{order.item_count} item{order.item_count !== 1 ? 's' : ''}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Top Selling Products */}
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-[#3E2723]/40">
            <div className="flex items-center gap-3">
              <TrendingUp size={18} className="text-[#C9A961]" />
              <h3 className="text-white font-serif text-sm tracking-wide">Top Products</h3>
            </div>
            <Link
              to="/shop"
              className="flex items-center gap-1 text-[#8B7355] hover:text-[#C9A961] font-serif text-xs tracking-wider transition-colors"
            >
              <Eye size={12} />
            </Link>
          </div>

          {topProducts.length === 0 ? (
            <div className="p-8 text-center">
              <Package size={32} className="text-[#3E2723] mx-auto mb-3" />
              <p className="text-[#5A4A3A] font-serif text-sm">No sales data yet</p>
            </div>
          ) : (
            <div className="divide-y divide-[#3E2723]/20">
              {topProducts.map((product, idx) => (
                <div key={product.product_id} className="flex items-center gap-3 p-4 hover:bg-[#0D0D0D]/30 transition-colors">
                  <div className="w-7 h-7 rounded-full bg-[#0D0D0D] border border-[#3E2723] flex items-center justify-center flex-shrink-0">
                    <span className={`font-serif text-xs font-bold ${idx < 3 ? 'text-[#C9A961]' : 'text-[#5A4A3A]'}`}>
                      {idx + 1}
                    </span>
                  </div>
                  {product.image ? (
                    <img src={product.image} alt={product.product_name} className="w-9 h-9 rounded object-cover border border-[#3E2723]/50 flex-shrink-0" />
                  ) : (
                    <div className="w-9 h-9 rounded bg-[#3E2723]/30 flex items-center justify-center flex-shrink-0">
                      <Package size={14} className="text-[#5A4A3A]" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-[#D4C5A9] font-serif text-xs truncate">{product.product_name}</p>
                    <p className="text-[#5A4A3A] font-serif text-[10px]">{product.total_sold} sold</p>
                  </div>
                  <span className="text-[#C9A961] font-serif text-xs font-bold flex-shrink-0">
                    ${(product.total_revenue / 100).toFixed(0)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
