import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/AdminLayout';
import ShipmentTimeline, { ShipmentProgressBar, type ShipmentEvent } from '@/components/admin/ShipmentTimeline';
import {
  Search, Package, Truck, CheckCircle, Clock, CreditCard,
  RefreshCw, ChevronDown, ChevronUp, ShoppingBag, MapPin,
  Mail, Filter, ArrowUpDown, Loader2, AlertCircle, Send,
  X, Hash, Globe, ExternalLink, Copy, Check, Eye, EyeOff,
  Square, CheckSquare, MinusSquare, AlertTriangle, Boxes,
  PackageCheck, Timer, LayoutList, LayoutGrid
} from 'lucide-react';

// ─── Types ──────────────────────────────────────────────────────────
interface OrderItem {
  id: string;
  product_name: string;
  variant_title?: string;
  sku?: string;
  quantity: number;
  unit_price: number;
  total: number;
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
  notes?: string;
  tracking_number?: string;
  carrier?: string;
  shipped_at?: string;
  delivered_at?: string;
  created_at: string;
  updated_at?: string;
  customer_id?: string;
  items?: OrderItem[];
  events?: ShipmentEvent[];
}

const CARRIERS = [
  { value: '', label: 'Select Carrier' },
  { value: 'USPS', label: 'USPS' },
  { value: 'UPS', label: 'UPS' },
  { value: 'FedEx', label: 'FedEx' },
  { value: 'DHL', label: 'DHL' },
  { value: 'Other', label: 'Other' },
];

const STATUS_CONFIG: Record<string, { icon: React.ReactNode; label: string; color: string; bg: string; border: string }> = {
  pending: { icon: <Clock size={12} />, label: 'Pending', color: 'text-yellow-400', bg: 'bg-yellow-900/20', border: 'border-yellow-500/20' },
  paid: { icon: <CreditCard size={12} />, label: 'Paid', color: 'text-blue-400', bg: 'bg-blue-900/20', border: 'border-blue-500/20' },
  shipped: { icon: <Truck size={12} />, label: 'Shipped', color: 'text-purple-400', bg: 'bg-purple-900/20', border: 'border-purple-500/20' },
  delivered: { icon: <CheckCircle size={12} />, label: 'Delivered', color: 'text-green-400', bg: 'bg-green-900/20', border: 'border-green-500/20' },
};

function StatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-serif font-semibold tracking-wider uppercase ${config.bg} border ${config.border} ${config.color}`}>
      {config.icon} {config.label}
    </span>
  );
}

function getTrackingUrl(trackingNum: string, carrier?: string) {
  if (!trackingNum) return '';
  const c = (carrier || '').toLowerCase();
  if (c.includes('usps')) return `https://tools.usps.com/go/TrackConfirmAction?tLabels=${trackingNum}`;
  if (c.includes('ups')) return `https://www.ups.com/track?tracknum=${trackingNum}`;
  if (c.includes('fedex')) return `https://www.fedex.com/fedextrack/?trknbr=${trackingNum}`;
  if (c.includes('dhl')) return `https://www.dhl.com/us-en/home/tracking.html?tracking-id=${trackingNum}`;
  if (trackingNum.startsWith('1Z')) return `https://www.ups.com/track?tracknum=${trackingNum}`;
  return `https://tools.usps.com/go/TrackConfirmAction?tLabels=${trackingNum}`;
}

// ─── Fulfillment Modal ──────────────────────────────────────────────
interface FulfillmentModalProps {
  order: Order;
  targetStatus: 'shipped' | 'delivered';
  onClose: () => void;
  onConfirm: (data: {
    orderId: string;
    status: string;
    trackingNumber: string;
    carrier: string;
    notes: string;
    sendEmail: boolean;
  }) => Promise<void>;
}

