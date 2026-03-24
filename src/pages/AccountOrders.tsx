import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import AccountLayout from '@/components/AccountLayout';
import {
  Package, ChevronDown, ChevronUp, Loader2, ShoppingBag, ArrowRight,
  Truck, Check, Clock, MapPin, CreditCard, X, ExternalLink, Copy, Hash
} from 'lucide-react';
import { Link } from 'react-router-dom';

const CARRIERS: Record<string, { name: string; trackUrl: (n: string) => string }> = {
  USPS: { name: 'USPS', trackUrl: (n) => `https://tools.usps.com/go/TrackConfirmAction?tLabels=${n}` },
  UPS: { name: 'UPS', trackUrl: (n) => `https://www.ups.com/track?tracknum=${n}` },
  FedEx: { name: 'FedEx', trackUrl: (n) => `https://www.fedex.com/fedextrack/?trknbr=${n}` },
  DHL: { name: 'DHL', trackUrl: (n) => `https://www.dhl.com/us-en/home/tracking.html?tracking-id=${n}` },
};

function parseTracking(code: string | null | undefined) {
  if (!code) return null;
  const parts = code.split(':');
  if (parts.length > 1 && Object.keys(CARRIERS).some(c => c.toLowerCase() === parts[0].toLowerCase())) {
    return { carrier: parts[0], number: parts.slice(1).join(':') };
  }
  return { carrier: '', number: code };
}

function getTrackingUrl(trackingNum: string, carrier?: string) {
  if (!trackingNum) return '';
  const c = (carrier || '').toUpperCase();
  if (CARRIERS[c]) return CARRIERS[c].trackUrl(trackingNum);
  // Auto-detect
  if (trackingNum.startsWith('1Z')) return CARRIERS.UPS.trackUrl(trackingNum);
  if (trackingNum.length === 12 || trackingNum.length === 15) return CARRIERS.FedEx.trackUrl(trackingNum);
  return CARRIERS.USPS.trackUrl(trackingNum);
}

