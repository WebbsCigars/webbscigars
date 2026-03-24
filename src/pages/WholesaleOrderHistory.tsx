import React, { useState, useEffect, useCallback } from 'react';
import WholesalePortalLayout from '@/components/WholesalePortalLayout';
import { useWholesaleAuth } from '@/contexts/WholesaleAuthContext';
import { supabase } from '@/lib/supabase';
import { generateInvoiceHtml, generateCombinedInvoicesHtml, openPrintWindow } from '@/utils/wholesaleInvoicePdf';
import type { CombinedInvoiceEntry } from '@/utils/wholesaleInvoicePdf';
import { generateOrdersCsv, downloadCsv, getCsvFilename } from '@/utils/wholesaleCsvExport';
import {
  Package, Clock, CheckCircle2, Truck, AlertCircle, XCircle,
  ChevronDown, ChevronUp, Search, Filter, FileText, Download, Loader2,
  CheckSquare, Square, X, Files, Table2
} from 'lucide-react';

export default function WholesaleOrderHistory() {
  const { account } = useWholesaleAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [orderItems, setOrderItems] = useState<Record<string, any[]>>({});
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [downloadingInvoice, setDownloadingInvoice] = useState<string | null>(null);

  // Multi-select state
  const [selectedOrders, setSelectedOrders] = useState<Set<string>>(new Set());
  const [downloadingAll, setDownloadingAll] = useState(false);

  // CSV export state
  const [exportingCsv, setExportingCsv] = useState(false);

  useEffect(() => {
    const fetchOrders = async () => {
      if (!account) return;
      const { data } = await supabase
        .from('wholesale_orders')
        .select('*')
        .eq('account_id', account.id)
        .order('created_at', { ascending: false });
      if (data) setOrders(data);
      setLoading(false);
    };
    fetchOrders();
  }, [account]);

  // Clear selection when filters change
  useEffect(() => {
    setSelectedOrders(new Set());
  }, [statusFilter, search]);

  const fetchOrderItems = async (orderId: string): Promise<any[]> => {
    if (orderItems[orderId]) return orderItems[orderId];
    const { data } = await supabase
      .from('wholesale_order_items')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at');
    const items = data || [];
    setOrderItems(prev => ({ ...prev, [orderId]: items }));
    return items;
  };

  const toggleOrder = async (orderId: string) => {
    if (expandedOrder === orderId) {
      setExpandedOrder(null);
      return;
    }
    setExpandedOrder(orderId);
    await fetchOrderItems(orderId);
  };

  const getAccountInfo = useCallback(() => ({
    business_name: account?.business_name || '',
    contact_name: account?.contact_name || '',
    email: account?.email || '',
    phone: account?.phone,
    address: account?.address,
    pricing_tier: account?.pricing_tier || 'standard',
    discount_percent: account?.discount_percent || 0,
    payment_terms_days: account?.payment_terms_days || 30,
  }), [account]);

  const buildOrderData = (order: any) => ({
    id: order.id,
    order_number: order.order_number,
    po_number: order.po_number,
    subtotal: order.subtotal || 0,
    discount: order.discount || 0,
    tax: order.tax || 0,
    shipping: order.shipping || 0,
    total: order.total || 0,
    status: order.status,
    payment_terms: order.payment_terms,
    payment_status: order.payment_status,
    payment_due_date: order.payment_due_date,
    notes: order.notes,
    created_at: order.created_at,
  });

  const buildItemData = (items: any[]) => items.map((item: any) => ({
    id: item.id,
    product_name: item.product_name,
    variant_title: item.variant_title,
    sku: item.sku,
    quantity: item.quantity,
    wholesale_price: item.wholesale_price || item.unit_price || 0,
    retail_price: item.retail_price || 0,
    total: item.total || 0,
  }));

  const handleDownloadInvoice = async (order: any, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!account) return;
    setDownloadingInvoice(order.id);

    try {
      const items = await fetchOrderItems(order.id);
      const invoiceHtml = generateInvoiceHtml(
        buildOrderData(order),
        buildItemData(items),
        getAccountInfo()
      );
      openPrintWindow(invoiceHtml);
    } catch (err) {
      console.error('Error generating invoice:', err);
    } finally {
      setDownloadingInvoice(null);
    }
  };

  // Multi-select handlers
  const toggleSelectOrder = (orderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedOrders(prev => {
      const next = new Set(prev);
      if (next.has(orderId)) {
        next.delete(orderId);
      } else {
        next.add(orderId);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedOrders.size === filtered.length) {
      setSelectedOrders(new Set());
    } else {
      setSelectedOrders(new Set(filtered.map(o => o.id)));
    }
  };

  const clearSelection = () => {
    setSelectedOrders(new Set());
  };

  const handleDownloadAllInvoices = async () => {
    if (!account || selectedOrders.size === 0) return;
    setDownloadingAll(true);

    try {
      const selectedOrdersList = filtered.filter(o => selectedOrders.has(o.id));
      const itemsPromises = selectedOrdersList.map(order => fetchOrderItems(order.id));
      const allItems = await Promise.all(itemsPromises);

      const entries: CombinedInvoiceEntry[] = selectedOrdersList.map((order, index) => ({
        order: buildOrderData(order),
        items: buildItemData(allItems[index]),
      }));

      const combinedHtml = generateCombinedInvoicesHtml(entries, getAccountInfo());
      openPrintWindow(combinedHtml);
    } catch (err) {
      console.error('Error generating combined invoices:', err);
    } finally {
      setDownloadingAll(false);
    }
  };

  // CSV Export handler — works for both filtered and selected orders
  const handleExportCsv = async (mode: 'filtered' | 'selected') => {
    if (!account) return;
    setExportingCsv(true);

    try {
      const ordersToExport = mode === 'selected'
        ? filtered.filter(o => selectedOrders.has(o.id))
        : filtered;

      if (ordersToExport.length === 0) {
        setExportingCsv(false);
        return;
      }

      // Fetch items for all orders in parallel
      const itemsPromises = ordersToExport.map(order => fetchOrderItems(order.id));
      const allItems = await Promise.all(itemsPromises);

      // Build the items map
      const itemsMap: Record<string, any[]> = {};
      ordersToExport.forEach((order, index) => {
        itemsMap[order.id] = allItems[index];
      });

      // Build order data for CSV
      const csvOrders = ordersToExport.map(o => buildOrderData(o));

      // Generate CSV content
      const csvContent = generateOrdersCsv(csvOrders, itemsMap);

      // Generate filename
      const prefix = mode === 'selected' ? 'webbs-wholesale-selected-orders' : 'webbs-wholesale-orders';
      const filename = getCsvFilename(prefix, ordersToExport.length);

      // Trigger download
      downloadCsv(csvContent, filename);
    } catch (err) {
      console.error('Error exporting CSV:', err);
    } finally {
      setExportingCsv(false);
    }
  };

  const formatCents = (cents: number) => '$' + (cents / 100).toFixed(2);

  const statusConfig: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
    pending: { icon: <Clock size={14} />, color: 'bg-[#C9A961]/10 text-[#C9A961] border-[#C9A961]/20', label: 'Pending' },
    processing: { icon: <AlertCircle size={14} />, color: 'bg-amber-500/10 text-amber-400 border-amber-500/20', label: 'Processing' },
    shipped: { icon: <Truck size={14} />, color: 'bg-blue-500/10 text-blue-400 border-blue-500/20', label: 'Shipped' },
    delivered: { icon: <CheckCircle2 size={14} />, color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', label: 'Delivered' },
    cancelled: { icon: <XCircle size={14} />, color: 'bg-red-500/10 text-red-400 border-red-500/20', label: 'Cancelled' },
  };

  const statuses = ['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'];

  const filtered = orders.filter(o => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (o.order_number || '').toLowerCase().includes(q) || (o.po_number || '').toLowerCase().includes(q);
    }
    return true;
  });

  const allSelected = filtered.length > 0 && selectedOrders.size === filtered.length;
  const someSelected = selectedOrders.size > 0 && selectedOrders.size < filtered.length;
  const selectedTotal = filtered
    .filter(o => selectedOrders.has(o.id))
    .reduce((sum, o) => sum + (o.total || 0), 0);

  return (
    <WholesalePortalLayout>
      <div className="p-6 lg:p-8 max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="font-serif text-2xl lg:text-3xl text-white tracking-wide mb-2">Order History</h1>
          <p className="font-serif text-[#8B7355] text-sm">Track and manage all your wholesale orders.</p>
        </div>

        {/* Filters */}
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by order # or PO #..."
                className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm pl-10 pr-4 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter size={14} className="text-[#5A4A3A]" />
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
              >
                {statuses.map(s => (
                  <option key={s} value={s}>{s === 'all' ? 'All Statuses' : s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>
            </div>
            {/* Export CSV button — exports all filtered orders */}
            {!loading && filtered.length > 0 && (
              <button
                onClick={() => handleExportCsv('filtered')}
                disabled={exportingCsv}
                className="flex items-center gap-2 px-4 py-2.5 bg-[#0D0D0D] hover:bg-[#1A1A1A] border border-[#3E2723] hover:border-[#C9A961]/40 text-[#D4C5A9] rounded-lg font-serif text-xs tracking-[0.1em] uppercase transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                title={`Export ${filtered.length} filtered order${filtered.length !== 1 ? 's' : ''} to CSV`}
              >
                {exportingCsv ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Table2 size={14} />
                )}
                <span className="hidden sm:inline">Export CSV</span>
                <span className="sm:hidden">CSV</span>
                <span className="hidden md:inline text-[#5A4A3A] font-normal">({filtered.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Total', count: orders.length, color: 'text-[#D4C5A9]' },
            { label: 'Pending', count: orders.filter(o => o.status === 'pending').length, color: 'text-[#C9A961]' },
            { label: 'Shipped', count: orders.filter(o => o.status === 'shipped').length, color: 'text-blue-400' },
            { label: 'Delivered', count: orders.filter(o => o.status === 'delivered').length, color: 'text-emerald-400' },
          ].map((s, i) => (
            <div key={i} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-3 text-center">
              <p className={`font-serif text-xl font-bold ${s.color}`}>{s.count}</p>
              <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Select All Header */}
        {!loading && filtered.length > 0 && (
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl px-5 py-3 mb-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={toggleSelectAll}
                className="flex items-center gap-2 text-[#8B7355] hover:text-[#C9A961] transition-colors"
              >
                {allSelected ? (
                  <CheckSquare size={18} className="text-[#C9A961]" />
                ) : someSelected ? (
                  <div className="relative">
                    <Square size={18} className="text-[#C9A961]" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-2 h-0.5 bg-[#C9A961] rounded-full" />
                    </div>
                  </div>
                ) : (
                  <Square size={18} />
                )}
                <span className="font-serif text-xs tracking-[0.1em] uppercase">
                  {allSelected ? 'Deselect All' : 'Select All'}
                </span>
              </button>
              {selectedOrders.size > 0 && (
                <span className="font-serif text-[10px] tracking-[0.1em] text-[#5A4A3A] uppercase">
                  {selectedOrders.size} of {filtered.length} selected
                </span>
              )}
            </div>
            {selectedOrders.size > 0 && (
              <button
                onClick={clearSelection}
                className="flex items-center gap-1.5 text-[#5A4A3A] hover:text-[#8B7355] transition-colors font-serif text-[10px] tracking-[0.1em] uppercase"
              >
                <X size={14} />
                Clear
              </button>
            )}
          </div>
        )}

        {/* Orders list */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin w-8 h-8 border-2 border-[#C9A961] border-t-transparent rounded-full" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl">
            <FileText size={40} className="text-[#3E2723] mx-auto mb-4" />
            <p className="text-[#5A4A3A] font-serif">No orders found.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(order => {
              const isExpanded = expandedOrder === order.id;
              const config = statusConfig[order.status] || statusConfig.pending;
              const items = orderItems[order.id] || [];
              const isDownloading = downloadingInvoice === order.id;
              const isSelected = selectedOrders.has(order.id);

              return (
                <div key={order.id} className={`bg-[#1A1A1A] border rounded-xl overflow-hidden transition-all ${isSelected ? 'border-[#C9A961]/50 ring-1 ring-[#C9A961]/20' : isExpanded ? 'border-[#C9A961]/30' : 'border-[#3E2723]/50'}`}>
                  {/* Order header */}
                  <div className="flex items-center">
                    {/* Checkbox */}
                    <button
                      onClick={(e) => toggleSelectOrder(order.id, e)}
                      className="flex-shrink-0 pl-4 pr-1 py-5 flex items-center justify-center text-[#5A4A3A] hover:text-[#C9A961] transition-colors"
                    >
                      {isSelected ? (
                        <CheckSquare size={18} className="text-[#C9A961]" />
                      ) : (
                        <Square size={18} />
                      )}
                    </button>

                    {/* Order row (clickable to expand) */}
                    <button
                      onClick={() => toggleOrder(order.id)}
                      className="flex-1 p-5 pl-2 flex items-center justify-between text-left hover:bg-[#1A1A1A]/80 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          {config.icon}
                          <div>
                            <p className="text-[#D4C5A9] font-serif text-sm font-semibold">{order.order_number || order.id.slice(0, 8)}</p>
                            <p className="text-[#5A4A3A] font-serif text-xs">
                              {new Date(order.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                            </p>
                          </div>
                        </div>
                        {order.po_number && (
                          <span className="hidden md:inline text-[#5A4A3A] font-serif text-xs">PO: {order.po_number}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        {/* Download Invoice Button */}
                        <button
                          onClick={(e) => handleDownloadInvoice(order, e)}
                          disabled={isDownloading}
                          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-[#C9A961]/10 hover:bg-[#C9A961]/20 text-[#C9A961] border border-[#C9A961]/20 hover:border-[#C9A961]/40 rounded-lg font-serif text-[10px] tracking-[0.1em] uppercase transition-all disabled:opacity-50"
                          title="Download Invoice"
                        >
                          {isDownloading ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : (
                            <Download size={12} />
                          )}
                          Invoice
                        </button>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-serif text-[10px] tracking-[0.15em] uppercase ${config.color}`}>
                          {config.icon} {config.label}
                        </span>
                        <p className="text-[#C9A961] font-serif text-sm font-bold">{formatCents(order.total)}</p>
                        {isExpanded ? <ChevronUp size={16} className="text-[#5A4A3A]" /> : <ChevronDown size={16} className="text-[#5A4A3A]" />}
                      </div>
                    </button>
                  </div>

                  {/* Expanded details */}
                  {isExpanded && (
                    <div className="border-t border-[#3E2723]/30 p-5">
                      {/* Order info */}
                      <div className="flex items-center justify-between mb-5">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 flex-1">
                          <div>
                            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mb-1">Payment Terms</p>
                            <p className="text-[#D4C5A9] font-serif text-sm">{order.payment_terms || 'Net 30'}</p>
                          </div>
                          <div>
                            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mb-1">Subtotal</p>
                            <p className="text-[#D4C5A9] font-serif text-sm">{formatCents(order.subtotal)}</p>
                          </div>
                          <div>
                            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mb-1">Savings</p>
                            <p className="text-emerald-400 font-serif text-sm">-{formatCents(order.discount)}</p>
                          </div>
                          <div>
                            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mb-1">Total</p>
                            <p className="text-[#C9A961] font-serif text-sm font-bold">{formatCents(order.total)}</p>
                          </div>
                        </div>
                      </div>

                      {/* Payment due date info */}
                      {order.payment_due_date && (
                        <div className={`flex items-center gap-2 px-4 py-2.5 rounded-lg mb-4 ${
                          order.payment_status === 'overdue'
                            ? 'bg-red-500/10 border border-red-500/20'
                            : order.payment_status === 'paid'
                            ? 'bg-emerald-500/10 border border-emerald-500/20'
                            : 'bg-[#C9A961]/5 border border-[#C9A961]/15'
                        }`}>
                          <Clock size={14} className={
                            order.payment_status === 'overdue' ? 'text-red-400' :
                            order.payment_status === 'paid' ? 'text-emerald-400' : 'text-[#C9A961]'
                          } />
                          <span className={`font-serif text-xs ${
                            order.payment_status === 'overdue' ? 'text-red-400' :
                            order.payment_status === 'paid' ? 'text-emerald-400' : 'text-[#8B7355]'
                          }`}>
                            {order.payment_status === 'paid'
                              ? `Paid${order.paid_at ? ' on ' + new Date(order.paid_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''}`
                              : order.payment_status === 'overdue'
                              ? `Payment overdue — was due ${new Date(order.payment_due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
                              : `Payment due by ${new Date(order.payment_due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
                            }
                          </span>
                        </div>
                      )}

                      {/* Mobile download invoice button */}
                      <div className="sm:hidden mb-4">
                        <button
                          onClick={(e) => handleDownloadInvoice(order, e)}
                          disabled={isDownloading}
                          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#C9A961]/10 hover:bg-[#C9A961]/20 text-[#C9A961] border border-[#C9A961]/20 rounded-lg font-serif text-xs tracking-[0.1em] uppercase transition-all disabled:opacity-50"
                        >
                          {isDownloading ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Download size={14} />
                          )}
                          Download Invoice
                        </button>
                      </div>

                      {order.notes && (
                        <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-3 mb-4">
                          <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mb-1">Notes</p>
                          <p className="text-[#8B7355] font-serif text-sm">{order.notes}</p>
                        </div>
                      )}

                      {/* Items */}
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">ORDER ITEMS</p>
                          <button
                            onClick={(e) => handleDownloadInvoice(order, e)}
                            disabled={isDownloading}
                            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-[#C9A961] hover:text-[#A8893D] font-serif text-[10px] tracking-[0.1em] uppercase transition-colors"
                          >
                            {isDownloading ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <Download size={12} />
                            )}
                            Download Invoice PDF
                          </button>
                        </div>
                        {items.length === 0 ? (
                          <div className="flex items-center justify-center py-4">
                            <div className="animate-spin w-5 h-5 border-2 border-[#C9A961] border-t-transparent rounded-full" />
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {items.map((item: any) => (
                              <div key={item.id} className="flex items-center justify-between bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-3">
                                <div>
                                  <p className="text-[#D4C5A9] font-serif text-sm">{item.product_name}</p>
                                  {item.variant_title && <p className="text-[#5A4A3A] font-serif text-[10px]">{item.variant_title}</p>}
                                  <p className="text-[#5A4A3A] font-serif text-[10px]">SKU: {item.sku || '—'}</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-[#8B7355] font-serif text-xs">{item.quantity} x {formatCents(item.wholesale_price)}</p>
                                  <p className="text-[#C9A961] font-serif text-sm font-bold">{formatCents(item.total)}</p>
                                </div>
                              </div>
                            ))}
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

        {/* Floating Action Bar - shown when orders are selected */}
        {selectedOrders.size > 0 && (
          <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center pb-6 pointer-events-none">
            <div className="pointer-events-auto bg-[#1A1A1A] border border-[#C9A961]/30 rounded-2xl shadow-2xl shadow-black/40 px-5 py-4 flex items-center gap-4 max-w-2xl mx-4 backdrop-blur-sm">
              {/* Selection info */}
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-9 h-9 rounded-full bg-[#C9A961]/15 border border-[#C9A961]/30">
                  <Files size={16} className="text-[#C9A961]" />
                </div>
                <div>
                  <p className="text-[#D4C5A9] font-serif text-sm font-semibold">
                    {selectedOrders.size} order{selectedOrders.size !== 1 ? 's' : ''} selected
                  </p>
                  <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.1em] uppercase">
                    Total: {formatCents(selectedTotal)}
                  </p>
                </div>
              </div>

              {/* Divider */}
              <div className="w-px h-10 bg-[#3E2723]/50" />

              {/* Actions */}
              <div className="flex items-center gap-2">
                {/* Download All Invoices (PDF) */}
                <button
                  onClick={handleDownloadAllInvoices}
                  disabled={downloadingAll || exportingCsv}
                  className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] hover:from-[#D4B872] hover:to-[#B89A4E] text-[#0D0D0D] rounded-xl font-serif text-xs tracking-[0.1em] uppercase font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-[#C9A961]/20"
                  title="Download selected invoices as PDF"
                >
                  {downloadingAll ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span className="hidden sm:inline">Preparing...</span>
                    </>
                  ) : (
                    <>
                      <Download size={14} />
                      <span className="hidden sm:inline">Invoices PDF</span>
                      <span className="sm:hidden">PDF</span>
                    </>
                  )}
                </button>

                {/* Export Selected as CSV */}
                <button
                  onClick={() => handleExportCsv('selected')}
                  disabled={exportingCsv || downloadingAll}
                  className="flex items-center gap-2 px-4 py-2.5 bg-[#0D0D0D] hover:bg-[#252525] border border-[#3E2723] hover:border-[#C9A961]/40 text-[#D4C5A9] rounded-xl font-serif text-xs tracking-[0.1em] uppercase font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Export selected orders to CSV"
                >
                  {exportingCsv ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span className="hidden sm:inline">Exporting...</span>
                    </>
                  ) : (
                    <>
                      <Table2 size={14} />
                      <span className="hidden sm:inline">Export CSV</span>
                      <span className="sm:hidden">CSV</span>
                    </>
                  )}
                </button>

                {/* Close */}
                <button
                  onClick={clearSelection}
                  className="flex items-center justify-center w-9 h-9 rounded-xl bg-[#0D0D0D] border border-[#3E2723] hover:border-[#5A4A3A] text-[#5A4A3A] hover:text-[#8B7355] transition-all"
                  title="Clear selection"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bottom padding when floating bar is visible */}
        {selectedOrders.size > 0 && <div className="h-24" />}
      </div>
    </WholesalePortalLayout>
  );
}