function FulfillmentModal({ order, targetStatus, onClose, onConfirm }: FulfillmentModalProps) {
  const [trackingNumber, setTrackingNumber] = useState(order.tracking_number || '');
  const [carrier, setCarrier] = useState(order.carrier || '');
  const [notes, setNotes] = useState('');
  const [sendEmail, setSendEmail] = useState(true);
  const [loading, setLoading] = useState(false);

  const isShipped = targetStatus === 'shipped';
  const customerEmail = order.shipping_address?.email;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await onConfirm({
      orderId: order.id,
      status: targetStatus,
      trackingNumber: trackingNumber.trim(),
      carrier,
      notes: notes.trim(),
      sendEmail: sendEmail && !!customerEmail,
    });
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-[#1A1A1A] border border-[#3E2723] rounded-xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className={`px-6 py-5 border-b border-[#3E2723]/50 ${isShipped ? 'bg-purple-900/10' : 'bg-green-900/10'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isShipped ? 'bg-purple-500/20 text-purple-400' : 'bg-green-500/20 text-green-400'}`}>
                {isShipped ? <Truck size={20} /> : <CheckCircle size={20} />}
              </div>
              <div>
                <h3 className="text-white font-serif text-lg">{isShipped ? 'Fulfill Order' : 'Mark as Delivered'}</h3>
                <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">Order #{order.id.slice(0, 8).toUpperCase()}</p>
              </div>
            </div>
            <button onClick={onClose} className="text-[#5A4A3A] hover:text-white transition-colors p-1"><X size={20} /></button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Order summary */}
          <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Customer</p>
              <p className="text-[#C9A961] font-serif text-sm font-bold">${(order.total / 100).toFixed(2)}</p>
            </div>
            <p className="text-[#D4C5A9] font-serif text-sm">{order.shipping_address?.name || 'Unknown'}</p>
            {customerEmail && (
              <p className="text-[#8B7355] font-serif text-xs flex items-center gap-1.5 mt-1">
                <Mail size={11} /> {customerEmail}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-1">
              {order.items?.map(item => (
                <span key={item.id} className="text-[10px] font-serif text-[#8B7355] bg-[#1A1A1A] border border-[#3E2723]/30 px-2 py-0.5 rounded">
                  {item.product_name} x{item.quantity}
                </span>
              ))}
            </div>
          </div>

          {/* Tracking number */}
          <div>
            <label className="block text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-2">
              <span className="flex items-center gap-2"><Hash size={12} /> Tracking Number</span>
            </label>
            <input
              type="text"
              value={trackingNumber}
              onChange={e => setTrackingNumber(e.target.value)}
              placeholder="Enter tracking number..."
              className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-mono text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder:text-[#3E2723] tracking-wider"
              autoFocus
            />
          </div>

          {/* Carrier */}
          <div>
            <label className="block text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-2">
              <span className="flex items-center gap-2"><Globe size={12} /> Shipping Carrier</span>
            </label>
            <select
              value={carrier}
              onChange={e => setCarrier(e.target.value)}
              className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] cursor-pointer appearance-none"
            >
              {CARRIERS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-2">
              Internal Notes (optional)
            </label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Add internal notes about this shipment..."
              rows={2}
              className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder:text-[#3E2723] resize-none"
            />
          </div>

          {/* Email notification */}
          <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
            <label className="flex items-start gap-3 cursor-pointer group">
              <div className="relative mt-0.5">
                <input type="checkbox" checked={sendEmail} onChange={e => setSendEmail(e.target.checked)} className="sr-only" />
                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${sendEmail ? 'bg-[#C9A961] border-[#C9A961]' : 'border-[#3E2723] group-hover:border-[#5A4A3A]'}`}>
                  {sendEmail && <Check size={12} className="text-[#0D0D0D]" />}
                </div>
              </div>
              <div>
                <p className="text-[#D4C5A9] font-serif text-sm">Send shipment notification email</p>
                <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">
                  {customerEmail
                    ? `Branded email to ${customerEmail} with tracking info.`
                    : 'No customer email found — notification cannot be sent.'}
                </p>
              </div>
            </label>
          </div>

          {/* Email preview */}
          {sendEmail && customerEmail && (
            <div className={`rounded-lg p-4 border ${isShipped ? 'bg-purple-900/5 border-purple-500/20' : 'bg-green-900/5 border-green-500/20'}`}>
              <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase mb-2">Email Preview</p>
              <div className="space-y-1">
                <p className="text-[#8B7355] font-serif text-xs"><span className="text-[#5A4A3A]">To:</span> {customerEmail}</p>
                <p className="text-[#8B7355] font-serif text-xs">
                  <span className="text-[#5A4A3A]">Subject:</span>{' '}
                  {isShipped
                    ? `Your Order Has Shipped! - #${order.id.slice(0, 8).toUpperCase()}`
                    : `Your Order Has Been Delivered! - #${order.id.slice(0, 8).toUpperCase()}`}
                </p>
                {trackingNumber && (
                  <p className="text-[#8B7355] font-serif text-xs">
                    <span className="text-[#5A4A3A]">Tracking:</span>{' '}
                    <span className="font-mono text-[#D4C5A9]">{trackingNumber}</span>
                    {carrier && <span className="text-[#5A4A3A]"> via {carrier}</span>}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-lg border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase hover:border-[#5A4A3A] hover:text-[#D4C5A9] transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`flex-1 py-3 rounded-lg font-serif text-xs tracking-[0.15em] uppercase font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                isShipped ? 'bg-purple-600 hover:bg-purple-500 text-white' : 'bg-green-600 hover:bg-green-500 text-white'
              }`}
            >
              {loading ? (
                <><Loader2 size={14} className="animate-spin" /> Processing...</>
              ) : (
                <>
                  {sendEmail && customerEmail ? <Send size={14} /> : isShipped ? <Truck size={14} /> : <CheckCircle size={14} />}
                  {isShipped ? 'Ship Order' : 'Confirm Delivery'}
                  {sendEmail && customerEmail ? ' & Notify' : ''}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Bulk Fulfillment Modal ─────────────────────────────────────────
interface BulkFulfillModalProps {
  orders: Order[];
  targetStatus: 'shipped' | 'delivered';
  onClose: () => void;
  onConfirm: (data: {
    orderIds: string[];
    status: string;
    carrier: string;
    sendEmail: boolean;
  }) => Promise<void>;
}

function BulkFulfillModal({ orders, targetStatus, onClose, onConfirm }: BulkFulfillModalProps) {
  const [carrier, setCarrier] = useState('');
  const [sendEmail, setSendEmail] = useState(true);
  const [loading, setLoading] = useState(false);

  const isShipped = targetStatus === 'shipped';
  const emailableCount = orders.filter(o => o.shipping_address?.email).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await onConfirm({
      orderIds: orders.map(o => o.id),
      status: targetStatus,
      carrier,
      sendEmail,
    });
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-[#1A1A1A] border border-[#3E2723] rounded-xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className={`px-6 py-5 border-b border-[#3E2723]/50 ${isShipped ? 'bg-purple-900/10' : 'bg-green-900/10'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isShipped ? 'bg-purple-500/20 text-purple-400' : 'bg-green-500/20 text-green-400'}`}>
                <Boxes size={20} />
              </div>
              <div>
                <h3 className="text-white font-serif text-lg">
                  Bulk {isShipped ? 'Ship' : 'Deliver'} — {orders.length} Orders
                </h3>
                <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">
                  {emailableCount} of {orders.length} have customer emails
                </p>
              </div>
            </div>
            <button onClick={onClose} className="text-[#5A4A3A] hover:text-white transition-colors p-1"><X size={20} /></button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Order list */}
          <div className="bg-[#0D0D0D] rounded-lg border border-[#3E2723]/30 max-h-40 overflow-y-auto">
            {orders.map(order => (
              <div key={order.id} className="flex items-center justify-between px-4 py-2 border-b border-[#3E2723]/20 last:border-0">
                <div>
                  <span className="text-[#D4C5A9] font-mono text-xs">#{order.id.slice(0, 8).toUpperCase()}</span>
                  <span className="text-[#5A4A3A] font-serif text-xs ml-2">{order.shipping_address?.name || 'Unknown'}</span>
                </div>
                <span className="text-[#C9A961] font-serif text-xs font-bold">${(order.total / 100).toFixed(2)}</span>
              </div>
            ))}
          </div>

          {/* Carrier for all */}
          <div>
            <label className="block text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-2">
              Default Carrier (all orders)
            </label>
            <select
              value={carrier}
              onChange={e => setCarrier(e.target.value)}
              className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] cursor-pointer appearance-none"
            >
              {CARRIERS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>

          {/* Email toggle */}
          <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
            <label className="flex items-start gap-3 cursor-pointer group">
              <div className="relative mt-0.5">
                <input type="checkbox" checked={sendEmail} onChange={e => setSendEmail(e.target.checked)} className="sr-only" />
                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${sendEmail ? 'bg-[#C9A961] border-[#C9A961]' : 'border-[#3E2723] group-hover:border-[#5A4A3A]'}`}>
                  {sendEmail && <Check size={12} className="text-[#0D0D0D]" />}
                </div>
              </div>
              <div>
                <p className="text-[#D4C5A9] font-serif text-sm">Send notification emails</p>
                <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">
                  {emailableCount > 0
                    ? `Will email ${emailableCount} customer${emailableCount > 1 ? 's' : ''} with shipment updates.`
                    : 'No customers have email addresses on file.'}
                </p>
              </div>
            </label>
          </div>

          {/* Warning */}
          <div className="flex items-center gap-2 bg-amber-900/10 border border-amber-500/20 rounded-lg p-3">
            <AlertTriangle size={16} className="text-amber-400 flex-shrink-0" />
            <p className="text-amber-300/80 font-serif text-xs">
              This will update {orders.length} orders to "{targetStatus}". This action cannot be undone.
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 rounded-lg border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase hover:border-[#5A4A3A] hover:text-[#D4C5A9] transition-all">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className={`flex-1 py-3 rounded-lg font-serif text-xs tracking-[0.15em] uppercase font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50 ${
                isShipped ? 'bg-purple-600 hover:bg-purple-500 text-white' : 'bg-green-600 hover:bg-green-500 text-white'
              }`}>
              {loading ? <><Loader2 size={14} className="animate-spin" /> Processing...</> : (
                <>{isShipped ? <Truck size={14} /> : <CheckCircle size={14} />} {isShipped ? 'Ship' : 'Deliver'} {orders.length} Orders</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────
export default function AdminShipmentsPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<'created_at' | 'total'>('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'timeline'>('list');

  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // Selection
  const [selectedOrders, setSelectedOrders] = useState<Set<string>>(new Set());

  // Modals
  const [fulfillModal, setFulfillModal] = useState<{ order: Order; targetStatus: 'shipped' | 'delivered' } | null>(null);
  const [bulkFulfillModal, setBulkFulfillModal] = useState<{ orders: Order[]; targetStatus: 'shipped' | 'delivered' } | null>(null);

  // Clipboard
  const [copiedId, setCopiedId] = useState('');

  // ─── Data Fetching ──────────────────────────────────────────────
  const fetchOrders = async () => {
    setLoading(true);
    const { data: ordersData } = await supabase
      .from('ecom_orders')
      .select('*')
      .in('status', ['paid', 'shipped', 'delivered'])
      .order('created_at', { ascending: false });

    if (!ordersData) { setLoading(false); return; }

    const orderIds = ordersData.map(o => o.id);
    let itemsData: any[] = [];
    let eventsData: ShipmentEvent[] = [];

    if (orderIds.length > 0) {
      const [itemsRes, eventsRes] = await Promise.all([
        supabase.from('ecom_order_items').select('*').in('order_id', orderIds),
        supabase.from('shipment_events').select('*').in('order_id', orderIds).order('created_at', { ascending: true }),
      ]);
      itemsData = itemsRes.data || [];
      eventsData = eventsRes.data || [];
    }

    const ordersWithData = ordersData.map(order => ({
      ...order,
      items: itemsData.filter(i => i.order_id === order.id),
      events: eventsData.filter(e => e.order_id === order.id),
    }));

    setOrders(ordersWithData);
    setLoading(false);
  };

  useEffect(() => { fetchOrders(); }, []);

  // ─── Filtering & Sorting ───────────────────────────────────────
  const filteredOrders = useMemo(() => {
    let result = [...orders];
    if (statusFilter !== 'all') result = result.filter(o => o.status === statusFilter);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(o =>
        o.id.toLowerCase().includes(q) ||
        o.shipping_address?.name?.toLowerCase().includes(q) ||
        o.shipping_address?.email?.toLowerCase().includes(q) ||
        o.tracking_number?.toLowerCase().includes(q) ||
        o.carrier?.toLowerCase().includes(q) ||
        o.items?.some(i => i.product_name.toLowerCase().includes(q) || i.sku?.toLowerCase().includes(q))
      );
    }
    result.sort((a, b) => {
      let aVal: number, bVal: number;
      if (sortField === 'total') { aVal = a.total; bVal = b.total; }
      else { aVal = new Date(a.created_at).getTime(); bVal = new Date(b.created_at).getTime(); }
      return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
    });
    return result;
  }, [orders, statusFilter, searchQuery, sortField, sortDir]);

  // ─── Selection ─────────────────────────────────────────────────
  const visibleSelectedCount = useMemo(() => {
    const ids = new Set(filteredOrders.map(o => o.id));
    let count = 0;
    selectedOrders.forEach(id => { if (ids.has(id)) count++; });
    return count;
  }, [selectedOrders, filteredOrders]);

  const allVisibleSelected = filteredOrders.length > 0 && visibleSelectedCount === filteredOrders.length;
  const someVisibleSelected = visibleSelectedCount > 0 && !allVisibleSelected;

  const toggleSelect = useCallback((id: string) => {
    setSelectedOrders(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    if (allVisibleSelected) {
      setSelectedOrders(prev => {
        const next = new Set(prev);
        filteredOrders.forEach(o => next.delete(o.id));
        return next;
      });
    } else {
      setSelectedOrders(prev => {
        const next = new Set(prev);
        filteredOrders.forEach(o => next.add(o.id));
        return next;
      });
    }
  }, [allVisibleSelected, filteredOrders]);

  const getSelectedVisibleOrders = useCallback((): Order[] => {
    return filteredOrders.filter(o => selectedOrders.has(o.id));
  }, [filteredOrders, selectedOrders]);

  // ─── Fulfillment Actions ───────────────────────────────────────
  const showMsg = (type: 'success' | 'error', msg: string) => {
    if (type === 'success') { setSuccess(msg); setError(''); }
    else { setError(msg); setSuccess(''); }
    setTimeout(() => { setSuccess(''); setError(''); }, 6000);
  };

  const handleFulfill = async (data: {
    orderId: string; status: string; trackingNumber: string; carrier: string; notes: string; sendEmail: boolean;
  }) => {
    const now = new Date().toISOString();
    const updatePayload: any = {
      status: data.status,
      updated_at: now,
    };
    if (data.trackingNumber) updatePayload.tracking_number = data.trackingNumber;
    if (data.carrier) updatePayload.carrier = data.carrier;
    if (data.status === 'shipped') updatePayload.shipped_at = now;
    if (data.status === 'delivered') updatePayload.delivered_at = now;

    const { error: updateErr } = await supabase
      .from('ecom_orders')
      .update(updatePayload)
      .eq('id', data.orderId);

    if (updateErr) {
      showMsg('error', 'Failed to update order.');
      return;
    }

    // Create shipment event
    const { data: eventData } = await supabase
      .from('shipment_events')
      .insert({
        order_id: data.orderId,
        status: data.status,
        carrier: data.carrier || null,
        tracking_number: data.trackingNumber || null,
        notes: data.notes || null,
        email_sent: false,
        created_by: 'admin',
      })
      .select()
      .single();

    // Send email
    let emailSent = false;
    const order = orders.find(o => o.id === data.orderId);
    if (data.sendEmail && order?.shipping_address?.email) {
      try {
        const { error: emailErr } = await supabase.functions.invoke('send-shipment-update', {
          body: {
            orderId: data.orderId,
            customerEmail: order.shipping_address.email,
            customerName: order.shipping_address?.name || 'Valued Customer',
            orderItems: order.items || [],
            subtotal: order.subtotal,
            shipping: order.shipping,
            tax: order.tax,
            total: order.total,
            shippingAddress: order.shipping_address,
            trackingNumber: data.trackingNumber || undefined,
            carrier: data.carrier || undefined,
            status: data.status,
          },
        });
        emailSent = !emailErr;
      } catch { /* ignore */ }

      // Update event email_sent
      if (emailSent && eventData) {
        await supabase.from('shipment_events').update({ email_sent: true }).eq('id', eventData.id);
      }
    }

    // Update local state
    setOrders(prev => prev.map(o => {
      if (o.id !== data.orderId) return o;
      const updatedEvents = [...(o.events || [])];
      if (eventData) updatedEvents.push({ ...eventData, email_sent: emailSent });
      return {
        ...o,
        ...updatePayload,
        events: updatedEvents,
      };
    }));

    const trackingMsg = data.trackingNumber ? ` with tracking ${data.trackingNumber}` : '';
    const emailMsg = emailSent ? ' Customer notified.' : '';
    showMsg('success', `Order #${data.orderId.slice(0, 8).toUpperCase()} marked as ${data.status}${trackingMsg}.${emailMsg}`);
    setFulfillModal(null);
  };

  const handleBulkFulfill = async (data: {
    orderIds: string[]; status: string; carrier: string; sendEmail: boolean;
  }) => {
    const now = new Date().toISOString();
    const updatePayload: any = { status: data.status, updated_at: now };
    if (data.carrier) updatePayload.carrier = data.carrier;
    if (data.status === 'shipped') updatePayload.shipped_at = now;
    if (data.status === 'delivered') updatePayload.delivered_at = now;

    const { error: updateErr } = await supabase
      .from('ecom_orders')
      .update(updatePayload)
      .in('id', data.orderIds);

    if (updateErr) {
      showMsg('error', 'Failed to update some orders.');
      return;
    }

    // Create events for all
    const events = data.orderIds.map(id => ({
      order_id: id,
      status: data.status,
      carrier: data.carrier || null,
      notes: `Bulk ${data.status} update`,
      email_sent: false,
      created_by: 'admin',
    }));
    const { data: eventsData } = await supabase.from('shipment_events').insert(events).select();

    // Send emails
    let emailsSent = 0;
    if (data.sendEmail) {
      for (const orderId of data.orderIds) {
        const order = orders.find(o => o.id === orderId);
        if (!order?.shipping_address?.email) continue;
        try {
          const { error: emailErr } = await supabase.functions.invoke('send-shipment-update', {
            body: {
              orderId,
              customerEmail: order.shipping_address.email,
              customerName: order.shipping_address?.name || 'Valued Customer',
              orderItems: order.items || [],
              subtotal: order.subtotal, shipping: order.shipping, tax: order.tax, total: order.total,
              shippingAddress: order.shipping_address,
              carrier: data.carrier || undefined,
              status: data.status,
            },
          });
          if (!emailErr) emailsSent++;
        } catch { /* ignore */ }
      }
    }

    // Update local state
    setOrders(prev => prev.map(o => {
      if (!data.orderIds.includes(o.id)) return o;
      const newEvent = eventsData?.find(e => e.order_id === o.id);
      return {
        ...o,
        ...updatePayload,
        events: [...(o.events || []), ...(newEvent ? [newEvent] : [])],
      };
    }));

    setSelectedOrders(new Set());
    showMsg('success', `${data.orderIds.length} orders marked as ${data.status}.${emailsSent > 0 ? ` ${emailsSent} customer${emailsSent > 1 ? 's' : ''} notified.` : ''}`);
    setBulkFulfillModal(null);
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(''), 2000);
  };

  // ─── Stats ─────────────────────────────────────────────────────
  const stats = useMemo(() => ({
    awaitingFulfillment: orders.filter(o => o.status === 'paid').length,
    shipped: orders.filter(o => o.status === 'shipped').length,
    delivered: orders.filter(o => o.status === 'delivered').length,
    total: orders.length,
    withTracking: orders.filter(o => o.tracking_number).length,
    avgFulfillTime: (() => {
      const shipped = orders.filter(o => o.shipped_at && o.created_at);
      if (shipped.length === 0) return null;
      const totalHours = shipped.reduce((sum, o) => {
        const diff = new Date(o.shipped_at!).getTime() - new Date(o.created_at).getTime();
        return sum + diff / 3600000;
      }, 0);
      return Math.round(totalHours / shipped.length);
    })(),
  }), [orders]);

  const handleSort = (field: 'created_at' | 'total') => {
    if (sortField === field) setSortDir(prev => prev === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('desc'); }
  };

  const OrderCheckbox = ({ checked, indeterminate, onChange, size: sz = 16 }: { checked: boolean; indeterminate?: boolean; onChange: () => void; size?: number }) => (
    <button onClick={(e) => { e.stopPropagation(); onChange(); }} className="flex items-center justify-center p-0.5 rounded hover:bg-[#C9A961]/10 transition-colors group">
      {indeterminate ? <MinusSquare size={sz} className="text-[#C9A961]" />
        : checked ? <CheckSquare size={sz} className="text-[#C9A961]" />
        : <Square size={sz} className="text-[#3E2723] group-hover:text-[#5A4A3A] transition-colors" />}
    </button>
  );

  const SortIcon = ({ field }: { field: 'created_at' | 'total' }) => {
    if (sortField !== field) return <ArrowUpDown size={12} className="text-[#5A4A3A]" />;
    return sortDir === 'asc' ? <ChevronUp size={12} className="text-[#C9A961]" /> : <ChevronDown size={12} className="text-[#C9A961]" />;
  };

  // ─── Render ────────────────────────────────────────────────────
  return (
    <AdminLayout title="Shipments" subtitle="Fulfillment & tracking management">
      {/* Modals */}
      {fulfillModal && (
        <FulfillmentModal
          order={fulfillModal.order}
          targetStatus={fulfillModal.targetStatus}
          onClose={() => setFulfillModal(null)}
          onConfirm={handleFulfill}
        />
      )}
      {bulkFulfillModal && (
        <BulkFulfillModal
          orders={bulkFulfillModal.orders}
          targetStatus={bulkFulfillModal.targetStatus}
          onClose={() => setBulkFulfillModal(null)}
          onConfirm={handleBulkFulfill}
        />
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {[
          { label: 'Awaiting Fulfillment', value: stats.awaitingFulfillment, color: 'text-blue-400', icon: <Package size={16} className="text-blue-400/50" /> },
          { label: 'Shipped', value: stats.shipped, color: 'text-purple-400', icon: <Truck size={16} className="text-purple-400/50" /> },
          { label: 'Delivered', value: stats.delivered, color: 'text-emerald-400', icon: <PackageCheck size={16} className="text-emerald-400/50" /> },
          { label: 'Total Orders', value: stats.total, color: 'text-white', icon: <Boxes size={16} className="text-[#5A4A3A]" /> },
          { label: 'With Tracking', value: stats.withTracking, color: 'text-[#C9A961]', icon: <Hash size={16} className="text-[#C9A961]/50" /> },
          { label: 'Avg Fulfill Time', value: stats.avgFulfillTime !== null ? `${stats.avgFulfillTime}h` : '—', color: 'text-cyan-400', icon: <Timer size={16} className="text-cyan-400/50" /> },
        ].map(stat => (
          <div key={stat.label} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-1">
              <p className="text-[#5A4A3A] font-serif text-[9px] tracking-[0.2em] uppercase">{stat.label}</p>
              {stat.icon}
            </div>
            <p className={`font-serif text-xl font-bold ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Alerts */}
      {success && (
        <div className="mb-4 bg-emerald-900/20 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-lg font-serif text-sm flex items-center gap-2">
          <CheckCircle size={16} /> {success}
        </div>
      )}
      {error && (
        <div className="mb-4 bg-red-900/20 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg font-serif text-sm flex items-center gap-2">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
          <input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by order #, customer, tracking, SKU..."
            className="w-full bg-[#1A1A1A] border border-[#3E2723]/50 text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Filter size={14} className="text-[#5A4A3A]" />
          {['all', 'paid', 'shipped', 'delivered'].map(status => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-2 rounded-lg font-serif text-[10px] tracking-[0.15em] uppercase transition-all ${
                statusFilter === status
                  ? 'bg-[#C9A961] text-[#1A1A1A] font-bold'
                  : 'bg-[#1A1A1A] border border-[#3E2723]/50 text-[#8B7355] hover:border-[#C9A961]/30'
              }`}
            >
              {status === 'all' ? 'All' : status}
            </button>
          ))}
          <div className="w-px h-6 bg-[#3E2723]/50 mx-1" />
          <button
            onClick={() => setViewMode(viewMode === 'list' ? 'timeline' : 'list')}
            className="p-2 rounded-lg border border-[#3E2723]/50 text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 transition-all"
            title={viewMode === 'list' ? 'Timeline view' : 'List view'}
          >
            {viewMode === 'list' ? <LayoutGrid size={16} /> : <LayoutList size={16} />}
          </button>
          <button
            onClick={fetchOrders}
            className="p-2 rounded-lg border border-[#3E2723]/50 text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 transition-all"
            title="Refresh"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={32} className="text-[#C9A961] animate-spin" />
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-12 text-center">
          <Package size={40} className="text-[#3E2723] mx-auto mb-4" />
          <p className="text-[#8B7355] font-serif text-lg">No shipments found</p>
          <p className="text-[#5A4A3A] font-serif text-sm mt-1">
            {searchQuery || statusFilter !== 'all' ? 'Try adjusting your filters.' : 'Paid orders will appear here for fulfillment.'}
          </p>
        </div>
      ) : viewMode === 'timeline' ? (
        /* ─── Timeline View ─────────────────────────────────────── */
        <div className="space-y-4">
          {filteredOrders.map(order => (
            <div key={order.id} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#3E2723]/30 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div>
                    <span className="text-[#D4C5A9] font-mono text-xs">#{order.id.slice(0, 8).toUpperCase()}</span>
                    <span className="text-[#5A4A3A] font-serif text-xs ml-3">{order.shipping_address?.name || 'Unknown'}</span>
                  </div>
                  <StatusBadge status={order.status} />
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[#C9A961] font-serif text-sm font-bold">${(order.total / 100).toFixed(2)}</span>
                  {order.status === 'paid' && (
                    <button
                      onClick={() => setFulfillModal({ order, targetStatus: 'shipped' })}
                      className="px-3 py-1.5 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-400 font-serif text-[10px] tracking-[0.15em] uppercase hover:bg-purple-600/30 transition-all flex items-center gap-1.5"
                    >
                      <Truck size={12} /> Ship
                    </button>
                  )}
                  {order.status === 'shipped' && (
                    <button
                      onClick={() => setFulfillModal({ order, targetStatus: 'delivered' })}
                      className="px-3 py-1.5 rounded-lg bg-green-600/20 border border-green-500/30 text-green-400 font-serif text-[10px] tracking-[0.15em] uppercase hover:bg-green-600/30 transition-all flex items-center gap-1.5"
                    >
                      <CheckCircle size={12} /> Deliver
                    </button>
                  )}
                </div>
              </div>
              <div className="grid md:grid-cols-[1fr_300px]">
                {/* Items */}
                <div className="px-5 py-4 border-r border-[#3E2723]/20">
                  <div className="flex flex-wrap gap-2 mb-4">
                    {order.items?.map(item => (
                      <div key={item.id} className="flex items-center gap-2 bg-[#0D0D0D] rounded-lg px-3 py-2 border border-[#3E2723]/20">
                        <ShoppingBag size={12} className="text-[#5A4A3A]" />
                        <div>
                          <p className="text-[#D4C5A9] font-serif text-xs">{item.product_name}</p>
                          <p className="text-[#5A4A3A] font-serif text-[10px]">
                            {item.variant_title && <span>{item.variant_title} · </span>}
                            Qty: {item.quantity}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  {order.tracking_number && (
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Tracking:</span>
                      <code className="text-[#D4C5A9] font-mono text-xs bg-[#0D0D0D] px-2 py-1 rounded border border-[#3E2723]/20">
                        {order.carrier && <span className="text-purple-400">{order.carrier}: </span>}
                        {order.tracking_number}
                      </code>
                      <button
                        onClick={() => copyToClipboard(order.tracking_number!, order.id)}
                        className="text-[#5A4A3A] hover:text-[#C9A961] transition-colors"
                      >
                        {copiedId === order.id ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                      </button>
                      {getTrackingUrl(order.tracking_number, order.carrier) && (
                        <a href={getTrackingUrl(order.tracking_number, order.carrier)} target="_blank" rel="noopener noreferrer"
                          className="text-purple-400 hover:text-purple-300 transition-colors">
                          <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  )}
                  <div className="mt-3">
                    <ShipmentProgressBar currentStatus={order.status} />
                  </div>
                </div>
                {/* Timeline */}
                <div className="px-5 py-4">
                  <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase mb-3">Fulfillment Timeline</p>
                  <ShipmentTimeline
                    events={order.events || []}
                    orderCreatedAt={order.created_at}
                    compact
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* ─── List View ──────────────────────────────────────── */
        <div className={`bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden ${visibleSelectedCount > 0 ? 'mb-24' : ''}`}>
          {/* Table Header */}
          <div className="hidden lg:grid lg:grid-cols-[40px_1fr_1.2fr_100px_1fr_100px_180px] gap-4 px-5 py-3 bg-[#111111] border-b border-[#3E2723]/40">
            <div className="flex items-center">
              <OrderCheckbox checked={allVisibleSelected} indeterminate={someVisibleSelected} onChange={toggleSelectAll} />
            </div>
            <button onClick={() => handleSort('created_at')} className="flex items-center gap-1 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase hover:text-[#8B7355]">
              Order <SortIcon field="created_at" />
            </button>
            <div className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Customer</div>
            <div className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Status</div>
            <div className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Tracking</div>
            <button onClick={() => handleSort('total')} className="flex items-center gap-1 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase hover:text-[#8B7355] justify-end">
              Total <SortIcon field="total" />
            </button>
            <div className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase text-right">Actions</div>
          </div>

          {/* Rows */}
          <div className="divide-y divide-[#3E2723]/20">
            {filteredOrders.map(order => {
              const isExpanded = expandedOrder === order.id;
              const isSelected = selectedOrders.has(order.id);
              const addr = order.shipping_address;

              return (
                <div key={order.id} className={`transition-colors ${isSelected ? 'bg-[#C9A961]/5' : 'hover:bg-[#0D0D0D]/20'}`}>
                  {/* Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-[40px_1fr_1.2fr_100px_1fr_100px_180px] gap-3 lg:gap-4 px-5 py-4">
                    {/* Checkbox */}
                    <div className="hidden lg:flex items-center">
                      <OrderCheckbox checked={isSelected} onChange={() => toggleSelect(order.id)} />
                    </div>

                    {/* Order */}
                    <div className="flex items-start gap-3 lg:block">
                      <div className="lg:hidden flex-shrink-0 mt-0.5">
                        <OrderCheckbox checked={isSelected} onChange={() => toggleSelect(order.id)} size={18} />
                      </div>
                      <div>
                        <button
                          onClick={() => setExpandedOrder(isExpanded ? null : order.id)}
                          className="text-[#D4C5A9] font-mono text-xs hover:text-[#C9A961] transition-colors flex items-center gap-1"
                        >
                          #{order.id.slice(0, 8).toUpperCase()}
                          {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        </button>
                        <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5">
                          {new Date(order.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          {' '}
                          {new Date(order.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>

                    {/* Customer */}
                    <div className="min-w-0">
                      <p className="text-[#D4C5A9] font-serif text-sm truncate">{addr?.name || 'Unknown'}</p>
                      <p className="text-[#5A4A3A] font-serif text-[10px] truncate">{addr?.email || ''}</p>
                      <p className="text-[#3E2723] font-serif text-[10px] truncate">
                        {addr?.city}{addr?.city && addr?.state ? ', ' : ''}{addr?.state}
                      </p>
                    </div>

                    {/* Status */}
                    <div className="flex items-center">
                      <StatusBadge status={order.status} />
                    </div>

                    {/* Tracking */}
                    <div className="flex items-center min-w-0">
                      {order.tracking_number ? (
                        <div className="flex items-center gap-1.5 min-w-0">
                          <code className="text-[#D4C5A9] font-mono text-[10px] bg-[#0D0D0D] px-2 py-1 rounded border border-[#3E2723]/20 truncate max-w-[140px]">
                            {order.tracking_number}
                          </code>
                          <button
                            onClick={() => copyToClipboard(order.tracking_number!, order.id + '-list')}
                            className="text-[#5A4A3A] hover:text-[#C9A961] transition-colors flex-shrink-0"
                          >
                            {copiedId === order.id + '-list' ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                          </button>
                          {order.carrier && (
                            <span className="text-[#5A4A3A] font-serif text-[9px] flex-shrink-0">{order.carrier}</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[#3E2723] font-serif text-xs italic">No tracking</span>
                      )}
                    </div>

                    {/* Total */}
                    <div className="flex items-center justify-end">
                      <span className="text-[#C9A961] font-serif text-sm font-bold">${(order.total / 100).toFixed(2)}</span>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-2">
                      {order.status === 'paid' && (
                        <button
                          onClick={() => setFulfillModal({ order, targetStatus: 'shipped' })}
                          className="px-2.5 py-1.5 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-400 font-serif text-[10px] tracking-[0.1em] uppercase hover:bg-purple-600/30 transition-all flex items-center gap-1"
                        >
                          <Truck size={11} /> Ship
                        </button>
                      )}
                      {order.status === 'shipped' && (
                        <button
                          onClick={() => setFulfillModal({ order, targetStatus: 'delivered' })}
                          className="px-2.5 py-1.5 rounded-lg bg-green-600/20 border border-green-500/30 text-green-400 font-serif text-[10px] tracking-[0.1em] uppercase hover:bg-green-600/30 transition-all flex items-center gap-1"
                        >
                          <CheckCircle size={11} /> Deliver
                        </button>
                      )}
                      {order.status === 'delivered' && (
                        <span className="text-emerald-500/50 font-serif text-[10px] tracking-wider uppercase flex items-center gap-1">
                          <CheckCircle size={11} /> Complete
                        </span>
                      )}
                      <button
                        onClick={() => setExpandedOrder(isExpanded ? null : order.id)}
                        className="p-1.5 rounded text-[#5A4A3A] hover:text-[#C9A961] hover:bg-[#C9A961]/5 transition-colors"
                      >
                        {isExpanded ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Detail */}
                  {isExpanded && (
                    <div className="px-5 pb-5 border-t border-[#3E2723]/20 pt-4">
                      <div className="grid md:grid-cols-3 gap-6">
                        {/* Left: Items + Progress */}
                        <div className="md:col-span-2 space-y-4">
                          {/* Progress bar */}
                          <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/20">
                            <ShipmentProgressBar currentStatus={order.status} />
                          </div>

                          {/* Items */}
                          <div>
                            <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-3">Order Items</h4>
                            <div className="space-y-2">
                              {order.items?.map(item => (
                                <div key={item.id} className="flex items-center gap-3 bg-[#0D0D0D] rounded-lg p-3">
                                  <div className="w-8 h-8 rounded bg-[#3E2723]/30 flex items-center justify-center flex-shrink-0">
                                    <ShoppingBag size={14} className="text-[#5A4A3A]" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-[#D4C5A9] font-serif text-xs truncate">{item.product_name}</p>
                                    <div className="flex items-center gap-2 mt-0.5">
                                      {item.variant_title && <span className="text-[#8B7355] font-serif text-[10px]">{item.variant_title}</span>}
                                      {item.sku && <span className="text-[#5A4A3A] font-serif text-[10px]">SKU: {item.sku}</span>}
                                    </div>
                                  </div>
                                  <div className="text-right flex-shrink-0">
                                    <p className="text-[#D4C5A9] font-serif text-xs">${(item.unit_price / 100).toFixed(2)} x {item.quantity}</p>
                                    <p className="text-[#C9A961] font-serif text-xs font-bold">${(item.total / 100).toFixed(2)}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Totals */}
                          <div className="bg-[#0D0D0D] rounded-lg p-4">
                            <div className="space-y-1.5">
                              <div className="flex justify-between text-xs font-serif">
                                <span className="text-[#8B7355]">Subtotal</span>
                                <span className="text-[#D4C5A9]">${(order.subtotal / 100).toFixed(2)}</span>
                              </div>
                              <div className="flex justify-between text-xs font-serif">
                                <span className="text-[#8B7355]">Shipping</span>
                                <span className={order.shipping === 0 ? 'text-emerald-400' : 'text-[#D4C5A9]'}>
                                  {order.shipping === 0 ? 'Free' : `$${(order.shipping / 100).toFixed(2)}`}
                                </span>
                              </div>
                              <div className="flex justify-between text-xs font-serif">
                                <span className="text-[#8B7355]">Tax</span>
                                <span className="text-[#D4C5A9]">${((order.tax || 0) / 100).toFixed(2)}</span>
                              </div>
                              <div className="border-t border-[#3E2723]/50 pt-1.5 flex justify-between text-sm font-serif font-bold">
                                <span className="text-[#C9A961]">Total</span>
                                <span className="text-[#C9A961]">${(order.total / 100).toFixed(2)}</span>
                              </div>
                            </div>
                          </div>

                          {/* Shipping address */}
                          {addr && (
                            <div className="bg-[#0D0D0D] rounded-lg p-4">
                              <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-3 flex items-center gap-2">
                                <MapPin size={12} /> Shipping Address
                              </h4>
                              <div className="text-[#8B7355] font-serif text-sm leading-relaxed">
                                <p className="text-[#D4C5A9]">{addr.name}</p>
                                {addr.email && <p className="text-[#5A4A3A] text-xs flex items-center gap-1"><Mail size={10} /> {addr.email}</p>}
                                <p className="mt-2">{addr.address || addr.line1}</p>
                                <p>{addr.city}{addr.city && addr.state ? ', ' : ''}{addr.state} {addr.zip || addr.postal_code}</p>
                                {addr.country && <p>{addr.country}</p>}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Right: Timeline */}
                        <div className="space-y-4">
                          <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/20">
                            <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-4">Fulfillment Timeline</h4>
                            <ShipmentTimeline
                              events={order.events || []}
                              orderCreatedAt={order.created_at}
                            />
                          </div>

                          {/* Tracking details */}
                          {order.tracking_number && (
                            <div className="bg-[#0D0D0D] rounded-lg p-4 border border-purple-500/20">
                              <h4 className="text-purple-400 font-serif text-xs tracking-[0.2em] uppercase mb-3 flex items-center gap-2">
                                <Truck size={12} /> Tracking Details
                              </h4>
                              {order.carrier && (
                                <p className="text-[#8B7355] font-serif text-xs mb-1">
                                  Carrier: <span className="text-[#D4C5A9] font-bold">{order.carrier}</span>
                                </p>
                              )}
                              <div className="flex items-center gap-2 mt-2">
                                <code className="flex-1 text-[#D4C5A9] font-mono text-xs bg-[#1A1A1A] px-2 py-1.5 rounded border border-[#3E2723]/30 break-all">
                                  {order.tracking_number}
                                </code>
                                <button
                                  onClick={() => copyToClipboard(order.tracking_number!, order.id + '-detail')}
                                  className="p-1.5 rounded text-[#5A4A3A] hover:text-[#C9A961] hover:bg-[#C9A961]/5 transition-colors flex-shrink-0"
                                >
                                  {copiedId === order.id + '-detail' ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                                </button>
                              </div>
                              {getTrackingUrl(order.tracking_number, order.carrier) && (
                                <a
                                  href={getTrackingUrl(order.tracking_number, order.carrier)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-3 flex items-center gap-1.5 text-purple-400 hover:text-purple-300 font-serif text-xs transition-colors"
                                >
                                  <ExternalLink size={11} /> Track Package
                                </a>
                              )}
                            </div>
                          )}

                          {/* Timestamps */}
                          <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/20">
                            <h4 className="text-[#5A4A3A] font-serif text-xs tracking-[0.2em] uppercase mb-3">Timestamps</h4>
                            <div className="space-y-2 text-xs font-serif">
                              <div className="flex justify-between">
                                <span className="text-[#5A4A3A]">Ordered</span>
                                <span className="text-[#8B7355]">{new Date(order.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                              </div>
                              {order.shipped_at && (
                                <div className="flex justify-between">
                                  <span className="text-[#5A4A3A]">Shipped</span>
                                  <span className="text-purple-400">{new Date(order.shipped_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                              )}
                              {order.delivered_at && (
                                <div className="flex justify-between">
                                  <span className="text-[#5A4A3A]">Delivered</span>
                                  <span className="text-emerald-400">{new Date(order.delivered_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Quick actions */}
                          <div className="space-y-2">
                            {order.status === 'paid' && (
                              <button
                                onClick={() => setFulfillModal({ order, targetStatus: 'shipped' })}
                                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-400 font-serif text-xs tracking-[0.15em] uppercase hover:bg-purple-600/30 transition-all"
                              >
                                <Truck size={14} /> Fulfill & Ship Order
                              </button>
                            )}
                            {order.status === 'shipped' && (
                              <button
                                onClick={() => setFulfillModal({ order, targetStatus: 'delivered' })}
                                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-green-600/20 border border-green-500/30 text-green-400 font-serif text-xs tracking-[0.15em] uppercase hover:bg-green-600/30 transition-all"
                              >
                                <CheckCircle size={14} /> Mark as Delivered
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Table Footer */}
          <div className="px-5 py-3 bg-[#111111] border-t border-[#3E2723]/40 flex items-center justify-between">
            <p className="text-[#5A4A3A] font-serif text-xs">
              Showing {filteredOrders.length} of {orders.length} shipments
              {visibleSelectedCount > 0 && (
                <span className="text-[#C9A961] ml-2">({visibleSelectedCount} selected)</span>
              )}
            </p>
            <p className="text-[#5A4A3A] font-serif text-xs">
              Total: <span className="text-[#C9A961] font-bold">${(filteredOrders.reduce((s, o) => s + o.total, 0) / 100).toFixed(2)}</span>
            </p>
          </div>
        </div>
      )}

      {/* ─── Floating Bulk Action Bar ──────────────────────────────── */}
      {visibleSelectedCount > 0 && (
        <div className="fixed bottom-0 left-0 lg:left-64 right-0 z-50 animate-in slide-in-from-bottom-4 duration-300">
          <div className="mx-4 lg:mx-8 mb-4">
            <div className="bg-[#1A1A1A] border border-[#C9A961]/30 rounded-xl shadow-2xl shadow-black/40 backdrop-blur-md">
              <div className="px-5 py-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                {/* Selection Count */}
                <div className="flex items-center gap-3 flex-shrink-0">
                  <div className="w-10 h-10 rounded-lg bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center">
                    <span className="text-[#C9A961] font-serif font-bold text-lg">{visibleSelectedCount}</span>
                  </div>
                  <div>
                    <p className="text-[#D4C5A9] font-serif text-sm font-semibold">
                      Order{visibleSelectedCount > 1 ? 's' : ''} Selected
                    </p>
                    <button
                      onClick={() => setSelectedOrders(new Set())}
                      className="text-[#5A4A3A] hover:text-[#C9A961] font-serif text-[10px] tracking-[0.15em] uppercase transition-colors"
                    >
                      Clear Selection
                    </button>
                  </div>
                </div>

                <div className="hidden sm:block w-px h-10 bg-[#3E2723]/50" />

                {/* Bulk Actions */}
                <div className="flex items-center gap-2 flex-wrap flex-1">
                  {/* Bulk Ship */}
                  {getSelectedVisibleOrders().some(o => o.status === 'paid') && (
                    <button
                      onClick={() => {
                        const paidOrders = getSelectedVisibleOrders().filter(o => o.status === 'paid');
                        if (paidOrders.length > 0) setBulkFulfillModal({ orders: paidOrders, targetStatus: 'shipped' });
                      }}
                      className="px-3 py-2 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-400 font-serif text-xs tracking-[0.1em] uppercase hover:bg-purple-600/30 transition-all flex items-center gap-1.5"
                    >
                      <Truck size={12} /> Bulk Ship ({getSelectedVisibleOrders().filter(o => o.status === 'paid').length})
                    </button>
                  )}

                  {/* Bulk Deliver */}
                  {getSelectedVisibleOrders().some(o => o.status === 'shipped') && (
                    <button
                      onClick={() => {
                        const shippedOrders = getSelectedVisibleOrders().filter(o => o.status === 'shipped');
                        if (shippedOrders.length > 0) setBulkFulfillModal({ orders: shippedOrders, targetStatus: 'delivered' });
                      }}
                      className="px-3 py-2 rounded-lg bg-green-600/20 border border-green-500/30 text-green-400 font-serif text-xs tracking-[0.1em] uppercase hover:bg-green-600/30 transition-all flex items-center gap-1.5"
                    >
                      <CheckCircle size={12} /> Bulk Deliver ({getSelectedVisibleOrders().filter(o => o.status === 'shipped').length})
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
