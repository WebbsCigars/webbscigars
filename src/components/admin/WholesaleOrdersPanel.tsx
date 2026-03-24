import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Search, Clock, CheckCircle2, Truck, Package, XCircle,
  ChevronDown, ChevronUp, Filter, Loader2, FileText,
  ArrowRight, AlertCircle, Printer, Download, Send, Mail
} from 'lucide-react';
import { toast } from 'sonner';

interface WholesaleOrder {
  id: string;
  account_id: string;
  order_number: string;
  status: string;
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  shipping_address: any;
  payment_terms: string;
  po_number: string;
  notes: string;
  tracking_number?: string;
  carrier_name?: string;
  tracking_url?: string;
  created_at: string;
  // joined
  account_name?: string;
  account_email?: string;
  account_type?: string;
  contact_name?: string;
}

const statusConfig: Record<string, { icon: React.ReactNode; color: string; label: string; bg: string }> = {
  pending: { icon: <Clock size={12} />, color: 'text-[#C9A961]', bg: 'bg-[#C9A961]/10 border-[#C9A961]/20', label: 'Pending' },
  processing: { icon: <AlertCircle size={12} />, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20', label: 'Processing' },
  shipped: { icon: <Truck size={12} />, color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20', label: 'Shipped' },
  delivered: { icon: <CheckCircle2 size={12} />, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', label: 'Delivered' },
  cancelled: { icon: <XCircle size={12} />, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20', label: 'Cancelled' },
};

const statusFlow = ['pending', 'processing', 'shipped', 'delivered'];

export default function WholesaleOrdersPanel() {
  const [orders, setOrders] = useState<WholesaleOrder[]>([]);
  const [accounts, setAccounts] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [orderItems, setOrderItems] = useState<Record<string, any[]>>({});
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [showInvoice, setShowInvoice] = useState<string | null>(null);
  const [emailSending, setEmailSending] = useState<string | null>(null);
  const invoiceRef = useRef<HTMLDivElement>(null);

  // Shipping modal state
  const [showShippingModal, setShowShippingModal] = useState<string | null>(null);
  const [shippingForm, setShippingForm] = useState({
    trackingNumber: '',
    carrierName: '',
    trackingUrl: '',
    estimatedDelivery: '',
  });

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    const [{ data: ordersData }, { data: accountsData }] = await Promise.all([
      supabase.from('wholesale_orders').select('*').order('created_at', { ascending: false }),
      supabase.from('wholesale_accounts').select('id, business_name, email, business_type, contact_name, phone, address'),
    ]);

    const acctMap: Record<string, any> = {};
    (accountsData || []).forEach((a: any) => { acctMap[a.id] = a; });
    setAccounts(acctMap);

    if (ordersData) {
      setOrders(ordersData.map((o: any) => ({
        ...o,
        account_name: acctMap[o.account_id]?.business_name || 'Unknown',
        account_email: acctMap[o.account_id]?.email || '',
        account_type: acctMap[o.account_id]?.business_type || '',
        contact_name: acctMap[o.account_id]?.contact_name || '',
      })));
    }
    setLoading(false);
  };

  const toggleOrder = async (orderId: string) => {
    if (expanded === orderId) {
      setExpanded(null);
      return;
    }
    setExpanded(orderId);

    if (!orderItems[orderId]) {
      const { data } = await supabase
        .from('wholesale_order_items')
        .select('*')
        .eq('order_id', orderId);
      if (data) setOrderItems(prev => ({ ...prev, [orderId]: data }));
    }
  };

  // Ensure order items are loaded for a given order
  const ensureOrderItems = async (orderId: string): Promise<any[]> => {
    if (orderItems[orderId] && orderItems[orderId].length > 0) {
      return orderItems[orderId];
    }
    const { data } = await supabase
      .from('wholesale_order_items')
      .select('*')
      .eq('order_id', orderId);
    if (data) {
      setOrderItems(prev => ({ ...prev, [orderId]: data }));
      return data;
    }
    return [];
  };

  // Send status update email notification
  const sendStatusEmail = async (order: WholesaleOrder, newStatus: string, trackingInfo?: {
    trackingNumber?: string;
    carrierName?: string;
    trackingUrl?: string;
    estimatedDelivery?: string;
  }) => {
    try {
      // Load order items for the email
      const items = await ensureOrderItems(order.id);

      const { error } = await supabase.functions.invoke('send-wholesale-notification', {
        body: {
          type: 'order-status-update',
          email: order.account_email,
          contactName: order.contact_name || order.account_name,
          businessName: order.account_name,
          orderNumber: order.order_number || order.id.slice(0, 8).toUpperCase(),
          poNumber: order.po_number || null,
          newStatus,
          trackingNumber: trackingInfo?.trackingNumber || null,
          carrierName: trackingInfo?.carrierName || null,
          trackingUrl: trackingInfo?.trackingUrl || null,
          estimatedDelivery: trackingInfo?.estimatedDelivery || null,
          orderItems: items.map((item: any) => ({
            product_name: item.product_name,
            variant_title: item.variant_title,
            quantity: item.quantity,
            total: item.total,
          })),
          subtotal: order.subtotal,
          discount: order.discount,
          shipping: order.shipping,
          tax: order.tax,
          total: order.total,
        }
      });

      if (error) {
        console.error('Failed to send status update email:', error);
        return false;
      }
      return true;
    } catch (err) {
      console.error('Email send error:', err);
      return false;
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: string, trackingInfo?: {
    trackingNumber?: string;
    carrierName?: string;
    trackingUrl?: string;
    estimatedDelivery?: string;
  }) => {
    setUpdatingStatus(orderId);

    // Build update payload
    const updatePayload: any = {
      status: newStatus,
      updated_at: new Date().toISOString(),
    };

    // If shipping, store tracking info in the order's notes or metadata
    if (trackingInfo?.trackingNumber) {
      // Store tracking info as part of shipping_address or notes
      const order = orders.find(o => o.id === orderId);
      const existingNotes = order?.notes || '';
      const trackingNote = `\n[Tracking] ${trackingInfo.carrierName || 'Carrier'}: ${trackingInfo.trackingNumber}${trackingInfo.trackingUrl ? ' - ' + trackingInfo.trackingUrl : ''}${trackingInfo.estimatedDelivery ? ' (Est. delivery: ' + trackingInfo.estimatedDelivery + ')' : ''}`;
      updatePayload.notes = existingNotes + trackingNote;
    }

    const { error } = await supabase
      .from('wholesale_orders')
      .update(updatePayload)
      .eq('id', orderId);

    if (error) {
      toast.error('Failed to update order status');
      setUpdatingStatus(null);
      return;
    }

    // Send email notification for status changes (not for cancellations)
    const order = orders.find(o => o.id === orderId);
    if (order && ['processing', 'shipped', 'delivered'].includes(newStatus)) {
      setEmailSending(orderId);
      const emailSent = await sendStatusEmail(order, newStatus, trackingInfo);
      setEmailSending(null);

      if (emailSent) {
        toast.success(
          <div className="flex flex-col gap-1">
            <span className="font-semibold">Order updated to {newStatus}</span>
            <span className="text-xs opacity-80 flex items-center gap-1">
              <Mail size={10} /> Notification sent to {order.account_email}
            </span>
          </div>
        );
      } else {
        toast.success(`Order status updated to ${newStatus} (email notification failed)`);
      }
    } else {
      toast.success(`Order status updated to ${newStatus}`);
    }

    fetchOrders();
    setUpdatingStatus(null);
  };

  // Handle advancing to shipped - show tracking modal
  const handleAdvanceStatus = (orderId: string, nextStatus: string) => {
    if (nextStatus === 'shipped') {
      setShippingForm({ trackingNumber: '', carrierName: '', trackingUrl: '', estimatedDelivery: '' });
      setShowShippingModal(orderId);
    } else {
      updateOrderStatus(orderId, nextStatus);
    }
  };

  // Confirm shipping with tracking info
  const handleConfirmShipping = () => {
    if (!showShippingModal) return;
    updateOrderStatus(showShippingModal, 'shipped', {
      trackingNumber: shippingForm.trackingNumber.trim() || undefined,
      carrierName: shippingForm.carrierName.trim() || undefined,
      trackingUrl: shippingForm.trackingUrl.trim() || undefined,
      estimatedDelivery: shippingForm.estimatedDelivery.trim() || undefined,
    });
    setShowShippingModal(null);
  };

  const getNextStatus = (current: string) => {
    const idx = statusFlow.indexOf(current);
    if (idx >= 0 && idx < statusFlow.length - 1) return statusFlow[idx + 1];
    return null;
  };

  const formatCents = (cents: number) => '$' + (cents / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const filtered = orders.filter(o => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (o.order_number || '').toLowerCase().includes(q) ||
        (o.po_number || '').toLowerCase().includes(q) ||
        (o.account_name || '').toLowerCase().includes(q);
    }
    return true;
  });

  // Resend email for a specific order
  const handleResendEmail = async (order: WholesaleOrder) => {
    if (!order.account_email) {
      toast.error('No email address found for this account');
      return;
    }
    setEmailSending(order.id);
    const emailSent = await sendStatusEmail(order, order.status);
    setEmailSending(null);
    if (emailSent) {
      toast.success(`Status update email resent to ${order.account_email}`);
    } else {
      toast.error('Failed to resend email notification');
    }
  };

  const handlePrintInvoice = () => {
    if (!invoiceRef.current) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <html><head><title>Wholesale Invoice</title>
      <style>
        body { font-family: Georgia, serif; max-width: 800px; margin: 0 auto; padding: 40px; color: #333; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th, td { padding: 10px 12px; text-align: left; border-bottom: 1px solid #ddd; }
        th { background: #f5f5f5; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; }
        .text-right { text-align: right; }
        .total-row { font-weight: bold; font-size: 18px; border-top: 2px solid #333; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; }
        .logo { font-size: 28px; font-weight: bold; }
        .gold { color: #C9A961; }
        h2 { color: #333; margin: 0 0 4px 0; }
        .meta { color: #666; font-size: 14px; }
        .address { color: #666; font-size: 14px; line-height: 1.6; }
        @media print { body { padding: 20px; } }
      </style></head><body>
      ${invoiceRef.current.innerHTML}
      <script>window.print(); window.close();</script>
      </body></html>
    `);
    printWindow.document.close();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={28} className="text-[#C9A961] animate-spin" />
      </div>
    );
  }

  // Invoice data
  const invoiceOrder = showInvoice ? orders.find(o => o.id === showInvoice) : null;
  const invoiceItems = showInvoice ? (orderItems[showInvoice] || []) : [];
  const invoiceAccount = invoiceOrder ? accounts[invoiceOrder.account_id] : null;

  return (
    <div>
      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by order #, PO #, or business..."
            className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm pl-10 pr-4 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
          />
        </div>
        <div className="flex items-center gap-1 flex-wrap">
          <Filter size={14} className="text-[#5A4A3A] mr-1" />
          {['all', ...statusFlow, 'cancelled'].map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-2.5 py-1.5 rounded-lg font-serif text-[11px] tracking-wider transition-all ${
                statusFilter === s
                  ? 'bg-[#C9A961]/10 text-[#C9A961] border border-[#C9A961]/30'
                  : 'text-[#5A4A3A] hover:text-[#8B7355] border border-transparent'
              }`}
            >
              {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Orders list */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl">
          <Package size={36} className="text-[#3E2723] mx-auto mb-3" />
          <p className="text-[#5A4A3A] font-serif text-sm">No orders found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(order => {
            const isExpanded = expanded === order.id;
            const config = statusConfig[order.status] || statusConfig.pending;
            const items = orderItems[order.id] || [];
            const nextStatus = getNextStatus(order.status);
            const isSendingEmail = emailSending === order.id;

            return (
              <div key={order.id} className={`bg-[#1A1A1A] border rounded-xl overflow-hidden transition-all ${isExpanded ? 'border-[#C9A961]/30' : 'border-[#3E2723]/50'}`}>
                {/* Header */}
                <button
                  onClick={() => toggleOrder(order.id)}
                  className="w-full p-4 flex items-center justify-between text-left hover:bg-[#1A1A1A]/80 transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 border ${config.bg}`}>
                      {config.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-[#D4C5A9] font-serif text-sm font-semibold">{order.order_number || order.id.slice(0, 8)}</p>
                        {order.po_number && <span className="text-[#5A4A3A] font-serif text-[10px]">PO: {order.po_number}</span>}
                      </div>
                      <p className="text-[#5A4A3A] font-serif text-xs truncate">{order.account_name}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border font-serif text-[10px] tracking-[0.1em] uppercase ${config.bg} ${config.color}`}>
                      {config.icon} {config.label}
                    </span>
                    <span className="text-[#C9A961] font-serif text-sm font-bold">{formatCents(order.total)}</span>
                    <span className="text-[#5A4A3A] font-serif text-xs hidden sm:inline">
                      {new Date(order.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                    {isExpanded ? <ChevronUp size={16} className="text-[#5A4A3A]" /> : <ChevronDown size={16} className="text-[#5A4A3A]" />}
                  </div>
                </button>

                {/* Expanded */}
                {isExpanded && (
                  <div className="border-t border-[#3E2723]/30 p-5">
                    {/* Order meta */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
                      <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-3">
                        <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.1em] uppercase mb-1">Business</p>
                        <p className="text-[#D4C5A9] font-serif text-xs font-semibold">{order.account_name}</p>
                        <p className="text-[#5A4A3A] font-serif text-[10px]">{order.account_email}</p>
                      </div>
                      <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-3">
                        <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.1em] uppercase mb-1">Subtotal</p>
                        <p className="text-[#D4C5A9] font-serif text-sm">{formatCents(order.subtotal)}</p>
                      </div>
                      <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-3">
                        <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.1em] uppercase mb-1">Savings</p>
                        <p className="text-emerald-400 font-serif text-sm">-{formatCents(order.discount || 0)}</p>
                      </div>
                      <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-3">
                        <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.1em] uppercase mb-1">Payment</p>
                        <p className="text-[#D4C5A9] font-serif text-sm">{order.payment_terms || 'Net 30'}</p>
                      </div>
                      <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-3">
                        <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.1em] uppercase mb-1">Date</p>
                        <p className="text-[#D4C5A9] font-serif text-sm">
                          {new Date(order.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </p>
                      </div>
                    </div>

                    {order.notes && (
                      <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-3 mb-4">
                        <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.1em] uppercase mb-1">Order Notes</p>
                        <p className="text-[#8B7355] font-serif text-sm whitespace-pre-line">{order.notes}</p>
                      </div>
                    )}

                    {/* Status progress */}
                    <div className="flex items-center gap-1 mb-5 overflow-x-auto pb-2">
                      {statusFlow.map((s, i) => {
                        const idx = statusFlow.indexOf(order.status);
                        const isComplete = i <= idx;
                        const isCurrent = s === order.status;
                        const sConfig = statusConfig[s];
                        return (
                          <React.Fragment key={s}>
                            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-serif text-[10px] tracking-[0.1em] uppercase whitespace-nowrap ${
                              isCurrent ? `${sConfig.bg} ${sConfig.color}` : isComplete ? 'bg-emerald-500/5 border-emerald-500/10 text-emerald-400/60' : 'bg-[#0D0D0D] border-[#3E2723]/30 text-[#3E2723]'
                            }`}>
                              {sConfig.icon} {sConfig.label}
                            </div>
                            {i < statusFlow.length - 1 && (
                              <ArrowRight size={12} className={i < idx ? 'text-emerald-400/40' : 'text-[#3E2723]'} />
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>

                    {/* Items */}
                    <div className="mb-5">
                      <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mb-3">ORDER ITEMS</p>
                      {items.length === 0 ? (
                        <div className="flex items-center justify-center py-4">
                          <Loader2 size={18} className="text-[#C9A961] animate-spin" />
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="border-b border-[#3E2723]/30">
                                <th className="text-left p-2 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Product</th>
                                <th className="text-left p-2 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">SKU</th>
                                <th className="text-center p-2 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Qty</th>
                                <th className="text-right p-2 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Retail</th>
                                <th className="text-right p-2 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Wholesale</th>
                                <th className="text-right p-2 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Total</th>
                              </tr>
                            </thead>
                            <tbody>
                              {items.map((item: any) => (
                                <tr key={item.id} className="border-b border-[#3E2723]/20">
                                  <td className="p-2">
                                    <p className="text-[#D4C5A9] font-serif text-xs">{item.product_name}</p>
                                    {item.variant_title && <p className="text-[#5A4A3A] font-serif text-[10px]">{item.variant_title}</p>}
                                  </td>
                                  <td className="p-2 text-[#5A4A3A] font-mono text-xs">{item.sku || '—'}</td>
                                  <td className="p-2 text-center text-[#D4C5A9] font-serif text-xs">{item.quantity}</td>
                                  <td className="p-2 text-right text-[#5A4A3A] font-serif text-xs line-through">{formatCents(item.retail_price)}</td>
                                  <td className="p-2 text-right text-[#D4C5A9] font-serif text-xs">{formatCents(item.wholesale_price)}</td>
                                  <td className="p-2 text-right text-[#C9A961] font-serif text-xs font-bold">{formatCents(item.total)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-3 pt-4 border-t border-[#3E2723]/30 flex-wrap">
                      {nextStatus && order.status !== 'cancelled' && (
                        <button
                          onClick={() => handleAdvanceStatus(order.id, nextStatus)}
                          disabled={updatingStatus === order.id || isSendingEmail}
                          className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.1em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50"
                        >
                          {(updatingStatus === order.id || isSendingEmail) ? <Loader2 size={14} className="animate-spin" /> : nextStatus === 'shipped' ? <Truck size={14} /> : <ArrowRight size={14} />}
                          {nextStatus === 'shipped' ? 'Ship Order' : `Mark as ${nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)}`}
                        </button>
                      )}
                      {order.status !== 'cancelled' && order.status !== 'delivered' && (
                        <button
                          onClick={() => updateOrderStatus(order.id, 'cancelled')}
                          disabled={updatingStatus === order.id}
                          className="flex items-center gap-2 px-4 py-2.5 bg-red-500/10 border border-red-500/30 text-red-400 font-serif text-xs tracking-[0.1em] uppercase rounded-lg hover:bg-red-500/15 transition-all disabled:opacity-50"
                        >
                          <XCircle size={14} /> Cancel Order
                        </button>
                      )}
                      <button
                        onClick={async () => {
                          if (!orderItems[order.id]) {
                            const { data } = await supabase.from('wholesale_order_items').select('*').eq('order_id', order.id);
                            if (data) setOrderItems(prev => ({ ...prev, [order.id]: data }));
                          }
                          setShowInvoice(order.id);
                        }}
                        className="flex items-center gap-2 px-4 py-2.5 bg-[#C9A961]/10 border border-[#C9A961]/30 text-[#C9A961] font-serif text-xs tracking-[0.1em] uppercase rounded-lg hover:bg-[#C9A961]/15 transition-all"
                      >
                        <FileText size={14} /> Invoice
                      </button>
                      {/* Resend email button - only for orders that have been processed */}
                      {['processing', 'shipped', 'delivered'].includes(order.status) && order.account_email && (
                        <button
                          onClick={() => handleResendEmail(order)}
                          disabled={isSendingEmail}
                          className="flex items-center gap-2 px-4 py-2.5 bg-blue-500/10 border border-blue-500/30 text-blue-400 font-serif text-xs tracking-[0.1em] uppercase rounded-lg hover:bg-blue-500/15 transition-all disabled:opacity-50"
                        >
                          {isSendingEmail ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                          {isSendingEmail ? 'Sending...' : 'Resend Email'}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Shipping Modal - Collect tracking info before marking as shipped */}
      {showShippingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setShowShippingModal(null)} />
          <div className="relative bg-[#1A1A1A] border border-[#3E2723] rounded-xl p-6 w-full max-w-lg">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                <Truck size={22} className="text-blue-400" />
              </div>
              <div>
                <h3 className="text-white font-serif text-lg">Ship Order</h3>
                <p className="text-[#5A4A3A] font-serif text-xs">
                  Add tracking information to notify the partner
                </p>
              </div>
            </div>

            {/* Email notification info */}
            <div className="bg-blue-500/5 border border-blue-500/15 rounded-lg p-3 mb-5">
              <div className="flex items-center gap-2 mb-1">
                <Mail size={12} className="text-blue-400" />
                <p className="text-blue-400 font-serif text-[10px] tracking-[0.15em] uppercase font-bold">Email Notification</p>
              </div>
              <p className="text-blue-300/70 font-serif text-xs">
                A shipment notification email with tracking details will be automatically sent to the partner.
              </p>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">
                  Carrier Name
                </label>
                <select
                  value={shippingForm.carrierName}
                  onChange={e => setShippingForm(p => ({ ...p, carrierName: e.target.value }))}
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
                >
                  <option value="">Select carrier...</option>
                  <option value="UPS">UPS</option>
                  <option value="FedEx">FedEx</option>
                  <option value="USPS">USPS</option>
                  <option value="DHL">DHL</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">
                  Tracking Number <span className="text-[#5A4A3A] normal-case">(recommended)</span>
                </label>
                <input
                  value={shippingForm.trackingNumber}
                  onChange={e => setShippingForm(p => ({ ...p, trackingNumber: e.target.value }))}
                  placeholder="e.g., 1Z999AA10123456784"
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-mono text-sm px-4 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
                />
              </div>

              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">
                  Tracking URL <span className="text-[#5A4A3A] normal-case">(optional)</span>
                </label>
                <input
                  value={shippingForm.trackingUrl}
                  onChange={e => setShippingForm(p => ({ ...p, trackingUrl: e.target.value }))}
                  placeholder="https://www.ups.com/track?tracknum=..."
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm px-4 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
                />
              </div>

              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">
                  Estimated Delivery <span className="text-[#5A4A3A] normal-case">(optional)</span>
                </label>
                <input
                  type="date"
                  value={shippingForm.estimatedDelivery}
                  onChange={e => setShippingForm(p => ({ ...p, estimatedDelivery: e.target.value }))}
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowShippingModal(null)}
                className="flex-1 py-3 border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase rounded-lg hover:text-[#D4C5A9] transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmShipping}
                disabled={!!updatingStatus}
                className="flex-1 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-serif font-bold text-xs tracking-[0.15em] uppercase rounded-lg hover:from-blue-400 hover:to-blue-500 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {updatingStatus ? <Loader2 size={14} className="animate-spin" /> : <Truck size={14} />}
                {updatingStatus ? 'Shipping...' : 'Confirm & Notify Partner'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {showInvoice && invoiceOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setShowInvoice(null)} />
          <div className="relative bg-white rounded-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            {/* Action bar */}
            <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex items-center justify-between z-10">
              <h3 className="font-serif text-lg text-gray-900">Wholesale Invoice</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrintInvoice}
                  className="flex items-center gap-1.5 px-4 py-2 bg-gray-900 text-white font-serif text-xs tracking-wider uppercase rounded-lg hover:bg-gray-800 transition-all"
                >
                  <Printer size={14} /> Print
                </button>
                <button
                  onClick={() => setShowInvoice(null)}
                  className="px-3 py-2 text-gray-500 hover:text-gray-700 font-serif text-xs"
                >
                  Close
                </button>
              </div>
            </div>

            {/* Invoice content */}
            <div ref={invoiceRef} className="p-8">
              {/* Header */}
              <div className="flex justify-between items-start mb-10">
                <div>
                  <h1 className="font-serif text-3xl font-bold text-gray-900">Webb's <span style={{ color: '#C9A961' }}>Cigars</span></h1>
                  <p className="text-gray-500 font-serif text-sm mt-1">Premium Hand-Rolled Cigars</p>
                  <p className="text-gray-400 font-serif text-xs mt-2">Houston, TX 77016 &middot; 281.804.0963</p>

                </div>
                <div className="text-right">
                  <h2 className="font-serif text-2xl font-bold text-gray-900">INVOICE</h2>
                  <p className="text-gray-600 font-serif text-sm mt-1">#{invoiceOrder.order_number || invoiceOrder.id.slice(0, 8).toUpperCase()}</p>
                  <p className="text-gray-400 font-serif text-xs mt-1">
                    Date: {new Date(invoiceOrder.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                  </p>
                  {invoiceOrder.po_number && (
                    <p className="text-gray-400 font-serif text-xs">PO: {invoiceOrder.po_number}</p>
                  )}
                </div>
              </div>

              {/* Bill To */}
              <div className="grid grid-cols-2 gap-8 mb-8">
                <div>
                  <p className="text-gray-400 font-serif text-xs tracking-widest uppercase mb-2">Bill To</p>
                  <p className="text-gray-900 font-serif text-sm font-semibold">{invoiceAccount?.business_name || invoiceOrder.account_name}</p>
                  <p className="text-gray-600 font-serif text-sm">{invoiceAccount?.contact_name}</p>
                  <p className="text-gray-600 font-serif text-sm">{invoiceAccount?.email || invoiceOrder.account_email}</p>
                  {invoiceAccount?.phone && <p className="text-gray-600 font-serif text-sm">{invoiceAccount.phone}</p>}
                  {invoiceAccount?.address && (
                    <p className="text-gray-500 font-serif text-sm mt-1">
                      {[invoiceAccount.address.line1, invoiceAccount.address.city, invoiceAccount.address.state, invoiceAccount.address.zip].filter(Boolean).join(', ')}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-gray-400 font-serif text-xs tracking-widest uppercase mb-2">Payment Terms</p>
                  <p className="text-gray-900 font-serif text-sm font-semibold">{invoiceOrder.payment_terms || 'Net 30'}</p>
                  <p className="text-gray-500 font-serif text-xs mt-1">
                    Due: {new Date(new Date(invoiceOrder.created_at).getTime() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
              </div>

              {/* Items table */}
              <table className="w-full mb-8" style={{ borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #333' }}>
                    <th className="text-left py-3 px-2 text-gray-500 font-serif text-xs tracking-widest uppercase">Item</th>
                    <th className="text-left py-3 px-2 text-gray-500 font-serif text-xs tracking-widest uppercase">SKU</th>
                    <th className="text-center py-3 px-2 text-gray-500 font-serif text-xs tracking-widest uppercase">Qty</th>
                    <th className="text-right py-3 px-2 text-gray-500 font-serif text-xs tracking-widest uppercase">Unit Price</th>
                    <th className="text-right py-3 px-2 text-gray-500 font-serif text-xs tracking-widest uppercase">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {invoiceItems.map((item: any, i: number) => (
                    <tr key={item.id} style={{ borderBottom: '1px solid #eee' }}>
                      <td className="py-3 px-2">
                        <p className="text-gray-900 font-serif text-sm">{item.product_name}</p>
                        {item.variant_title && <p className="text-gray-500 font-serif text-xs">{item.variant_title}</p>}
                      </td>
                      <td className="py-3 px-2 text-gray-500 font-mono text-xs">{item.sku || '—'}</td>
                      <td className="py-3 px-2 text-center text-gray-900 font-serif text-sm">{item.quantity}</td>
                      <td className="py-3 px-2 text-right text-gray-900 font-serif text-sm">{formatCents(item.wholesale_price)}</td>
                      <td className="py-3 px-2 text-right text-gray-900 font-serif text-sm font-semibold">{formatCents(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totals */}
              <div className="flex justify-end">
                <div className="w-64">
                  <div className="flex justify-between py-2 font-serif text-sm">
                    <span className="text-gray-500">Subtotal</span>
                    <span className="text-gray-900">{formatCents(invoiceOrder.subtotal)}</span>
                  </div>
                  {(invoiceOrder.discount || 0) > 0 && (
                    <div className="flex justify-between py-2 font-serif text-sm">
                      <span className="text-gray-500">Wholesale Discount</span>
                      <span className="text-emerald-600">-{formatCents(invoiceOrder.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between py-2 font-serif text-sm">
                    <span className="text-gray-500">Shipping</span>
                    <span className="text-gray-900">{invoiceOrder.shipping ? formatCents(invoiceOrder.shipping) : 'Free'}</span>
                  </div>
                  {(invoiceOrder.tax || 0) > 0 && (
                    <div className="flex justify-between py-2 font-serif text-sm">
                      <span className="text-gray-500">Tax</span>
                      <span className="text-gray-900">{formatCents(invoiceOrder.tax)}</span>
                    </div>
                  )}
                  <div className="flex justify-between py-3 font-serif text-xl font-bold" style={{ borderTop: '2px solid #333' }}>
                    <span className="text-gray-900">Total</span>
                    <span className="text-gray-900">{formatCents(invoiceOrder.total)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-12 pt-6" style={{ borderTop: '1px solid #eee' }}>
                <p className="text-gray-400 font-serif text-xs text-center">
                  Webb's Cigars &middot; Houston, TX 77016 &middot; 281.804.0963 &middot; wholesale@webbscigars.com
                </p>
                <p className="text-gray-300 font-serif text-xs text-center mt-1">
                  Thank you for your business!
                </p>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
