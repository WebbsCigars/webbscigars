import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import {
  DollarSign, CreditCard, AlertTriangle, CheckCircle2, Clock,
  Search, ChevronDown, ChevronUp, Send, RefreshCw, Building2,
  ArrowUpRight, ArrowDownRight, Loader2, X, Plus, Minus, Mail,
  Calendar, TrendingUp, Filter, Eye
} from 'lucide-react';

interface WholesaleAccount {
  id: string;
  business_name: string;
  contact_name: string;
  email: string;
  pricing_tier: string;
  discount_percent: number;
  credit_limit: number;
  credit_balance: number;
  payment_terms_days: number;
  is_active: boolean;
}

interface CreditTransaction {
  id: string;
  account_id: string;
  order_id: string | null;
  type: string;
  amount: number;
  balance_after: number;
  description: string;
  due_date: string | null;
  paid_at: string | null;
  is_overdue: boolean;
  reference: string | null;
  created_at: string;
}

interface OverdueOrder {
  id: string;
  order_number: string;
  total: number;
  payment_status: string;
  payment_due_date: string;
  payment_terms: string;
  account_id: string;
  created_at: string;
}

export default function WholesaleCreditPanel() {
  const [accounts, setAccounts] = useState<WholesaleAccount[]>([]);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [overdueOrders, setOverdueOrders] = useState<OverdueOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedAccount, setSelectedAccount] = useState<WholesaleAccount | null>(null);
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'overdue' | 'low-credit'>('all');
  const [actionLoading, setActionLoading] = useState(false);

  // Adjust credit form
  const [adjustType, setAdjustType] = useState<'increase' | 'decrease'>('increase');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [newCreditLimit, setNewCreditLimit] = useState('');
  const [newPaymentTerms, setNewPaymentTerms] = useState('');

  // Payment form
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentOrderId, setPaymentOrderId] = useState('');

  // Account transactions
  const [accountTxns, setAccountTxns] = useState<CreditTransaction[]>([]);
  const [accountOrders, setAccountOrders] = useState<OverdueOrder[]>([]);

  const fetchData = async () => {
    setLoading(true);
    const [acctRes, txRes, ordRes] = await Promise.all([
      supabase.from('wholesale_accounts').select('id, business_name, contact_name, email, pricing_tier, discount_percent, credit_limit, credit_balance, payment_terms_days, is_active').eq('is_active', true).order('business_name'),
      supabase.from('wholesale_credit_transactions').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('wholesale_orders').select('id, order_number, total, payment_status, payment_due_date, payment_terms, account_id, created_at').in('payment_status', ['overdue', 'invoiced']).order('payment_due_date', { ascending: true }),
    ]);
    setAccounts(acctRes.data || []);
    setTransactions(txRes.data || []);
    setOverdueOrders(ordRes.data || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const formatCents = (cents: number) => '$' + (Math.abs(cents) / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const totalOutstanding = accounts.reduce((sum, a) => sum + ((a.credit_limit || 0) - (a.credit_balance || 0)), 0);
  const totalCreditExtended = accounts.reduce((sum, a) => sum + (a.credit_limit || 0), 0);
  const overdueCount = overdueOrders.filter(o => o.payment_status === 'overdue').length;
  const overdueAmount = overdueOrders.filter(o => o.payment_status === 'overdue').reduce((sum, o) => sum + (o.total || 0), 0);

  const filteredAccounts = accounts.filter(a => {
    const q = search.toLowerCase();
    const matchesSearch = !search || a.business_name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q) || a.contact_name.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (filterStatus === 'overdue') {
      return overdueOrders.some(o => o.account_id === a.id && o.payment_status === 'overdue');
    }
    if (filterStatus === 'low-credit') {
      const utilization = a.credit_limit > 0 ? ((a.credit_limit - a.credit_balance) / a.credit_limit) * 100 : 0;
      return utilization > 70;
    }
    return true;
  });

  const getAccountOverdueCount = (accountId: string) => overdueOrders.filter(o => o.account_id === accountId && o.payment_status === 'overdue').length;
  const getAccountOutstanding = (accountId: string) => overdueOrders.filter(o => o.account_id === accountId).reduce((sum, o) => sum + (o.total || 0), 0);

  const openAccountHistory = async (account: WholesaleAccount) => {
    setSelectedAccount(account);
    setShowHistoryModal(true);
    const [txRes, ordRes] = await Promise.all([
      supabase.from('wholesale_credit_transactions').select('*').eq('account_id', account.id).order('created_at', { ascending: false }).limit(50),
      supabase.from('wholesale_orders').select('id, order_number, total, payment_status, payment_due_date, payment_terms, account_id, created_at').eq('account_id', account.id).in('payment_status', ['invoiced', 'overdue', 'partial', 'paid']).order('created_at', { ascending: false }).limit(20),
    ]);
    setAccountTxns(txRes.data || []);
    setAccountOrders(ordRes.data || []);
  };

  const openAdjustCredit = (account: WholesaleAccount) => {
    setSelectedAccount(account);
    setAdjustType('increase');
    setAdjustAmount('');
    setAdjustReason('');
    setNewCreditLimit(((account.credit_limit || 0) / 100).toFixed(2));
    setNewPaymentTerms((account.payment_terms_days || 30).toString());
    setShowAdjustModal(true);
  };

  const openRecordPayment = (account: WholesaleAccount) => {
    setSelectedAccount(account);
    setPaymentAmount('');
    setPaymentReference('');
    setPaymentOrderId('');
    setShowPaymentModal(true);
  };

  const handleAdjustCredit = async () => {
    if (!selectedAccount) return;
    setActionLoading(true);
    try {
      const newLimitCents = Math.round(parseFloat(newCreditLimit) * 100);
      const newTerms = parseInt(newPaymentTerms) || 30;
      const oldLimit = selectedAccount.credit_limit || 0;
      const limitDiff = newLimitCents - oldLimit;
      const newBalance = Math.max(0, (selectedAccount.credit_balance || 0) + limitDiff);

      await supabase.from('wholesale_accounts').update({
        credit_limit: newLimitCents,
        credit_balance: newBalance,
        payment_terms_days: newTerms,
        updated_at: new Date().toISOString(),
      }).eq('id', selectedAccount.id);

      if (limitDiff !== 0) {
        await supabase.from('wholesale_credit_transactions').insert({
          account_id: selectedAccount.id,
          type: 'adjustment',
          amount: Math.abs(limitDiff),
          balance_after: newBalance,
          description: `Credit limit ${limitDiff > 0 ? 'increased' : 'decreased'} from ${formatCents(oldLimit)} to ${formatCents(newLimitCents)}${adjustReason ? ` — ${adjustReason}` : ''}`,
          created_by: 'admin',
        });
      }

      toast.success(`Credit updated for ${selectedAccount.business_name}`);
      setShowAdjustModal(false);
      fetchData();
    } catch (err) {
      toast.error('Failed to adjust credit');
    }
    setActionLoading(false);
  };

  const handleRecordPayment = async () => {
    if (!selectedAccount || !paymentAmount) return;
    setActionLoading(true);
    try {
      const amountCents = Math.round(parseFloat(paymentAmount) * 100);
      const newBalance = Math.min((selectedAccount.credit_balance || 0) + amountCents, selectedAccount.credit_limit || 0);

      await supabase.from('wholesale_accounts').update({
        credit_balance: newBalance,
        updated_at: new Date().toISOString(),
      }).eq('id', selectedAccount.id);

      await supabase.from('wholesale_credit_transactions').insert({
        account_id: selectedAccount.id,
        order_id: paymentOrderId || null,
        type: 'payment',
        amount: amountCents,
        balance_after: newBalance,
        description: `Payment received${paymentReference ? ` (Ref: ${paymentReference})` : ''}`,
        paid_at: new Date().toISOString(),
        reference: paymentReference || null,
        created_by: 'admin',
      });

      // Mark matching order as paid if specified
      if (paymentOrderId) {
        const { data: order } = await supabase.from('wholesale_orders').select('total').eq('id', paymentOrderId).single();
        if (order && amountCents >= order.total) {
          await supabase.from('wholesale_orders').update({ payment_status: 'paid', paid_at: new Date().toISOString() }).eq('id', paymentOrderId);
        } else if (order) {
          await supabase.from('wholesale_orders').update({ payment_status: 'partial' }).eq('id', paymentOrderId);
        }
      }

      // Send payment received email
      await supabase.functions.invoke('send-wholesale-notification', {
        body: {
          type: 'payment-received',
          email: selectedAccount.email,
          contactName: selectedAccount.contact_name,
          businessName: selectedAccount.business_name,
          orderNumber: paymentOrderId ? (overdueOrders.find(o => o.id === paymentOrderId)?.order_number || paymentOrderId.slice(0, 8)) : 'N/A',
          amountPaid: amountCents,
          creditBalance: newBalance,
          creditLimit: selectedAccount.credit_limit,
        }
      });

      toast.success(`Payment of ${formatCents(amountCents)} recorded for ${selectedAccount.business_name}`);
      setShowPaymentModal(false);
      fetchData();
    } catch (err) {
      toast.error('Failed to record payment');
    }
    setActionLoading(false);
  };

  const handleSendReminder = async (order: OverdueOrder) => {
    const account = accounts.find(a => a.id === order.account_id);
    if (!account) return;

    const dueDate = new Date(order.payment_due_date);
    const now = new Date();
    const daysDiff = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    const isOverdue = daysDiff < 0;

    toast.promise(
      supabase.functions.invoke('send-wholesale-notification', {
        body: {
          type: 'payment-reminder',
          email: account.email,
          contactName: account.contact_name,
          businessName: account.business_name,
          orderNumber: order.order_number || order.id.slice(0, 8),
          total: order.total,
          dueDate: order.payment_due_date,
          daysUntilDue: Math.max(0, daysDiff),
          isOverdue,
          daysPastDue: isOverdue ? Math.abs(daysDiff) : 0,
          outstandingBalance: getAccountOutstanding(account.id),
          creditLimit: account.credit_limit,
          paymentTerms: order.payment_terms || `Net ${account.payment_terms_days || 30}`,
        }
      }),
      {
        loading: 'Sending reminder...',
        success: 'Payment reminder sent',
        error: 'Failed to send reminder',
      }
    );
  };

  const handleFlagOverdue = async () => {
    setActionLoading(true);
    const now = new Date();
    let flagged = 0;

    for (const order of overdueOrders) {
      if (order.payment_status === 'invoiced' && order.payment_due_date) {
        const dueDate = new Date(order.payment_due_date);
        if (dueDate < now) {
          await supabase.from('wholesale_orders').update({ payment_status: 'overdue' }).eq('id', order.id);
          // Also update related credit transactions
          await supabase.from('wholesale_credit_transactions').update({ is_overdue: true }).eq('order_id', order.id).eq('type', 'debit');
          flagged++;
        }
      }
    }

    if (flagged > 0) {
      toast.success(`Flagged ${flagged} overdue order${flagged !== 1 ? 's' : ''}`);
      fetchData();
    } else {
      toast.info('No new overdue orders found');
    }
    setActionLoading(false);
  };

  const tierBadge = (tier: string) => {
    switch (tier) {
      case 'elite': return 'bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A]';
      case 'premium': return 'bg-[#C9A961]/20 text-[#C9A961]';
      default: return 'bg-[#3E2723] text-[#D4C5A9]';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={28} className="text-[#C9A961] animate-spin" />
      </div>
    );
  }

  return (
    <div>
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-lg bg-[#C9A961]/10 flex items-center justify-center">
              <CreditCard size={18} className="text-[#C9A961]" />
            </div>
          </div>
          <p className="text-[#C9A961] font-serif text-2xl font-bold">{formatCents(totalCreditExtended)}</p>
          <p className="text-[#5A4A3A] font-serif text-xs tracking-[0.1em] uppercase mt-1">Total Credit Extended</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <DollarSign size={18} className="text-amber-400" />
            </div>
          </div>
          <p className="text-amber-400 font-serif text-2xl font-bold">{formatCents(totalOutstanding)}</p>
          <p className="text-[#5A4A3A] font-serif text-xs tracking-[0.1em] uppercase mt-1">Total Outstanding</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-lg bg-red-500/10 flex items-center justify-center">
              <AlertTriangle size={18} className="text-red-400" />
            </div>
          </div>
          <p className="text-red-400 font-serif text-2xl font-bold">{formatCents(overdueAmount)}</p>
          <p className="text-[#5A4A3A] font-serif text-xs tracking-[0.1em] uppercase mt-1">{overdueCount} Overdue Invoice{overdueCount !== 1 ? 's' : ''}</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <TrendingUp size={18} className="text-emerald-400" />
            </div>
          </div>
          <p className="text-emerald-400 font-serif text-2xl font-bold">{accounts.length}</p>
          <p className="text-[#5A4A3A] font-serif text-xs tracking-[0.1em] uppercase mt-1">Credit Accounts</p>
        </div>
      </div>

      {/* Actions Bar */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search accounts..."
            className="w-full bg-[#1A1A1A] border border-[#3E2723]/50 text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm pl-10 pr-4 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          {(['all', 'overdue', 'low-credit'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilterStatus(f)}
              className={`px-3 py-2 rounded-lg font-serif text-xs tracking-wider transition-all ${
                filterStatus === f
                  ? 'bg-[#C9A961]/10 text-[#C9A961] border border-[#C9A961]/30'
                  : 'text-[#5A4A3A] hover:text-[#8B7355] border border-transparent'
              }`}
            >
              {f === 'all' ? 'All' : f === 'overdue' ? 'Overdue' : 'Low Credit'}
            </button>
          ))}
        </div>
        <button
          onClick={handleFlagOverdue}
          disabled={actionLoading}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/5 font-serif text-xs tracking-wider transition-all disabled:opacity-50"
        >
          <AlertTriangle size={14} />
          Flag Overdue
        </button>
        <button
          onClick={() => fetchData()}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-[#3E2723] text-[#8B7355] hover:text-[#C9A961] font-serif text-xs tracking-wider transition-all"
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {/* Accounts Table */}
      <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#3E2723]/50">
                <th className="text-left px-5 py-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Partner</th>
                <th className="text-left px-5 py-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Tier</th>
                <th className="text-right px-5 py-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Credit Limit</th>
                <th className="text-right px-5 py-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Available</th>
                <th className="text-center px-5 py-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Utilization</th>
                <th className="text-center px-5 py-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Terms</th>
                <th className="text-center px-5 py-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Status</th>
                <th className="text-right px-5 py-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAccounts.map(acct => {
                const utilization = acct.credit_limit > 0 ? Math.round(((acct.credit_limit - acct.credit_balance) / acct.credit_limit) * 100) : 0;
                const overdueCount = getAccountOverdueCount(acct.id);
                return (
                  <tr key={acct.id} className="border-b border-[#3E2723]/20 hover:bg-[#0D0D0D]/30 transition-colors">
                    <td className="px-5 py-4">
                      <p className="text-[#D4C5A9] font-serif text-sm font-semibold">{acct.business_name}</p>
                      <p className="text-[#5A4A3A] font-serif text-[10px]">{acct.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded font-serif text-[10px] tracking-[0.15em] uppercase font-bold ${tierBadge(acct.pricing_tier)}`}>
                        {acct.pricing_tier}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <span className="text-[#D4C5A9] font-serif text-sm">{formatCents(acct.credit_limit)}</span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <span className={`font-serif text-sm font-bold ${acct.credit_balance <= 0 ? 'text-red-400' : 'text-[#C9A961]'}`}>
                        {formatCents(acct.credit_balance)}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-16 h-2 bg-[#0D0D0D] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${utilization > 80 ? 'bg-red-500' : utilization > 50 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                            style={{ width: `${Math.min(utilization, 100)}%` }}
                          />
                        </div>
                        <span className={`font-serif text-[10px] font-bold ${utilization > 80 ? 'text-red-400' : utilization > 50 ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {utilization}%
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <span className="text-[#D4C5A9] font-serif text-sm">Net {acct.payment_terms_days || 30}</span>
                    </td>
                    <td className="px-5 py-4 text-center">
                      {overdueCount > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-500/10 text-red-400 border border-red-500/20 font-serif text-[10px] tracking-[0.1em] uppercase">
                          <AlertTriangle size={10} /> {overdueCount} overdue
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-serif text-[10px] tracking-[0.1em] uppercase">
                          <CheckCircle2 size={10} /> Current
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openAccountHistory(acct)} className="p-1.5 rounded-lg text-[#5A4A3A] hover:text-[#C9A961] hover:bg-[#C9A961]/5 transition-all" title="View History">
                          <Eye size={14} />
                        </button>
                        <button onClick={() => openRecordPayment(acct)} className="p-1.5 rounded-lg text-[#5A4A3A] hover:text-emerald-400 hover:bg-emerald-500/5 transition-all" title="Record Payment">
                          <DollarSign size={14} />
                        </button>
                        <button onClick={() => openAdjustCredit(acct)} className="p-1.5 rounded-lg text-[#5A4A3A] hover:text-blue-400 hover:bg-blue-500/5 transition-all" title="Adjust Credit">
                          <CreditCard size={14} />
                        </button>
                        {overdueCount > 0 && (
                          <button
                            onClick={() => {
                              const overdueOrder = overdueOrders.find(o => o.account_id === acct.id && o.payment_status === 'overdue');
                              if (overdueOrder) handleSendReminder(overdueOrder);
                            }}
                            className="p-1.5 rounded-lg text-[#5A4A3A] hover:text-amber-400 hover:bg-amber-500/5 transition-all"
                            title="Send Reminder"
                          >
                            <Mail size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredAccounts.length === 0 && (
          <div className="text-center py-12">
            <Building2 size={32} className="text-[#3E2723] mx-auto mb-3" />
            <p className="text-[#5A4A3A] font-serif text-sm">No accounts match your filters</p>
          </div>
        )}
      </div>

      {/* Adjust Credit Modal */}
      {showAdjustModal && selectedAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setShowAdjustModal(false)} />
          <div className="relative bg-[#1A1A1A] border border-[#3E2723] rounded-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-serif text-white text-lg">Adjust Credit</h3>
              <button onClick={() => setShowAdjustModal(false)} className="text-[#5A4A3A] hover:text-white"><X size={18} /></button>
            </div>
            <p className="text-[#8B7355] font-serif text-sm mb-4">{selectedAccount.business_name}</p>

            <div className="space-y-4">
              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">New Credit Limit ($)</label>
                <input
                  type="number"
                  value={newCreditLimit}
                  onChange={e => setNewCreditLimit(e.target.value)}
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60"
                  step="0.01"
                />
                <p className="text-[#5A4A3A] font-serif text-[10px] mt-1">Current: {formatCents(selectedAccount.credit_limit)}</p>
              </div>

              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">Payment Terms (days)</label>
                <select
                  value={newPaymentTerms}
                  onChange={e => setNewPaymentTerms(e.target.value)}
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60"
                >
                  <option value="15">Net 15</option>
                  <option value="30">Net 30</option>
                  <option value="45">Net 45</option>
                  <option value="60">Net 60</option>
                  <option value="90">Net 90</option>
                </select>
              </div>

              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">Reason (Optional)</label>
                <input
                  value={adjustReason}
                  onChange={e => setAdjustReason(e.target.value)}
                  placeholder="e.g., Tier upgrade, good payment history..."
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowAdjustModal(false)} className="flex-1 py-3 border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-[0.2em] uppercase rounded-lg hover:text-[#D4C5A9] transition-all">
                Cancel
              </button>
              <button
                onClick={handleAdjustCredit}
                disabled={actionLoading}
                className="flex-1 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {actionLoading ? <Loader2 size={14} className="animate-spin" /> : null}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {showPaymentModal && selectedAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setShowPaymentModal(false)} />
          <div className="relative bg-[#1A1A1A] border border-[#3E2723] rounded-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-serif text-white text-lg">Record Payment</h3>
              <button onClick={() => setShowPaymentModal(false)} className="text-[#5A4A3A] hover:text-white"><X size={18} /></button>
            </div>
            <p className="text-[#8B7355] font-serif text-sm mb-1">{selectedAccount.business_name}</p>
            <p className="text-[#5A4A3A] font-serif text-xs mb-4">Outstanding: {formatCents((selectedAccount.credit_limit || 0) - (selectedAccount.credit_balance || 0))}</p>

            <div className="space-y-4">
              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">Payment Amount ($)</label>
                <input
                  type="number"
                  value={paymentAmount}
                  onChange={e => setPaymentAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60"
                  step="0.01"
                />
              </div>

              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">Apply to Order (Optional)</label>
                <select
                  value={paymentOrderId}
                  onChange={e => setPaymentOrderId(e.target.value)}
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60"
                >
                  <option value="">General payment</option>
                  {overdueOrders.filter(o => o.account_id === selectedAccount.id).map(o => (
                    <option key={o.id} value={o.id}>
                      #{o.order_number || o.id.slice(0, 8)} — {formatCents(o.total)} ({o.payment_status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">Reference # (Optional)</label>
                <input
                  value={paymentReference}
                  onChange={e => setPaymentReference(e.target.value)}
                  placeholder="Check #, wire ref, etc."
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowPaymentModal(false)} className="flex-1 py-3 border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-[0.2em] uppercase rounded-lg hover:text-[#D4C5A9] transition-all">
                Cancel
              </button>
              <button
                onClick={handleRecordPayment}
                disabled={actionLoading || !paymentAmount}
                className="flex-1 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-emerald-500 hover:to-emerald-600 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {actionLoading ? <Loader2 size={14} className="animate-spin" /> : <DollarSign size={14} />}
                Record Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Account History Modal */}
      {showHistoryModal && selectedAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setShowHistoryModal(false)} />
          <div className="relative bg-[#1A1A1A] border border-[#3E2723] rounded-2xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-serif text-white text-lg">{selectedAccount.business_name}</h3>
                <p className="text-[#5A4A3A] font-serif text-xs">Credit & Payment History</p>
              </div>
              <button onClick={() => setShowHistoryModal(false)} className="text-[#5A4A3A] hover:text-white"><X size={18} /></button>
            </div>

            {/* Quick stats */}
            <div className="grid grid-cols-3 gap-3 mb-6">
              <div className="bg-[#0D0D0D] rounded-lg p-3 text-center">
                <p className="text-[#C9A961] font-serif text-lg font-bold">{formatCents(selectedAccount.credit_balance)}</p>
                <p className="text-[#5A4A3A] font-serif text-[10px] uppercase">Available</p>
              </div>
              <div className="bg-[#0D0D0D] rounded-lg p-3 text-center">
                <p className="text-[#D4C5A9] font-serif text-lg font-bold">{formatCents(selectedAccount.credit_limit)}</p>
                <p className="text-[#5A4A3A] font-serif text-[10px] uppercase">Limit</p>
              </div>
              <div className="bg-[#0D0D0D] rounded-lg p-3 text-center">
                <p className="text-[#D4C5A9] font-serif text-lg font-bold">Net {selectedAccount.payment_terms_days || 30}</p>
                <p className="text-[#5A4A3A] font-serif text-[10px] uppercase">Terms</p>
              </div>
            </div>

            {/* Transactions */}
            <h4 className="text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-3">Recent Transactions</h4>
            {accountTxns.length === 0 ? (
              <p className="text-[#5A4A3A] font-serif text-sm text-center py-6">No transactions yet</p>
            ) : (
              <div className="space-y-2 mb-6">
                {accountTxns.map(tx => (
                  <div key={tx.id} className="flex items-center justify-between bg-[#0D0D0D] rounded-lg p-3">
                    <div className="flex items-center gap-2">
                      {tx.type === 'debit' ? <ArrowDownRight size={12} className="text-red-400" /> :
                       tx.type === 'payment' ? <ArrowUpRight size={12} className="text-emerald-400" /> :
                       <TrendingUp size={12} className="text-blue-400" />}
                      <div>
                        <p className="text-[#D4C5A9] font-serif text-xs">{tx.description}</p>
                        <p className="text-[#5A4A3A] font-serif text-[10px]">
                          {new Date(tx.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-serif text-xs font-bold ${tx.type === 'debit' ? 'text-red-400' : tx.type === 'payment' ? 'text-emerald-400' : 'text-blue-400'}`}>
                        {tx.type === 'debit' ? '-' : '+'}{formatCents(tx.amount)}
                      </p>
                      <p className="text-[#5A4A3A] font-serif text-[10px]">Bal: {formatCents(tx.balance_after)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-4 border-t border-[#3E2723]/50">
              <button
                onClick={() => { setShowHistoryModal(false); openRecordPayment(selectedAccount); }}
                className="flex-1 py-2.5 bg-emerald-600/10 border border-emerald-500/30 text-emerald-400 font-serif text-xs tracking-[0.15em] uppercase rounded-lg hover:bg-emerald-600/15 transition-all flex items-center justify-center gap-2"
              >
                <DollarSign size={14} /> Record Payment
              </button>
              <button
                onClick={() => { setShowHistoryModal(false); openAdjustCredit(selectedAccount); }}
                className="flex-1 py-2.5 bg-[#C9A961]/10 border border-[#C9A961]/30 text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase rounded-lg hover:bg-[#C9A961]/15 transition-all flex items-center justify-center gap-2"
              >
                <CreditCard size={14} /> Adjust Credit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
