import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/AdminLayout';
import {
  Search, Package, AlertTriangle, XCircle, CheckCircle,
  ChevronDown, ChevronUp, Save, RefreshCw, Mail, Filter,
  ArrowUpDown, Minus, Plus, Box, TrendingDown, BarChart3
} from 'lucide-react';


interface InventoryItem {
  id: string;
  type: 'variant' | 'product';
  product_id: string;
  variant_id?: string;
  product_name: string;
  variant_title?: string;
  sku: string;
  price: number;
  inventory_qty: number | null;
  option1?: string;
  option2?: string;
  image?: string;
  product_status: string;
  has_variants: boolean;
}

type StockFilter = 'all' | 'low' | 'out' | 'in';
type SortField = 'inventory_qty' | 'product_name' | 'sku' | 'price';

export default function AdminInventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [sortField, setSortField] = useState<SortField>('inventory_qty');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [editingQty, setEditingQty] = useState<Record<string, string>>({});
  const [savingIds, setSavingIds] = useState<Set<string>>(new Set());
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [sendingAlert, setSendingAlert] = useState(false);
  const [alertResult, setAlertResult] = useState<any>(null);
  const [bulkAdjust, setBulkAdjust] = useState(false);
  const [bulkAmount, setBulkAmount] = useState('');
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());

  const LOW_STOCK_THRESHOLD = 5;

  const fetchInventory = useCallback(async () => {
    setLoading(true);

    // Fetch all active products with variants
    const { data: products, error: prodError } = await supabase
      .from('ecom_products')
      .select('id, name, handle, sku, price, inventory_qty, images, status, has_variants')
      .in('status', ['active', 'draft'])
      .order('name');

    if (prodError) {
      setError('Failed to load products.');
      setLoading(false);
      return;
    }

    // Fetch all variants
    const { data: variants, error: varError } = await supabase
      .from('ecom_product_variants')
      .select('id, product_id, title, sku, price, inventory_qty, option1, option2, image_url, position')
      .order('position');

    if (varError) {
      setError('Failed to load variants.');
      setLoading(false);
      return;
    }

    // Build inventory items list
    const inventoryItems: InventoryItem[] = [];

    (products || []).forEach(product => {
      const productVariants = (variants || []).filter(v => v.product_id === product.id);

      if (product.has_variants && productVariants.length > 0) {
        // Add each variant as an inventory item
        productVariants.forEach(v => {
          inventoryItems.push({
            id: `variant-${v.id}`,
            type: 'variant',
            product_id: product.id,
            variant_id: v.id,
            product_name: product.name,
            variant_title: v.title || v.option1 || '',
            sku: v.sku || '',
            price: v.price,
            inventory_qty: v.inventory_qty,
            option1: v.option1,
            option2: v.option2,
            image: v.image_url || product.images?.[0],
            product_status: product.status,
            has_variants: true,
          });
        });
      } else {
        // Simple product
        inventoryItems.push({
          id: `product-${product.id}`,
          type: 'product',
          product_id: product.id,
          product_name: product.name,
          sku: product.sku || '',
          price: product.price,
          inventory_qty: product.inventory_qty,
          image: product.images?.[0],
          product_status: product.status,
          has_variants: false,
        });
      }
    });

    setItems(inventoryItems);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  // Filter and sort items
  const filteredItems = items
    .filter(item => {
      // Search filter
      const query = searchQuery.toLowerCase();
      if (query && !(
        item.product_name.toLowerCase().includes(query) ||
        (item.variant_title || '').toLowerCase().includes(query) ||
        item.sku.toLowerCase().includes(query)
      )) return false;

      // Stock filter
      const qty = editingQty[item.id] !== undefined ? parseInt(editingQty[item.id]) : item.inventory_qty;
      const effectiveQty = qty ?? 999;
      if (stockFilter === 'out' && effectiveQty !== 0) return false;
      if (stockFilter === 'low' && (effectiveQty === 0 || effectiveQty >= LOW_STOCK_THRESHOLD || item.inventory_qty == null)) return false;
      if (stockFilter === 'in' && effectiveQty < LOW_STOCK_THRESHOLD && item.inventory_qty != null) return false;

      return true;
    })
    .sort((a, b) => {
      let aVal: any, bVal: any;
      switch (sortField) {
        case 'inventory_qty':
          aVal = a.inventory_qty ?? 999;
          bVal = b.inventory_qty ?? 999;
          break;
        case 'product_name':
          aVal = a.product_name.toLowerCase();
          bVal = b.product_name.toLowerCase();
          break;
        case 'sku':
          aVal = a.sku.toLowerCase();
          bVal = b.sku.toLowerCase();
          break;
        case 'price':
          aVal = a.price;
          bVal = b.price;
          break;
        default:
          aVal = 0;
          bVal = 0;
      }
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const getStockLevel = (qty: number | null): 'out' | 'low' | 'in' | 'untracked' => {
    if (qty == null) return 'untracked';
    if (qty === 0) return 'out';
    if (qty < LOW_STOCK_THRESHOLD) return 'low';
    return 'in';
  };

  const handleQtyChange = (itemId: string, value: string) => {
    setEditingQty(prev => ({ ...prev, [itemId]: value }));
  };

  const incrementQty = (item: InventoryItem) => {
    const current = editingQty[item.id] !== undefined ? parseInt(editingQty[item.id]) || 0 : (item.inventory_qty ?? 0);
    handleQtyChange(item.id, String(current + 1));
  };

  const decrementQty = (item: InventoryItem) => {
    const current = editingQty[item.id] !== undefined ? parseInt(editingQty[item.id]) || 0 : (item.inventory_qty ?? 0);
    handleQtyChange(item.id, String(Math.max(0, current - 1)));
  };

  const saveQty = async (item: InventoryItem) => {
    const newQty = parseInt(editingQty[item.id]);
    if (isNaN(newQty) || newQty < 0) {
      setError('Invalid quantity.');
      return;
    }

    setSavingIds(prev => new Set(prev).add(item.id));

    let result;
    if (item.type === 'variant') {
      result = await supabase
        .from('ecom_product_variants')
        .update({ inventory_qty: newQty, updated_at: new Date().toISOString() })
        .eq('id', item.variant_id);
    } else {
      result = await supabase
        .from('ecom_products')
        .update({ inventory_qty: newQty, updated_at: new Date().toISOString() })
        .eq('id', item.product_id);
    }

    if (result.error) {
      setError(`Failed to update: ${result.error.message}`);
    } else {
      // Update local state
      setItems(prev => prev.map(i =>
        i.id === item.id ? { ...i, inventory_qty: newQty } : i
      ));
      setEditingQty(prev => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      showSuccess(`Updated ${item.product_name}${item.variant_title ? ` (${item.variant_title})` : ''} to ${newQty} units`);
    }

    setSavingIds(prev => {
      const next = new Set(prev);
      next.delete(item.id);
      return next;
    });
  };

  const saveBulkAdjust = async () => {
    if (!bulkAmount || selectedItems.size === 0) return;
    const amount = parseInt(bulkAmount);
    if (isNaN(amount)) return;

    const selected = items.filter(i => selectedItems.has(i.id));
    let successCount = 0;

    for (const item of selected) {
      const currentQty = item.inventory_qty ?? 0;
      const newQty = Math.max(0, currentQty + amount);

      let result;
      if (item.type === 'variant') {
        result = await supabase
          .from('ecom_product_variants')
          .update({ inventory_qty: newQty, updated_at: new Date().toISOString() })
          .eq('id', item.variant_id);
      } else {
        result = await supabase
          .from('ecom_products')
          .update({ inventory_qty: newQty, updated_at: new Date().toISOString() })
          .eq('id', item.product_id);
      }

      if (!result.error) successCount++;
    }

    showSuccess(`Updated ${successCount} of ${selected.length} items`);
    setSelectedItems(new Set());
    setBulkAdjust(false);
    setBulkAmount('');
    fetchInventory();
  };

  const toggleSelectItem = (id: string) => {
    setSelectedItems(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedItems.size === filteredItems.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(filteredItems.map(i => i.id)));
    }
  };

  const sendLowStockAlert = async () => {
    setSendingAlert(true);
    setAlertResult(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('check-low-stock', {
        body: { threshold: LOW_STOCK_THRESHOLD }
      });
      if (fnError) throw fnError;
      setAlertResult(data);
      if (data?.emailSent) {
        showSuccess(`Low stock alert sent! ${data.lowStockCount} items flagged, ${data.outOfStockCount} out of stock.`);
      } else if (data?.lowStockCount === 0) {
        showSuccess('All items are well stocked! No alert needed.');
      } else {
        setError(data?.emailError || 'Failed to send alert email.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to check low stock.');
    }
    setSendingAlert(false);
  };

  const showSuccess = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 4000);
  };

  // Stats
  const totalItems = items.length;
  const outOfStock = items.filter(i => i.inventory_qty === 0).length;
  const lowStock = items.filter(i => i.inventory_qty != null && i.inventory_qty > 0 && i.inventory_qty < LOW_STOCK_THRESHOLD).length;
  const totalUnits = items.reduce((sum, i) => sum + (i.inventory_qty ?? 0), 0);
  const totalValue = items.reduce((sum, i) => sum + (i.price * (i.inventory_qty ?? 0)), 0);

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown size={12} className="text-[#5A4A3A]" />;
    return sortDir === 'asc' ? <ChevronUp size={12} className="text-[#C9A961]" /> : <ChevronDown size={12} className="text-[#C9A961]" />;
  };

  return (
    <AdminLayout title="Inventory Management" subtitle="Monitor stock levels and update quantities">
      {/* Header Actions */}
      <div className="flex flex-wrap gap-3 mb-6 justify-end">
        <button onClick={() => fetchInventory()} className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase rounded hover:border-[#C9A961]/50 hover:text-[#C9A961] transition-all">
          <RefreshCw size={14} /> Refresh
        </button>
        <button onClick={sendLowStockAlert} disabled={sendingAlert} className="inline-flex items-center gap-2 px-4 py-2.5 border border-amber-500/30 text-amber-400 font-serif text-xs tracking-[0.15em] uppercase rounded hover:bg-amber-900/20 transition-all disabled:opacity-50">
          <Mail size={14} /> {sendingAlert ? 'Sending...' : 'Low Stock Alert'}
        </button>
        {selectedItems.size > 0 && (
          <button onClick={() => setBulkAdjust(!bulkAdjust)} className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.15em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all">
            <Package size={14} /> Bulk Adjust ({selectedItems.size})
          </button>
        )}
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4">
          <div className="flex items-center gap-2 text-[#8B7355] mb-1"><Box size={14} /><span className="font-serif text-[10px] tracking-wider uppercase">Total SKUs</span></div>
          <p className="text-2xl font-serif text-white">{totalItems}</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4">
          <div className="flex items-center gap-2 text-[#8B7355] mb-1"><BarChart3 size={14} /><span className="font-serif text-[10px] tracking-wider uppercase">Total Units</span></div>
          <p className="text-2xl font-serif text-white">{totalUnits.toLocaleString()}</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4">
          <div className="flex items-center gap-2 text-[#C9A961]/70 mb-1"><TrendingDown size={14} /><span className="font-serif text-[10px] tracking-wider uppercase">Value</span></div>
          <p className="text-2xl font-serif text-[#C9A961]">${(totalValue / 100).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</p>
        </div>
        <div className="bg-[#1A1A1A] border border-amber-500/20 rounded-lg p-4">
          <div className="flex items-center gap-2 text-amber-400/70 mb-1"><AlertTriangle size={14} /><span className="font-serif text-[10px] tracking-wider uppercase">Low Stock</span></div>
          <p className="text-2xl font-serif text-amber-400">{lowStock}</p>
        </div>
        <div className="bg-[#1A1A1A] border border-red-500/20 rounded-lg p-4">
          <div className="flex items-center gap-2 text-red-400/70 mb-1"><XCircle size={14} /><span className="font-serif text-[10px] tracking-wider uppercase">Out of Stock</span></div>
          <p className="text-2xl font-serif text-red-400">{outOfStock}</p>
        </div>
      </div>

      {success && <div className="mb-6 bg-emerald-900/20 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-lg font-serif text-sm flex items-center gap-2"><CheckCircle size={16} /> {success}</div>}
      {error && <div className="mb-6 bg-red-900/20 border border-red-400/30 text-red-400 px-4 py-3 rounded-lg font-serif text-sm flex items-center gap-2"><AlertTriangle size={16} /> {error}<button onClick={() => setError('')} className="ml-auto text-red-400/60 hover:text-red-400"><XCircle size={14} /></button></div>}

      {bulkAdjust && selectedItems.size > 0 && (
        <div className="mb-6 bg-[#1A1A1A] border border-[#C9A961]/30 rounded-lg p-5">
          <h3 className="text-[#C9A961] font-serif text-sm tracking-wider uppercase mb-3">Bulk Adjust — {selectedItems.size} items</h3>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-[#8B7355] font-serif text-sm">Adjust by:</span>
              <input type="number" value={bulkAmount} onChange={e => setBulkAmount(e.target.value)} placeholder="+10 or -5" className="w-28 bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-3 py-2 rounded focus:outline-none focus:border-[#C9A961] text-center" />
            </div>
            <button onClick={saveBulkAdjust} disabled={!bulkAmount} className="px-5 py-2 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.15em] uppercase rounded disabled:opacity-50">Apply</button>
            <button onClick={() => { setBulkAdjust(false); setSelectedItems(new Set()); }} className="px-4 py-2 border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-wider uppercase rounded">Cancel</button>
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
          <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search by product name, variant, or SKU..." className="w-full bg-[#1A1A1A] border border-[#3E2723]/50 text-[#D4C5A9] font-serif text-sm pl-11 pr-4 py-3 rounded focus:outline-none focus:border-[#C9A961]" />
        </div>
        <div className="flex gap-2">
          {(['all', 'low', 'out', 'in'] as StockFilter[]).map(filter => {
            const labels: Record<StockFilter, string> = { all: 'All', low: 'Low', out: 'Out', in: 'In Stock' };
            const icons: Record<StockFilter, React.ReactNode> = { all: <Filter size={14} />, low: <AlertTriangle size={14} />, out: <XCircle size={14} />, in: <CheckCircle size={14} /> };
            return (
              <button key={filter} onClick={() => setStockFilter(filter)} className={`flex items-center gap-1.5 px-3 py-2 rounded border font-serif text-xs tracking-wider uppercase transition-all whitespace-nowrap ${stockFilter === filter ? filter === 'out' ? 'border-red-500/50 text-red-400 bg-red-900/10' : filter === 'low' ? 'border-amber-500/50 text-amber-400 bg-amber-900/10' : filter === 'in' ? 'border-emerald-500/50 text-emerald-400 bg-emerald-900/10' : 'border-[#C9A961] text-[#C9A961] bg-[#C9A961]/5' : 'border-[#3E2723] text-[#8B7355] hover:border-[#5A4A3A]'}`}>
                {icons[filter]} {labels[filter]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inventory Table */}
      {loading ? (
        <div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-2 border-[#C9A961] border-t-transparent rounded-full animate-spin" /></div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-20 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg"><Package size={40} className="text-[#3E2723] mx-auto mb-4" /><p className="text-[#8B7355] font-serif text-lg">{searchQuery || stockFilter !== 'all' ? 'No items match your filters.' : 'No inventory items found.'}</p></div>
      ) : (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg overflow-hidden">
          <div className="hidden lg:grid lg:grid-cols-[40px_1fr_140px_100px_100px_180px_80px] gap-4 px-5 py-3 bg-[#0D0D0D] border-b border-[#3E2723]/50 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">
            <div className="flex items-center"><input type="checkbox" checked={selectedItems.size === filteredItems.length && filteredItems.length > 0} onChange={toggleSelectAll} className="w-3.5 h-3.5 rounded border-[#3E2723] bg-[#0D0D0D] accent-[#C9A961]" /></div>
            <button onClick={() => handleSort('product_name')} className="flex items-center gap-1 hover:text-[#8B7355] text-left">Product <SortIcon field="product_name" /></button>
            <button onClick={() => handleSort('sku')} className="flex items-center gap-1 hover:text-[#8B7355]">SKU <SortIcon field="sku" /></button>
            <button onClick={() => handleSort('price')} className="flex items-center gap-1 hover:text-[#8B7355]">Price <SortIcon field="price" /></button>
            <div>Status</div>
            <button onClick={() => handleSort('inventory_qty')} className="flex items-center gap-1 hover:text-[#8B7355]">Stock <SortIcon field="inventory_qty" /></button>
            <div>Actions</div>
          </div>
          <div className="divide-y divide-[#3E2723]/30">
            {filteredItems.map(item => {
              const currentQty = editingQty[item.id] !== undefined ? editingQty[item.id] : String(item.inventory_qty ?? '');
              const numQty = parseInt(currentQty);
              const stockLevel = getStockLevel(isNaN(numQty) ? item.inventory_qty : numQty);
              const hasChanges = editingQty[item.id] !== undefined;
              const isSaving = savingIds.has(item.id);
              const isSelected = selectedItems.has(item.id);
              return (
                <div key={item.id} className={`grid grid-cols-1 lg:grid-cols-[40px_1fr_140px_100px_100px_180px_80px] gap-3 lg:gap-4 px-5 py-4 transition-colors ${isSelected ? 'bg-[#C9A961]/5' : 'hover:bg-[#0D0D0D]/50'} ${stockLevel === 'out' ? 'opacity-70' : ''}`}>
                  <div className="hidden lg:flex items-center"><input type="checkbox" checked={isSelected} onChange={() => toggleSelectItem(item.id)} className="w-3.5 h-3.5 rounded border-[#3E2723] bg-[#0D0D0D] accent-[#C9A961]" /></div>
                  <div className="flex items-center gap-3 min-w-0">
                    <input type="checkbox" checked={isSelected} onChange={() => toggleSelectItem(item.id)} className="lg:hidden w-3.5 h-3.5 rounded border-[#3E2723] bg-[#0D0D0D] accent-[#C9A961] flex-shrink-0" />
                    {item.image && <img src={item.image} alt={item.product_name} className="w-10 h-10 rounded object-cover border border-[#3E2723]/50 flex-shrink-0" />}
                    <div className="min-w-0">
                      <Link to={`/product/${item.product_id}`} className="text-[#D4C5A9] font-serif text-sm hover:text-[#C9A961] transition-colors truncate block">{item.product_name}</Link>
                      {item.variant_title && <p className="text-[#5A4A3A] font-serif text-xs truncate">{item.variant_title}</p>}
                    </div>
                  </div>
                  <div className="flex items-center"><span className="text-[#8B7355] font-mono text-xs">{item.sku || '—'}</span></div>
                  <div className="flex items-center"><span className="text-[#D4C5A9] font-serif text-sm">${(item.price / 100).toFixed(2)}</span></div>
                  <div className="flex items-center">
                    {stockLevel === 'out' && <span className="inline-flex items-center gap-1 text-[10px] font-serif font-bold tracking-wider uppercase px-2 py-0.5 rounded bg-red-900/40 text-red-400 border border-red-500/30"><XCircle size={10} /> Out</span>}
                    {stockLevel === 'low' && <span className="inline-flex items-center gap-1 text-[10px] font-serif font-bold tracking-wider uppercase px-2 py-0.5 rounded bg-amber-900/40 text-amber-400 border border-amber-500/30 animate-pulse"><AlertTriangle size={10} /> Low</span>}
                    {stockLevel === 'in' && <span className="inline-flex items-center gap-1 text-[10px] font-serif font-bold tracking-wider uppercase px-2 py-0.5 rounded bg-emerald-900/40 text-emerald-400 border border-emerald-500/30"><CheckCircle size={10} /> OK</span>}
                    {stockLevel === 'untracked' && <span className="text-[10px] font-serif tracking-wider uppercase text-[#5A4A3A]">Untracked</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => decrementQty(item)} className="w-7 h-7 flex items-center justify-center rounded border border-[#3E2723] text-[#8B7355] hover:border-[#C9A961]/50 hover:text-[#C9A961] transition-colors"><Minus size={12} /></button>
                    <input type="number" min="0" value={currentQty} onChange={e => handleQtyChange(item.id, e.target.value)} className={`w-16 bg-[#0D0D0D] border text-center font-serif text-sm py-1.5 rounded focus:outline-none focus:border-[#C9A961] ${hasChanges ? 'border-[#C9A961] text-[#C9A961]' : 'border-[#3E2723] text-[#D4C5A9]'}`} />
                    <button onClick={() => incrementQty(item)} className="w-7 h-7 flex items-center justify-center rounded border border-[#3E2723] text-[#8B7355] hover:border-[#C9A961]/50 hover:text-[#C9A961] transition-colors"><Plus size={12} /></button>
                  </div>
                  <div className="flex items-center">
                    {hasChanges && <button onClick={() => saveQty(item)} disabled={isSaving} className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#C9A961] text-[#1A1A1A] font-serif font-bold text-[10px] tracking-wider uppercase rounded hover:bg-[#D4B872] disabled:opacity-50">{isSaving ? <RefreshCw size={10} className="animate-spin" /> : <Save size={10} />} {isSaving ? '' : 'Save'}</button>}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="px-5 py-3 bg-[#0D0D0D] border-t border-[#3E2723]/50 flex items-center justify-between">
            <p className="text-[#5A4A3A] font-serif text-xs">Showing {filteredItems.length} of {totalItems} items</p>
            <p className="text-[#5A4A3A] font-serif text-xs">Threshold: {LOW_STOCK_THRESHOLD} units</p>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
