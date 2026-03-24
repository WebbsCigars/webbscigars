import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import {
  Search, Package, Truck, CheckCircle, Clock, XCircle,
  MapPin, Mail, ChevronDown, ChevronUp, ArrowLeft,
  ShoppingBag, Calendar, Hash, CreditCard, AlertCircle, RefreshCw
} from 'lucide-react';

interface OrderItem {
  id: string;
  product_name: string;
  variant_title?: string;
  sku?: string;
  quantity: number;
  unit_price: number;
  total: number;
  product_id?: string;
}

interface Order {
  id: string;
  status: string;
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  shipping_address: any;
  stripe_payment_intent_id?: string;
  stripe_checkout_session_id?: string;
  notes?: string;
  created_at: string;
  updated_at?: string;
  customer_id?: string;
  items?: OrderItem[];
}

const STATUS_CONFIG: Record<string, { icon: React.ReactNode; label: string; color: string; bg: string; border: string }> = {
  pending: {
    icon: <Clock size={16} />,
    label: 'Pending',
    color: 'text-yellow-400',
    bg: 'bg-yellow-900/20',
    border: 'border-yellow-500/20',
  },
  paid: {
    icon: <CreditCard size={16} />,
    label: 'Paid',
    color: 'text-blue-400',
    bg: 'bg-blue-900/20',
    border: 'border-blue-500/20',
  },
  shipped: {
    icon: <Truck size={16} />,
    label: 'Shipped',
    color: 'text-purple-400',
    bg: 'bg-purple-900/20',
    border: 'border-purple-500/20',
  },
  delivered: {
    icon: <CheckCircle size={16} />,
    label: 'Delivered',
    color: 'text-green-400',
    bg: 'bg-green-900/20',
    border: 'border-green-500/20',
  },
  cancelled: {
    icon: <XCircle size={16} />,
    label: 'Cancelled',
    color: 'text-red-400',
    bg: 'bg-red-900/20',
    border: 'border-red-500/20',
  },
  refunded: {
    icon: <RefreshCw size={16} />,
    label: 'Refunded',
    color: 'text-orange-400',
    bg: 'bg-orange-900/20',
    border: 'border-orange-500/20',
  },
};

function StatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full ${config.bg} border ${config.border}`}>
      <span className={config.color}>{config.icon}</span>
      <span className={`${config.color} text-xs font-serif font-semibold tracking-wide`}>{config.label}</span>
    </span>
  );
}

function StatusTimeline({ status }: { status: string }) {
  const steps = ['pending', 'paid', 'shipped', 'delivered'];
  const cancelled = status === 'cancelled' || status === 'refunded';
  const currentIndex = cancelled ? -1 : steps.indexOf(status);

  return (
    <div className="flex items-center gap-0 w-full max-w-md">
      {steps.map((step, idx) => {
        const isCompleted = !cancelled && idx <= currentIndex;
        const isCurrent = !cancelled && idx === currentIndex;
        const config = STATUS_CONFIG[step];
        return (
          <React.Fragment key={step}>
            <div className="flex flex-col items-center relative">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                isCompleted
                  ? 'bg-[#C9A961] text-[#1A1A1A]'
                  : 'bg-[#1A1A1A] border border-[#3E2723] text-[#5A4A3A]'
              } ${isCurrent ? 'ring-2 ring-[#C9A961]/30 ring-offset-2 ring-offset-[#0D0D0D]' : ''}`}>
                {config.icon}
              </div>
              <span className={`text-[10px] font-serif mt-1.5 tracking-wide ${
                isCompleted ? 'text-[#C9A961]' : 'text-[#5A4A3A]'
              }`}>
                {config.label}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div className={`flex-1 h-0.5 mb-5 mx-1 transition-all ${
                !cancelled && idx < currentIndex ? 'bg-[#C9A961]' : 'bg-[#3E2723]'
              }`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function OrderDetailCard({ order, defaultExpanded = false }: { order: Order; defaultExpanded?: boolean }) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const addr = order.shipping_address;

  return (
    <div className="bg-[#1A1A1A] rounded-lg border border-[#3E2723]/50 overflow-hidden transition-all">
      {/* Order header - clickable */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 gap-4 hover:bg-[#0D0D0D]/30 transition-colors text-left"
      >
        <div className="flex items-center gap-4 flex-wrap">
          <div className="w-10 h-10 rounded-lg bg-[#C9A961]/10 flex items-center justify-center flex-shrink-0">
            <Package size={18} className="text-[#C9A961]" />
          </div>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h3 className="text-[#D4C5A9] font-serif text-sm font-semibold">
                Order #{order.id.slice(0, 8).toUpperCase()}
              </h3>
              <StatusBadge status={order.status} />
            </div>
            <div className="flex items-center gap-4 mt-1 flex-wrap">
              <span className="text-[#5A4A3A] font-serif text-xs flex items-center gap-1">
                <Calendar size={11} />
                {new Date(order.created_at).toLocaleDateString('en-US', {
                  month: 'long', day: 'numeric', year: 'numeric'
                })}
              </span>
              <span className="text-[#5A4A3A] font-serif text-xs">
                {order.items?.length || 0} item{(order.items?.length || 0) !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-[#C9A961] font-serif font-bold text-lg">
            ${(order.total / 100).toFixed(2)}
          </span>
          {expanded ? (
            <ChevronUp size={18} className="text-[#5A4A3A]" />
          ) : (
            <ChevronDown size={18} className="text-[#5A4A3A]" />
          )}
        </div>
      </button>

      {/* Expanded details */}
      {expanded && (
        <div className="border-t border-[#3E2723]/50 p-5 space-y-6">
          {/* Status Timeline */}
          <div>
            <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-4">Order Progress</h4>
            <StatusTimeline status={order.status} />
            {(order.status === 'cancelled' || order.status === 'refunded') && (
              <div className="mt-3 flex items-center gap-2 text-red-400 font-serif text-sm">
                <AlertCircle size={14} />
                This order has been {order.status}.
              </div>
            )}
          </div>

          {/* Order Items */}
          <div>
            <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-4">Items Ordered</h4>
            <div className="space-y-3">
              {order.items?.map((item) => (
                <div key={item.id} className="flex items-center gap-4 bg-[#0D0D0D] rounded-lg p-3">
                  <div className="w-10 h-10 rounded bg-[#3E2723]/30 flex items-center justify-center flex-shrink-0">
                    <ShoppingBag size={16} className="text-[#8B7355]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link
                      to={item.product_id ? `/product/${item.product_id}` : '#'}
                      className="text-[#D4C5A9] font-serif text-sm hover:text-[#C9A961] transition-colors truncate block"
                    >
                      {item.product_name}
                    </Link>
                    <div className="flex items-center gap-3 mt-0.5">
                      {item.variant_title && (
                        <span className="text-[#8B7355] font-serif text-xs">{item.variant_title}</span>
                      )}
                      {item.sku && (
                        <span className="text-[#5A4A3A] font-serif text-[10px]">SKU: {item.sku}</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-[#D4C5A9] font-serif text-sm">${(item.unit_price / 100).toFixed(2)} x {item.quantity}</p>
                    <p className="text-[#C9A961] font-serif text-sm font-semibold">${(item.total / 100).toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Order Summary + Shipping Address */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Summary */}
            <div className="bg-[#0D0D0D] rounded-lg p-4">
              <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-3">Order Summary</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#8B7355] font-serif text-sm">Subtotal</span>
                  <span className="text-[#D4C5A9] font-serif text-sm">${(order.subtotal / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8B7355] font-serif text-sm">Shipping</span>
                  <span className={`font-serif text-sm ${order.shipping === 0 ? 'text-green-500' : 'text-[#D4C5A9]'}`}>
                    {order.shipping === 0 ? 'Free' : `$${(order.shipping / 100).toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8B7355] font-serif text-sm">Tax</span>
                  <span className="text-[#D4C5A9] font-serif text-sm">${((order.tax || 0) / 100).toFixed(2)}</span>
                </div>
                <div className="border-t border-[#3E2723]/50 pt-2 mt-2">
                  <div className="flex justify-between">
                    <span className="text-[#C9A961] font-serif font-bold">Total</span>
                    <span className="text-[#C9A961] font-serif font-bold">${(order.total / 100).toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Shipping Address */}
            {addr && (
              <div className="bg-[#0D0D0D] rounded-lg p-4">
                <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-3 flex items-center gap-2">
                  <MapPin size={12} /> Shipping Address
                </h4>
                <div className="text-[#8B7355] font-serif text-sm leading-relaxed">
                  <p className="text-[#D4C5A9]">{addr.name}</p>
                  {addr.email && <p className="text-[#5A4A3A] text-xs">{addr.email}</p>}
                  <p className="mt-2">{addr.address || addr.line1}</p>
                  {addr.line2 && <p>{addr.line2}</p>}
                  <p>
                    {addr.city}{addr.city && addr.state ? ', ' : ''}{addr.state} {addr.zip || addr.postal_code}
                  </p>
                  {addr.country && <p>{addr.country}</p>}
                  {addr.phone && <p className="mt-2 text-[#5A4A3A] text-xs">Phone: {addr.phone}</p>}
                </div>
              </div>
            )}
          </div>

          {/* Payment Info */}
          {order.stripe_payment_intent_id && (
            <div className="flex items-center gap-2 text-[#5A4A3A] font-serif text-xs">
              <CreditCard size={12} />
              Payment ID: {order.stripe_payment_intent_id.slice(0, 20)}...
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [orderRef, setOrderRef] = useState(searchParams.get('order') || '');
  const [lookupOrder, setLookupOrder] = useState<Order | null>(null);
  const [orderHistory, setOrderHistory] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [searched, setSearched] = useState(false);
  const [historySearched, setHistorySearched] = useState(false);

  // Auto-lookup if URL params present
  useEffect(() => {
    const paramEmail = searchParams.get('email');
    const paramOrder = searchParams.get('order');
    if (paramOrder && paramEmail) {
      setEmail(paramEmail);
      setOrderRef(paramOrder);
      handleLookup(paramEmail, paramOrder);
    } else if (paramEmail) {
      setEmail(paramEmail);
      handleHistorySearch(paramEmail);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchOrderItems = async (orderId: string): Promise<OrderItem[]> => {
    const { data } = await supabase
      .from('ecom_order_items')
      .select('*')
      .eq('order_id', orderId);
    return data || [];
  };

  const handleLookup = async (lookupEmail?: string, lookupRef?: string) => {
    const useEmail = lookupEmail || email;
    const useRef = lookupRef || orderRef;

    if (!useEmail.trim() || !useRef.trim()) {
      setError('Please enter both your email address and order number.');
      return;
    }

    setLoading(true);
    setError('');
    setLookupOrder(null);
    setSearched(true);

    try {
      // First find the customer by email
      const { data: customers } = await supabase
        .from('ecom_customers')
        .select('id')
        .eq('email', useEmail.trim().toLowerCase());

      if (!customers || customers.length === 0) {
        setError('No orders found for this email address. Please check your email and try again.');
        setLoading(false);
        return;
      }

      const customerIds = customers.map(c => c.id);

      // Try to find order by ID (full or partial) or stripe_payment_intent_id
      const cleanRef = useRef.trim();

      let order: any = null;

      // Try full UUID match first
      const { data: byId } = await supabase
        .from('ecom_orders')
        .select('*')
        .eq('id', cleanRef)
        .in('customer_id', customerIds)
        .maybeSingle();

      if (byId) {
        order = byId;
      }

      // Try by stripe_payment_intent_id
      if (!order) {
        const { data: byPi } = await supabase
          .from('ecom_orders')
          .select('*')
          .eq('stripe_payment_intent_id', cleanRef)
          .in('customer_id', customerIds)
          .maybeSingle();
        if (byPi) order = byPi;
      }

      // Try partial match (first 8 chars of UUID)
      if (!order && cleanRef.length >= 6) {
        const { data: allOrders } = await supabase
          .from('ecom_orders')
          .select('*')
          .in('customer_id', customerIds)
          .order('created_at', { ascending: false });

        if (allOrders) {
          const upperRef = cleanRef.toUpperCase();
          order = allOrders.find(o =>
            o.id.slice(0, cleanRef.length).toUpperCase() === upperRef ||
            o.id.toUpperCase().includes(upperRef)
          );
        }
      }

      if (!order) {
        setError('Order not found. Please verify your order number and email address.');
        setLoading(false);
        return;
      }

      // Fetch order items
      const items = await fetchOrderItems(order.id);
      setLookupOrder({ ...order, items });
    } catch (err) {
      console.error('Order lookup error:', err);
      setError('An error occurred while looking up your order. Please try again.');
    }

    setLoading(false);
  };

  const handleHistorySearch = async (historyEmail?: string) => {
    const useEmail = historyEmail || email;

    if (!useEmail.trim()) {
      setHistoryError('Please enter your email address above to view order history.');
      return;
    }

    setHistoryLoading(true);
    setHistoryError('');
    setOrderHistory([]);
    setHistorySearched(true);

    try {
      // Find customer
      const { data: customers } = await supabase
        .from('ecom_customers')
        .select('id')
        .eq('email', useEmail.trim().toLowerCase());

      if (!customers || customers.length === 0) {
        setHistoryError('No orders found for this email address.');
        setHistoryLoading(false);
        return;
      }

      const customerIds = customers.map(c => c.id);

      // Fetch all orders for this customer
      const { data: orders } = await supabase
        .from('ecom_orders')
        .select('*')
        .in('customer_id', customerIds)
        .order('created_at', { ascending: false });

      if (!orders || orders.length === 0) {
        setHistoryError('No orders found for this email address.');
        setHistoryLoading(false);
        return;
      }

      // Fetch items for all orders
      const ordersWithItems = await Promise.all(
        orders.map(async (order) => {
          const items = await fetchOrderItems(order.id);
          return { ...order, items };
        })
      );

      setOrderHistory(ordersWithItems);
    } catch (err) {
      console.error('Order history error:', err);
      setHistoryError('An error occurred while fetching your order history.');
    }

    setHistoryLoading(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleLookup();
  };

  // Calculate history stats
  const historyStats = {
    totalOrders: orderHistory.length,
    totalSpent: orderHistory.reduce((sum, o) => sum + (o.total || 0), 0),
    avgOrder: orderHistory.length > 0
      ? orderHistory.reduce((sum, o) => sum + (o.total || 0), 0) / orderHistory.length
      : 0,
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <Header />
      <CartDrawer />

      {/* Hero Section */}
      <div className="relative pt-28 lg:pt-36 pb-12">
        <div className="absolute inset-0 bg-gradient-to-b from-[#1A1A1A] via-[#0D0D0D] to-[#0D0D0D]" />
        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <div className="w-16 h-16 rounded-full bg-[#1A1A1A] border border-[#C9A961]/20 flex items-center justify-center mx-auto mb-6">
            <Package size={28} className="text-[#C9A961]" />
          </div>
          <h1 className="font-serif text-3xl lg:text-4xl text-white tracking-wide mb-3">
            Order Tracking
          </h1>
          <p className="text-[#8B7355] font-serif text-sm max-w-md mx-auto leading-relaxed">
            Look up your order status or view your complete order history. Enter your email and order number below.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 pb-20">
        {/* Lookup Form */}
        <form onSubmit={handleSubmit} className="bg-[#1A1A1A] rounded-lg border border-[#3E2723]/50 p-6 lg:p-8 mb-8">
          <h2 className="text-[#C9A961] font-serif text-sm tracking-[0.3em] uppercase mb-6 flex items-center gap-2">
            <Search size={16} /> Look Up Your Order
          </h2>

          <div className="grid md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
                <input
                  type="email"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setError(''); }}
                  placeholder="you@example.com"
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-3 rounded focus:outline-none focus:border-[#C9A961] transition-colors"
                />
              </div>
            </div>
            <div>
              <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">
                Order Number
              </label>
              <div className="relative">
                <Hash size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
                <input
                  type="text"
                  value={orderRef}
                  onChange={e => { setOrderRef(e.target.value); setError(''); }}
                  placeholder="e.g. A1B2C3D4 or full order ID"
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-3 rounded focus:outline-none focus:border-[#C9A961] transition-colors uppercase"
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-red-400 font-serif text-sm mb-4 bg-red-900/10 border border-red-500/20 rounded-lg p-3">
              <AlertCircle size={16} className="flex-shrink-0" />
              {error}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-[#1A1A1A] border-t-transparent rounded-full animate-spin" />
                  Looking Up...
                </>
              ) : (
                <>
                  <Search size={14} /> Track Order
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleHistorySearch()}
              disabled={historyLoading || !email.trim()}
              className="flex-1 py-3.5 bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded hover:border-[#C9A961]/50 hover:text-[#C9A961] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {historyLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-[#C9A961] border-t-transparent rounded-full animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  <Calendar size={14} /> View All Orders
                </>
              )}
            </button>
          </div>

          <p className="text-[#5A4A3A] font-serif text-xs text-center mt-4">
            Your order number can be found in your confirmation email (e.g., #A1B2C3D4).
          </p>
        </form>

        {/* Single Order Lookup Result */}
        {searched && !loading && (
          <div className="mb-12">
            {lookupOrder ? (
              <div>
                <h2 className="text-[#C9A961] font-serif text-sm tracking-[0.3em] uppercase mb-4 flex items-center gap-2">
                  <Package size={16} /> Order Found
                </h2>
                <OrderDetailCard order={lookupOrder} defaultExpanded />
              </div>
            ) : !error ? (
              <div className="bg-[#1A1A1A] rounded-lg border border-[#3E2723]/50 p-8 text-center">
                <Search size={32} className="text-[#3E2723] mx-auto mb-4" />
                <p className="text-[#8B7355] font-serif">No order found with the provided details.</p>
              </div>
            ) : null}
          </div>
        )}

        {/* Order History Section */}
        {historySearched && !historyLoading && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-[#C9A961] font-serif text-sm tracking-[0.3em] uppercase flex items-center gap-2">
                <Calendar size={16} /> Order History
              </h2>
              {orderHistory.length > 0 && (
                <span className="text-[#5A4A3A] font-serif text-xs">
                  {email}
                </span>
              )}
            </div>

            {historyError ? (
              <div className="bg-[#1A1A1A] rounded-lg border border-[#3E2723]/50 p-8 text-center">
                <Package size={32} className="text-[#3E2723] mx-auto mb-4" />
                <p className="text-[#8B7355] font-serif">{historyError}</p>
                <Link
                  to="/shop"
                  className="inline-block mt-6 px-8 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all"
                >
                  Start Shopping
                </Link>
              </div>
            ) : (
              <>
                {/* History Stats */}
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="bg-[#1A1A1A] rounded-lg border border-[#3E2723]/50 p-4 text-center">
                    <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase mb-1">Total Orders</p>
                    <p className="text-white font-serif text-2xl">{historyStats.totalOrders}</p>
                  </div>
                  <div className="bg-[#1A1A1A] rounded-lg border border-[#3E2723]/50 p-4 text-center">
                    <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase mb-1">Total Spent</p>
                    <p className="text-[#C9A961] font-serif text-2xl">${(historyStats.totalSpent / 100).toFixed(2)}</p>
                  </div>
                  <div className="bg-[#1A1A1A] rounded-lg border border-[#3E2723]/50 p-4 text-center">
                    <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase mb-1">Avg Order</p>
                    <p className="text-[#D4C5A9] font-serif text-2xl">${(historyStats.avgOrder / 100).toFixed(2)}</p>
                  </div>
                </div>

                {/* Orders List */}
                <div className="space-y-4">
                  {orderHistory.map((order, idx) => (
                    <OrderDetailCard key={order.id} order={order} defaultExpanded={idx === 0} />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Empty state when nothing searched yet */}
        {!searched && !historySearched && (
          <div className="bg-[#1A1A1A]/50 rounded-lg border border-[#3E2723]/30 p-12 text-center">
            <div className="w-20 h-20 rounded-full bg-[#1A1A1A] border border-[#3E2723]/50 flex items-center justify-center mx-auto mb-6">
              <Search size={32} className="text-[#3E2723]" />
            </div>
            <h3 className="text-[#D4C5A9] font-serif text-lg mb-2">Track Your Order</h3>
            <p className="text-[#5A4A3A] font-serif text-sm max-w-sm mx-auto leading-relaxed mb-6">
              Enter your email address and order number above to check the status of your order, or click "View All Orders" to see your complete order history.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 text-[#5A4A3A] font-serif text-xs">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#C9A961]/10 flex items-center justify-center">
                  <span className="text-[#C9A961] font-bold text-[10px]">1</span>
                </div>
                Enter your email
              </div>
              <div className="hidden sm:block w-8 h-px bg-[#3E2723]" />
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#C9A961]/10 flex items-center justify-center">
                  <span className="text-[#C9A961] font-bold text-[10px]">2</span>
                </div>
                Enter order number
              </div>
              <div className="hidden sm:block w-8 h-px bg-[#3E2723]" />
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#C9A961]/10 flex items-center justify-center">
                  <span className="text-[#C9A961] font-bold text-[10px]">3</span>
                </div>
                View your order
              </div>
            </div>
          </div>
        )}

        {/* Back to shop */}
        <div className="text-center mt-12">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 text-[#8B7355] hover:text-[#C9A961] font-serif text-sm transition-colors"
          >
            <ArrowLeft size={16} /> Continue Shopping
          </Link>
        </div>
      </div>

      <Footer />
    </div>
  );
}
