import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/AdminLayout';
import {
  Search, Package, Truck, CheckCircle, Clock, XCircle,
  CreditCard, RefreshCw, ChevronDown, ChevronUp,
  ShoppingBag, MapPin, Mail, Filter,
  ArrowUpDown, Eye, Loader2, AlertCircle,
  Send, X, Hash, Globe, ExternalLink, Copy, Check,
  Download, Printer, Square, MinusSquare,
  AlertTriangle, CheckSquare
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
  notes?: string;
  tracking_code?: string;
  created_at: string;
  updated_at?: string;
  customer_id?: string;
  items?: OrderItem[];
}

const STATUS_OPTIONS = ['pending', 'paid', 'shipped', 'delivered', 'cancelled', 'refunded'];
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

type SortField = 'created_at' | 'total' | 'status';

// ─── Confirmation Dialog ────────────────────────────────────────────
interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  detail?: React.ReactNode;
  confirmLabel: string;
  confirmColor?: string;
  icon?: React.ReactNode;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmDialog({ open, title, description, detail, confirmLabel, confirmColor = 'bg-[#C9A961] hover:bg-[#D4B872] text-[#1A1A1A]', icon, loading, onConfirm, onCancel }: ConfirmDialogProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative w-full max-w-md bg-[#1A1A1A] border border-[#3E2723] rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-5 border-b border-[#3E2723]/50">
          <div className="flex items-center gap-3">
            {icon && (
              <div className="w-10 h-10 rounded-lg bg-[#C9A961]/10 flex items-center justify-center flex-shrink-0">
                {icon}
              </div>
            )}
            <div>
              <h3 className="text-white font-serif text-lg">{title}</h3>
              <p className="text-[#8B7355] font-serif text-xs mt-0.5">{description}</p>
            </div>
          </div>
        </div>
        <div className="px-6 py-5">
          {detail && <div className="mb-5">{detail}</div>}
          <div className="flex items-center gap-3">
            <button
              onClick={onCancel}
              disabled={loading}
              className="flex-1 py-3 rounded-lg border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase hover:border-[#5A4A3A] hover:text-[#D4C5A9] transition-all disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className={`flex-1 py-3 rounded-lg font-serif text-xs tracking-[0.15em] uppercase font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${confirmColor}`}
            >
              {loading ? <><Loader2 size={14} className="animate-spin" /> Processing...</> : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Shipment Update Modal ─────────────────────────────────────────
interface ShipmentModalProps {
  order: Order;
  targetStatus: string;
  onClose: () => void;
  onConfirm: (orderId: string, status: string, trackingNumber: string, carrier: string, sendEmail: boolean) => Promise<void>;
}

function ShipmentUpdateModal({ order, targetStatus, onClose, onConfirm }: ShipmentModalProps) {
  const [trackingNumber, setTrackingNumber] = useState(order.tracking_code || '');
  const [carrier, setCarrier] = useState('');
  const [sendEmail, setSendEmail] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (order.tracking_code) {
      const parts = order.tracking_code.split(':');
      if (parts.length > 1 && CARRIERS.some(c => c.value.toLowerCase() === parts[0].toLowerCase())) {
        setCarrier(parts[0]);
        setTrackingNumber(parts.slice(1).join(':'));
      }
    }
  }, [order.tracking_code]);

  const isShipped = targetStatus === 'shipped';
  const customerEmail = order.shipping_address?.email;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await onConfirm(order.id, targetStatus, trackingNumber.trim(), carrier, sendEmail);
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-[#1A1A1A] border border-[#3E2723] rounded-xl shadow-2xl overflow-hidden">
        <div className={`px-6 py-5 border-b border-[#3E2723]/50 ${isShipped ? 'bg-purple-900/10' : 'bg-green-900/10'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isShipped ? 'bg-purple-500/20 text-purple-400' : 'bg-green-500/20 text-green-400'}`}>
                {isShipped ? <Truck size={20} /> : <CheckCircle size={20} />}
              </div>
              <div>
                <h3 className="text-white font-serif text-lg">{isShipped ? 'Mark as Shipped' : 'Mark as Delivered'}</h3>
                <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">Order #{order.id.slice(0, 8).toUpperCase()}</p>
              </div>
            </div>
            <button onClick={onClose} className="text-[#5A4A3A] hover:text-white transition-colors p-1"><X size={20} /></button>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase mb-2">Customer</p>
            <p className="text-[#D4C5A9] font-serif text-sm">{order.shipping_address?.name || 'Unknown'}</p>
            {customerEmail && <p className="text-[#8B7355] font-serif text-xs flex items-center gap-1.5 mt-1"><Mail size={11} /> {customerEmail}</p>}
          </div>
          <div>
            <label className="block text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-2">
              <span className="flex items-center gap-2"><Hash size={12} /> Tracking Number</span>
            </label>
            <input type="text" value={trackingNumber} onChange={e => setTrackingNumber(e.target.value)}
              placeholder={isShipped ? 'Enter tracking number...' : 'Enter or confirm tracking number...'}
              className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-mono text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder:text-[#3E2723] tracking-wider"
              autoFocus />
            <p className="text-[#5A4A3A] font-serif text-[10px] mt-1.5">
              {isShipped ? 'Optional — customers will receive this in their shipment notification email.' : 'Optional — update tracking if needed.'}
            </p>
          </div>
          <div>
            <label className="block text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-2">
              <span className="flex items-center gap-2"><Globe size={12} /> Shipping Carrier</span>
            </label>
            <select value={carrier} onChange={e => setCarrier(e.target.value)}
              className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] cursor-pointer appearance-none">
              {CARRIERS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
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
                  {customerEmail ? `A branded email will be sent to ${customerEmail} with order details${trackingNumber ? ' and tracking info' : ''}.` : 'No customer email found — notification cannot be sent.'}
                </p>
              </div>
            </label>
          </div>
          {sendEmail && customerEmail && (
            <div className={`rounded-lg p-4 border ${isShipped ? 'bg-purple-900/5 border-purple-500/20' : 'bg-green-900/5 border-green-500/20'}`}>
              <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase mb-2">Email Preview</p>
              <div className="space-y-1">
                <p className="text-[#8B7355] font-serif text-xs"><span className="text-[#5A4A3A]">To:</span> {customerEmail}</p>
                <p className="text-[#8B7355] font-serif text-xs"><span className="text-[#5A4A3A]">Subject:</span> {isShipped ? `Your Order Has Shipped! - #${order.id.slice(0, 8).toUpperCase()}` : `Your Order Has Been Delivered! - #${order.id.slice(0, 8).toUpperCase()}`}</p>
                <p className="text-[#8B7355] font-serif text-xs"><span className="text-[#5A4A3A]">From:</span> Webb's Cigars &lt;shipping@t.ecom-email.com&gt;</p>
                {trackingNumber && <p className="text-[#8B7355] font-serif text-xs"><span className="text-[#5A4A3A]">Tracking:</span> <span className="font-mono text-[#D4C5A9]">{trackingNumber}</span>{carrier && <span className="text-[#5A4A3A]"> via {carrier}</span>}</p>}
              </div>
            </div>
          )}
          <div className="flex items-center gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 rounded-lg border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase hover:border-[#5A4A3A] hover:text-[#D4C5A9] transition-all">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className={`flex-1 py-3 rounded-lg font-serif text-xs tracking-[0.15em] uppercase font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${isShipped ? 'bg-purple-600 hover:bg-purple-500 text-white' : 'bg-green-600 hover:bg-green-500 text-white'}`}>
              {loading ? <><Loader2 size={14} className="animate-spin" /> Processing...</> : (
                <>{sendEmail && customerEmail ? <Send size={14} /> : isShipped ? <Truck size={14} /> : <CheckCircle size={14} />}{isShipped ? 'Ship Order' : 'Confirm Delivery'}{sendEmail && customerEmail ? ' & Notify' : ''}</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────
export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [copiedTracking, setCopiedTracking] = useState('');
  const [shipmentModal, setShipmentModal] = useState<{ order: Order; targetStatus: string } | null>(null);

  // ─── Bulk Selection State ───────────────────────────────────────
  const [selectedOrders, setSelectedOrders] = useState<Set<string>>(new Set());
  const [bulkStatusTarget, setBulkStatusTarget] = useState<string>('');
  const [showBulkStatusConfirm, setShowBulkStatusConfirm] = useState(false);
  const [showBulkExportConfirm, setShowBulkExportConfirm] = useState(false);
  const [showBulkPrintConfirm, setShowBulkPrintConfirm] = useState(false);
  const [bulkProcessing, setBulkProcessing] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    const { data: ordersData } = await supabase
      .from('ecom_orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (ordersData) {
      const orderIds = ordersData.map(o => o.id);
      let itemsData: any[] = [];
      if (orderIds.length > 0) {
        const { data } = await supabase
          .from('ecom_order_items')
          .select('*')
          .in('order_id', orderIds);
        itemsData = data || [];
      }
      const ordersWithItems = ordersData.map(order => ({
        ...order,
        items: itemsData.filter(i => i.order_id === order.id),
      }));
      setOrders(ordersWithItems);
    }
    setLoading(false);
  };

  useEffect(() => { fetchOrders(); }, []);

  // ─── Selection Helpers ──────────────────────────────────────────
  const filteredOrders = useMemo(() => {
    let result = [...orders];
    if (statusFilter !== 'all') result = result.filter(o => o.status === statusFilter);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(o =>
        o.id.toLowerCase().includes(q) ||
        o.shipping_address?.name?.toLowerCase().includes(q) ||
        o.shipping_address?.email?.toLowerCase().includes(q) ||
        o.stripe_payment_intent_id?.toLowerCase().includes(q) ||
        o.tracking_code?.toLowerCase().includes(q) ||
        o.items?.some(i => i.product_name.toLowerCase().includes(q))
      );
    }
    result.sort((a, b) => {
      let aVal: any, bVal: any;
      switch (sortField) {
        case 'created_at': aVal = new Date(a.created_at).getTime(); bVal = new Date(b.created_at).getTime(); break;
        case 'total': aVal = a.total; bVal = b.total; break;
        case 'status': aVal = a.status; bVal = b.status; break;
        default: aVal = 0; bVal = 0;
      }
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return result;
  }, [orders, statusFilter, searchQuery, sortField, sortDir]);

  const filteredOrderIds = useMemo(() => new Set(filteredOrders.map(o => o.id)), [filteredOrders]);

  // Only count selected orders that are currently visible in the filtered list
  const visibleSelectedCount = useMemo(() => {
    let count = 0;
    selectedOrders.forEach(id => { if (filteredOrderIds.has(id)) count++; });
    return count;
  }, [selectedOrders, filteredOrderIds]);

  const allVisibleSelected = filteredOrders.length > 0 && visibleSelectedCount === filteredOrders.length;
  const someVisibleSelected = visibleSelectedCount > 0 && !allVisibleSelected;

  const toggleSelect = useCallback((orderId: string) => {
    setSelectedOrders(prev => {
      const next = new Set(prev);
      if (next.has(orderId)) next.delete(orderId);
      else next.add(orderId);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    if (allVisibleSelected) {
      // Deselect all visible
      setSelectedOrders(prev => {
        const next = new Set(prev);
        filteredOrders.forEach(o => next.delete(o.id));
        return next;
      });
    } else {
      // Select all visible
      setSelectedOrders(prev => {
        const next = new Set(prev);
        filteredOrders.forEach(o => next.add(o.id));
        return next;
      });
    }
  }, [allVisibleSelected, filteredOrders]);

  const clearSelection = useCallback(() => setSelectedOrders(new Set()), []);

  // Get selected orders that are visible
  const getSelectedVisibleOrders = useCallback((): Order[] => {
    return filteredOrders.filter(o => selectedOrders.has(o.id));
  }, [filteredOrders, selectedOrders]);

  // ─── Bulk Actions ───────────────────────────────────────────────
  const handleBulkStatusUpdate = async () => {
    if (!bulkStatusTarget) return;
    setBulkProcessing(true);
    const selectedIds = getSelectedVisibleOrders().map(o => o.id);
    const now = new Date().toISOString();

    const { error: err } = await supabase
      .from('ecom_orders')
      .update({ status: bulkStatusTarget, updated_at: now })
      .in('id', selectedIds);

    if (!err) {
      setOrders(prev => prev.map(o =>
        selectedIds.includes(o.id) ? { ...o, status: bulkStatusTarget, updated_at: now } : o
      ));
      showSuccessMsg(`${selectedIds.length} order${selectedIds.length > 1 ? 's' : ''} updated to "${bulkStatusTarget}"`);
      clearSelection();
    } else {
      showErrorMsg('Failed to update some orders. Please try again.');
    }
    setBulkProcessing(false);
    setShowBulkStatusConfirm(false);
    setBulkStatusTarget('');
  };

  const handleBulkExportCSV = () => {
    const selected = getSelectedVisibleOrders();
    const rows: string[] = [];
    // CSV Header
    rows.push([
      'Order ID', 'Date', 'Status', 'Customer Name', 'Customer Email',
      'Address', 'City', 'State', 'ZIP', 'Country',
      'Items', 'Item Count', 'Subtotal', 'Shipping', 'Tax', 'Total',
      'Tracking', 'Payment Intent', 'Notes'
    ].map(h => `"${h}"`).join(','));

    selected.forEach(order => {
      const addr = order.shipping_address || {};
      const tracking = order.tracking_code || '';
      const itemsSummary = (order.items || []).map(i =>
        `${i.product_name}${i.variant_title ? ' (' + i.variant_title + ')' : ''} x${i.quantity}`
      ).join('; ');

      rows.push([
        order.id.slice(0, 8).toUpperCase(),
        new Date(order.created_at).toLocaleDateString('en-US'),
        order.status,
        addr.name || '',
        addr.email || '',
        addr.address || addr.line1 || '',
        addr.city || '',
        addr.state || '',
        addr.zip || addr.postal_code || '',
        addr.country || '',
        itemsSummary,
        String((order.items || []).reduce((s, i) => s + i.quantity, 0)),
        (order.subtotal / 100).toFixed(2),
        (order.shipping / 100).toFixed(2),
        ((order.tax || 0) / 100).toFixed(2),
        (order.total / 100).toFixed(2),
        tracking,
        order.stripe_payment_intent_id || '',
        order.notes || '',
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
    });

    const csvContent = rows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `orders-export-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showSuccessMsg(`Exported ${selected.length} order${selected.length > 1 ? 's' : ''} to CSV`);
    setShowBulkExportConfirm(false);
  };

  const handleBulkPrintPackingSlips = () => {
    const selected = getSelectedVisibleOrders();
    const printWindow = window.open('', '_blank', 'width=800,height=600');
    if (!printWindow) {
      showErrorMsg('Pop-up blocked. Please allow pop-ups to print packing slips.');
      setShowBulkPrintConfirm(false);
      return;
    }

    const slipsHtml = selected.map((order, idx) => {
      const addr = order.shipping_address || {};
      const itemsHtml = (order.items || []).map(item => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e5e5;font-size:13px;">${item.product_name}${item.variant_title ? '<br><span style="color:#888;font-size:11px;">' + item.variant_title + '</span>' : ''}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e5e5;font-size:13px;text-align:center;">${item.sku || '—'}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e5e5;font-size:13px;text-align:center;font-weight:600;">${item.quantity}</td>
        </tr>
      `).join('');

      return `
        <div style="page-break-after:${idx < selected.length - 1 ? 'always' : 'auto'};padding:40px;max-width:700px;margin:0 auto;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #333;padding-bottom:20px;margin-bottom:24px;">
            <div>
              <h1 style="margin:0;font-size:22px;font-family:Georgia,serif;letter-spacing:1px;">WEBB'S CIGARS</h1>
              <p style="margin:4px 0 0;color:#888;font-size:11px;letter-spacing:2px;text-transform:uppercase;">Packing Slip</p>
            </div>
            <div style="text-align:right;">
              <p style="margin:0;font-size:14px;font-weight:600;">Order #${order.id.slice(0, 8).toUpperCase()}</p>
              <p style="margin:4px 0 0;color:#666;font-size:12px;">${new Date(order.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
            </div>
          </div>
          <div style="display:flex;gap:40px;margin-bottom:28px;">
            <div style="flex:1;">
              <p style="margin:0 0 6px;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#999;font-weight:600;">Ship To</p>
              <p style="margin:0;font-size:14px;font-weight:600;">${addr.name || 'N/A'}</p>
              <p style="margin:2px 0;font-size:13px;color:#444;">${addr.address || addr.line1 || ''}</p>
              <p style="margin:2px 0;font-size:13px;color:#444;">${addr.city || ''}${addr.city && addr.state ? ', ' : ''}${addr.state || ''} ${addr.zip || addr.postal_code || ''}</p>
              ${addr.country ? `<p style="margin:2px 0;font-size:13px;color:#444;">${addr.country}</p>` : ''}
            </div>
            <div style="flex:1;">
              <p style="margin:0 0 6px;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#999;font-weight:600;">Order Info</p>
              <p style="margin:2px 0;font-size:13px;color:#444;">Status: <strong>${order.status.charAt(0).toUpperCase() + order.status.slice(1)}</strong></p>
              <p style="margin:2px 0;font-size:13px;color:#444;">Items: <strong>${(order.items || []).reduce((s, i) => s + i.quantity, 0)}</strong></p>
              ${order.tracking_code ? `<p style="margin:2px 0;font-size:13px;color:#444;">Tracking: <strong style="font-family:monospace;">${order.tracking_code}</strong></p>` : ''}
            </div>
          </div>
          <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
            <thead>
              <tr style="background:#f5f5f5;">
                <th style="padding:10px 12px;text-align:left;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#666;font-weight:600;border-bottom:2px solid #ddd;">Product</th>
                <th style="padding:10px 12px;text-align:center;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#666;font-weight:600;border-bottom:2px solid #ddd;">SKU</th>
                <th style="padding:10px 12px;text-align:center;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#666;font-weight:600;border-bottom:2px solid #ddd;">Qty</th>
              </tr>
            </thead>
            <tbody>${itemsHtml}</tbody>
          </table>
          ${order.notes ? `<div style="background:#fffbeb;border:1px solid #fde68a;border-radius:6px;padding:12px;margin-bottom:20px;"><p style="margin:0;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#92400e;font-weight:600;margin-bottom:4px;">Order Notes</p><p style="margin:0;font-size:13px;color:#78350f;">${order.notes}</p></div>` : ''}
          <div style="border-top:1px solid #e5e5e5;padding-top:16px;text-align:center;">
            <p style="margin:0;color:#999;font-size:11px;">Thank you for your order!</p>
          </div>
        </div>
      `;
    }).join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Packing Slips - Webb's Cigars</title>
        <style>
          * { box-sizing: border-box; }
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; color: #333; }
          @media print {
            body { padding: 0; }
            @page { margin: 0.5in; }
          }
        </style>
      </head>
      <body>${slipsHtml}</body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 400);

    showSuccessMsg(`Printing ${selected.length} packing slip${selected.length > 1 ? 's' : ''}`);
    setShowBulkPrintConfirm(false);
  };

  // ─── Single Order Actions ──────────────────────────────────────
  const handleStatusChange = (order: Order, newStatus: string) => {
    if (newStatus === order.status) return;
    if (newStatus === 'shipped' || newStatus === 'delivered') {
      setShipmentModal({ order, targetStatus: newStatus });
    } else {
      updateOrderStatus(order.id, newStatus);
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    setUpdatingStatus(orderId);
    const { error: err } = await supabase
      .from('ecom_orders')
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq('id', orderId);
    if (!err) {
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
      showSuccessMsg(`Order #${orderId.slice(0, 8).toUpperCase()} updated to ${newStatus}`);
    } else {
      showErrorMsg('Failed to update order status.');
    }
    setUpdatingStatus(null);
  };

  const handleShipmentConfirm = async (orderId: string, status: string, trackingNumber: string, carrier: string, sendEmail: boolean) => {
    setUpdatingStatus(orderId);
    const trackingCode = trackingNumber ? (carrier ? `${carrier}:${trackingNumber}` : trackingNumber) : null;
    const { error: updateErr } = await supabase
      .from('ecom_orders')
      .update({ status, tracking_code: trackingCode, updated_at: new Date().toISOString() })
      .eq('id', orderId);

    if (updateErr) {
      showErrorMsg('Failed to update order status.');
      setUpdatingStatus(null);
      setShipmentModal(null);
      return;
    }

    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status, tracking_code: trackingCode || o.tracking_code } : o));
    const order = orders.find(o => o.id === orderId);
    const customerEmail = order?.shipping_address?.email;

    if (sendEmail && customerEmail && order) {
      try {
        const { data, error: emailErr } = await supabase.functions.invoke('send-shipment-update', {
          body: {
            orderId, customerEmail,
            customerName: order.shipping_address?.name || 'Valued Customer',
            orderItems: order.items || [],
            subtotal: order.subtotal, shipping: order.shipping, tax: order.tax, total: order.total,
            shippingAddress: order.shipping_address,
            trackingNumber: trackingNumber || undefined,
            carrier: carrier || undefined,
            status,
          }
        });
        if (emailErr || data?.error) {
          showSuccessMsg(`Order updated to ${status}. Email notification failed — please notify customer manually.`);
        } else {
          showSuccessMsg(`Order #${orderId.slice(0, 8).toUpperCase()} marked as ${status}${trackingNumber ? ` with tracking ${trackingNumber}` : ''}. Customer notified via email.`);
        }
      } catch {
        showSuccessMsg(`Order updated to ${status}. Email notification failed.`);
      }
    } else {
      showSuccessMsg(`Order #${orderId.slice(0, 8).toUpperCase()} marked as ${status}${trackingNumber ? ` with tracking ${trackingNumber}` : ''}.`);
    }
    setUpdatingStatus(null);
    setShipmentModal(null);
  };

  const showSuccessMsg = (msg: string) => { setSuccess(msg); setError(''); setTimeout(() => setSuccess(''), 5000); };
  const showErrorMsg = (msg: string) => { setError(msg); setSuccess(''); setTimeout(() => setError(''), 5000); };

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortDir(prev => prev === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('desc'); }
  };

  const copyTracking = (code: string) => {
    const parts = code.split(':');
    const num = parts.length > 1 ? parts.slice(1).join(':') : code;
    navigator.clipboard.writeText(num);
    setCopiedTracking(code);
    setTimeout(() => setCopiedTracking(''), 2000);
  };

  const parseTracking = (code: string | null | undefined) => {
    if (!code) return { carrier: '', number: '' };
    const parts = code.split(':');
    if (parts.length > 1 && CARRIERS.some(c => c.value.toLowerCase() === parts[0].toLowerCase())) {
      return { carrier: parts[0], number: parts.slice(1).join(':') };
    }
    return { carrier: '', number: code };
  };

  const stats = useMemo(() => ({
    total: orders.length,
    paid: orders.filter(o => o.status === 'paid').length,
    shipped: orders.filter(o => o.status === 'shipped').length,
    delivered: orders.filter(o => o.status === 'delivered').length,
    cancelled: orders.filter(o => o.status === 'cancelled').length,
    totalRevenue: orders.filter(o => o.status !== 'cancelled' && o.status !== 'refunded').reduce((s, o) => s + (o.total || 0), 0),
  }), [orders]);

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown size={12} className="text-[#5A4A3A]" />;
    return sortDir === 'asc' ? <ChevronUp size={12} className="text-[#C9A961]" /> : <ChevronDown size={12} className="text-[#C9A961]" />;
  };

  // Checkbox component for consistent styling
  const OrderCheckbox = ({ checked, indeterminate, onChange, size: sz = 18 }: { checked: boolean; indeterminate?: boolean; onChange: () => void; size?: number }) => (
    <button onClick={(e) => { e.stopPropagation(); onChange(); }} className="flex items-center justify-center p-0.5 rounded hover:bg-[#C9A961]/10 transition-colors group">
      {indeterminate ? (
        <MinusSquare size={sz} className="text-[#C9A961]" />
      ) : checked ? (
        <CheckSquare size={sz} className="text-[#C9A961]" />
      ) : (
        <Square size={sz} className="text-[#3E2723] group-hover:text-[#5A4A3A] transition-colors" />
      )}
    </button>
  );

  // Get status breakdown of selected orders for the confirm dialog
  const selectedStatusBreakdown = useMemo(() => {
    const selected = getSelectedVisibleOrders();
    const breakdown: Record<string, number> = {};
    selected.forEach(o => { breakdown[o.status] = (breakdown[o.status] || 0) + 1; });
    return breakdown;
  }, [getSelectedVisibleOrders]);

  return (
    <AdminLayout title="Orders" subtitle={`${orders.length} total orders`}>
      {/* Shipment Modal */}
      {shipmentModal && (
        <ShipmentUpdateModal
          order={shipmentModal.order}
          targetStatus={shipmentModal.targetStatus}
          onClose={() => setShipmentModal(null)}
          onConfirm={handleShipmentConfirm}
        />
      )}

      {/* Bulk Status Confirm Dialog */}
      <ConfirmDialog
        open={showBulkStatusConfirm}
        title="Bulk Status Update"
        description={`Update ${visibleSelectedCount} order${visibleSelectedCount > 1 ? 's' : ''} to "${bulkStatusTarget}"`}
        icon={<Truck size={20} className="text-[#C9A961]" />}
        detail={
          <div className="space-y-3">
            <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
              <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase mb-2">Current Status Breakdown</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(selectedStatusBreakdown).map(([status, count]) => (
                  <span key={status} className="flex items-center gap-1.5">
                    <StatusBadge status={status} />
                    <span className="text-[#8B7355] font-serif text-xs">x{count}</span>
                  </span>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2 bg-amber-900/10 border border-amber-500/20 rounded-lg p-3">
              <AlertTriangle size={16} className="text-amber-400 flex-shrink-0" />
              <p className="text-amber-300/80 font-serif text-xs">
                This will update all {visibleSelectedCount} selected orders. This action cannot be undone.
              </p>
            </div>
          </div>
        }
        confirmLabel={`Update ${visibleSelectedCount} Orders`}
        confirmColor="bg-[#C9A961] hover:bg-[#D4B872] text-[#1A1A1A]"
        loading={bulkProcessing}
        onConfirm={handleBulkStatusUpdate}
        onCancel={() => { setShowBulkStatusConfirm(false); setBulkStatusTarget(''); }}
      />

      {/* Bulk Export Confirm Dialog */}
      <ConfirmDialog
        open={showBulkExportConfirm}
        title="Export Orders to CSV"
        description={`Export ${visibleSelectedCount} selected order${visibleSelectedCount > 1 ? 's' : ''}`}
        icon={<Download size={20} className="text-[#C9A961]" />}
        detail={
          <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase mb-2">CSV will include</p>
            <div className="grid grid-cols-2 gap-1">
              {['Order ID & Date', 'Customer Info', 'Shipping Address', 'Item Details', 'Pricing & Totals', 'Tracking Info', 'Payment ID', 'Order Notes'].map(field => (
                <p key={field} className="text-[#8B7355] font-serif text-xs flex items-center gap-1.5">
                  <Check size={10} className="text-emerald-400" /> {field}
                </p>
              ))}
            </div>
          </div>
        }
        confirmLabel={`Export ${visibleSelectedCount} Orders`}
        confirmColor="bg-emerald-600 hover:bg-emerald-500 text-white"
        onConfirm={handleBulkExportCSV}
        onCancel={() => setShowBulkExportConfirm(false)}
      />

      {/* Bulk Print Confirm Dialog */}
      <ConfirmDialog
        open={showBulkPrintConfirm}
        title="Print Packing Slips"
        description={`Print packing slips for ${visibleSelectedCount} selected order${visibleSelectedCount > 1 ? 's' : ''}`}
        icon={<Printer size={20} className="text-[#C9A961]" />}
        detail={
          <div className="space-y-3">
            <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
              <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase mb-2">Each slip includes</p>
              <div className="grid grid-cols-2 gap-1">
                {['Order Number', 'Ship-To Address', 'Product Details', 'SKU Numbers', 'Quantities', 'Order Notes'].map(field => (
                  <p key={field} className="text-[#8B7355] font-serif text-xs flex items-center gap-1.5">
                    <Check size={10} className="text-emerald-400" /> {field}
                  </p>
                ))}
              </div>
            </div>
            <p className="text-[#5A4A3A] font-serif text-xs">
              A new print window will open with {visibleSelectedCount} packing slip{visibleSelectedCount > 1 ? 's' : ''}, each on its own page.
            </p>
          </div>
        }
        confirmLabel={`Print ${visibleSelectedCount} Slips`}
        confirmColor="bg-purple-600 hover:bg-purple-500 text-white"
        onConfirm={handleBulkPrintPackingSlips}
        onCancel={() => setShowBulkPrintConfirm(false)}
      />

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {[
          { label: 'Total', value: stats.total, color: 'text-white' },
          { label: 'Paid', value: stats.paid, color: 'text-blue-400' },
          { label: 'Shipped', value: stats.shipped, color: 'text-purple-400' },
          { label: 'Delivered', value: stats.delivered, color: 'text-green-400' },
          { label: 'Cancelled', value: stats.cancelled, color: 'text-red-400' },
          { label: 'Revenue', value: `$${(stats.totalRevenue / 100).toFixed(0)}`, color: 'text-[#C9A961]' },
        ].map(stat => (
          <div key={stat.label} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-3 text-center">
            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase mb-1">{stat.label}</p>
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

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
          <input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by order #, customer, email, tracking, or product..."
            className="w-full bg-[#1A1A1A] border border-[#3E2723]/50 text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Filter size={14} className="text-[#5A4A3A]" />
          {['all', ...STATUS_OPTIONS].map(status => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-2 rounded-lg font-serif text-[10px] tracking-[0.15em] uppercase transition-all ${
                statusFilter === status
                  ? 'bg-[#C9A961] text-[#1A1A1A] font-bold'
                  : 'bg-[#1A1A1A] border border-[#3E2723]/50 text-[#8B7355] hover:border-[#C9A961]/30'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={32} className="text-[#C9A961] animate-spin" />
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-12 text-center">
          <Package size={40} className="text-[#3E2723] mx-auto mb-4" />
          <p className="text-[#8B7355] font-serif text-lg">No orders found</p>
          <p className="text-[#5A4A3A] font-serif text-sm mt-1">
            {searchQuery || statusFilter !== 'all' ? 'Try adjusting your filters.' : 'Orders will appear here once customers make purchases.'}
          </p>
        </div>
      ) : (
        <div className={`bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden ${visibleSelectedCount > 0 ? 'mb-24' : ''}`}>
          {/* Table Header */}
          <div className="hidden lg:grid lg:grid-cols-[40px_1fr_1.2fr_100px_120px_100px_160px] gap-4 px-5 py-3 bg-[#111111] border-b border-[#3E2723]/40">
            <div className="flex items-center">
              <OrderCheckbox
                checked={allVisibleSelected}
                indeterminate={someVisibleSelected}
                onChange={toggleSelectAll}
                size={16}
              />
            </div>
            <button onClick={() => handleSort('created_at')} className="flex items-center gap-1 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase hover:text-[#8B7355]">
              Order <SortIcon field="created_at" />
            </button>
            <div className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Customer</div>
            <button onClick={() => handleSort('status')} className="flex items-center gap-1 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase hover:text-[#8B7355]">
              Status <SortIcon field="status" />
            </button>
            <div className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Items</div>
            <button onClick={() => handleSort('total')} className="flex items-center gap-1 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase hover:text-[#8B7355] justify-end">
              Total <SortIcon field="total" />
            </button>
            <div className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase text-right">Actions</div>
          </div>

          {/* Order Rows */}
          <div className="divide-y divide-[#3E2723]/20">
            {filteredOrders.map(order => {
              const addr = order.shipping_address;
              const isExpanded = expandedOrder === order.id;
              const tracking = parseTracking(order.tracking_code);
              const isSelected = selectedOrders.has(order.id);

              return (
                <div key={order.id} className={`transition-colors ${isSelected ? 'bg-[#C9A961]/5' : 'hover:bg-[#0D0D0D]/20'}`}>
                  {/* Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-[40px_1fr_1.2fr_100px_120px_100px_160px] gap-3 lg:gap-4 px-5 py-4">
                    {/* Checkbox */}
                    <div className="hidden lg:flex items-center">
                      <OrderCheckbox checked={isSelected} onChange={() => toggleSelect(order.id)} size={16} />
                    </div>

                    {/* Order ID + Date */}
                    <div className="flex items-start gap-3 lg:block">
                      {/* Mobile checkbox */}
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
                          {new Date(order.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          {' '}
                          {new Date(order.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                        {tracking.number && (
                          <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-mono text-purple-400 bg-purple-900/20 border border-purple-500/20 px-1.5 py-0.5 rounded">
                            <Truck size={9} /> {tracking.number.slice(0, 16)}{tracking.number.length > 16 ? '...' : ''}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Customer */}
                    <div className="min-w-0">
                      <p className="text-[#D4C5A9] font-serif text-sm truncate">{addr?.name || 'Unknown'}</p>
                      <p className="text-[#5A4A3A] font-serif text-[10px] truncate">{addr?.email || ''}</p>
                    </div>

                    {/* Status */}
                    <div className="flex items-center">
                      <StatusBadge status={order.status} />
                    </div>

                    {/* Items */}
                    <div className="flex items-center">
                      <span className="text-[#8B7355] font-serif text-xs">
                        {order.items?.length || 0} item{(order.items?.length || 0) !== 1 ? 's' : ''}
                      </span>
                    </div>

                    {/* Total */}
                    <div className="flex items-center justify-end">
                      <span className="text-[#C9A961] font-serif text-sm font-bold">${(order.total / 100).toFixed(2)}</span>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-2">
                      {updatingStatus === order.id ? (
                        <Loader2 size={14} className="text-[#C9A961] animate-spin" />
                      ) : (
                        <select
                          value={order.status}
                          onChange={e => handleStatusChange(order, e.target.value)}
                          className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-[10px] tracking-wider uppercase px-2 py-1.5 rounded focus:outline-none focus:border-[#C9A961] cursor-pointer"
                        >
                          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      )}
                      <button
                        onClick={() => setExpandedOrder(isExpanded ? null : order.id)}
                        className="p-1.5 rounded text-[#5A4A3A] hover:text-[#C9A961] hover:bg-[#C9A961]/5 transition-colors"
                      >
                        <Eye size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {isExpanded && (
                    <div className="px-5 pb-5 border-t border-[#3E2723]/20 pt-4">
                      <div className="grid md:grid-cols-3 gap-6">
                        {/* Items */}
                        <div className="md:col-span-2">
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
                          <div className="mt-4 bg-[#0D0D0D] rounded-lg p-4">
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
                        </div>

                        {/* Sidebar */}
                        <div className="space-y-4">
                          {tracking.number && (
                            <div className="bg-[#0D0D0D] rounded-lg p-4 border border-purple-500/20">
                              <h4 className="text-purple-400 font-serif text-xs tracking-[0.2em] uppercase mb-3 flex items-center gap-2">
                                <Truck size={12} /> Tracking
                              </h4>
                              {tracking.carrier && (
                                <p className="text-[#8B7355] font-serif text-xs mb-1">
                                  Carrier: <span className="text-[#D4C5A9] font-bold">{tracking.carrier}</span>
                                </p>
                              )}
                              <div className="flex items-center gap-2 mt-2">
                                <code className="flex-1 text-[#D4C5A9] font-mono text-xs bg-[#1A1A1A] px-2 py-1.5 rounded border border-[#3E2723]/30 break-all">
                                  {tracking.number}
                                </code>
                                <button
                                  onClick={() => copyTracking(order.tracking_code!)}
                                  className="p-1.5 rounded text-[#5A4A3A] hover:text-[#C9A961] hover:bg-[#C9A961]/5 transition-colors flex-shrink-0"
                                  title="Copy tracking number"
                                >
                                  {copiedTracking === order.tracking_code ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                                </button>
                              </div>
                              {getTrackingUrl(tracking.number, tracking.carrier) && (
                                <a href={getTrackingUrl(tracking.number, tracking.carrier)} target="_blank" rel="noopener noreferrer"
                                  className="mt-3 flex items-center gap-1.5 text-purple-400 hover:text-purple-300 font-serif text-xs transition-colors">
                                  <ExternalLink size={11} /> Track Package
                                </a>
                              )}
                            </div>
                          )}
                          {addr && (
                            <div className="bg-[#0D0D0D] rounded-lg p-4">
                              <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-3 flex items-center gap-2">
                                <MapPin size={12} /> Shipping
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
                          {order.stripe_payment_intent_id && (
                            <div className="bg-[#0D0D0D] rounded-lg p-4">
                              <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-3 flex items-center gap-2">
                                <CreditCard size={12} /> Payment
                              </h4>
                              <p className="text-[#5A4A3A] font-mono text-[10px] break-all">{order.stripe_payment_intent_id}</p>
                            </div>
                          )}
                          {order.notes && (
                            <div className="bg-[#0D0D0D] rounded-lg p-4">
                              <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-3 flex items-center gap-2">
                                <AlertCircle size={12} /> Notes
                              </h4>
                              <p className="text-[#8B7355] font-serif text-sm">{order.notes}</p>
                            </div>
                          )}
                          {(order.status === 'paid' || order.status === 'shipped') && (
                            <div className="space-y-2">
                              {order.status === 'paid' && (
                                <button
                                  onClick={() => setShipmentModal({ order, targetStatus: 'shipped' })}
                                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-400 font-serif text-xs tracking-[0.15em] uppercase hover:bg-purple-600/30 transition-all"
                                >
                                  <Truck size={14} /> Ship Order
                                </button>
                              )}
                              {order.status === 'shipped' && (
                                <button
                                  onClick={() => setShipmentModal({ order, targetStatus: 'delivered' })}
                                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-green-600/20 border border-green-500/30 text-green-400 font-serif text-xs tracking-[0.15em] uppercase hover:bg-green-600/30 transition-all"
                                >
                                  <CheckCircle size={14} /> Mark Delivered
                                </button>
                              )}
                            </div>
                          )}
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
              Showing {filteredOrders.length} of {orders.length} orders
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
                    <button onClick={clearSelection} className="text-[#5A4A3A] hover:text-[#C9A961] font-serif text-[10px] tracking-[0.15em] uppercase transition-colors">
                      Clear Selection
                    </button>
                  </div>
                </div>

                {/* Divider */}
                <div className="hidden sm:block w-px h-10 bg-[#3E2723]/50" />

                {/* Actions */}
                <div className="flex items-center gap-2 flex-wrap flex-1">
                  {/* Bulk Status Update */}
                  <div className="flex items-center gap-1.5">
                    <select
                      value={bulkStatusTarget}
                      onChange={e => setBulkStatusTarget(e.target.value)}
                      className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-[#C9A961] cursor-pointer"
                    >
                      <option value="">Update status...</option>
                      {STATUS_OPTIONS.map(s => (
                        <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => { if (bulkStatusTarget) setShowBulkStatusConfirm(true); }}
                      disabled={!bulkStatusTarget}
                      className="px-3 py-2 rounded-lg bg-[#C9A961] text-[#1A1A1A] font-serif text-xs tracking-[0.1em] uppercase font-bold hover:bg-[#D4B872] transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1.5"
                    >
                      <RefreshCw size={12} /> Apply
                    </button>
                  </div>

                  {/* Divider */}
                  <div className="w-px h-6 bg-[#3E2723]/50 mx-1" />

                  {/* Export CSV */}
                  <button
                    onClick={() => setShowBulkExportConfirm(true)}
                    className="px-3 py-2 rounded-lg border border-emerald-500/30 bg-emerald-900/10 text-emerald-400 font-serif text-xs tracking-[0.1em] uppercase hover:bg-emerald-900/20 hover:border-emerald-500/50 transition-all flex items-center gap-1.5"
                  >
                    <Download size={12} /> Export CSV
                  </button>

                  {/* Print Packing Slips */}
                  <button
                    onClick={() => setShowBulkPrintConfirm(true)}
                    className="px-3 py-2 rounded-lg border border-purple-500/30 bg-purple-900/10 text-purple-400 font-serif text-xs tracking-[0.1em] uppercase hover:bg-purple-900/20 hover:border-purple-500/50 transition-all flex items-center gap-1.5"
                  >
                    <Printer size={12} /> Print Slips
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
