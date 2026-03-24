import React, { useState, useEffect } from 'react';
import WholesalePortalLayout from '@/components/WholesalePortalLayout';
import { useWholesaleAuth } from '@/contexts/WholesaleAuthContext';
import { supabase } from '@/lib/supabase';
import { generateInvoiceHtml, generateStatementHtml, openPrintWindow } from '@/utils/wholesaleInvoicePdf';
import {
  CreditCard, DollarSign, Clock, AlertTriangle, CheckCircle2,
  ArrowUpRight, ArrowDownRight, TrendingUp, Calendar, Info,
  ChevronDown, ChevronUp, Receipt, Download, Loader2, FileText
} from 'lucide-react';

interface CreditTransaction {
  id: string;
  type: string;
  amount: number;
  balance_after: number;
  description: string;
  due_date: string | null;
  paid_at: string | null;
  is_overdue: boolean;
  reference: string | null;
  order_id: string | null;
  created_at: string;
}

interface InvoiceOrder {
  id: string;
  order_number: string;
  total: number;
  subtotal: number;
  discount: number;
  tax: number;
  shipping: number;
  payment_status: string;
  payment_due_date: string | null;
  payment_terms: string;
  po_number: string;
  notes: string;
  status: string;
  created_at: string;
}

export default function WholesaleCreditPage() {
  const { account, refreshAccount } = useWholesaleAuth();
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [invoices, setInvoices] = useState<InvoiceOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<'overview' | 'transactions' | 'invoices'>('overview');
  const [expandedTx, setExpandedTx] = useState<string | null>(null);
  const [downloadingInvoice, setDownloadingInvoice] = useState<string | null>(null);
  const [downloadingStatement, setDownloadingStatement] = useState(false);

  useEffect(() => {
    if (!account) return;
    const fetchData = async () => {
      setLoading(true);
      const [txRes, ordRes] = await Promise.all([
        supabase
          .from('wholesale_credit_transactions')
          .select('*')
          .eq('account_id', account.id)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('wholesale_orders')
          .select('id, order_number, total, subtotal, discount, tax, shipping, payment_status, payment_due_date, payment_terms, po_number, notes, status, created_at')
          .eq('account_id', account.id)
          .in('payment_status', ['invoiced', 'overdue', 'partial'])
          .order('payment_due_date', { ascending: true }),
      ]);
      setTransactions(txRes.data || []);
      setInvoices((ordRes.data || []) as InvoiceOrder[]);
      setLoading(false);
    };
    fetchData();
    refreshAccount();
  }, [account?.id]);

  const formatCents = (cents: number) => '$' + (Math.abs(cents) / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const creditLimit = account?.credit_limit || 0;
  const creditBalance = account?.credit_balance || 0;
  const usedCredit = creditLimit - creditBalance;
  const utilizationPercent = creditLimit > 0 ? Math.round((usedCredit / creditLimit) * 100) : 0;
  const paymentTerms = account?.payment_terms_days || 30;

  const overdueInvoices = invoices.filter(i => i.payment_status === 'overdue');
  const upcomingInvoices = invoices.filter(i => i.payment_status === 'invoiced');
  const totalOutstanding = invoices.reduce((sum, i) => sum + (i.total || 0), 0);

  const getNextDueDate = () => {
    const upcoming = invoices.filter(i => i.payment_due_date).sort((a, b) =>
      new Date(a.payment_due_date!).getTime() - new Date(b.payment_due_date!).getTime()
    );
    return upcoming[0]?.payment_due_date ? new Date(upcoming[0].payment_due_date) : null;
  };
  const nextDue = getNextDueDate();

  const getDaysUntilDue = (dueDate: string) => {
    const due = new Date(dueDate);
    const now = new Date();
    return Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  };

  const txTypeIcon = (type: string) => {
    switch (type) {
      case 'debit': return <ArrowDownRight size={14} className="text-red-400" />;
      case 'payment': return <ArrowUpRight size={14} className="text-emerald-400" />;
      case 'credit': return <ArrowUpRight size={14} className="text-[#C9A961]" />;
      case 'adjustment': return <TrendingUp size={14} className="text-blue-400" />;
      default: return <DollarSign size={14} className="text-[#8B7355]" />;
    }
  };

  const txTypeColor = (type: string) => {
    switch (type) {
      case 'debit': return 'text-red-400';
      case 'payment': return 'text-emerald-400';
      case 'credit': return 'text-[#C9A961]';
      case 'adjustment': return 'text-blue-400';
      default: return 'text-[#8B7355]';
    }
  };

  const paymentStatusBadge = (status: string) => {
    switch (status) {
      case 'overdue': return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'invoiced': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'partial': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'paid': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      default: return 'bg-[#3E2723]/50 text-[#8B7355] border-[#3E2723]';
    }
  };

  const handleDownloadInvoice = async (inv: InvoiceOrder) => {
    if (!account) return;
    setDownloadingInvoice(inv.id);
    try {
      // Fetch order items for this invoice
      const { data: items } = await supabase
        .from('wholesale_order_items')
        .select('*')
        .eq('order_id', inv.id)
        .order('created_at');

      const invoiceHtml = generateInvoiceHtml(
        {
          id: inv.id,
          order_number: inv.order_number,
          po_number: inv.po_number,
          subtotal: inv.subtotal || 0,
          discount: inv.discount || 0,
          tax: inv.tax || 0,
          shipping: inv.shipping || 0,
          total: inv.total || 0,
          status: inv.status,
          payment_terms: inv.payment_terms,
          payment_status: inv.payment_status,
          payment_due_date: inv.payment_due_date,
          notes: inv.notes,
          created_at: inv.created_at,
        },
        (items || []).map((item: any) => ({
          id: item.id,
          product_name: item.product_name,
          variant_title: item.variant_title,
          sku: item.sku,
          quantity: item.quantity,
          wholesale_price: item.wholesale_price || item.unit_price || 0,
          retail_price: item.retail_price || 0,
          total: item.total || 0,
        })),
        {
          business_name: account.business_name,
          contact_name: account.contact_name,
          email: account.email,
          phone: account.phone,
          address: account.address,
          pricing_tier: account.pricing_tier,
          discount_percent: account.discount_percent,
          payment_terms_days: account.payment_terms_days,
        }
      );
      openPrintWindow(invoiceHtml);
    } catch (err) {
      console.error('Error generating invoice:', err);
    } finally {
      setDownloadingInvoice(null);
    }
  };

  const handleDownloadStatement = async () => {
    if (!account) return;
    setDownloadingStatement(true);
    try {
      // Fetch all invoices (not just open ones) for the statement
      const { data: allInvoices } = await supabase
        .from('wholesale_orders')
        .select('id, order_number, total, payment_status, payment_due_date, payment_terms, created_at')
        .eq('account_id', account.id)
        .order('created_at', { ascending: false })
        .limit(100);

      // Fetch all transactions
      const { data: allTx } = await supabase
        .from('wholesale_credit_transactions')
        .select('*')
        .eq('account_id', account.id)
        .order('created_at', { ascending: false })
        .limit(200);

      const statementHtml = generateStatementHtml(
        allTx || [],
        (allInvoices || []).map((inv: any) => ({
          id: inv.id,
          order_number: inv.order_number,
          total: inv.total,
          payment_status: inv.payment_status,
          payment_due_date: inv.payment_due_date,
          payment_terms: inv.payment_terms,
          created_at: inv.created_at,
        })),
        {
          business_name: account.business_name,
          contact_name: account.contact_name,
          email: account.email,
          phone: account.phone,
          address: account.address,
          pricing_tier: account.pricing_tier,
          discount_percent: account.discount_percent,
          payment_terms_days: account.payment_terms_days,
        },
        creditLimit,
        creditBalance
      );
      openPrintWindow(statementHtml);
    } catch (err) {
      console.error('Error generating statement:', err);
    } finally {
      setDownloadingStatement(false);
    }
  };

  return (
    <WholesalePortalLayout>
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-2xl lg:text-3xl text-white tracking-wide mb-2">Credit & Billing</h1>
            <p className="font-serif text-[#8B7355] text-sm">
              Manage your credit balance, view invoices, and track payment history
            </p>
          </div>
          <button
            onClick={handleDownloadStatement}
            disabled={downloadingStatement}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#C9A961] hover:bg-[#A8893D] text-[#1A1A1A] font-serif text-sm font-bold tracking-[0.05em] rounded-lg transition-all disabled:opacity-50 self-start"
          >
            {downloadingStatement ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <FileText size={16} />
            )}
            Download Statement
          </button>
        </div>

        {/* Credit Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
          {/* Available Credit */}
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-[#C9A961]/20 transition-colors">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-lg bg-[#C9A961]/10 flex items-center justify-center">
                <CreditCard size={18} className="text-[#C9A961]" />
              </div>
            </div>
            <p className="font-serif text-2xl text-[#C9A961] font-bold">{formatCents(creditBalance)}</p>
            <p className="font-serif text-[#5A4A3A] text-xs tracking-[0.1em] uppercase mt-1">Available Credit</p>
            {/* Utilization bar */}
            <div className="mt-3">
              <div className="flex justify-between text-[10px] font-serif text-[#5A4A3A] mb-1">
                <span>{utilizationPercent}% used</span>
                <span>{formatCents(creditLimit)} limit</span>
              </div>
              <div className="w-full h-2 bg-[#0D0D0D] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    utilizationPercent > 80 ? 'bg-red-500' : utilizationPercent > 50 ? 'bg-amber-500' : 'bg-[#C9A961]'
                  }`}
                  style={{ width: `${Math.min(utilizationPercent, 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Outstanding Balance */}
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-amber-500/20 transition-colors">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <DollarSign size={18} className="text-amber-400" />
              </div>
            </div>
            <p className="font-serif text-2xl text-amber-400 font-bold">{formatCents(totalOutstanding)}</p>
            <p className="font-serif text-[#5A4A3A] text-xs tracking-[0.1em] uppercase mt-1">Outstanding Balance</p>
            <p className="font-serif text-[#5A4A3A] text-[10px] mt-2">
              {upcomingInvoices.length} invoice{upcomingInvoices.length !== 1 ? 's' : ''} pending
            </p>
          </div>

          {/* Payment Terms */}
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 hover:border-blue-500/20 transition-colors">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Clock size={18} className="text-blue-400" />
              </div>
            </div>
            <p className="font-serif text-2xl text-blue-400 font-bold">Net {paymentTerms}</p>
            <p className="font-serif text-[#5A4A3A] text-xs tracking-[0.1em] uppercase mt-1">Payment Terms</p>
            {nextDue && (
              <p className="font-serif text-[#5A4A3A] text-[10px] mt-2">
                Next due: {nextDue.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </p>
            )}
          </div>

          {/* Overdue */}
          <div className={`bg-[#1A1A1A] border rounded-xl p-5 transition-colors ${
            overdueInvoices.length > 0 ? 'border-red-500/30 hover:border-red-500/50' : 'border-[#3E2723]/50 hover:border-emerald-500/20'
          }`}>
            <div className="flex items-center gap-3 mb-3">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                overdueInvoices.length > 0 ? 'bg-red-500/10' : 'bg-emerald-500/10'
              }`}>
                {overdueInvoices.length > 0 ? (
                  <AlertTriangle size={18} className="text-red-400" />
                ) : (
                  <CheckCircle2 size={18} className="text-emerald-400" />
                )}
              </div>
            </div>
            <p className={`font-serif text-2xl font-bold ${overdueInvoices.length > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
              {overdueInvoices.length > 0 ? overdueInvoices.length : 'None'}
            </p>
            <p className="font-serif text-[#5A4A3A] text-xs tracking-[0.1em] uppercase mt-1">
              {overdueInvoices.length > 0 ? 'Overdue Invoices' : 'All Payments Current'}
            </p>
          </div>
        </div>

        {/* View Tabs */}
        <div className="flex items-center gap-2 mb-6">
          {[
            { id: 'overview' as const, label: 'Overview' },
            { id: 'invoices' as const, label: 'Open Invoices' },
            { id: 'transactions' as const, label: 'Transaction History' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveView(tab.id)}
              className={`px-4 py-2 rounded-lg font-serif text-sm transition-all ${
                activeView === tab.id
                  ? 'bg-[#C9A961]/10 text-[#C9A961] border border-[#C9A961]/30'
                  : 'text-[#5A4A3A] hover:text-[#8B7355] hover:bg-[#1A1A1A]'
              }`}
            >
              {tab.label}
              {tab.id === 'invoices' && overdueInvoices.length > 0 && (
                <span className="ml-2 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold inline-flex items-center justify-center">
                  {overdueInvoices.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin w-8 h-8 border-2 border-[#C9A961] border-t-transparent rounded-full" />
          </div>
        ) : (
          <>
            {/* Overview */}
            {activeView === 'overview' && (
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Credit Summary */}
                <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6">
                  <h3 className="font-serif text-white text-lg mb-4 flex items-center gap-2">
                    <CreditCard size={18} className="text-[#C9A961]" />
                    Credit Summary
                  </h3>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center py-3 border-b border-[#3E2723]/30">
                      <span className="text-[#8B7355] font-serif text-sm">Credit Limit</span>
                      <span className="text-[#D4C5A9] font-serif text-sm font-bold">{formatCents(creditLimit)}</span>
                    </div>
                    <div className="flex justify-between items-center py-3 border-b border-[#3E2723]/30">
                      <span className="text-[#8B7355] font-serif text-sm">Used Credit</span>
                      <span className="text-amber-400 font-serif text-sm font-bold">{formatCents(usedCredit)}</span>
                    </div>
                    <div className="flex justify-between items-center py-3 border-b border-[#3E2723]/30">
                      <span className="text-[#8B7355] font-serif text-sm">Available Credit</span>
                      <span className="text-[#C9A961] font-serif text-lg font-bold">{formatCents(creditBalance)}</span>
                    </div>
                    <div className="flex justify-between items-center py-3 border-b border-[#3E2723]/30">
                      <span className="text-[#8B7355] font-serif text-sm">Payment Terms</span>
                      <span className="text-[#D4C5A9] font-serif text-sm font-bold">Net {paymentTerms}</span>
                    </div>
                    <div className="flex justify-between items-center py-3">
                      <span className="text-[#8B7355] font-serif text-sm">Pricing Tier</span>
                      <span className="text-[#C9A961] font-serif text-sm font-bold capitalize">{account?.pricing_tier}</span>
                    </div>
                  </div>

                  {/* Download Statement in overview */}
                  <button
                    onClick={handleDownloadStatement}
                    disabled={downloadingStatement}
                    className="w-full mt-5 flex items-center justify-center gap-2 px-4 py-2.5 bg-[#C9A961]/10 hover:bg-[#C9A961]/20 text-[#C9A961] border border-[#C9A961]/20 hover:border-[#C9A961]/40 rounded-lg font-serif text-xs tracking-[0.1em] uppercase transition-all disabled:opacity-50"
                  >
                    {downloadingStatement ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Download size={14} />
                    )}
                    Download Full Account Statement
                  </button>
                </div>

                {/* Upcoming Payments */}
                <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6">
                  <h3 className="font-serif text-white text-lg mb-4 flex items-center gap-2">
                    <Calendar size={18} className="text-[#C9A961]" />
                    Upcoming Payments
                  </h3>
                  {invoices.length === 0 ? (
                    <div className="text-center py-8">
                      <CheckCircle2 size={32} className="text-emerald-400 mx-auto mb-3" />
                      <p className="text-[#8B7355] font-serif text-sm">No outstanding invoices</p>
                      <p className="text-[#5A4A3A] font-serif text-xs mt-1">You're all caught up!</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {invoices.slice(0, 5).map(inv => {
                        const days = inv.payment_due_date ? getDaysUntilDue(inv.payment_due_date) : null;
                        const isDownloading = downloadingInvoice === inv.id;
                        return (
                          <div key={inv.id} className="flex items-center justify-between bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
                            <div>
                              <p className="text-[#D4C5A9] font-serif text-sm font-semibold">
                                #{inv.order_number || inv.id.slice(0, 8)}
                              </p>
                              {inv.payment_due_date && (
                                <p className={`font-serif text-xs mt-0.5 ${
                                  inv.payment_status === 'overdue' ? 'text-red-400' : days !== null && days <= 7 ? 'text-amber-400' : 'text-[#5A4A3A]'
                                }`}>
                                  {inv.payment_status === 'overdue'
                                    ? `${Math.abs(days || 0)} days overdue`
                                    : `Due ${new Date(inv.payment_due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                                  }
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => handleDownloadInvoice(inv)}
                                disabled={isDownloading}
                                className="flex items-center gap-1 px-2 py-1 text-[#C9A961] hover:text-[#A8893D] font-serif text-[10px] tracking-[0.1em] uppercase transition-colors disabled:opacity-50"
                                title="Download Invoice"
                              >
                                {isDownloading ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                              </button>
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-md border font-serif text-[10px] tracking-[0.1em] uppercase ${paymentStatusBadge(inv.payment_status)}`}>
                                {inv.payment_status}
                              </span>
                              <span className="text-[#C9A961] font-serif text-sm font-bold">{formatCents(inv.total)}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Info Box */}
                <div className="lg:col-span-2 bg-[#C9A961]/5 border border-[#C9A961]/20 rounded-xl p-5">
                  <div className="flex items-start gap-3">
                    <Info size={18} className="text-[#C9A961] flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-[#D4C5A9] font-serif text-sm font-semibold mb-2">How Credit Terms Work</h4>
                      <div className="grid md:grid-cols-3 gap-4 text-[#8B7355] font-serif text-xs leading-relaxed">
                        <div>
                          <p className="text-[#D4C5A9] font-semibold mb-1">Place Orders on Credit</p>
                          <p>Orders are charged against your credit balance. No upfront payment required within your credit limit.</p>
                        </div>
                        <div>
                          <p className="text-[#D4C5A9] font-semibold mb-1">Net {paymentTerms} Payment</p>
                          <p>Payment is due within {paymentTerms} days of order confirmation. You'll receive email reminders before the due date.</p>
                        </div>
                        <div>
                          <p className="text-[#D4C5A9] font-semibold mb-1">Credit Restored on Payment</p>
                          <p>Once payment is received, your available credit is restored. Timely payments may qualify you for credit increases.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Open Invoices */}
            {activeView === 'invoices' && (
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
                {invoices.length === 0 ? (
                  <div className="text-center py-16">
                    <Receipt size={36} className="text-[#3E2723] mx-auto mb-3" />
                    <p className="text-[#8B7355] font-serif text-sm">No open invoices</p>
                    <p className="text-[#5A4A3A] font-serif text-xs mt-1">All payments are up to date</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-[#3E2723]/50">
                          <th className="text-left px-5 py-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Order</th>
                          <th className="text-left px-5 py-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Amount</th>
                          <th className="text-left px-5 py-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Terms</th>
                          <th className="text-left px-5 py-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Due Date</th>
                          <th className="text-left px-5 py-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Status</th>
                          <th className="text-right px-5 py-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Days</th>
                          <th className="text-center px-5 py-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Invoice</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoices.map(inv => {
                          const days = inv.payment_due_date ? getDaysUntilDue(inv.payment_due_date) : null;
                          const isDownloading = downloadingInvoice === inv.id;
                          return (
                            <tr key={inv.id} className="border-b border-[#3E2723]/20 hover:bg-[#0D0D0D]/30 transition-colors">
                              <td className="px-5 py-4">
                                <p className="text-[#D4C5A9] font-serif text-sm font-semibold">#{inv.order_number || inv.id.slice(0, 8)}</p>
                                <p className="text-[#5A4A3A] font-serif text-[10px]">
                                  {new Date(inv.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                </p>
                              </td>
                              <td className="px-5 py-4">
                                <span className="text-[#C9A961] font-serif text-sm font-bold">{formatCents(inv.total)}</span>
                              </td>
                              <td className="px-5 py-4">
                                <span className="text-[#D4C5A9] font-serif text-sm">{inv.payment_terms || `Net ${paymentTerms}`}</span>
                              </td>
                              <td className="px-5 py-4">
                                {inv.payment_due_date ? (
                                  <span className={`font-serif text-sm ${inv.payment_status === 'overdue' ? 'text-red-400' : 'text-[#D4C5A9]'}`}>
                                    {new Date(inv.payment_due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                  </span>
                                ) : (
                                  <span className="text-[#5A4A3A] font-serif text-sm">—</span>
                                )}
                              </td>
                              <td className="px-5 py-4">
                                <span className={`inline-flex items-center px-2.5 py-1 rounded-md border font-serif text-[10px] tracking-[0.15em] uppercase ${paymentStatusBadge(inv.payment_status)}`}>
                                  {inv.payment_status}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-right">
                                {days !== null && (
                                  <span className={`font-serif text-sm font-bold ${
                                    days < 0 ? 'text-red-400' : days <= 7 ? 'text-amber-400' : 'text-[#8B7355]'
                                  }`}>
                                    {days < 0 ? `${Math.abs(days)}d overdue` : `${days}d left`}
                                  </span>
                                )}
                              </td>
                              <td className="px-5 py-4 text-center">
                                <button
                                  onClick={() => handleDownloadInvoice(inv)}
                                  disabled={isDownloading}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#C9A961]/10 hover:bg-[#C9A961]/20 text-[#C9A961] border border-[#C9A961]/20 hover:border-[#C9A961]/40 rounded-lg font-serif text-[10px] tracking-[0.1em] uppercase transition-all disabled:opacity-50"
                                  title="Download Invoice"
                                >
                                  {isDownloading ? (
                                    <Loader2 size={12} className="animate-spin" />
                                  ) : (
                                    <Download size={12} />
                                  )}
                                  PDF
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Transaction History */}
            {activeView === 'transactions' && (
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
                {/* Statement download header */}
                <div className="flex items-center justify-between px-5 py-3 border-b border-[#3E2723]/30">
                  <p className="text-[#5A4A3A] font-serif text-xs">
                    {transactions.length} transaction{transactions.length !== 1 ? 's' : ''} on record
                  </p>
                  <button
                    onClick={handleDownloadStatement}
                    disabled={downloadingStatement}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-[#C9A961]/10 hover:bg-[#C9A961]/20 text-[#C9A961] border border-[#C9A961]/20 hover:border-[#C9A961]/40 rounded-lg font-serif text-[10px] tracking-[0.1em] uppercase transition-all disabled:opacity-50"
                  >
                    {downloadingStatement ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <Download size={12} />
                    )}
                    Download Statement
                  </button>
                </div>

                {transactions.length === 0 ? (
                  <div className="text-center py-16">
                    <DollarSign size={36} className="text-[#3E2723] mx-auto mb-3" />
                    <p className="text-[#8B7355] font-serif text-sm">No transactions yet</p>
                    <p className="text-[#5A4A3A] font-serif text-xs mt-1">Credit transactions will appear here as you place orders</p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#3E2723]/20">
                    {transactions.map(tx => (
                      <div key={tx.id} className="hover:bg-[#0D0D0D]/30 transition-colors">
                        <button
                          onClick={() => setExpandedTx(expandedTx === tx.id ? null : tx.id)}
                          className="w-full flex items-center justify-between px-5 py-4 text-left"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-[#0D0D0D] flex items-center justify-center">
                              {txTypeIcon(tx.type)}
                            </div>
                            <div>
                              <p className="text-[#D4C5A9] font-serif text-sm">{tx.description || tx.type}</p>
                              <p className="text-[#5A4A3A] font-serif text-[10px]">
                                {new Date(tx.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <p className={`font-serif text-sm font-bold ${txTypeColor(tx.type)}`}>
                                {tx.type === 'debit' ? '-' : '+'}{formatCents(tx.amount)}
                              </p>
                              <p className="text-[#5A4A3A] font-serif text-[10px]">Bal: {formatCents(tx.balance_after)}</p>
                            </div>
                            {expandedTx === tx.id ? <ChevronUp size={14} className="text-[#5A4A3A]" /> : <ChevronDown size={14} className="text-[#5A4A3A]" />}
                          </div>
                        </button>
                        {expandedTx === tx.id && (
                          <div className="px-5 pb-4 ml-11">
                            <div className="bg-[#0D0D0D] rounded-lg p-4 space-y-2">
                              <div className="flex justify-between text-xs font-serif">
                                <span className="text-[#5A4A3A]">Type</span>
                                <span className="text-[#D4C5A9] capitalize">{tx.type}</span>
                              </div>
                              {tx.reference && (
                                <div className="flex justify-between text-xs font-serif">
                                  <span className="text-[#5A4A3A]">Reference</span>
                                  <span className="text-[#D4C5A9]">{tx.reference}</span>
                                </div>
                              )}
                              {tx.due_date && (
                                <div className="flex justify-between text-xs font-serif">
                                  <span className="text-[#5A4A3A]">Due Date</span>
                                  <span className={tx.is_overdue ? 'text-red-400' : 'text-[#D4C5A9]'}>
                                    {new Date(tx.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                    {tx.is_overdue && ' (Overdue)'}
                                  </span>
                                </div>
                              )}
                              {tx.paid_at && (
                                <div className="flex justify-between text-xs font-serif">
                                  <span className="text-[#5A4A3A]">Paid</span>
                                  <span className="text-emerald-400">
                                    {new Date(tx.paid_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                  </span>
                                </div>
                              )}
                              <div className="flex justify-between text-xs font-serif">
                                <span className="text-[#5A4A3A]">Balance After</span>
                                <span className="text-[#C9A961] font-bold">{formatCents(tx.balance_after)}</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </WholesalePortalLayout>
  );
}
