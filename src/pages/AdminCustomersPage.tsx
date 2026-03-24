import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/AdminLayout';
import VipSettingsPanel, { VipRule } from '@/components/admin/VipSettingsPanel';
import VipDetectionBanner, { VipCandidate } from '@/components/admin/VipDetectionBanner';
import EmailCampaignModal from '@/components/admin/EmailCampaignModal';
import CampaignHistoryPanel from '@/components/admin/CampaignHistoryPanel';
import {
  Search, Users, Crown, DollarSign, ShoppingBag, TrendingUp,
  ChevronDown, ChevronUp, ArrowUpDown, Loader2, Mail, MapPin,
  Calendar, Star, Gift, Award, StickyNote, Tag, X, Plus,
  Check, AlertCircle, Clock, CreditCard, Truck, CheckCircle,
  XCircle, RefreshCw, Package, User, Hash, Shield, Eye,
  ChevronRight, Sparkles, Heart, Settings, Zap, Send, BarChart3
} from 'lucide-react';



// ─── Types ──────────────────────────────────────────────────────────
interface Customer {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  address: any;
  stripe_customer_id: string | null;
  created_at: string;
}

interface Order {
  id: string;
  customer_id: string;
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
  items?: OrderItem[];
}

interface OrderItem {
  id: string;
  order_id: string;
  product_name: string;
  variant_title?: string;
  sku?: string;
  quantity: number;
  unit_price: number;
  total: number;
}

interface AdminMeta {
  id: string;
  customer_id: string;
  is_vip: boolean;
  tags: string[];
  admin_notes: string;
  updated_at?: string;
}


interface LoyaltyEntry {
  email: string;
  points: number;
  type: string;
}

interface GiftCard {
  recipient_email: string;
  current_balance: number;
  status: string;
  code: string;
}

interface CustomerSummary {
  customer: Customer;
  totalOrders: number;
  totalSpent: number;
  lastOrderDate: string | null;
  avgOrderValue: number;
  orders: Order[];
  meta: AdminMeta | null;
  loyaltyPoints: number;
  giftCardBalance: number;
  giftCards: GiftCard[];
  addresses: any[];
}

type SortField = 'name' | 'totalSpent' | 'totalOrders' | 'lastOrderDate' | 'created_at';

// ─── Status Config ──────────────────────────────────────────────────
const STATUS_CONFIG: Record<string, { icon: React.ReactNode; color: string; bg: string; border: string }> = {
  pending: { icon: <Clock size={10} />, color: 'text-yellow-400', bg: 'bg-yellow-900/20', border: 'border-yellow-500/20' },
  paid: { icon: <CreditCard size={10} />, color: 'text-blue-400', bg: 'bg-blue-900/20', border: 'border-blue-500/20' },
  shipped: { icon: <Truck size={10} />, color: 'text-purple-400', bg: 'bg-purple-900/20', border: 'border-purple-500/20' },
  delivered: { icon: <CheckCircle size={10} />, color: 'text-green-400', bg: 'bg-green-900/20', border: 'border-green-500/20' },
  cancelled: { icon: <XCircle size={10} />, color: 'text-red-400', bg: 'bg-red-900/20', border: 'border-red-500/20' },
  refunded: { icon: <RefreshCw size={10} />, color: 'text-orange-400', bg: 'bg-orange-900/20', border: 'border-orange-500/20' },
};

function MiniStatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-serif font-semibold tracking-wider uppercase ${config.bg} border ${config.border} ${config.color}`}>
      {config.icon} {status}
    </span>
  );
}

// ─── VIP Badge ──────────────────────────────────────────────────────
function VIPBadge({ small }: { small?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1 bg-gradient-to-r from-amber-500/20 to-yellow-500/20 border border-amber-500/30 text-amber-400 rounded-full font-serif font-bold tracking-wider uppercase ${small ? 'px-1.5 py-0.5 text-[8px]' : 'px-2 py-0.5 text-[10px]'}`}>
      <Crown size={small ? 8 : 10} /> VIP
    </span>
  );
}

