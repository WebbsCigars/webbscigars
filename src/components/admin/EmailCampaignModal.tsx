import React, { useState, useEffect, useRef, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import {
  X, Mail, Send, Users, Crown, Tag, DollarSign, ShoppingBag,
  ChevronRight, ChevronLeft, Check, Loader2, Eye, Code,
  AlertCircle, CheckCircle, Sparkles, UserPlus, Filter,
  Type, AtSign, Award, Gift, Star, Hash, Zap, Copy
} from 'lucide-react';

// ─── Types ──────────────────────────────────────────────────────────
interface CustomerData {
  id: string;
  email: string;
  name: string | null;
  isVip: boolean;
  tags: string[];
  totalOrders: number;
  totalSpent: number;
  avgOrderValue: number;
  loyaltyPoints: number;
  giftCardBalance: number;
}

interface EmailCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  customers: CustomerData[];
  onCampaignSent: () => void;
  preSelectedIds?: string[];
}

type Step = 'recipients' | 'compose' | 'preview' | 'sending';

// ─── Merge Fields ───────────────────────────────────────────────────
const MERGE_FIELDS = [
  { key: 'name', label: 'Full Name', icon: <Type size={12} />, example: 'John Smith' },
  { key: 'first_name', label: 'First Name', icon: <Type size={12} />, example: 'John' },
  { key: 'email', label: 'Email', icon: <AtSign size={12} />, example: 'john@email.com' },
  { key: 'loyalty_points', label: 'Loyalty Points', icon: <Award size={12} />, example: '1,250' },
  { key: 'total_orders', label: 'Total Orders', icon: <ShoppingBag size={12} />, example: '8' },
  { key: 'total_spent', label: 'Total Spent', icon: <DollarSign size={12} />, example: '$425.00' },
  { key: 'avg_order_value', label: 'Avg Order Value', icon: <DollarSign size={12} />, example: '$53.13' },
  { key: 'gift_card_balance', label: 'Gift Card Balance', icon: <Gift size={12} />, example: '$25.00' },
  { key: 'vip_status', label: 'VIP Status', icon: <Crown size={12} />, example: 'VIP Member' },
  { key: 'store_name', label: 'Store Name', icon: <Star size={12} />, example: "Webb's Cigars" },
];

// ─── Templates ──────────────────────────────────────────────────────
const EMAIL_TEMPLATES = [
  {
    name: 'Welcome / Thank You',
    subject: 'Thank you for being a valued customer, {{first_name}}!',
    html: `<h2 style="color: #C9A961; margin: 0 0 16px 0; font-size: 22px;">Thank You, {{first_name}}!</h2>
<p style="margin: 0 0 16px 0;">We truly appreciate your loyalty to Webb's Cigars. With <strong>{{total_orders}} orders</strong> and <strong>{{total_spent}}</strong> in purchases, you're one of our most valued customers.</p>
<p style="margin: 0 0 16px 0;">As a {{vip_status}}, you currently have <strong>{{loyalty_points}} loyalty points</strong> ready to redeem.</p>
<p style="margin: 0 0 24px 0;">Visit us soon to explore our latest arrivals and exclusive selections.</p>
<p style="margin: 0; color: #8B7355;">Warm regards,<br/>The Webb's Cigars Team</p>`,
  },
  {
    name: 'Exclusive VIP Offer',
    subject: '{{first_name}}, an exclusive offer just for you',
    html: `<h2 style="color: #C9A961; margin: 0 0 16px 0; font-size: 22px;">Exclusive VIP Offer</h2>
<p style="margin: 0 0 16px 0;">Dear {{first_name}},</p>
<p style="margin: 0 0 16px 0;">As a valued {{vip_status}} with {{loyalty_points}} loyalty points, we'd like to offer you an exclusive deal on our premium selection.</p>
<p style="margin: 0 0 16px 0; padding: 16px; background: rgba(201,169,97,0.1); border-left: 3px solid #C9A961; border-radius: 4px;">
  <strong style="color: #C9A961;">Special Offer:</strong> Use your loyalty points for double value this week only!
</p>
<p style="margin: 0 0 24px 0;">Don't miss out on this limited-time opportunity.</p>
<p style="margin: 0; color: #8B7355;">Best,<br/>{{store_name}}</p>`,
  },
  {
    name: 'Loyalty Points Reminder',
    subject: '{{first_name}}, you have {{loyalty_points}} points waiting!',
    html: `<h2 style="color: #C9A961; margin: 0 0 16px 0; font-size: 22px;">Your Loyalty Points Are Waiting!</h2>
<p style="margin: 0 0 16px 0;">Hi {{first_name}},</p>
<p style="margin: 0 0 16px 0;">Just a friendly reminder that you have <strong style="color: #C9A961; font-size: 18px;">{{loyalty_points}} loyalty points</strong> in your account.</p>
<p style="margin: 0 0 16px 0;">Your average order of {{avg_order_value}} means you're earning points faster than ever. Come visit us and put those points to good use!</p>
<p style="margin: 0 0 24px 0;">We've got new arrivals we think you'll love.</p>
<p style="margin: 0; color: #8B7355;">See you soon,<br/>{{store_name}}</p>`,
  },
  {
    name: 'Blank Template',
    subject: '',
    html: `<h2 style="color: #C9A961; margin: 0 0 16px 0; font-size: 22px;">Your Heading Here</h2>
<p style="margin: 0 0 16px 0;">Hi {{first_name}},</p>
<p style="margin: 0 0 16px 0;">Write your message here...</p>
<p style="margin: 0; color: #8B7355;">Best regards,<br/>{{store_name}}</p>`,
  },
];

