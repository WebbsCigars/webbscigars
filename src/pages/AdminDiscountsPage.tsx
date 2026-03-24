import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/AdminLayout';
import {
  Plus, Pencil, Trash2, X, Check, Tag, Percent, DollarSign,
  Copy, ToggleLeft, ToggleRight, Search, AlertTriangle,
  Clock, Users, ShoppingBag, ChevronDown, ChevronUp
} from 'lucide-react';


interface DiscountCode {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  min_order: number;
  max_uses: number | null;
  uses_count: number;
  active: boolean;
  expires_at: string | null;
  description: string;
  created_at: string;
  updated_at: string;
}

const emptyForm = {
  code: '',
  type: 'percentage' as 'percentage' | 'fixed',
  value: '',
  min_order: '',
  max_uses: '',
  active: true,
  expires_at: '',
  description: '',
};

export default function AdminDiscountsPage() {
  const [codes, setCodes] = useState<DiscountCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [sortField, setSortField] = useState<'created_at' | 'code' | 'uses_count'>('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const fetchCodes = useCallback(async () => {
    setLoading(true);
    const { data, error: fetchError } = await supabase
      .from('ecom_discount_codes')
      .select('*')
      .order(sortField, { ascending: sortDir === 'asc' });

    if (fetchError) {
      setError('Failed to load discount codes.');
    } else {
      setCodes(data || []);
    }
    setLoading(false);
  }, [sortField, sortDir]);

  useEffect(() => {
    fetchCodes();
  }, [fetchCodes]);

  const filteredCodes = codes.filter(c =>
    c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
    setError('');
  };

  const openEditForm = (code: DiscountCode) => {
    setForm({
      code: code.code,
      type: code.type,
      value: code.type === 'percentage' ? String(code.value) : String(code.value / 100),
      min_order: code.min_order > 0 ? String(code.min_order / 100) : '',
      max_uses: code.max_uses !== null ? String(code.max_uses) : '',
      active: code.active,
      expires_at: code.expires_at ? code.expires_at.slice(0, 16) : '',
      description: code.description || '',
    });
    setEditingId(code.id);
    setShowForm(true);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    const codeStr = form.code.trim().toUpperCase();
    if (!codeStr) { setError('Code is required.'); setSaving(false); return; }
    if (!form.value || Number(form.value) <= 0) { setError('Value must be greater than 0.'); setSaving(false); return; }
    if (form.type === 'percentage' && Number(form.value) > 100) { setError('Percentage cannot exceed 100%.'); setSaving(false); return; }

    const record: any = {
      code: codeStr,
      type: form.type,
      value: form.type === 'percentage' ? Math.round(Number(form.value)) : Math.round(Number(form.value) * 100),
      min_order: form.min_order ? Math.round(Number(form.min_order) * 100) : 0,
      max_uses: form.max_uses ? parseInt(form.max_uses) : null,
      active: form.active,
      expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
      description: form.description.trim(),
      updated_at: new Date().toISOString(),
    };

    let result;
    if (editingId) {
      result = await supabase.from('ecom_discount_codes').update(record).eq('id', editingId);
    } else {
      result = await supabase.from('ecom_discount_codes').insert(record);
    }

    if (result.error) {
      if (result.error.message.includes('unique') || result.error.message.includes('duplicate')) {
        setError('A code with this name already exists.');
      } else {
        setError(result.error.message);
      }
      setSaving(false);
      return;
    }

    setSuccess(editingId ? 'Discount code updated!' : 'Discount code created!');
    setTimeout(() => setSuccess(''), 3000);
    resetForm();
    fetchCodes();
    setSaving(false);
  };

  const toggleActive = async (code: DiscountCode) => {
    await supabase.from('ecom_discount_codes').update({ active: !code.active, updated_at: new Date().toISOString() }).eq('id', code.id);
    fetchCodes();
  };

  const deleteCode = async (id: string) => {
    await supabase.from('ecom_discount_codes').delete().eq('id', id);
    setDeleteConfirm(null);
    fetchCodes();
    setSuccess('Discount code deleted.');
    setTimeout(() => setSuccess(''), 3000);
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setSuccess(`"${code}" copied to clipboard!`);
    setTimeout(() => setSuccess(''), 2000);
  };

  const handleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortDir(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const formatValue = (code: DiscountCode) => {
    if (code.type === 'percentage') return `${code.value}%`;
    return `$${(code.value / 100).toFixed(2)}`;
  };

  const isExpired = (code: DiscountCode) => {
    return code.expires_at && new Date(code.expires_at) < new Date();
  };

  const isMaxedOut = (code: DiscountCode) => {
    return code.max_uses !== null && code.uses_count >= code.max_uses;
  };

  const getStatusBadge = (code: DiscountCode) => {
    if (!code.active) return { label: 'Inactive', color: 'bg-[#3E2723]/50 text-[#8B7355]' };
    if (isExpired(code)) return { label: 'Expired', color: 'bg-red-900/30 text-red-400' };
    if (isMaxedOut(code)) return { label: 'Maxed Out', color: 'bg-amber-900/30 text-amber-400' };
    return { label: 'Active', color: 'bg-emerald-900/30 text-emerald-400' };
  };

  // Stats
  const activeCodes = codes.filter(c => c.active && !isExpired(c) && !isMaxedOut(c)).length;
  const totalUses = codes.reduce((sum, c) => sum + c.uses_count, 0);

  return (
    <AdminLayout title="Discount Codes" subtitle="Manage promo codes and discounts">
      {/* Header Actions */}
      <div className="flex justify-end mb-6">
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="inline-flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.15em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all"
        >
          <Plus size={16} /> Create Code
        </button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4">
          <div className="flex items-center gap-2 text-[#8B7355] mb-1">
            <Tag size={14} />
            <span className="font-serif text-xs tracking-wider uppercase">Total Codes</span>
          </div>
          <p className="text-2xl font-serif text-white">{codes.length}</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4">
          <div className="flex items-center gap-2 text-emerald-500/70 mb-1">
            <Check size={14} />
            <span className="font-serif text-xs tracking-wider uppercase">Active</span>
          </div>
          <p className="text-2xl font-serif text-emerald-400">{activeCodes}</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4">
          <div className="flex items-center gap-2 text-[#C9A961]/70 mb-1">
            <Users size={14} />
            <span className="font-serif text-xs tracking-wider uppercase">Total Uses</span>
          </div>
          <p className="text-2xl font-serif text-[#C9A961]">{totalUses}</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4">
          <div className="flex items-center gap-2 text-[#8B7355] mb-1">
            <ShoppingBag size={14} />
            <span className="font-serif text-xs tracking-wider uppercase">Inactive</span>
          </div>
          <p className="text-2xl font-serif text-[#8B7355]">{codes.length - activeCodes}</p>
        </div>
      </div>

      {/* Success Toast */}
      {success && (
        <div className="mb-6 bg-emerald-900/20 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-lg font-serif text-sm flex items-center gap-2">
          <Check size={16} /> {success}
        </div>
      )}

      {/* Create/Edit Form */}
      {showForm && (
        <div className="mb-8 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-[#C9A961] font-serif text-lg tracking-wider">
              {editingId ? 'Edit Discount Code' : 'Create New Discount Code'}
            </h2>
            <button onClick={resetForm} className="text-[#8B7355] hover:text-[#D4C5A9] transition-colors">
              <X size={20} />
            </button>
          </div>

          {error && (
            <div className="mb-4 bg-red-900/20 border border-red-400/30 text-red-400 px-4 py-3 rounded-lg font-serif text-sm flex items-center gap-2">
              <AlertTriangle size={16} /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-2">Promo Code *</label>
                <input value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="e.g. SUMMER25" className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] uppercase tracking-wider" required />
              </div>
              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-2">Discount Type *</label>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setForm({ ...form, type: 'percentage' })} className={`flex-1 flex items-center justify-center gap-2 py-3 rounded border font-serif text-sm transition-all ${form.type === 'percentage' ? 'bg-[#C9A961]/10 border-[#C9A961] text-[#C9A961]' : 'bg-[#0D0D0D] border-[#3E2723] text-[#8B7355] hover:border-[#5A4A3A]'}`}>
                    <Percent size={16} /> Percentage
                  </button>
                  <button type="button" onClick={() => setForm({ ...form, type: 'fixed' })} className={`flex-1 flex items-center justify-center gap-2 py-3 rounded border font-serif text-sm transition-all ${form.type === 'fixed' ? 'bg-[#C9A961]/10 border-[#C9A961] text-[#C9A961]' : 'bg-[#0D0D0D] border-[#3E2723] text-[#8B7355] hover:border-[#5A4A3A]'}`}>
                    <DollarSign size={16} /> Fixed Amount
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-2">{form.type === 'percentage' ? 'Discount Percentage *' : 'Discount Amount ($) *'}</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A4A3A] font-serif">{form.type === 'percentage' ? '%' : '$'}</span>
                  <input type="number" step={form.type === 'percentage' ? '1' : '0.01'} min="0" max={form.type === 'percentage' ? '100' : undefined} value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-3 rounded focus:outline-none focus:border-[#C9A961]" required />
                </div>
              </div>
              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-2">Minimum Order ($)</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A4A3A] font-serif">$</span>
                  <input type="number" step="0.01" min="0" value={form.min_order} onChange={e => setForm({ ...form, min_order: e.target.value })} placeholder="0.00" className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-3 rounded focus:outline-none focus:border-[#C9A961]" />
                </div>
              </div>
              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-2">Max Uses</label>
                <input type="number" min="0" value={form.max_uses} onChange={e => setForm({ ...form, max_uses: e.target.value })} placeholder="Unlimited" className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961]" />
              </div>
              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-2">Expiration Date</label>
                <input type="datetime-local" value={form.expires_at} onChange={e => setForm({ ...form, expires_at: e.target.value })} className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] [color-scheme:dark]" />
              </div>
            </div>
            <div>
              <label className="block text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-2">Description</label>
              <input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="e.g. Summer sale 2026" className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961]" />
            </div>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setForm({ ...form, active: !form.active })} className="text-[#C9A961] transition-colors">
                {form.active ? <ToggleRight size={28} /> : <ToggleLeft size={28} className="text-[#5A4A3A]" />}
              </button>
              <span className="text-[#D4C5A9] font-serif text-sm">{form.active ? 'Active' : 'Inactive'}</span>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={resetForm} className="flex-1 py-3 border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase rounded hover:border-[#5A4A3A] hover:text-[#D4C5A9] transition-all">Cancel</button>
              <button type="submit" disabled={saving} className="flex-1 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.15em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50">
                {saving ? 'Saving...' : editingId ? 'Update Code' : 'Create Code'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search & Sort */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
          <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search codes..." className="w-full bg-[#1A1A1A] border border-[#3E2723]/50 text-[#D4C5A9] font-serif text-sm pl-11 pr-4 py-3 rounded focus:outline-none focus:border-[#C9A961]" />
        </div>
        <div className="flex gap-2">
          <button onClick={() => handleSort('created_at')} className={`flex items-center gap-1 px-4 py-2 rounded border font-serif text-xs tracking-wider uppercase transition-all ${sortField === 'created_at' ? 'border-[#C9A961] text-[#C9A961]' : 'border-[#3E2723] text-[#8B7355] hover:border-[#5A4A3A]'}`}>
            <Clock size={14} /> Date {sortField === 'created_at' && (sortDir === 'desc' ? <ChevronDown size={12} /> : <ChevronUp size={12} />)}
          </button>
          <button onClick={() => handleSort('code')} className={`flex items-center gap-1 px-4 py-2 rounded border font-serif text-xs tracking-wider uppercase transition-all ${sortField === 'code' ? 'border-[#C9A961] text-[#C9A961]' : 'border-[#3E2723] text-[#8B7355] hover:border-[#5A4A3A]'}`}>
            <Tag size={14} /> Code {sortField === 'code' && (sortDir === 'desc' ? <ChevronDown size={12} /> : <ChevronUp size={12} />)}
          </button>
        </div>
      </div>

      {/* Codes List */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-[#C9A961] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredCodes.length === 0 ? (
        <div className="text-center py-20 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg">
          <Tag size={40} className="text-[#3E2723] mx-auto mb-4" />
          <p className="text-[#8B7355] font-serif text-lg">{searchQuery ? 'No codes match your search.' : 'No discount codes yet.'}</p>
          {!searchQuery && (
            <button onClick={() => { resetForm(); setShowForm(true); }} className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.15em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all">
              <Plus size={14} /> Create Your First Code
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredCodes.map(code => {
            const status = getStatusBadge(code);
            return (
              <div key={code.id} className={`bg-[#1A1A1A] border rounded-lg p-5 transition-all hover:border-[#3E2723] ${code.active && !isExpired(code) && !isMaxedOut(code) ? 'border-[#3E2723]/50' : 'border-[#3E2723]/30 opacity-70'}`}>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <button onClick={() => copyCode(code.code)} className="inline-flex items-center gap-2 bg-[#0D0D0D] border border-[#3E2723] px-3 py-1.5 rounded font-mono text-sm text-[#C9A961] tracking-widest hover:border-[#C9A961]/50 transition-colors group" title="Click to copy">
                        {code.code}
                        <Copy size={12} className="text-[#5A4A3A] group-hover:text-[#C9A961] transition-colors" />
                      </button>
                      <span className={`px-2.5 py-1 rounded text-xs font-serif tracking-wider uppercase ${status.color}`}>{status.label}</span>
                      <span className="inline-flex items-center gap-1 text-[#D4C5A9] font-serif text-sm font-bold">
                        {code.type === 'percentage' ? <Percent size={14} className="text-[#C9A961]" /> : <DollarSign size={14} className="text-[#C9A961]" />}
                        {formatValue(code)} off
                      </span>
                    </div>
                    {code.description && <p className="text-[#5A4A3A] font-serif text-xs mt-2">{code.description}</p>}
                    <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-[#5A4A3A] font-serif text-xs">
                      {code.min_order > 0 && <span>Min: ${(code.min_order / 100).toFixed(2)}</span>}
                      <span>Uses: {code.uses_count}{code.max_uses !== null ? ` / ${code.max_uses}` : ' (unlimited)'}</span>
                      {code.expires_at && <span className={isExpired(code) ? 'text-red-400' : ''}>Expires: {new Date(code.expires_at).toLocaleDateString()}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 sm:flex-shrink-0">
                    <button onClick={() => toggleActive(code)} className={`p-2 rounded transition-colors ${code.active ? 'text-emerald-400 hover:bg-emerald-900/20' : 'text-[#5A4A3A] hover:bg-[#3E2723]/30'}`}>
                      {code.active ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                    </button>
                    <button onClick={() => openEditForm(code)} className="p-2 rounded text-[#8B7355] hover:text-[#C9A961] hover:bg-[#3E2723]/30 transition-colors"><Pencil size={16} /></button>
                    {deleteConfirm === code.id ? (
                      <div className="flex items-center gap-1">
                        <button onClick={() => deleteCode(code.id)} className="p-2 rounded text-red-400 hover:bg-red-900/20 transition-colors"><Check size={16} /></button>
                        <button onClick={() => setDeleteConfirm(null)} className="p-2 rounded text-[#8B7355] hover:bg-[#3E2723]/30 transition-colors"><X size={16} /></button>
                      </div>
                    ) : (
                      <button onClick={() => setDeleteConfirm(code.id)} className="p-2 rounded text-[#5A4A3A] hover:text-red-400 hover:bg-red-900/20 transition-colors"><Trash2 size={16} /></button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}