// ─── Customer Tag ───────────────────────────────────────────────────
function CustomerTag({ tag, onRemove }: { tag: string; onRemove?: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 bg-[#C9A961]/10 border border-[#C9A961]/20 text-[#C9A961] px-2 py-0.5 rounded-full font-serif text-[10px] tracking-wider">
      <Tag size={8} /> {tag}
      {onRemove && (
        <button onClick={onRemove} className="ml-0.5 hover:text-red-400 transition-colors">
          <X size={8} />
        </button>
      )}
    </span>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────
export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [adminMeta, setAdminMeta] = useState<AdminMeta[]>([]);
  const [loyaltyData, setLoyaltyData] = useState<LoyaltyEntry[]>([]);
  const [giftCardData, setGiftCardData] = useState<GiftCard[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('totalSpent');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [filterVIP, setFilterVIP] = useState<'all' | 'vip' | 'regular'>('all');

  const [expandedCustomer, setExpandedCustomer] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'orders' | 'addresses' | 'loyalty' | 'notes'>('orders');

  const [editingNotes, setEditingNotes] = useState<string | null>(null);
  const [notesText, setNotesText] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [newTag, setNewTag] = useState('');

  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // ─── VIP Detection State ──────────────────────────────────────────
  const [vipRules, setVipRules] = useState<VipRule[]>([]);
  const [vipCandidates, setVipCandidates] = useState<VipCandidate[]>([]);
  const [showVipSettings, setShowVipSettings] = useState(false);
  const [vipMatchMode, setVipMatchMode] = useState<'any' | 'all'>('any');
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [detectionRan, setDetectionRan] = useState(false);

  // ─── Email Campaign State ─────────────────────────────────────────
  const [showCampaignModal, setShowCampaignModal] = useState(false);
  const [showCampaignHistory, setShowCampaignHistory] = useState(false);
  const [campaignPreSelectedIds, setCampaignPreSelectedIds] = useState<string[]>([]);


  // ─── Data Fetching ────────────────────────────────────────────────
  const fetchAll = async () => {
    setLoading(true);
    const [custRes, ordRes, metaRes, loyRes, gcRes] = await Promise.all([
      supabase.from('ecom_customers').select('*').order('created_at', { ascending: false }),
      supabase.from('ecom_orders').select('*').order('created_at', { ascending: false }),
      supabase.from('customer_admin_metadata').select('*'),
      supabase.from('loyalty_points').select('*'),
      supabase.from('gift_cards').select('code, recipient_email, current_balance, status'),
    ]);

    const custData = custRes.data || [];
    const ordData = ordRes.data || [];
    setCustomers(custData);
    setOrders(ordData);
    setAdminMeta(metaRes.data || []);
    setLoyaltyData(loyRes.data || []);
    setGiftCardData(gcRes.data || []);

    // Fetch order items for all orders
    if (ordData.length > 0) {
      const orderIds = ordData.map(o => o.id);
      // Batch in groups of 50 to avoid query limits
      const allItems: OrderItem[] = [];
      for (let i = 0; i < orderIds.length; i += 50) {
        const batch = orderIds.slice(i, i + 50);
        const { data } = await supabase.from('ecom_order_items').select('*').in('order_id', batch);
        if (data) allItems.push(...data);
      }
      setOrderItems(allItems);
    }

    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  // ─── Build Customer Summaries ─────────────────────────────────────
  const customerSummaries = useMemo((): CustomerSummary[] => {
    return customers.map(customer => {
      const custOrders = orders
        .filter(o => o.customer_id === customer.id)
        .map(o => ({
          ...o,
          items: orderItems.filter(i => i.order_id === o.id),
        }));

      const paidOrders = custOrders.filter(o => o.status !== 'cancelled' && o.status !== 'refunded');
      const totalSpent = paidOrders.reduce((s, o) => s + (o.total || 0), 0);
      const totalOrders = custOrders.length;
      const lastOrderDate = custOrders.length > 0 ? custOrders[0].created_at : null;
      const avgOrderValue = paidOrders.length > 0 ? Math.round(totalSpent / paidOrders.length) : 0;

      const meta = adminMeta.find(m => m.customer_id === customer.id) || null;

      // Loyalty points by email
      const loyaltyPoints = loyaltyData
        .filter(l => l.email === customer.email)
        .reduce((sum, l) => sum + (l.points || 0), 0);

      // Gift cards by recipient email
      const custGiftCards = giftCardData.filter(gc => gc.recipient_email === customer.email);
      const giftCardBalance = custGiftCards
        .filter(gc => gc.status === 'active')
        .reduce((sum, gc) => sum + (gc.current_balance || 0), 0);

      // Collect unique addresses
      const addressMap = new Map<string, any>();
      if (customer.address) {
        const key = JSON.stringify(customer.address);
        addressMap.set(key, { ...customer.address, source: 'Profile' });
      }
      custOrders.forEach(o => {
        if (o.shipping_address) {
          const addr = o.shipping_address;
          const key = `${addr.address || addr.line1}-${addr.city}-${addr.state}-${addr.zip || addr.postal_code}`;
          if (!addressMap.has(key)) {
            addressMap.set(key, { ...addr, source: `Order ${o.id.slice(0, 8).toUpperCase()}` });
          }
        }
      });

      return {
        customer,
        totalOrders,
        totalSpent,
        lastOrderDate,
        avgOrderValue,
        orders: custOrders,
        meta,
        loyaltyPoints,
        giftCardBalance,
        giftCards: custGiftCards,
        addresses: Array.from(addressMap.values()),
      };
    });
  }, [customers, orders, orderItems, adminMeta, loyaltyData, giftCardData]);

  // ─── Filtered & Sorted ───────────────────────────────────────────
  const filteredCustomers = useMemo(() => {
    let result = [...customerSummaries];

    if (filterVIP === 'vip') result = result.filter(c => c.meta?.is_vip);
    if (filterVIP === 'regular') result = result.filter(c => !c.meta?.is_vip);

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(c =>
        c.customer.name?.toLowerCase().includes(q) ||
        c.customer.email.toLowerCase().includes(q) ||
        c.customer.phone?.toLowerCase().includes(q) ||
        c.meta?.tags?.some(t => t.toLowerCase().includes(q))
      );
    }

    result.sort((a, b) => {
      let aVal: any, bVal: any;
      switch (sortField) {
        case 'name': aVal = (a.customer.name || a.customer.email).toLowerCase(); bVal = (b.customer.name || b.customer.email).toLowerCase(); break;
        case 'totalSpent': aVal = a.totalSpent; bVal = b.totalSpent; break;
        case 'totalOrders': aVal = a.totalOrders; bVal = b.totalOrders; break;
        case 'lastOrderDate': aVal = a.lastOrderDate ? new Date(a.lastOrderDate).getTime() : 0; bVal = b.lastOrderDate ? new Date(b.lastOrderDate).getTime() : 0; break;
        case 'created_at': aVal = new Date(a.customer.created_at).getTime(); bVal = new Date(b.customer.created_at).getTime(); break;
        default: aVal = 0; bVal = 0;
      }
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [customerSummaries, searchQuery, sortField, sortDir, filterVIP]);

  // ─── Stats ────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const totalCustomers = customerSummaries.length;
    const vipCount = customerSummaries.filter(c => c.meta?.is_vip).length;
    const totalRevenue = customerSummaries.reduce((s, c) => s + c.totalSpent, 0);
    const avgLifetimeValue = totalCustomers > 0 ? Math.round(totalRevenue / totalCustomers) : 0;
    const repeatCustomers = customerSummaries.filter(c => c.totalOrders > 1).length;
    const avgOrders = totalCustomers > 0 ? (customerSummaries.reduce((s, c) => s + c.totalOrders, 0) / totalCustomers).toFixed(1) : '0';
    return { totalCustomers, vipCount, totalRevenue, avgLifetimeValue, repeatCustomers, avgOrders };
  }, [customerSummaries]);

  // ─── Campaign Customer Data ───────────────────────────────────────
  const campaignCustomerData = useMemo(() => {
    return customerSummaries.map(s => ({
      id: s.customer.id,
      email: s.customer.email,
      name: s.customer.name,
      isVip: s.meta?.is_vip || false,
      tags: s.meta?.tags || [],
      totalOrders: s.totalOrders,
      totalSpent: s.totalSpent,
      avgOrderValue: s.avgOrderValue,
      loyaltyPoints: s.loyaltyPoints,
      giftCardBalance: s.giftCardBalance,
    }));
  }, [customerSummaries]);

  // ─── Campaign Helpers ─────────────────────────────────────────────
  const openCampaignForCustomer = (customerId: string) => {
    setCampaignPreSelectedIds([customerId]);
    setShowCampaignModal(true);
  };

  const openCampaignForAll = () => {
    setCampaignPreSelectedIds([]);
    setShowCampaignModal(true);
  };


  // ─── VIP Toggle ───────────────────────────────────────────────────
  const toggleVIP = async (customerId: string, currentlyVip: boolean) => {
    const existing = adminMeta.find(m => m.customer_id === customerId);
    if (existing) {
      const { error: err } = await supabase
        .from('customer_admin_metadata')
        .update({ is_vip: !currentlyVip, updated_at: new Date().toISOString() })
        .eq('customer_id', customerId);
      if (!err) {
        setAdminMeta(prev => prev.map(m => m.customer_id === customerId ? { ...m, is_vip: !currentlyVip } : m));
        showSuccess(`Customer ${!currentlyVip ? 'marked as VIP' : 'removed from VIP'}`);
      }
    } else {
      const { data, error: err } = await supabase
        .from('customer_admin_metadata')
        .insert({ customer_id: customerId, is_vip: true, tags: [], admin_notes: '' })
        .select()
        .single();
      if (!err && data) {
        setAdminMeta(prev => [...prev, data]);
        showSuccess('Customer marked as VIP');
      }
    }
  };

  // ─── Admin Notes ──────────────────────────────────────────────────
  const saveNotes = async (customerId: string) => {
    setSavingNotes(true);
    const existing = adminMeta.find(m => m.customer_id === customerId);
    if (existing) {
      const { error: err } = await supabase
        .from('customer_admin_metadata')
        .update({ admin_notes: notesText, updated_at: new Date().toISOString() })
        .eq('customer_id', customerId);
      if (!err) {
        setAdminMeta(prev => prev.map(m => m.customer_id === customerId ? { ...m, admin_notes: notesText } : m));
        showSuccess('Notes saved');
      }
    } else {
      const { data, error: err } = await supabase
        .from('customer_admin_metadata')
        .insert({ customer_id: customerId, is_vip: false, tags: [], admin_notes: notesText })
        .select()
        .single();
      if (!err && data) {
        setAdminMeta(prev => [...prev, data]);
        showSuccess('Notes saved');
      }
    }
    setSavingNotes(false);
    setEditingNotes(null);
  };

  // ─── Tags ─────────────────────────────────────────────────────────
  const addTag = async (customerId: string, tag: string) => {
    if (!tag.trim()) return;
    const existing = adminMeta.find(m => m.customer_id === customerId);
    const currentTags = existing?.tags || [];
    if (currentTags.includes(tag.trim())) return;
    const newTags = [...currentTags, tag.trim()];

    if (existing) {
      const { error: err } = await supabase
        .from('customer_admin_metadata')
        .update({ tags: newTags, updated_at: new Date().toISOString() })
        .eq('customer_id', customerId);
      if (!err) {
        setAdminMeta(prev => prev.map(m => m.customer_id === customerId ? { ...m, tags: newTags } : m));
      }
    } else {
      const { data, error: err } = await supabase
        .from('customer_admin_metadata')
        .insert({ customer_id: customerId, is_vip: false, tags: newTags, admin_notes: '' })
        .select()
        .single();
      if (!err && data) setAdminMeta(prev => [...prev, data]);
    }
    setNewTag('');
  };

  const removeTag = async (customerId: string, tag: string) => {
    const existing = adminMeta.find(m => m.customer_id === customerId);
    if (!existing) return;
    const newTags = existing.tags.filter(t => t !== tag);
    const { error: err } = await supabase
      .from('customer_admin_metadata')
      .update({ tags: newTags, updated_at: new Date().toISOString() })
      .eq('customer_id', customerId);
    if (!err) {
      setAdminMeta(prev => prev.map(m => m.customer_id === customerId ? { ...m, tags: newTags } : m));
    }
  };

  // ─── Helpers ──────────────────────────────────────────────────────
  const showSuccess = (msg: string) => { setSuccess(msg); setError(''); setTimeout(() => setSuccess(''), 4000); };
  const showError = (msg: string) => { setError(msg); setSuccess(''); setTimeout(() => setError(''), 4000); };

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortDir(prev => prev === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('desc'); }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown size={11} className="text-[#5A4A3A]" />;
    return sortDir === 'asc' ? <ChevronUp size={11} className="text-[#C9A961]" /> : <ChevronDown size={11} className="text-[#C9A961]" />;
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (cents: number) => `$${(cents / 100).toFixed(2)}`;
  const getInitials = (name: string | null, email: string) => {
    if (name) return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    return email.slice(0, 2).toUpperCase();
  };

  const handleExpandCustomer = (id: string) => {
    if (expandedCustomer === id) {
      setExpandedCustomer(null);
    } else {
      setExpandedCustomer(id);
      setActiveTab('orders');
      setEditingNotes(null);
    }
  };

  // ─── VIP Detection Logic ──────────────────────────────────────────
  const fetchVipRules = useCallback(async () => {
    const { data } = await supabase
      .from('vip_settings')
      .select('*')
      .order('rule_type');
    if (data) {
      setVipRules(data);
    }
  }, []);

  // Fetch VIP rules on mount
  useEffect(() => { fetchVipRules(); }, [fetchVipRules]);

  // Run VIP detection when data and rules are ready
  const runVipDetection = useCallback((summaries: CustomerSummary[], rules: VipRule[], mode: 'any' | 'all') => {
    const enabledRules = rules.filter(r => r.is_enabled);
    if (enabledRules.length === 0) {
      setVipCandidates([]);
      return;
    }

    const candidates: VipCandidate[] = [];

    for (const summary of summaries) {
      // Skip already-VIP customers
      if (summary.meta?.is_vip) continue;
      // Skip customers with no orders
      if (summary.totalOrders === 0) continue;

      const matchedRules: string[] = [];

      for (const rule of enabledRules) {
        let matches = false;
        switch (rule.rule_type) {
          case 'min_total_spent':
            matches = summary.totalSpent >= rule.threshold_value;
            if (matches) matchedRules.push(`Total spent $${(rule.threshold_value / 100).toFixed(0)}+`);
            break;
          case 'min_order_count':
            matches = summary.totalOrders >= rule.threshold_value;
            if (matches) matchedRules.push(`${rule.threshold_value}+ order count`);
            break;
          case 'min_avg_order_value':
            matches = summary.avgOrderValue >= rule.threshold_value;
            if (matches) matchedRules.push(`Avg order $${(rule.threshold_value / 100).toFixed(0)}+`);
            break;
        }
      }

      const qualifies = mode === 'any'
        ? matchedRules.length > 0
        : matchedRules.length === enabledRules.length;

      if (qualifies) {
        candidates.push({
          customerId: summary.customer.id,
          name: summary.customer.name || '',
          email: summary.customer.email,
          totalSpent: summary.totalSpent,
          totalOrders: summary.totalOrders,
          avgOrderValue: summary.avgOrderValue,
          matchedRules,
        });
      }
    }

    // Sort by total spent descending
    candidates.sort((a, b) => b.totalSpent - a.totalSpent);
    setVipCandidates(candidates);
    setDetectionRan(true);
  }, []);

  // Run detection when summaries, rules, or match mode change
  useEffect(() => {
    if (!loading && customerSummaries.length > 0 && vipRules.length > 0) {
      runVipDetection(customerSummaries, vipRules, vipMatchMode);
    }
  }, [customerSummaries, vipRules, vipMatchMode, loading, runVipDetection]);

  // Promote a single customer to VIP
  const promoteOneToVip = async (customerId: string) => {
    await toggleVIP(customerId, false);
    setVipCandidates(prev => prev.filter(c => c.customerId !== customerId));
  };

  // Promote all candidates to VIP
  const promoteAllToVip = async () => {
    for (const candidate of vipCandidates) {
      const existing = adminMeta.find(m => m.customer_id === candidate.customerId);
      if (existing) {
        await supabase
          .from('customer_admin_metadata')
          .update({ is_vip: true, updated_at: new Date().toISOString() })
          .eq('customer_id', candidate.customerId);
      } else {
        await supabase
          .from('customer_admin_metadata')
          .insert({ customer_id: candidate.customerId, is_vip: true, tags: [], admin_notes: '' });
      }
    }
    // Refresh metadata
    const { data: freshMeta } = await supabase.from('customer_admin_metadata').select('*');
    if (freshMeta) setAdminMeta(freshMeta);
    showSuccess(`${vipCandidates.length} customer${vipCandidates.length !== 1 ? 's' : ''} promoted to VIP!`);
    setVipCandidates([]);
  };

  const handleRulesUpdated = (rules: VipRule[]) => {
    setVipRules(rules);
    setBannerDismissed(false);
    // Re-run detection with new rules
    if (customerSummaries.length > 0) {
      runVipDetection(customerSummaries, rules, vipMatchMode);
    }
  };

  const enabledRuleCount = vipRules.filter(r => r.is_enabled).length;

  // ─── Render ───────────────────────────────────────────────────────

  return (
    <AdminLayout title="Customers" subtitle={`${stats.totalCustomers} total customers`}>
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {[
          { label: 'Customers', value: stats.totalCustomers, icon: <Users size={16} />, color: 'text-white' },
          { label: 'VIP', value: stats.vipCount, icon: <Crown size={16} />, color: 'text-amber-400' },
          { label: 'Revenue', value: formatCurrency(stats.totalRevenue), icon: <DollarSign size={16} />, color: 'text-[#C9A961]' },
          { label: 'Avg LTV', value: formatCurrency(stats.avgLifetimeValue), icon: <TrendingUp size={16} />, color: 'text-emerald-400' },
          { label: 'Repeat', value: stats.repeatCustomers, icon: <Heart size={16} />, color: 'text-pink-400' },
          { label: 'Avg Orders', value: stats.avgOrders, icon: <ShoppingBag size={16} />, color: 'text-blue-400' },
        ].map(stat => (
          <div key={stat.label} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[#5A4A3A]">{stat.icon}</span>
              <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">{stat.label}</p>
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

      {/* VIP Detection Banner */}
      {!bannerDismissed && detectionRan && vipCandidates.length > 0 && (
        <VipDetectionBanner
          candidates={vipCandidates}
          onPromoteAll={promoteAllToVip}
          onPromoteOne={promoteOneToVip}
          onDismiss={() => setBannerDismissed(true)}
          formatCurrency={formatCurrency}
        />
      )}


      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
          <input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, phone, or tag..."
            className="w-full bg-[#1A1A1A] border border-[#3E2723]/50 text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder:text-[#3E2723]"
          />
        </div>
        <div className="flex items-center gap-2">
          {(['all', 'vip', 'regular'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilterVIP(f)}
              className={`px-3 py-2 rounded-lg font-serif text-[10px] tracking-[0.15em] uppercase transition-all flex items-center gap-1.5 ${
                filterVIP === f
                  ? 'bg-[#C9A961] text-[#1A1A1A] font-bold'
                  : 'bg-[#1A1A1A] border border-[#3E2723]/50 text-[#8B7355] hover:border-[#C9A961]/30'
              }`}
            >
              {f === 'vip' && <Crown size={10} />}
              {f === 'all' ? 'All' : f === 'vip' ? 'VIP Only' : 'Regular'}
            </button>
          ))}
          {/* VIP Settings Button */}
          <button
            onClick={() => setShowVipSettings(true)}
            className="relative p-2.5 rounded-lg bg-[#1A1A1A] border border-[#3E2723]/50 text-[#8B7355] hover:border-amber-500/30 hover:text-amber-400 transition-all group"
            title="VIP Detection Rules"
          >
            <Settings size={14} className="group-hover:rotate-45 transition-transform duration-300" />
            {enabledRuleCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-[#1A1A1A] text-[8px] font-bold flex items-center justify-center">
                {enabledRuleCount}
              </span>
            )}
          </button>
          {/* Divider */}
          <div className="w-px h-6 bg-[#3E2723]/40" />
          {/* Email Campaign Button */}
          <button
            onClick={openCampaignForAll}
            className="px-3 py-2 rounded-lg bg-gradient-to-r from-indigo-500/15 to-purple-500/15 border border-indigo-500/25 text-indigo-400 hover:from-indigo-500/25 hover:to-purple-500/25 font-serif text-[10px] tracking-[0.15em] uppercase font-bold transition-all flex items-center gap-1.5"
            title="Send Email Campaign"
          >
            <Send size={12} /> Campaign
          </button>
          {/* Campaign History Button */}
          <button
            onClick={() => setShowCampaignHistory(true)}
            className="p-2.5 rounded-lg bg-[#1A1A1A] border border-[#3E2723]/50 text-[#8B7355] hover:border-indigo-500/30 hover:text-indigo-400 transition-all"
            title="Campaign History"
          >
            <BarChart3 size={14} />
          </button>
        </div>
      </div>



      {/* Customer Table */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={32} className="text-[#C9A961] animate-spin" />
        </div>
      ) : filteredCustomers.length === 0 ? (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-12 text-center">
          <Users size={40} className="text-[#3E2723] mx-auto mb-4" />
          <p className="text-[#8B7355] font-serif text-lg">No customers found</p>
          <p className="text-[#5A4A3A] font-serif text-sm mt-1">
            {searchQuery || filterVIP !== 'all' ? 'Try adjusting your filters.' : 'Customers will appear here once they make purchases.'}
          </p>
        </div>
      ) : (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
          {/* Table Header */}
          <div className="hidden lg:grid lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_80px] gap-4 px-5 py-3 bg-[#111111] border-b border-[#3E2723]/40">
            <button onClick={() => handleSort('name')} className="flex items-center gap-1 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase hover:text-[#8B7355]">
              Customer <SortIcon field="name" />
            </button>
            <button onClick={() => handleSort('totalOrders')} className="flex items-center gap-1 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase hover:text-[#8B7355] justify-center">
              Orders <SortIcon field="totalOrders" />
            </button>
            <button onClick={() => handleSort('totalSpent')} className="flex items-center gap-1 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase hover:text-[#8B7355] justify-center">
              Total Spent <SortIcon field="totalSpent" />
            </button>
            <button onClick={() => handleSort('lastOrderDate')} className="flex items-center gap-1 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase hover:text-[#8B7355] justify-center">
              Last Order <SortIcon field="lastOrderDate" />
            </button>
            <div className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase text-center">Avg Value</div>
            <div className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase text-center">Details</div>
          </div>

          {/* Customer Rows */}
          <div className="divide-y divide-[#3E2723]/20">
            {filteredCustomers.map(summary => {
              const { customer, totalOrders, totalSpent, lastOrderDate, avgOrderValue, meta } = summary;
              const isExpanded = expandedCustomer === customer.id;
              const isVip = meta?.is_vip || false;

              return (
                <div key={customer.id} className={`transition-colors ${isExpanded ? 'bg-[#0D0D0D]/40' : 'hover:bg-[#0D0D0D]/20'}`}>
                  {/* Row */}
                  <div
                    className="grid grid-cols-1 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_80px] gap-3 lg:gap-4 px-5 py-4 cursor-pointer"
                    onClick={() => handleExpandCustomer(customer.id)}
                  >
                    {/* Customer Info */}
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 font-serif font-bold text-sm ${
                        isVip
                          ? 'bg-gradient-to-br from-amber-500/30 to-yellow-500/30 border-2 border-amber-500/40 text-amber-400'
                          : 'bg-[#3E2723]/30 border border-[#3E2723]/50 text-[#8B7355]'
                      }`}>
                        {getInitials(customer.name, customer.email)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-[#D4C5A9] font-serif text-sm font-semibold truncate">
                            {customer.name || customer.email.split('@')[0]}
                          </p>
                          {isVip && <VIPBadge small />}
                        </div>
                        <p className="text-[#5A4A3A] font-serif text-[11px] truncate">{customer.email}</p>
                        {meta?.tags && meta.tags.length > 0 && (
                          <div className="flex gap-1 mt-1 flex-wrap">
                            {meta.tags.slice(0, 3).map(tag => (
                              <span key={tag} className="text-[8px] font-serif tracking-wider uppercase text-[#8B7355] bg-[#3E2723]/30 px-1.5 py-0.5 rounded-full">{tag}</span>
                            ))}
                            {meta.tags.length > 3 && (
                              <span className="text-[8px] font-serif text-[#5A4A3A]">+{meta.tags.length - 3}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Orders */}
                    <div className="flex items-center justify-center">
                      <div className="text-center">
                        <p className="text-[#D4C5A9] font-serif text-sm font-bold">{totalOrders}</p>
                        <p className="text-[#5A4A3A] font-serif text-[10px] lg:hidden">orders</p>
                      </div>
                    </div>

                    {/* Total Spent */}
                    <div className="flex items-center justify-center">
                      <p className={`font-serif text-sm font-bold ${totalSpent > 0 ? 'text-[#C9A961]' : 'text-[#5A4A3A]'}`}>
                        {formatCurrency(totalSpent)}
                      </p>
                    </div>

                    {/* Last Order */}
                    <div className="flex items-center justify-center">
                      <p className="text-[#8B7355] font-serif text-xs">
                        {lastOrderDate ? formatDate(lastOrderDate) : '—'}
                      </p>
                    </div>

                    {/* Avg Value */}
                    <div className="flex items-center justify-center">
                      <p className="text-[#8B7355] font-serif text-xs">
                        {avgOrderValue > 0 ? formatCurrency(avgOrderValue) : '—'}
                      </p>
                    </div>

                    {/* Expand */}
                    <div className="flex items-center justify-center">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleExpandCustomer(customer.id); }}
                        className="p-1.5 rounded text-[#5A4A3A] hover:text-[#C9A961] hover:bg-[#C9A961]/5 transition-colors"
                      >
                        {isExpanded ? <ChevronUp size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Detail */}
                  {isExpanded && (
                    <div className="px-5 pb-6 border-t border-[#3E2723]/20 pt-4">
                      {/* Customer Header */}
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                        <div className="flex items-center gap-4">
                          <div className={`w-14 h-14 rounded-full flex items-center justify-center font-serif font-bold text-lg ${
                            isVip
                              ? 'bg-gradient-to-br from-amber-500/30 to-yellow-500/30 border-2 border-amber-500/40 text-amber-400'
                              : 'bg-[#3E2723]/30 border-2 border-[#3E2723]/50 text-[#8B7355]'
                          }`}>
                            {getInitials(customer.name, customer.email)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-white font-serif text-lg">{customer.name || customer.email.split('@')[0]}</h3>
                              {isVip && <VIPBadge />}
                            </div>
                            <div className="flex items-center gap-3 mt-1 flex-wrap">
                              <span className="text-[#5A4A3A] font-serif text-xs flex items-center gap-1"><Mail size={10} /> {customer.email}</span>
                              {customer.phone && <span className="text-[#5A4A3A] font-serif text-xs">{customer.phone}</span>}
                              <span className="text-[#5A4A3A] font-serif text-xs flex items-center gap-1"><Calendar size={10} /> Joined {formatDate(customer.created_at)}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button
                            onClick={() => openCampaignForCustomer(customer.id)}
                            className="px-3 py-2 rounded-lg bg-indigo-500/10 border border-indigo-500/25 text-indigo-400 hover:bg-indigo-500/20 font-serif text-xs tracking-[0.15em] uppercase font-bold flex items-center gap-1.5 transition-all"
                          >
                            <Send size={12} /> Email
                          </button>
                          <button
                            onClick={() => toggleVIP(customer.id, isVip)}
                            className={`px-4 py-2 rounded-lg font-serif text-xs tracking-[0.15em] uppercase font-bold flex items-center gap-2 transition-all ${
                              isVip
                                ? 'bg-amber-500/20 border border-amber-500/30 text-amber-400 hover:bg-amber-500/30'
                                : 'bg-[#0D0D0D] border border-[#3E2723] text-[#8B7355] hover:border-[#C9A961]/30 hover:text-[#C9A961]'
                            }`}
                          >
                            <Crown size={14} /> {isVip ? 'Remove VIP' : 'Make VIP'}
                          </button>
                        </div>
                      </div>


                      {/* Quick Stats Row */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                        {[
                          { label: 'Total Orders', value: String(totalOrders), icon: <ShoppingBag size={14} />, color: 'text-blue-400' },
                          { label: 'Total Spent', value: formatCurrency(totalSpent), icon: <DollarSign size={14} />, color: 'text-[#C9A961]' },
                          { label: 'Loyalty Points', value: String(summary.loyaltyPoints), icon: <Award size={14} />, color: 'text-purple-400' },
                          { label: 'Gift Card Bal.', value: formatCurrency(summary.giftCardBalance), icon: <Gift size={14} />, color: 'text-pink-400' },
                        ].map(s => (
                          <div key={s.label} className="bg-[#0D0D0D] rounded-lg p-3 border border-[#3E2723]/30">
                            <div className="flex items-center gap-1.5 mb-1">
                              <span className="text-[#5A4A3A]">{s.icon}</span>
                              <p className="text-[#5A4A3A] font-serif text-[9px] tracking-[0.2em] uppercase">{s.label}</p>
                            </div>
                            <p className={`font-serif text-lg font-bold ${s.color}`}>{s.value}</p>
                          </div>
                        ))}
                      </div>

                      {/* Tags */}
                      <div className="mb-6">
                        <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase mb-2">Tags</p>
                        <div className="flex items-center gap-2 flex-wrap">
                          {(meta?.tags || []).map(tag => (
                            <CustomerTag key={tag} tag={tag} onRemove={() => removeTag(customer.id, tag)} />
                          ))}
                          <div className="flex items-center gap-1">
                            <input
                              value={newTag}
                              onChange={e => setNewTag(e.target.value)}
                              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(customer.id, newTag); } }}
                              placeholder="Add tag..."
                              className="bg-transparent border border-[#3E2723]/50 text-[#D4C5A9] font-serif text-[10px] px-2 py-1 rounded-full w-24 focus:outline-none focus:border-[#C9A961] placeholder:text-[#3E2723]"
                            />
                            <button
                              onClick={() => addTag(customer.id, newTag)}
                              disabled={!newTag.trim()}
                              className="p-1 rounded-full text-[#5A4A3A] hover:text-[#C9A961] hover:bg-[#C9A961]/5 transition-colors disabled:opacity-30"
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Tabs */}
                      <div className="flex gap-1 mb-4 border-b border-[#3E2723]/30 pb-px">
                        {([
                          { key: 'orders', label: 'Order History', icon: <ShoppingBag size={12} /> },
                          { key: 'addresses', label: 'Addresses', icon: <MapPin size={12} /> },
                          { key: 'loyalty', label: 'Loyalty & Gift Cards', icon: <Award size={12} /> },
                          { key: 'notes', label: 'Admin Notes', icon: <StickyNote size={12} /> },
                        ] as const).map(tab => (
                          <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            className={`flex items-center gap-1.5 px-3 py-2 rounded-t-lg font-serif text-xs tracking-wider transition-all ${
                              activeTab === tab.key
                                ? 'bg-[#C9A961]/10 text-[#C9A961] border border-[#C9A961]/20 border-b-transparent -mb-px'
                                : 'text-[#5A4A3A] hover:text-[#8B7355]'
                            }`}
                          >
                            {tab.icon} <span className="hidden sm:inline">{tab.label}</span>
                          </button>
                        ))}
                      </div>

                      {/* Tab Content */}
                      <div className="min-h-[200px]">
                        {/* ─── Orders Tab ──────────────────────────────── */}
                        {activeTab === 'orders' && (
                          <div>
                            {summary.orders.length === 0 ? (
                              <div className="text-center py-8">
                                <Package size={32} className="text-[#3E2723] mx-auto mb-3" />
                                <p className="text-[#5A4A3A] font-serif text-sm">No orders yet</p>
                              </div>
                            ) : (
                              <div className="space-y-3">
                                {summary.orders.map((order, idx) => (
                                  <div key={order.id} className="relative">
                                    {/* Timeline connector */}
                                    {idx < summary.orders.length - 1 && (
                                      <div className="absolute left-[19px] top-12 bottom-0 w-px bg-[#3E2723]/30" />
                                    )}
                                    <div className="flex gap-4">
                                      {/* Timeline dot */}
                                      <div className="flex-shrink-0 mt-1">
                                        <div className={`w-[10px] h-[10px] rounded-full border-2 ${
                                          order.status === 'delivered' ? 'bg-green-400 border-green-400' :
                                          order.status === 'shipped' ? 'bg-purple-400 border-purple-400' :
                                          order.status === 'paid' ? 'bg-blue-400 border-blue-400' :
                                          order.status === 'cancelled' ? 'bg-red-400 border-red-400' :
                                          'bg-yellow-400 border-yellow-400'
                                        }`} style={{ marginLeft: '14px' }} />
                                      </div>
                                      {/* Order Card */}
                                      <div className="flex-1 bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
                                        <div className="flex items-start justify-between gap-3 flex-wrap">
                                          <div>
                                            <div className="flex items-center gap-2 flex-wrap">
                                              <span className="text-[#D4C5A9] font-mono text-xs">#{order.id.slice(0, 8).toUpperCase()}</span>
                                              <MiniStatusBadge status={order.status} />
                                            </div>
                                            <p className="text-[#5A4A3A] font-serif text-[10px] mt-1">
                                              {new Date(order.created_at).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                                              {' at '}
                                              {new Date(order.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                                            </p>
                                          </div>
                                          <p className="text-[#C9A961] font-serif text-sm font-bold">{formatCurrency(order.total)}</p>
                                        </div>
                                        {/* Items */}
                                        {order.items && order.items.length > 0 && (
                                          <div className="mt-3 space-y-1.5">
                                            {order.items.map(item => (
                                              <div key={item.id} className="flex items-center justify-between text-xs">
                                                <span className="text-[#8B7355] font-serif truncate flex-1">
                                                  {item.product_name}
                                                  {item.variant_title && <span className="text-[#5A4A3A]"> — {item.variant_title}</span>}
                                                </span>
                                                <span className="text-[#5A4A3A] font-serif ml-3 flex-shrink-0">
                                                  x{item.quantity} · {formatCurrency(item.total)}
                                                </span>
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                        {/* Order totals */}
                                        <div className="mt-3 pt-2 border-t border-[#3E2723]/20 grid grid-cols-4 gap-2 text-[10px] font-serif">
                                          <div><span className="text-[#5A4A3A]">Subtotal</span><br /><span className="text-[#8B7355]">{formatCurrency(order.subtotal)}</span></div>
                                          <div><span className="text-[#5A4A3A]">Shipping</span><br /><span className={order.shipping === 0 ? 'text-emerald-400' : 'text-[#8B7355]'}>{order.shipping === 0 ? 'Free' : formatCurrency(order.shipping)}</span></div>
                                          <div><span className="text-[#5A4A3A]">Tax</span><br /><span className="text-[#8B7355]">{formatCurrency(order.tax || 0)}</span></div>
                                          <div><span className="text-[#5A4A3A]">Total</span><br /><span className="text-[#C9A961] font-bold">{formatCurrency(order.total)}</span></div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {/* ─── Addresses Tab ──────────────────────────── */}
                        {activeTab === 'addresses' && (
                          <div>
                            {summary.addresses.length === 0 ? (
                              <div className="text-center py-8">
                                <MapPin size={32} className="text-[#3E2723] mx-auto mb-3" />
                                <p className="text-[#5A4A3A] font-serif text-sm">No addresses on file</p>
                              </div>
                            ) : (
                              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                {summary.addresses.map((addr, idx) => (
                                  <div key={idx} className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
                                    <div className="flex items-center gap-2 mb-3">
                                      <MapPin size={14} className="text-[#C9A961]" />
                                      <span className="text-[#5A4A3A] font-serif text-[9px] tracking-[0.2em] uppercase">{addr.source || 'Address'}</span>
                                    </div>
                                    <div className="text-[#8B7355] font-serif text-sm leading-relaxed">
                                      {addr.name && <p className="text-[#D4C5A9] font-semibold">{addr.name}</p>}
                                      <p>{addr.address || addr.line1 || ''}</p>
                                      {(addr.line2) && <p>{addr.line2}</p>}
                                      <p>
                                        {addr.city || ''}{addr.city && addr.state ? ', ' : ''}{addr.state || ''} {addr.zip || addr.postal_code || ''}
                                      </p>
                                      {addr.country && <p>{addr.country}</p>}
                                    </div>
                                    {addr.email && (
                                      <p className="text-[#5A4A3A] font-serif text-[10px] mt-2 flex items-center gap-1"><Mail size={9} /> {addr.email}</p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {/* ─── Loyalty & Gift Cards Tab ───────────────── */}
                        {activeTab === 'loyalty' && (
                          <div className="grid sm:grid-cols-2 gap-6">
                            {/* Loyalty Points */}
                            <div>
                              <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-3 flex items-center gap-2">
                                <Award size={14} /> Loyalty Points
                              </h4>
                              <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30 mb-3">
                                <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase mb-1">Balance</p>
                                <p className="text-purple-400 font-serif text-2xl font-bold">{summary.loyaltyPoints.toLocaleString()} pts</p>
                                {summary.loyaltyPoints > 0 && (
                                  <p className="text-[#5A4A3A] font-serif text-[10px] mt-1">
                                    Worth ~{formatCurrency(summary.loyaltyPoints * 10)} in rewards
                                  </p>
                                )}
                              </div>
                              {/* Recent loyalty transactions */}
                              <div className="space-y-1.5">
                                {loyaltyData
                                  .filter(l => l.email === customer.email)
                                  .slice(0, 5)
                                  .map((entry, idx) => (
                                    <div key={idx} className="flex items-center justify-between bg-[#0D0D0D] rounded px-3 py-2 border border-[#3E2723]/20">
                                      <span className="text-[#8B7355] font-serif text-[10px] capitalize">{(entry as any).description || entry.type}</span>
                                      <span className={`font-serif text-xs font-bold ${entry.points >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                        {entry.points >= 0 ? '+' : ''}{entry.points}
                                      </span>
                                    </div>
                                  ))}
                                {loyaltyData.filter(l => l.email === customer.email).length === 0 && (
                                  <p className="text-[#5A4A3A] font-serif text-xs text-center py-4">No loyalty activity</p>
                                )}
                              </div>
                            </div>

                            {/* Gift Cards */}
                            <div>
                              <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-3 flex items-center gap-2">
                                <Gift size={14} /> Gift Cards
                              </h4>
                              <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30 mb-3">
                                <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase mb-1">Total Balance</p>
                                <p className="text-pink-400 font-serif text-2xl font-bold">{formatCurrency(summary.giftCardBalance)}</p>
                                <p className="text-[#5A4A3A] font-serif text-[10px] mt-1">
                                  {summary.giftCards.length} gift card{summary.giftCards.length !== 1 ? 's' : ''}
                                </p>
                              </div>
                              <div className="space-y-1.5">
                                {summary.giftCards.map((gc, idx) => (
                                  <div key={idx} className="flex items-center justify-between bg-[#0D0D0D] rounded px-3 py-2 border border-[#3E2723]/20">
                                    <div>
                                      <span className="text-[#D4C5A9] font-mono text-[10px]">{gc.code}</span>
                                      <span className={`ml-2 text-[8px] font-serif tracking-wider uppercase px-1.5 py-0.5 rounded-full ${
                                        gc.status === 'active' ? 'bg-emerald-900/20 border border-emerald-500/20 text-emerald-400' : 'bg-[#3E2723]/20 border border-[#3E2723]/30 text-[#5A4A3A]'
                                      }`}>{gc.status}</span>
                                    </div>
                                    <span className="text-[#C9A961] font-serif text-xs font-bold">{formatCurrency(gc.current_balance)}</span>
                                  </div>
                                ))}
                                {summary.giftCards.length === 0 && (
                                  <p className="text-[#5A4A3A] font-serif text-xs text-center py-4">No gift cards</p>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* ─── Admin Notes Tab ────────────────────────── */}
                        {activeTab === 'notes' && (
                          <div>
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase flex items-center gap-2">
                                <StickyNote size={14} /> Admin Notes
                              </h4>
                              {editingNotes !== customer.id && (
                                <button
                                  onClick={() => { setEditingNotes(customer.id); setNotesText(meta?.admin_notes || ''); }}
                                  className="px-3 py-1.5 rounded-lg border border-[#3E2723] text-[#8B7355] hover:border-[#C9A961]/30 hover:text-[#C9A961] font-serif text-[10px] tracking-[0.15em] uppercase transition-all"
                                >
                                  {meta?.admin_notes ? 'Edit Notes' : 'Add Notes'}
                                </button>
                              )}
                            </div>

                            {editingNotes === customer.id ? (
                              <div className="space-y-3">
                                <textarea
                                  value={notesText}
                                  onChange={e => setNotesText(e.target.value)}
                                  placeholder="Add internal notes about this customer (e.g., preferences, issues, special requests)..."
                                  rows={6}
                                  autoFocus
                                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder:text-[#3E2723] resize-y"
                                />
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => setEditingNotes(null)}
                                    className="px-4 py-2 rounded-lg border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase hover:border-[#5A4A3A] transition-all"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    onClick={() => saveNotes(customer.id)}
                                    disabled={savingNotes}
                                    className="px-4 py-2 rounded-lg bg-[#C9A961] text-[#1A1A1A] font-serif text-xs tracking-[0.15em] uppercase font-bold hover:bg-[#D4B872] transition-all disabled:opacity-50 flex items-center gap-2"
                                  >
                                    {savingNotes ? <><Loader2 size={12} className="animate-spin" /> Saving...</> : <><Check size={12} /> Save Notes</>}
                                  </button>
                                </div>
                              </div>
                            ) : meta?.admin_notes ? (
                              <div className="bg-[#0D0D0D] rounded-lg p-4 border border-[#3E2723]/30">
                                <p className="text-[#D4C5A9] font-serif text-sm whitespace-pre-wrap leading-relaxed">{meta.admin_notes}</p>
                                {meta.updated_at && (
                                  <p className="text-[#5A4A3A] font-serif text-[10px] mt-3">
                                    Last updated {new Date(meta.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <div className="text-center py-8 bg-[#0D0D0D] rounded-lg border border-[#3E2723]/30">
                                <StickyNote size={32} className="text-[#3E2723] mx-auto mb-3" />
                                <p className="text-[#5A4A3A] font-serif text-sm">No admin notes yet</p>
                                <p className="text-[#3E2723] font-serif text-xs mt-1">Click "Add Notes" to add internal notes about this customer.</p>
                              </div>
                            )}
                          </div>
                        )}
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
              Showing {filteredCustomers.length} of {customerSummaries.length} customers
            </p>
            <p className="text-[#5A4A3A] font-serif text-xs">
              Combined: <span className="text-[#C9A961] font-bold">{formatCurrency(filteredCustomers.reduce((s, c) => s + c.totalSpent, 0))}</span>
            </p>
          </div>
        </div>
      )}

      {/* Email Campaign Modal */}
      <EmailCampaignModal
        isOpen={showCampaignModal}
        onClose={() => setShowCampaignModal(false)}
        customers={campaignCustomerData}
        onCampaignSent={() => {}}
        preSelectedIds={campaignPreSelectedIds}
      />

      {/* Campaign History Panel */}
      <CampaignHistoryPanel
        isOpen={showCampaignHistory}
        onClose={() => setShowCampaignHistory(false)}
      />

      {/* VIP Settings Panel Modal */}
      <VipSettingsPanel
        isOpen={showVipSettings}
        onClose={() => setShowVipSettings(false)}
        onRulesUpdated={handleRulesUpdated}
        matchMode={vipMatchMode}
        onMatchModeChange={setVipMatchMode}
      />
    </AdminLayout>
  );
}