// ─── Format Helpers ─────────────────────────────────────────────────
const formatCurrency = (cents: number) => `$${(cents / 100).toFixed(2)}`;

// ─── Main Component ─────────────────────────────────────────────────
export default function EmailCampaignModal({
  isOpen,
  onClose,
  customers,
  onCampaignSent,
  preSelectedIds,
}: EmailCampaignModalProps) {
  // Step state
  const [step, setStep] = useState<Step>('recipients');

  // Recipients state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filterVip, setFilterVip] = useState<'all' | 'vip' | 'regular'>('all');
  const [filterTag, setFilterTag] = useState('');
  const [filterMinSpent, setFilterMinSpent] = useState('');
  const [filterMinOrders, setFilterMinOrders] = useState('');
  const [recipientSearch, setRecipientSearch] = useState('');

  // Compose state
  const [campaignName, setCampaignName] = useState('');
  const [subject, setSubject] = useState('');
  const [htmlContent, setHtmlContent] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Preview state
  const [previewCustomerIdx, setPreviewCustomerIdx] = useState(0);

  // Sending state
  const [sending, setSending] = useState(false);
  const [sendProgress, setSendProgress] = useState(0);
  const [sendResult, setSendResult] = useState<{ sent: number; failed: number; total: number } | null>(null);
  const [sendError, setSendError] = useState('');

  // Initialize with pre-selected customers
  useEffect(() => {
    if (isOpen && preSelectedIds?.length) {
      setSelectedIds(new Set(preSelectedIds));
    }
  }, [isOpen, preSelectedIds]);

  // Reset on close
  useEffect(() => {
    if (!isOpen) {
      setStep('recipients');
      setSelectedIds(new Set());
      setFilterVip('all');
      setFilterTag('');
      setFilterMinSpent('');
      setFilterMinOrders('');
      setRecipientSearch('');
      setCampaignName('');
      setSubject('');
      setHtmlContent('');
      setSelectedTemplate(null);
      setPreviewCustomerIdx(0);
      setSending(false);
      setSendProgress(0);
      setSendResult(null);
      setSendError('');
    }
  }, [isOpen]);

  // ─── Filtered Customers ──────────────────────────────────────────
  const filteredCustomers = useMemo(() => {
    let result = [...customers];
    if (filterVip === 'vip') result = result.filter(c => c.isVip);
    if (filterVip === 'regular') result = result.filter(c => !c.isVip);
    if (filterTag) result = result.filter(c => c.tags.some(t => t.toLowerCase().includes(filterTag.toLowerCase())));
    if (filterMinSpent) {
      const minCents = parseFloat(filterMinSpent) * 100;
      if (!isNaN(minCents)) result = result.filter(c => c.totalSpent >= minCents);
    }
    if (filterMinOrders) {
      const min = parseInt(filterMinOrders);
      if (!isNaN(min)) result = result.filter(c => c.totalOrders >= min);
    }
    if (recipientSearch.trim()) {
      const q = recipientSearch.toLowerCase();
      result = result.filter(c => c.name?.toLowerCase().includes(q) || c.email.toLowerCase().includes(q));
    }
    return result;
  }, [customers, filterVip, filterTag, filterMinSpent, filterMinOrders, recipientSearch]);

  // All unique tags
  const allTags = useMemo(() => {
    const tags = new Set<string>();
    customers.forEach(c => c.tags.forEach(t => tags.add(t)));
    return Array.from(tags).sort();
  }, [customers]);

  // Selected recipients
  const selectedRecipients = useMemo(() => {
    return customers.filter(c => selectedIds.has(c.id));
  }, [customers, selectedIds]);

  // ─── Selection Helpers ────────────────────────────────────────────
  const toggleCustomer = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const selectAllFiltered = () => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      filteredCustomers.forEach(c => next.add(c.id));
      return next;
    });
  };

  const deselectAllFiltered = () => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      filteredCustomers.forEach(c => next.delete(c.id));
      return next;
    });
  };

  const allFilteredSelected = filteredCustomers.length > 0 && filteredCustomers.every(c => selectedIds.has(c.id));

  // ─── Merge Field Insert ───────────────────────────────────────────
  const insertMergeField = (field: string) => {
    const tag = `{{${field}}}`;
    if (textareaRef.current) {
      const ta = textareaRef.current;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const newContent = htmlContent.substring(0, start) + tag + htmlContent.substring(end);
      setHtmlContent(newContent);
      setTimeout(() => {
        ta.focus();
        ta.selectionStart = ta.selectionEnd = start + tag.length;
      }, 0);
    } else {
      setHtmlContent(prev => prev + tag);
    }
  };

  // ─── Template Selection ───────────────────────────────────────────
  const applyTemplate = (idx: number) => {
    const tpl = EMAIL_TEMPLATES[idx];
    setSelectedTemplate(idx);
    setSubject(tpl.subject);
    setHtmlContent(tpl.html);
    if (!campaignName && tpl.name !== 'Blank Template') {
      setCampaignName(tpl.name);
    }
  };

  // ─── Preview Rendering ────────────────────────────────────────────
  const renderPreview = (customer: CustomerData): string => {
    let rendered = htmlContent;
    const mergeMap: Record<string, string> = {
      name: customer.name || 'Valued Customer',
      first_name: (customer.name || 'Valued Customer').split(' ')[0],
      email: customer.email,
      loyalty_points: customer.loyaltyPoints.toLocaleString(),
      total_orders: String(customer.totalOrders),
      total_spent: formatCurrency(customer.totalSpent),
      avg_order_value: formatCurrency(customer.avgOrderValue),
      gift_card_balance: formatCurrency(customer.giftCardBalance),
      vip_status: customer.isVip ? 'VIP Member' : 'Member',
      store_name: "Webb's Cigars",
    };
    for (const [key, value] of Object.entries(mergeMap)) {
      const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'gi');
      rendered = rendered.replace(regex, value);
    }
    return rendered;
  };

  const renderSubjectPreview = (customer: CustomerData): string => {
    let rendered = subject;
    const mergeMap: Record<string, string> = {
      name: customer.name || 'Valued Customer',
      first_name: (customer.name || 'Valued Customer').split(' ')[0],
      email: customer.email,
      loyalty_points: customer.loyaltyPoints.toLocaleString(),
      total_orders: String(customer.totalOrders),
      total_spent: formatCurrency(customer.totalSpent),
      avg_order_value: formatCurrency(customer.avgOrderValue),
      gift_card_balance: formatCurrency(customer.giftCardBalance),
      vip_status: customer.isVip ? 'VIP Member' : 'Member',
      store_name: "Webb's Cigars",
    };
    for (const [key, value] of Object.entries(mergeMap)) {
      const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'gi');
      rendered = rendered.replace(regex, value);
    }
    return rendered;
  };

  // ─── Send Campaign ────────────────────────────────────────────────
  const handleSend = async () => {
    if (selectedRecipients.length === 0 || !subject.trim() || !htmlContent.trim() || !campaignName.trim()) return;

    setSending(true);
    setSendError('');
    setSendProgress(0);

    try {
      // 1. Create campaign record
      const recipientFilter = {
        vipOnly: filterVip === 'vip',
        tags: filterTag ? [filterTag] : [],
        minSpent: filterMinSpent ? parseFloat(filterMinSpent) * 100 : null,
        minOrders: filterMinOrders ? parseInt(filterMinOrders) : null,
        selectedIds: Array.from(selectedIds),
      };

      const { data: campaign, error: campaignErr } = await supabase
        .from('email_campaigns')
        .insert({
          name: campaignName,
          subject,
          html_template: htmlContent,
          text_template: '',
          recipient_filter: recipientFilter,
          total_recipients: selectedRecipients.length,
          status: 'sending',
        })
        .select('id')
        .single();

      if (campaignErr || !campaign) throw new Error(campaignErr?.message || 'Failed to create campaign');

      // 2. Create recipient records
      const recipientRows = selectedRecipients.map(c => ({
        campaign_id: campaign.id,
        customer_id: c.id,
        email: c.email,
        name: c.name,
        merge_data: {
          loyalty_points: c.loyaltyPoints,
          total_orders: c.totalOrders,
          total_spent: formatCurrency(c.totalSpent),
          avg_order_value: formatCurrency(c.avgOrderValue),
          gift_card_balance: formatCurrency(c.giftCardBalance),
          is_vip: c.isVip,
        },
        status: 'pending',
      }));

      const { data: recipientData, error: recipientErr } = await supabase
        .from('email_campaign_recipients')
        .insert(recipientRows)
        .select('id, email, name, merge_data, customer_id');

      if (recipientErr || !recipientData) throw new Error(recipientErr?.message || 'Failed to create recipients');

      setSendProgress(10);

      // 3. Send emails via edge function (batch of up to 20 at a time)
      const batchSize = 20;
      let totalSent = 0;
      let totalFailed = 0;

      for (let i = 0; i < recipientData.length; i += batchSize) {
        const batch = recipientData.slice(i, i + batchSize);
        const recipients = batch.map(r => ({
          recipientId: r.id,
          email: r.email,
          name: r.name,
          mergeData: r.merge_data,
        }));

        const { data: result, error: sendErr } = await supabase.functions.invoke('send-campaign-emails', {
          body: {
            campaignId: campaign.id,
            subject,
            htmlTemplate: htmlContent,
            textTemplate: '',
            recipients,
          },
        });

        if (sendErr) {
          totalFailed += batch.length;
        } else if (result) {
          totalSent += result.sentCount || 0;
          totalFailed += result.failedCount || 0;

          // Update individual recipient statuses
          if (result.results) {
            for (const r of result.results) {
              await supabase
                .from('email_campaign_recipients')
                .update({
                  status: r.status,
                  sent_at: r.status === 'sent' ? new Date().toISOString() : null,
                  error_message: r.error || null,
                })
                .eq('id', r.recipientId);
            }
          }
        }

        const progress = 10 + Math.round(((i + batch.length) / recipientData.length) * 85);
        setSendProgress(progress);
      }

      // 4. Update campaign status
      const finalStatus = totalFailed === 0 ? 'sent' : totalSent === 0 ? 'failed' : 'partial';
      await supabase
        .from('email_campaigns')
        .update({
          status: finalStatus,
          sent_count: totalSent,
          failed_count: totalFailed,
          sent_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', campaign.id);

      setSendProgress(100);
      setSendResult({ sent: totalSent, failed: totalFailed, total: selectedRecipients.length });
      onCampaignSent();

    } catch (err: any) {
      setSendError(err.message || 'Failed to send campaign');
    } finally {
      setSending(false);
    }
  };

  // ─── Step Validation ──────────────────────────────────────────────
  const canProceed = () => {
    switch (step) {
      case 'recipients': return selectedIds.size > 0;
      case 'compose': return subject.trim().length > 0 && htmlContent.trim().length > 0 && campaignName.trim().length > 0;
      case 'preview': return true;
      default: return false;
    }
  };

  const nextStep = () => {
    if (step === 'recipients') setStep('compose');
    else if (step === 'compose') { setStep('preview'); setPreviewCustomerIdx(0); }
    else if (step === 'preview') { setStep('sending'); handleSend(); }
  };

  const prevStep = () => {
    if (step === 'compose') setStep('recipients');
    else if (step === 'preview') setStep('compose');
  };

  if (!isOpen) return null;

  const STEPS = [
    { key: 'recipients', label: 'Recipients', icon: <Users size={14} /> },
    { key: 'compose', label: 'Compose', icon: <Mail size={14} /> },
    { key: 'preview', label: 'Preview', icon: <Eye size={14} /> },
    { key: 'sending', label: 'Send', icon: <Send size={14} /> },
  ];
  const stepIdx = STEPS.findIndex(s => s.key === step);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={step !== 'sending' ? onClose : undefined} />
      <div className="relative w-full max-w-4xl mx-4 bg-[#1A1A1A] border border-[#3E2723]/60 rounded-xl shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#3E2723]/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 flex items-center justify-center">
              <Mail size={20} className="text-indigo-400" />
            </div>
            <div>
              <h2 className="text-white font-serif text-lg tracking-wide">Email Campaign</h2>
              <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">
                {selectedIds.size > 0 ? `${selectedIds.size} recipients selected` : 'Create & send targeted emails'}
              </p>
            </div>
          </div>
          {step !== 'sending' && (
            <button onClick={onClose} className="p-2 rounded-lg text-[#5A4A3A] hover:text-[#D4C5A9] hover:bg-[#0D0D0D] transition-all">
              <X size={18} />
            </button>
          )}
        </div>

        {/* Step Indicator */}
        <div className="px-6 py-3 border-b border-[#3E2723]/20 bg-[#111111]">
          <div className="flex items-center gap-2">
            {STEPS.map((s, i) => (
              <React.Fragment key={s.key}>
                <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-serif text-[10px] tracking-wider uppercase transition-all ${
                  i === stepIdx ? 'bg-[#C9A961]/15 text-[#C9A961] border border-[#C9A961]/30 font-bold' :
                  i < stepIdx ? 'text-emerald-400' : 'text-[#3E2723]'
                }`}>
                  {i < stepIdx ? <Check size={10} /> : s.icon}
                  <span className="hidden sm:inline">{s.label}</span>
                </div>
                {i < STEPS.length - 1 && (
                  <ChevronRight size={12} className={i < stepIdx ? 'text-emerald-400/40' : 'text-[#3E2723]'} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {/* ─── STEP 1: Recipients ──────────────────────────────── */}
          {step === 'recipients' && (
            <div className="p-6">
              {/* Filters */}
              <div className="bg-[#0D0D0D] rounded-lg border border-[#3E2723]/30 p-4 mb-4">
                <div className="flex items-center gap-2 mb-3">
                  <Filter size={14} className="text-[#C9A961]" />
                  <p className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase font-bold">Filter Recipients</p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {/* VIP Filter */}
                  <div>
                    <label className="text-[#5A4A3A] font-serif text-[9px] tracking-wider uppercase block mb-1">Status</label>
                    <select
                      value={filterVip}
                      onChange={e => setFilterVip(e.target.value as any)}
                      className="w-full bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] font-serif text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-[#C9A961]"
                    >
                      <option value="all">All Customers</option>
                      <option value="vip">VIP Only</option>
                      <option value="regular">Regular Only</option>
                    </select>
                  </div>
                  {/* Tag Filter */}
                  <div>
                    <label className="text-[#5A4A3A] font-serif text-[9px] tracking-wider uppercase block mb-1">Tag</label>
                    <select
                      value={filterTag}
                      onChange={e => setFilterTag(e.target.value)}
                      className="w-full bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] font-serif text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-[#C9A961]"
                    >
                      <option value="">Any Tag</option>
                      {allTags.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  {/* Min Spent */}
                  <div>
                    <label className="text-[#5A4A3A] font-serif text-[9px] tracking-wider uppercase block mb-1">Min Spent ($)</label>
                    <input
                      type="number"
                      value={filterMinSpent}
                      onChange={e => setFilterMinSpent(e.target.value)}
                      placeholder="0"
                      className="w-full bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] font-serif text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder:text-[#3E2723]"
                    />
                  </div>
                  {/* Min Orders */}
                  <div>
                    <label className="text-[#5A4A3A] font-serif text-[9px] tracking-wider uppercase block mb-1">Min Orders</label>
                    <input
                      type="number"
                      value={filterMinOrders}
                      onChange={e => setFilterMinOrders(e.target.value)}
                      placeholder="0"
                      className="w-full bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] font-serif text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder:text-[#3E2723]"
                    />
                  </div>
                </div>
              </div>

              {/* Search + Select All */}
              <div className="flex items-center gap-3 mb-3">
                <div className="relative flex-1">
                  <input
                    value={recipientSearch}
                    onChange={e => setRecipientSearch(e.target.value)}
                    placeholder="Search customers..."
                    className="w-full bg-[#0D0D0D] border border-[#3E2723]/50 text-[#D4C5A9] font-serif text-xs pl-3 pr-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder:text-[#3E2723]"
                  />
                </div>
                <button
                  onClick={allFilteredSelected ? deselectAllFiltered : selectAllFiltered}
                  className="px-3 py-2.5 rounded-lg border border-[#3E2723] text-[#8B7355] hover:border-[#C9A961]/30 hover:text-[#C9A961] font-serif text-[10px] tracking-wider uppercase transition-all whitespace-nowrap"
                >
                  {allFilteredSelected ? 'Deselect All' : `Select All (${filteredCustomers.length})`}
                </button>
              </div>

              {/* Customer List */}
              <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg overflow-hidden">
                <div className="max-h-[320px] overflow-y-auto divide-y divide-[#3E2723]/15">
                  {filteredCustomers.length === 0 ? (
                    <div className="text-center py-8">
                      <Users size={28} className="text-[#3E2723] mx-auto mb-2" />
                      <p className="text-[#5A4A3A] font-serif text-sm">No customers match your filters</p>
                    </div>
                  ) : filteredCustomers.map(c => {
                    const isSelected = selectedIds.has(c.id);
                    return (
                      <div
                        key={c.id}
                        onClick={() => toggleCustomer(c.id)}
                        className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#C9A961]/5' : 'hover:bg-[#111111]'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                          isSelected ? 'bg-[#C9A961] border-[#C9A961]' : 'border-[#3E2723] hover:border-[#5A4A3A]'
                        }`}>
                          {isSelected && <Check size={12} className="text-[#1A1A1A]" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[#D4C5A9] font-serif text-xs font-semibold truncate">
                              {c.name || c.email.split('@')[0]}
                            </span>
                            {c.isVip && (
                              <span className="inline-flex items-center gap-0.5 bg-amber-500/15 border border-amber-500/25 text-amber-400 px-1.5 py-0.5 rounded-full text-[8px] font-serif font-bold tracking-wider uppercase">
                                <Crown size={7} /> VIP
                              </span>
                            )}
                          </div>
                          <span className="text-[#5A4A3A] font-serif text-[10px] truncate block">{c.email}</span>
                        </div>
                        <div className="hidden sm:flex items-center gap-4 flex-shrink-0 text-[10px] font-serif text-[#5A4A3A]">
                          <span>{c.totalOrders} orders</span>
                          <span className="text-[#8B7355]">{formatCurrency(c.totalSpent)}</span>
                          <span>{c.loyaltyPoints} pts</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="px-4 py-2 bg-[#111111] border-t border-[#3E2723]/20 flex items-center justify-between">
                  <span className="text-[#5A4A3A] font-serif text-[10px]">
                    {filteredCustomers.length} matching · {selectedIds.size} selected
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ─── STEP 2: Compose ─────────────────────────────────── */}
          {step === 'compose' && (
            <div className="p-6">
              {/* Templates */}
              <div className="mb-5">
                <p className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase font-bold mb-3 flex items-center gap-2">
                  <Sparkles size={12} /> Start from Template
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {EMAIL_TEMPLATES.map((tpl, idx) => (
                    <button
                      key={idx}
                      onClick={() => applyTemplate(idx)}
                      className={`px-3 py-2.5 rounded-lg border font-serif text-[10px] tracking-wider text-left transition-all ${
                        selectedTemplate === idx
                          ? 'bg-[#C9A961]/10 border-[#C9A961]/30 text-[#C9A961]'
                          : 'bg-[#0D0D0D] border-[#3E2723]/30 text-[#8B7355] hover:border-[#5A4A3A]'
                      }`}
                    >
                      {tpl.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Campaign Name */}
              <div className="mb-4">
                <label className="text-[#5A4A3A] font-serif text-[9px] tracking-[0.2em] uppercase block mb-1.5">Campaign Name (internal)</label>
                <input
                  value={campaignName}
                  onChange={e => setCampaignName(e.target.value)}
                  placeholder="e.g., March VIP Promotion"
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder:text-[#3E2723]"
                />
              </div>

              {/* Subject */}
              <div className="mb-4">
                <label className="text-[#5A4A3A] font-serif text-[9px] tracking-[0.2em] uppercase block mb-1.5">Email Subject Line</label>
                <input
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  placeholder="e.g., {{first_name}}, an exclusive offer just for you"
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder:text-[#3E2723]"
                />
              </div>

              {/* Merge Fields Toolbar */}
              <div className="mb-3">
                <p className="text-[#5A4A3A] font-serif text-[9px] tracking-[0.2em] uppercase mb-2 flex items-center gap-1.5">
                  <Code size={10} /> Insert Merge Field
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {MERGE_FIELDS.map(field => (
                    <button
                      key={field.key}
                      onClick={() => insertMergeField(field.key)}
                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded bg-[#0D0D0D] border border-[#3E2723]/40 text-[#8B7355] hover:border-[#C9A961]/30 hover:text-[#C9A961] font-mono text-[10px] transition-all group"
                      title={`Insert {{${field.key}}} — Example: ${field.example}`}
                    >
                      <span className="text-[#5A4A3A] group-hover:text-[#C9A961]/70">{field.icon}</span>
                      {`{{${field.key}}}`}
                    </button>
                  ))}
                </div>
              </div>

              {/* HTML Editor */}
              <div className="mb-2">
                <label className="text-[#5A4A3A] font-serif text-[9px] tracking-[0.2em] uppercase block mb-1.5">Email Body (HTML)</label>
                <textarea
                  ref={textareaRef}
                  value={htmlContent}
                  onChange={e => setHtmlContent(e.target.value)}
                  placeholder="Write your email content here. Use HTML for formatting and {{merge_fields}} for personalization..."
                  rows={12}
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-mono text-xs px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder:text-[#3E2723] resize-y leading-relaxed"
                />
              </div>
              <p className="text-[#3E2723] font-serif text-[10px]">
                Tip: Use inline CSS styles for formatting. The email will be wrapped in the store's branded template.
              </p>
            </div>
          )}

          {/* ─── STEP 3: Preview ─────────────────────────────────── */}
          {step === 'preview' && selectedRecipients.length > 0 && (
            <div className="p-6">
              {/* Recipient Selector */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <p className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase font-bold">Preview As</p>
                  <select
                    value={previewCustomerIdx}
                    onChange={e => setPreviewCustomerIdx(parseInt(e.target.value))}
                    className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-[#C9A961]"
                  >
                    {selectedRecipients.map((c, i) => (
                      <option key={c.id} value={i}>{c.name || c.email} {c.isVip ? '(VIP)' : ''}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPreviewCustomerIdx(Math.max(0, previewCustomerIdx - 1))}
                    disabled={previewCustomerIdx === 0}
                    className="p-1.5 rounded text-[#5A4A3A] hover:text-[#C9A961] disabled:opacity-30 transition-colors"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="text-[#5A4A3A] font-serif text-[10px]">{previewCustomerIdx + 1} / {selectedRecipients.length}</span>
                  <button
                    onClick={() => setPreviewCustomerIdx(Math.min(selectedRecipients.length - 1, previewCustomerIdx + 1))}
                    disabled={previewCustomerIdx >= selectedRecipients.length - 1}
                    className="p-1.5 rounded text-[#5A4A3A] hover:text-[#C9A961] disabled:opacity-30 transition-colors"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {/* Summary */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="bg-[#0D0D0D] rounded-lg p-3 border border-[#3E2723]/30 text-center">
                  <p className="text-[#5A4A3A] font-serif text-[9px] tracking-wider uppercase mb-1">Recipients</p>
                  <p className="text-[#D4C5A9] font-serif text-lg font-bold">{selectedRecipients.length}</p>
                </div>
                <div className="bg-[#0D0D0D] rounded-lg p-3 border border-[#3E2723]/30 text-center">
                  <p className="text-[#5A4A3A] font-serif text-[9px] tracking-wider uppercase mb-1">Campaign</p>
                  <p className="text-[#C9A961] font-serif text-xs font-bold truncate">{campaignName}</p>
                </div>
                <div className="bg-[#0D0D0D] rounded-lg p-3 border border-[#3E2723]/30 text-center">
                  <p className="text-[#5A4A3A] font-serif text-[9px] tracking-wider uppercase mb-1">VIP Recipients</p>
                  <p className="text-amber-400 font-serif text-lg font-bold">{selectedRecipients.filter(c => c.isVip).length}</p>
                </div>
              </div>

              {/* Email Preview */}
              <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg overflow-hidden">
                {/* Subject Preview */}
                <div className="px-5 py-3 border-b border-[#3E2723]/20 bg-[#111111]">
                  <div className="flex items-center gap-2 text-[10px] font-serif text-[#5A4A3A] mb-1">
                    <Mail size={10} /> Subject
                  </div>
                  <p className="text-[#D4C5A9] font-serif text-sm font-semibold">
                    {renderSubjectPreview(selectedRecipients[previewCustomerIdx])}
                  </p>
                  <div className="flex items-center gap-2 text-[10px] font-serif text-[#3E2723] mt-1">
                    To: {selectedRecipients[previewCustomerIdx].email}
                  </div>
                </div>
                {/* Body Preview */}
                <div className="p-5">
                  <div
                    className="prose prose-invert prose-sm max-w-none font-serif"
                    style={{ color: '#D4C5A9', lineHeight: '1.7' }}
                    dangerouslySetInnerHTML={{ __html: renderPreview(selectedRecipients[previewCustomerIdx]) }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ─── STEP 4: Sending ─────────────────────────────────── */}
          {step === 'sending' && (
            <div className="p-6 flex flex-col items-center justify-center min-h-[400px]">
              {sendResult ? (
                // Results
                <div className="text-center max-w-md">
                  <div className={`w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center ${
                    sendResult.failed === 0
                      ? 'bg-emerald-500/20 border-2 border-emerald-500/40'
                      : sendResult.sent === 0
                      ? 'bg-red-500/20 border-2 border-red-500/40'
                      : 'bg-yellow-500/20 border-2 border-yellow-500/40'
                  }`}>
                    {sendResult.failed === 0 ? (
                      <CheckCircle size={36} className="text-emerald-400" />
                    ) : sendResult.sent === 0 ? (
                      <XCircle size={36} className="text-red-400" />
                    ) : (
                      <AlertCircle size={36} className="text-yellow-400" />
                    )}
                  </div>
                  <h3 className="text-white font-serif text-xl mb-2">
                    {sendResult.failed === 0 ? 'Campaign Sent Successfully!' :
                     sendResult.sent === 0 ? 'Campaign Failed' :
                     'Campaign Partially Sent'}
                  </h3>
                  <p className="text-[#8B7355] font-serif text-sm mb-6">
                    {sendResult.sent} of {sendResult.total} emails delivered successfully.
                    {sendResult.failed > 0 && ` ${sendResult.failed} failed.`}
                  </p>
                  <div className="grid grid-cols-3 gap-3 mb-6">
                    <div className="bg-[#0D0D0D] rounded-lg p-3 border border-[#3E2723]/30">
                      <p className="text-[#5A4A3A] font-serif text-[9px] tracking-wider uppercase mb-1">Total</p>
                      <p className="text-[#D4C5A9] font-serif text-xl font-bold">{sendResult.total}</p>
                    </div>
                    <div className="bg-[#0D0D0D] rounded-lg p-3 border border-emerald-500/20">
                      <p className="text-[#5A4A3A] font-serif text-[9px] tracking-wider uppercase mb-1">Sent</p>
                      <p className="text-emerald-400 font-serif text-xl font-bold">{sendResult.sent}</p>
                    </div>
                    <div className="bg-[#0D0D0D] rounded-lg p-3 border border-red-500/20">
                      <p className="text-[#5A4A3A] font-serif text-[9px] tracking-wider uppercase mb-1">Failed</p>
                      <p className="text-red-400 font-serif text-xl font-bold">{sendResult.failed}</p>
                    </div>
                  </div>
                  <button
                    onClick={onClose}
                    className="px-6 py-3 rounded-lg bg-[#C9A961] text-[#1A1A1A] font-serif text-xs tracking-[0.15em] uppercase font-bold hover:bg-[#D4B872] transition-all"
                  >
                    Done
                  </button>
                </div>
              ) : sendError ? (
                // Error
                <div className="text-center max-w-md">
                  <div className="w-20 h-20 rounded-full bg-red-500/20 border-2 border-red-500/40 mx-auto mb-6 flex items-center justify-center">
                    <XCircle size={36} className="text-red-400" />
                  </div>
                  <h3 className="text-white font-serif text-xl mb-2">Send Failed</h3>
                  <p className="text-red-400 font-serif text-sm mb-6">{sendError}</p>
                  <div className="flex items-center gap-3 justify-center">
                    <button
                      onClick={() => { setStep('preview'); setSendError(''); }}
                      className="px-4 py-2.5 rounded-lg border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-wider uppercase hover:border-[#5A4A3A] transition-all"
                    >
                      Go Back
                    </button>
                    <button
                      onClick={() => { setSendError(''); handleSend(); }}
                      className="px-6 py-2.5 rounded-lg bg-[#C9A961] text-[#1A1A1A] font-serif text-xs tracking-wider uppercase font-bold hover:bg-[#D4B872] transition-all"
                    >
                      Retry
                    </button>
                  </div>
                </div>
              ) : (
                // Sending Progress
                <div className="text-center max-w-md w-full">
                  <div className="w-20 h-20 rounded-full bg-indigo-500/20 border-2 border-indigo-500/40 mx-auto mb-6 flex items-center justify-center">
                    <Loader2 size={36} className="text-indigo-400 animate-spin" />
                  </div>
                  <h3 className="text-white font-serif text-xl mb-2">Sending Campaign...</h3>
                  <p className="text-[#8B7355] font-serif text-sm mb-6">
                    Delivering emails to {selectedRecipients.length} recipients. Please don't close this window.
                  </p>
                  {/* Progress Bar */}
                  <div className="w-full bg-[#0D0D0D] rounded-full h-3 border border-[#3E2723]/30 overflow-hidden mb-3">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500"
                      style={{ width: `${sendProgress}%` }}
                    />
                  </div>
                  <p className="text-[#5A4A3A] font-serif text-xs">{sendProgress}% complete</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        {step !== 'sending' && (
          <div className="px-6 py-4 border-t border-[#3E2723]/40 flex items-center justify-between">
            <div>
              {step !== 'recipients' && (
                <button
                  onClick={prevStep}
                  className="px-4 py-2.5 rounded-lg border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase hover:border-[#5A4A3A] transition-all flex items-center gap-2"
                >
                  <ChevronLeft size={14} /> Back
                </button>
              )}
            </div>
            <button
              onClick={nextStep}
              disabled={!canProceed()}
              className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif text-xs tracking-[0.15em] uppercase font-bold hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {step === 'preview' ? (
                <><Send size={14} /> Send Campaign</>
              ) : (
                <>Continue <ChevronRight size={14} /></>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
