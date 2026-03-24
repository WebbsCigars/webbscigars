import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/AdminLayout';
import {
  Gift, Search, DollarSign, CreditCard, CheckCircle, XCircle,
  Clock, RefreshCw, Eye, ChevronDown, ChevronUp, Loader2
} from 'lucide-react';

interface GiftCard {
  id: string;
  code: string;
  initial_balance: number;
  current_balance: number;
  purchaser_email: string;
  purchaser_name?: string;
  recipient_email?: string;
  recipient_name?: string;
  message?: string;
  status: string;
  created_at: string;
}

interface GiftCardTransaction {
  id: string;
  gift_card_id: string;
  type: string;
  amount: number;
  order_id?: string;
  description?: string;
  created_at: string;
}

export default function AdminGiftCardsPage() {
  const [cards, setCards] = useState<GiftCard[]>([]);
  const [transactions, setTransactions] = useState<GiftCardTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'depleted' | 'disabled'>('all');
  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    const [cardsRes, txRes] = await Promise.all([
      supabase.from('gift_cards').select('*').order('created_at', { ascending: false }),
      supabase.from('gift_card_transactions').select('*').order('created_at', { ascending: false }),
    ]);
    if (cardsRes.data) setCards(cardsRes.data);
    if (txRes.data) setTransactions(txRes.data);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const toggleStatus = async (card: GiftCard) => {
    const newStatus = card.status === 'active' ? 'disabled' : 'active';
    const { error } = await supabase.from('gift_cards').update({ status: newStatus }).eq('id', card.id);
    if (!error) {
      setCards(prev => prev.map(c => c.id === card.id ? { ...c, status: newStatus } : c));
    }
  };

  const filtered = cards.filter(c => {
    if (statusFilter !== 'all') {
      if (statusFilter === 'depleted') {
        if (c.current_balance > 0 || c.status !== 'active') return false;
      } else if (c.status !== statusFilter) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return c.code.toLowerCase().includes(q) ||
        c.purchaser_email?.toLowerCase().includes(q) ||
        c.recipient_email?.toLowerCase().includes(q) ||
        c.recipient_name?.toLowerCase().includes(q);
    }
    return true;
  });

  const totalIssued = cards.reduce((s, c) => s + c.initial_balance, 0);
  const totalRemaining = cards.filter(c => c.status === 'active').reduce((s, c) => s + c.current_balance, 0);
  const totalRedeemed = totalIssued - totalRemaining;
  const activeCount = cards.filter(c => c.status === 'active' && c.current_balance > 0).length;

  return (
    <AdminLayout title="Gift Cards" subtitle={`${cards.length} gift cards issued`}>
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center gap-2 text-[#8B7355] mb-2"><Gift size={16} /><span className="font-serif text-[10px] tracking-wider uppercase">Total Issued</span></div>
          <p className="text-[#C9A961] font-serif text-2xl font-bold">${(totalIssued / 100).toFixed(2)}</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">{cards.length} cards</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center gap-2 text-emerald-400/70 mb-2"><CheckCircle size={16} /><span className="font-serif text-[10px] tracking-wider uppercase">Active Balance</span></div>
          <p className="text-emerald-400 font-serif text-2xl font-bold">${(totalRemaining / 100).toFixed(2)}</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">{activeCount} active</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center gap-2 text-blue-400/70 mb-2"><CreditCard size={16} /><span className="font-serif text-[10px] tracking-wider uppercase">Redeemed</span></div>
          <p className="text-blue-400 font-serif text-2xl font-bold">${(totalRedeemed / 100).toFixed(2)}</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center gap-2 text-purple-400/70 mb-2"><DollarSign size={16} /><span className="font-serif text-[10px] tracking-wider uppercase">Transactions</span></div>
          <p className="text-purple-400 font-serif text-2xl font-bold">{transactions.length}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
          <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search by code, email, or name..." className="w-full bg-[#1A1A1A] border border-[#3E2723]/50 text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]" />
        </div>
        <div className="flex gap-2">
          {(['all', 'active', 'depleted', 'disabled'] as const).map(status => (
            <button key={status} onClick={() => setStatusFilter(status)} className={`px-3 py-2 rounded-lg font-serif text-[10px] tracking-[0.15em] uppercase transition-all ${statusFilter === status ? 'bg-[#C9A961] text-[#1A1A1A] font-bold' : 'bg-[#1A1A1A] border border-[#3E2723]/50 text-[#8B7355] hover:border-[#C9A961]/30'}`}>
              {status}
            </button>
          ))}
        </div>
        <button onClick={fetchData} className="flex items-center gap-2 px-4 py-2 border border-[#3E2723] text-[#8B7355] rounded-lg hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-xs tracking-wider transition-all">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Cards List */}
      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 size={32} className="text-[#C9A961] animate-spin" /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-12 text-center">
          <Gift size={40} className="text-[#3E2723] mx-auto mb-4" />
          <p className="text-[#8B7355] font-serif text-lg">No gift cards found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(card => {
            const isExpanded = expandedCard === card.id;
            const cardTxs = transactions.filter(t => t.gift_card_id === card.id);
            const usedPercent = card.initial_balance > 0 ? ((card.initial_balance - card.current_balance) / card.initial_balance) * 100 : 0;

            return (
              <div key={card.id} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden hover:border-[#3E2723] transition-colors">
                <div className="p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="font-mono text-sm text-[#C9A961] bg-[#0D0D0D] border border-[#3E2723] px-3 py-1 rounded tracking-wider">{card.code}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-serif font-bold tracking-wider uppercase ${
                          card.status === 'active' && card.current_balance > 0 ? 'bg-emerald-900/20 text-emerald-400 border border-emerald-500/20' :
                          card.status === 'disabled' ? 'bg-red-900/20 text-red-400 border border-red-500/20' :
                          'bg-[#3E2723]/30 text-[#5A4A3A] border border-[#3E2723]/50'
                        }`}>
                          {card.status === 'active' && card.current_balance === 0 ? 'Depleted' : card.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[#5A4A3A] font-serif text-xs">
                        <span>From: {card.purchaser_email}</span>
                        {card.recipient_email && <span>To: {card.recipient_email}</span>}
                        <span>{new Date(card.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 flex-shrink-0">
                      <div className="text-right">
                        <p className="text-[#C9A961] font-serif text-lg font-bold">${(card.current_balance / 100).toFixed(2)}</p>
                        <p className="text-[#5A4A3A] font-serif text-[10px]">of ${(card.initial_balance / 100).toFixed(2)}</p>
                      </div>
                      <div className="w-16 h-2 bg-[#0D0D0D] rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-[#C9A961] to-[#A8893D] rounded-full" style={{ width: `${100 - usedPercent}%` }} />
                      </div>
                      <button onClick={() => toggleStatus(card)} className={`p-2 rounded transition-colors ${card.status === 'active' ? 'text-emerald-400 hover:bg-emerald-900/20' : 'text-[#5A4A3A] hover:bg-[#3E2723]/30'}`}>
                        {card.status === 'active' ? <CheckCircle size={18} /> : <XCircle size={18} />}
                      </button>
                      <button onClick={() => setExpandedCard(isExpanded ? null : card.id)} className="p-2 rounded text-[#5A4A3A] hover:text-[#C9A961] transition-colors">
                        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </button>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-[#3E2723]/30 p-5">
                    <div className="grid md:grid-cols-2 gap-6">
                      <div>
                        <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-3">Details</h4>
                        <div className="space-y-2 text-sm font-serif">
                          <div className="flex justify-between"><span className="text-[#8B7355]">Purchaser</span><span className="text-[#D4C5A9]">{card.purchaser_name || card.purchaser_email}</span></div>
                          {card.recipient_name && <div className="flex justify-between"><span className="text-[#8B7355]">Recipient</span><span className="text-[#D4C5A9]">{card.recipient_name}</span></div>}
                          {card.recipient_email && <div className="flex justify-between"><span className="text-[#8B7355]">Recipient Email</span><span className="text-[#D4C5A9]">{card.recipient_email}</span></div>}
                          {card.message && <div className="mt-3 p-3 bg-[#0D0D0D] rounded-lg"><p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase mb-1">Message</p><p className="text-[#8B7355] font-serif text-sm italic">"{card.message}"</p></div>}
                        </div>
                      </div>
                      <div>
                        <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase mb-3">Transactions</h4>
                        {cardTxs.length === 0 ? (
                          <p className="text-[#5A4A3A] font-serif text-sm">No transactions yet</p>
                        ) : (
                          <div className="space-y-2">
                            {cardTxs.map(tx => (
                              <div key={tx.id} className="flex items-center justify-between bg-[#0D0D0D] rounded-lg p-3">
                                <div>
                                  <p className="text-[#D4C5A9] font-serif text-xs capitalize">{tx.type}</p>
                                  <p className="text-[#5A4A3A] font-serif text-[10px]">{new Date(tx.created_at).toLocaleDateString()}</p>
                                </div>
                                <span className={`font-serif text-sm font-bold ${tx.type === 'purchase' ? 'text-emerald-400' : 'text-red-400'}`}>
                                  {tx.type === 'purchase' ? '+' : '-'}${(tx.amount / 100).toFixed(2)}
                                </span>
                              </div>
                            ))}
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
      )}
    </AdminLayout>
  );
}