export default function AccountOrders() {
  const { customer } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const highlightOrderId = searchParams.get('order');

  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(highlightOrderId);
  const [copiedTracking, setCopiedTracking] = useState('');

  useEffect(() => {
    if (!customer) return;
    fetchOrders();
  }, [customer]);

  const fetchOrders = async () => {
    if (!customer) return;
    setLoading(true);

    const { data: customerData } = await supabase
      .from('ecom_customers')
      .select('id')
      .eq('email', customer.email)
      .single();

    if (!customerData) {
      setLoading(false);
      return;
    }

    const { data: ordersData } = await supabase
      .from('ecom_orders')
      .select('*')
      .eq('customer_id', customerData.id)
      .order('created_at', { ascending: false });

    if (ordersData) {
      const ordersWithItems = await Promise.all(
        ordersData.map(async (order) => {
          const { data: items } = await supabase
            .from('ecom_order_items')
            .select('*')
            .eq('order_id', order.id);
          return { ...order, items: items || [] };
        })
      );
      setOrders(ordersWithItems);
    }
    setLoading(false);
  };

  const copyTracking = (num: string) => {
    navigator.clipboard.writeText(num);
    setCopiedTracking(num);
    setTimeout(() => setCopiedTracking(''), 2000);
  };

  const statusConfig: Record<string, { color: string; bg: string; border: string; icon: React.ReactNode; label: string }> = {
    pending: { color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20', icon: <Clock size={14} />, label: 'Pending' },
    paid: { color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', icon: <CreditCard size={14} />, label: 'Paid' },
    shipped: { color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20', icon: <Truck size={14} />, label: 'Shipped' },
    delivered: { color: 'text-[#C9A961]', bg: 'bg-[#C9A961]/10', border: 'border-[#C9A961]/20', icon: <Check size={14} />, label: 'Delivered' },
    cancelled: { color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20', icon: <X size={14} />, label: 'Cancelled' },
    refunded: { color: 'text-gray-400', bg: 'bg-gray-500/10', border: 'border-gray-500/20', icon: <Package size={14} />, label: 'Refunded' },
  };

  const getTrackingSteps = (status: string) => {
    const steps = ['paid', 'shipped', 'delivered'];
    const currentIdx = steps.indexOf(status);
    return steps.map((step, idx) => ({
      label: step.charAt(0).toUpperCase() + step.slice(1),
      completed: idx <= currentIdx,
      current: idx === currentIdx,
    }));
  };

  if (!customer) {
    navigate('/login?redirect=/account/orders');
    return null;
  }

  return (
    <AccountLayout title="Order History" subtitle="Track and manage your orders">
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={28} className="animate-spin text-[#C9A961]" />
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-12 text-center">
          <ShoppingBag size={40} className="text-[#3E2723] mx-auto mb-4" />
          <h3 className="text-white font-serif text-lg mb-2">No Orders Yet</h3>
          <p className="text-[#5A4A3A] font-serif text-sm mb-6">
            Once you make a purchase, your orders will appear here.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all"
          >
            Browse Cigars <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => {
            const isExpanded = expandedOrder === order.id;
            const config = statusConfig[order.status] || statusConfig.pending;
            const addr = order.shipping_address;
            const trackingSteps = getTrackingSteps(order.status);
            const tracking = parseTracking(order.tracking_code);

            return (
              <div key={order.id} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
                {/* Order Header */}
                <button
                  onClick={() => setExpandedOrder(isExpanded ? null : order.id)}
                  className="w-full flex items-center justify-between p-5 hover:bg-[#3E2723]/10 transition-colors text-left"
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-lg ${config.bg} flex items-center justify-center ${config.color}`}>
                      {config.icon}
                    </div>
                    <div>
                      <p className="text-[#D4C5A9] font-serif text-sm font-bold">
                        Order #{order.id?.slice(0, 8).toUpperCase()}
                      </p>
                      <p className="text-[#5A4A3A] font-serif text-xs">
                        {new Date(order.created_at).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                        {' · '}{order.items?.length || 0} item{(order.items?.length || 0) !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-serif font-bold tracking-wider uppercase border ${config.bg} ${config.color} ${config.border}`}>
                      {config.label}
                    </span>
                    <span className="text-[#C9A961] font-serif font-bold">
                      ${((order.total || 0) / 100).toFixed(2)}
                    </span>
                    {isExpanded ? <ChevronUp size={16} className="text-[#5A4A3A]" /> : <ChevronDown size={16} className="text-[#5A4A3A]" />}
                  </div>
                </button>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="border-t border-[#3E2723]/50 p-5 space-y-6">
                    {/* Tracking Progress */}
                    {['paid', 'shipped', 'delivered'].includes(order.status) && (
                      <div className="bg-[#0D0D0D] rounded-lg p-5 border border-[#3E2723]/30">
                        <h4 className="text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-4">Shipment Tracking</h4>
                        <div className="flex items-center justify-between relative">
                          {/* Progress line */}
                          <div className="absolute top-3 left-0 right-0 h-0.5 bg-[#3E2723]/50" />
                          <div
                            className="absolute top-3 left-0 h-0.5 bg-[#C9A961] transition-all duration-500"
                            style={{ width: `${trackingSteps.filter(s => s.completed).length === 3 ? 100 : trackingSteps.filter(s => s.completed).length === 2 ? 50 : 0}%` }}
                          />
                          {trackingSteps.map((step, idx) => (
                            <div key={idx} className="relative flex flex-col items-center z-10">
                              <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                                step.completed
                                  ? 'bg-[#C9A961] text-[#0D0D0D]'
                                  : 'bg-[#3E2723]/50 text-[#5A4A3A]'
                              }`}>
                                {step.completed ? <Check size={12} /> : <span className="text-[10px]">{idx + 1}</span>}
                              </div>
                              <span className={`mt-2 font-serif text-[10px] tracking-wider uppercase ${
                                step.current ? 'text-[#C9A961]' : step.completed ? 'text-[#8B7355]' : 'text-[#5A4A3A]'
                              }`}>
                                {step.label}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Tracking Number Card */}
                        {tracking && tracking.number && (
                          <div className="mt-5 bg-[#1A1A1A] rounded-lg p-4 border border-purple-500/20">
                            <div className="flex items-center gap-2 mb-2">
                              <Hash size={12} className="text-purple-400" />
                              <span className="text-purple-400 font-serif text-[10px] tracking-[0.2em] uppercase font-bold">
                                Tracking Number
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <code className="flex-1 text-[#D4C5A9] font-mono text-sm bg-[#0D0D0D] px-3 py-2 rounded border border-[#3E2723]/30 break-all tracking-wider">
                                {tracking.number}
                              </code>
                              <button
                                onClick={(e) => { e.stopPropagation(); copyTracking(tracking.number); }}
                                className="p-2 rounded-lg text-[#5A4A3A] hover:text-[#C9A961] hover:bg-[#C9A961]/5 transition-colors flex-shrink-0"
                                title="Copy tracking number"
                              >
                                {copiedTracking === tracking.number
                                  ? <Check size={14} className="text-emerald-400" />
                                  : <Copy size={14} />
                                }
                              </button>
                            </div>
                            <div className="flex items-center justify-between mt-3">
                              {tracking.carrier && (
                                <span className="text-[#8B7355] font-serif text-xs">
                                  Carrier: <span className="text-[#D4C5A9] font-bold">{tracking.carrier}</span>
                                </span>
                              )}
                              {getTrackingUrl(tracking.number, tracking.carrier) && (
                                <a
                                  href={getTrackingUrl(tracking.number, tracking.carrier)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-400 hover:bg-purple-600/30 font-serif text-xs tracking-wider uppercase transition-all"
                                >
                                  <ExternalLink size={12} /> Track Package
                                </a>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Estimated delivery for shipped orders */}
                        {order.status === 'shipped' && (
                          <div className="mt-3 text-center">
                            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Estimated Delivery</p>
                            <p className="text-[#C9A961] font-serif text-sm font-bold mt-0.5">
                              {(() => {
                                const d = new Date(order.updated_at || order.created_at);
                                d.setDate(d.getDate() + 5);
                                return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
                              })()}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Items */}
                    <div>
                      <h4 className="text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-3">Items</h4>
                      <div className="space-y-3">
                        {(order.items || []).map((item: any, idx: number) => (
                          <div key={idx} className="flex items-center justify-between bg-[#0D0D0D] rounded-lg p-3 border border-[#3E2723]/20">
                            <div>
                              <p className="text-[#D4C5A9] font-serif text-sm">{item.product_name}</p>
                              {item.variant_title && (
                                <p className="text-[#5A4A3A] font-serif text-xs">{item.variant_title}</p>
                              )}
                              <p className="text-[#5A4A3A] font-serif text-xs">
                                Qty: {item.quantity} x ${((item.unit_price || 0) / 100).toFixed(2)}
                              </p>
                            </div>
                            <p className="text-[#C9A961] font-serif text-sm font-bold">
                              ${((item.total || 0) / 100).toFixed(2)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Order Summary + Shipping */}
                    <div className="grid md:grid-cols-2 gap-4">
                      {/* Pricing */}
                      <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/20">
                        <h4 className="text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-3">Order Total</h4>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-[#5A4A3A] font-serif text-xs">Subtotal</span>
                            <span className="text-[#D4C5A9] font-serif text-xs">${((order.subtotal || 0) / 100).toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5A4A3A] font-serif text-xs">Shipping</span>
                            <span className="text-emerald-400 font-serif text-xs">
                              {(order.shipping || 0) === 0 ? 'Free' : `$${((order.shipping || 0) / 100).toFixed(2)}`}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5A4A3A] font-serif text-xs">Tax</span>
                            <span className="text-[#D4C5A9] font-serif text-xs">${((order.tax || 0) / 100).toFixed(2)}</span>
                          </div>
                          {order.notes && order.notes.includes('Promo:') && (
                            <div className="flex justify-between">
                              <span className="text-emerald-400 font-serif text-xs">Discount</span>
                              <span className="text-emerald-400 font-serif text-xs">Applied</span>
                            </div>
                          )}
                          <div className="border-t border-[#3E2723]/30 pt-2">
                            <div className="flex justify-between">
                              <span className="text-[#C9A961] font-serif text-sm font-bold">Total</span>
                              <span className="text-[#C9A961] font-serif text-sm font-bold">${((order.total || 0) / 100).toFixed(2)}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Shipping Address */}
                      {addr && (
                        <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/20">
                          <h4 className="text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-3 flex items-center gap-2">
                            <MapPin size={12} /> Shipping Address
                          </h4>
                          <div className="text-[#D4C5A9] font-serif text-xs leading-relaxed">
                            <p>{addr.name}</p>
                            <p>{addr.address}</p>
                            <p>{addr.city}, {addr.state} {addr.zip}</p>
                            {addr.phone && <p className="mt-1 text-[#5A4A3A]">{addr.phone}</p>}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </AccountLayout>
  );
}
