import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Search, Building2, Mail, Phone, Shield, ShieldOff, Edit3,
  Save, X, Loader2, ChevronDown, ChevronUp, Crown, Calendar,
  DollarSign, MapPin, Filter, UserCheck, UserX
} from 'lucide-react';
import { toast } from 'sonner';

interface WholesaleAccount {
  id: string;
  email: string;
  business_name: string;
  contact_name: string;
  phone: string;
  business_type: string;
  pricing_tier: string;
  discount_percent: number;
  credit_limit: number;
  is_active: boolean;
  tax_id: string;
  address: any;
  notes: string;
  approved_at: string;
  last_login_at: string;
  created_at: string;
}

const tierColors: Record<string, string> = {
  standard: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  premium: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  elite: 'bg-[#C9A961]/10 text-[#C9A961] border-[#C9A961]/20',
};

const businessTypeLabels: Record<string, string> = {
  retailer: 'Retail Store',
  distributor: 'Distributor',
  lounge: 'Cigar Lounge / Bar',
  restaurant: 'Restaurant / Hospitality',
  online: 'Online Retailer',
  other: 'Other',
};

export default function WholesaleAccountsPanel() {
  const [accounts, setAccounts] = useState<WholesaleAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editing, setEditing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<WholesaleAccount>>({});
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [orderCounts, setOrderCounts] = useState<Record<string, { count: number; total: number }>>({});

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    setLoading(true);
    const [{ data: accountsData }, { data: ordersData }] = await Promise.all([
      supabase.from('wholesale_accounts').select('*').order('created_at', { ascending: false }),
      supabase.from('wholesale_orders').select('account_id, total, status'),
    ]);

    if (accountsData) setAccounts(accountsData);

    // Calculate order stats per account
    const counts: Record<string, { count: number; total: number }> = {};
    (ordersData || []).forEach((o: any) => {
      if (o.status === 'cancelled') return;
      if (!counts[o.account_id]) counts[o.account_id] = { count: 0, total: 0 };
      counts[o.account_id].count += 1;
      counts[o.account_id].total += o.total || 0;
    });
    setOrderCounts(counts);
    setLoading(false);
  };

  const startEdit = (account: WholesaleAccount) => {
    setEditing(account.id);
    setEditForm({
      pricing_tier: account.pricing_tier,
      discount_percent: account.discount_percent,
      credit_limit: account.credit_limit,
      notes: account.notes || '',
    });
  };

  const cancelEdit = () => {
    setEditing(null);
    setEditForm({});
  };

  const saveEdit = async (accountId: string) => {
    setSaving(true);
    const { error } = await supabase
      .from('wholesale_accounts')
      .update({
        pricing_tier: editForm.pricing_tier,
        discount_percent: editForm.discount_percent,
        credit_limit: editForm.credit_limit || null,
        notes: editForm.notes?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', accountId);

    if (error) {
      toast.error('Failed to update account');
    } else {
      toast.success('Account updated successfully');
      setEditing(null);
      fetchAccounts();
    }
    setSaving(false);
  };

  const toggleActive = async (account: WholesaleAccount) => {
    const newStatus = !account.is_active;
    const { error } = await supabase
      .from('wholesale_accounts')
      .update({ is_active: newStatus, updated_at: new Date().toISOString() })
      .eq('id', account.id);

    if (error) {
      toast.error('Failed to update account status');
    } else {
      toast.success(`Account ${newStatus ? 'activated' : 'deactivated'}`);
      fetchAccounts();
    }
  };

  const filtered = accounts.filter(a => {
    if (statusFilter === 'active' && !a.is_active) return false;
    if (statusFilter === 'inactive' && a.is_active) return false;
    if (search) {
      const q = search.toLowerCase();
      return a.business_name.toLowerCase().includes(q) ||
        a.contact_name.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q);
    }
    return true;
  });

  const formatCents = (cents: number) => '$' + (cents / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={28} className="text-[#C9A961] animate-spin" />
      </div>
    );
  }

  return (
    <div>
      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search accounts..."
            className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm pl-10 pr-4 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-[#5A4A3A]" />
          {['all', 'active', 'inactive'].map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-2 rounded-lg font-serif text-xs tracking-wider transition-all ${
                statusFilter === s
                  ? 'bg-[#C9A961]/10 text-[#C9A961] border border-[#C9A961]/30'
                  : 'text-[#5A4A3A] hover:text-[#8B7355] border border-transparent'
              }`}
            >
              {s === 'all' ? `All (${accounts.length})` : s === 'active' ? `Active (${accounts.filter(a => a.is_active).length})` : `Inactive (${accounts.filter(a => !a.is_active).length})`}
            </button>
          ))}
        </div>
      </div>

      {/* Accounts list */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl">
          <Building2 size={36} className="text-[#3E2723] mx-auto mb-3" />
          <p className="text-[#5A4A3A] font-serif text-sm">No accounts found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(account => {
            const isExpanded = expanded === account.id;
            const isEditing = editing === account.id;
            const stats = orderCounts[account.id] || { count: 0, total: 0 };

            return (
              <div key={account.id} className={`bg-[#1A1A1A] border rounded-xl overflow-hidden transition-all ${
                !account.is_active ? 'border-red-500/20 opacity-75' : isExpanded ? 'border-[#C9A961]/30' : 'border-[#3E2723]/50'
              }`}>
                {/* Header */}
                <button
                  onClick={() => setExpanded(isExpanded ? null : account.id)}
                  className="w-full p-4 flex items-center justify-between text-left hover:bg-[#1A1A1A]/80 transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      account.is_active ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-red-500/10 border border-red-500/20'
                    }`}>
                      {account.is_active ? <UserCheck size={18} className="text-emerald-400" /> : <UserX size={18} className="text-red-400" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[#D4C5A9] font-serif text-sm font-semibold truncate">{account.business_name}</p>
                      <p className="text-[#5A4A3A] font-serif text-xs truncate">{account.contact_name} &middot; {account.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                    <span className={`hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-md border font-serif text-[10px] tracking-[0.1em] uppercase ${tierColors[account.pricing_tier] || tierColors.standard}`}>
                      <Crown size={10} /> {account.pricing_tier}
                    </span>
                    <span className="text-[#C9A961] font-serif text-xs font-bold hidden sm:inline">{account.discount_percent}% off</span>
                    <span className="text-[#5A4A3A] font-serif text-xs hidden lg:inline">{stats.count} orders</span>
                    {isExpanded ? <ChevronUp size={16} className="text-[#5A4A3A]" /> : <ChevronDown size={16} className="text-[#5A4A3A]" />}
                  </div>
                </button>

                {/* Expanded */}
                {isExpanded && (
                  <div className="border-t border-[#3E2723]/30 p-5">
                    {/* Stats row */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                      <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-3 text-center">
                        <p className="text-[#C9A961] font-serif text-lg font-bold">{stats.count}</p>
                        <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.1em] uppercase">Orders</p>
                      </div>
                      <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-3 text-center">
                        <p className="text-[#C9A961] font-serif text-lg font-bold">{formatCents(stats.total)}</p>
                        <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.1em] uppercase">Total Spent</p>
                      </div>
                      <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-3 text-center">
                        <p className="text-[#D4C5A9] font-serif text-lg font-bold">{account.discount_percent}%</p>
                        <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.1em] uppercase">Discount</p>
                      </div>
                      <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-3 text-center">
                        <p className="text-[#D4C5A9] font-serif text-sm">
                          {account.last_login_at
                            ? new Date(account.last_login_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                            : 'Never'}
                        </p>
                        <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.1em] uppercase">Last Login</p>
                      </div>
                    </div>

                    {/* Account details */}
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                      <div className="flex items-start gap-2">
                        <Mail size={14} className="text-[#5A4A3A] mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Email</p>
                          <p className="text-[#D4C5A9] font-serif text-sm">{account.email}</p>
                        </div>
                      </div>
                      {account.phone && (
                        <div className="flex items-start gap-2">
                          <Phone size={14} className="text-[#5A4A3A] mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Phone</p>
                            <p className="text-[#D4C5A9] font-serif text-sm">{account.phone}</p>
                          </div>
                        </div>
                      )}
                      <div className="flex items-start gap-2">
                        <Building2 size={14} className="text-[#5A4A3A] mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Business Type</p>
                          <p className="text-[#D4C5A9] font-serif text-sm">{businessTypeLabels[account.business_type] || account.business_type}</p>
                        </div>
                      </div>
                      {account.address && (
                        <div className="flex items-start gap-2">
                          <MapPin size={14} className="text-[#5A4A3A] mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Address</p>
                            <p className="text-[#D4C5A9] font-serif text-sm">
                              {[account.address?.line1, account.address?.city, account.address?.state, account.address?.zip].filter(Boolean).join(', ')}
                            </p>
                          </div>
                        </div>
                      )}
                      <div className="flex items-start gap-2">
                        <Calendar size={14} className="text-[#5A4A3A] mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Approved</p>
                          <p className="text-[#D4C5A9] font-serif text-sm">
                            {account.approved_at ? new Date(account.approved_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'N/A'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Edit form */}
                    {isEditing ? (
                      <div className="bg-[#0D0D0D] border border-[#C9A961]/20 rounded-xl p-5 mb-4">
                        <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-4">Edit Account Settings</h4>
                        <div className="grid md:grid-cols-3 gap-4 mb-4">
                          <div>
                            <label className="block text-[#8B7355] font-serif text-[10px] tracking-[0.15em] uppercase mb-1.5">Pricing Tier</label>
                            <select
                              value={editForm.pricing_tier}
                              onChange={e => {
                                const tier = e.target.value;
                                const discount = tier === 'elite' ? 50 : tier === 'premium' ? 40 : 30;
                                setEditForm(p => ({ ...p, pricing_tier: tier, discount_percent: discount }));
                              }}
                              className="w-full bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
                            >
                              <option value="standard">Standard</option>
                              <option value="premium">Premium</option>
                              <option value="elite">Elite</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[#8B7355] font-serif text-[10px] tracking-[0.15em] uppercase mb-1.5">Discount %</label>
                            <input
                              type="number"
                              value={editForm.discount_percent}
                              onChange={e => setEditForm(p => ({ ...p, discount_percent: parseInt(e.target.value) || 0 }))}
                              min={0}
                              max={80}
                              className="w-full bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
                            />
                          </div>
                          <div>
                            <label className="block text-[#8B7355] font-serif text-[10px] tracking-[0.15em] uppercase mb-1.5">Credit Limit (cents)</label>
                            <input
                              type="number"
                              value={editForm.credit_limit || ''}
                              onChange={e => setEditForm(p => ({ ...p, credit_limit: parseInt(e.target.value) || 0 }))}
                              placeholder="No limit"
                              className="w-full bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
                            />
                          </div>
                        </div>
                        <div className="mb-4">
                          <label className="block text-[#8B7355] font-serif text-[10px] tracking-[0.15em] uppercase mb-1.5">Admin Notes</label>
                          <textarea
                            value={editForm.notes || ''}
                            onChange={e => setEditForm(p => ({ ...p, notes: e.target.value }))}
                            placeholder="Internal notes about this account..."
                            rows={2}
                            className="w-full bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all resize-none"
                          />
                        </div>
                        <div className="flex gap-3">
                          <button
                            onClick={cancelEdit}
                            className="flex items-center gap-1.5 px-4 py-2 border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-[0.1em] uppercase rounded-lg hover:text-[#D4C5A9] transition-all"
                          >
                            <X size={12} /> Cancel
                          </button>
                          <button
                            onClick={() => saveEdit(account.id)}
                            disabled={saving}
                            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.1em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50"
                          >
                            {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                            {saving ? 'Saving...' : 'Save Changes'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      account.notes && (
                        <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-3 mb-4">
                          <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mb-1">Admin Notes</p>
                          <p className="text-[#8B7355] font-serif text-sm">{account.notes}</p>
                        </div>
                      )
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-3 pt-4 border-t border-[#3E2723]/30">
                      {!isEditing && (
                        <button
                          onClick={() => startEdit(account)}
                          className="flex items-center gap-2 px-4 py-2.5 bg-[#C9A961]/10 border border-[#C9A961]/30 text-[#C9A961] font-serif text-xs tracking-[0.1em] uppercase rounded-lg hover:bg-[#C9A961]/15 transition-all"
                        >
                          <Edit3 size={14} /> Edit Settings
                        </button>
                      )}
                      <button
                        onClick={() => toggleActive(account)}
                        className={`flex items-center gap-2 px-4 py-2.5 border font-serif text-xs tracking-[0.1em] uppercase rounded-lg transition-all ${
                          account.is_active
                            ? 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/15'
                            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/15'
                        }`}
                      >
                        {account.is_active ? <><ShieldOff size={14} /> Deactivate</> : <><Shield size={14} /> Activate</>}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
