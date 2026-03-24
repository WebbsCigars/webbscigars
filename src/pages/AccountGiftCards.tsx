import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import AccountLayout from '@/components/AccountLayout';
import {
  CreditCard, Gift, Loader2, ArrowRight, Copy, Check, Eye, EyeOff,
  Clock, ShoppingBag, ChevronDown, ChevronUp
} from 'lucide-react';

interface GiftCard {
  id: string;
  code: string;
  initial_balance: number;
  current_balance: number;
  status: string;
  purchaser_email: string;
  recipient_email: string;
  recipient_name: string;
  recipient_message: string;
  created_at: string;
}

interface Transaction {
  id: string;
  type: string;
  amount: number;
  balance_after: number;
  description: string;
  created_at: string;
}

export default function AccountGiftCards() {
  const { customer } = useAuth();
  const navigate = useNavigate();
  const [giftCards, setGiftCards] = useState<GiftCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [visibleCodes, setVisibleCodes] = useState<Set<string>>(new Set());
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<Record<string, Transaction[]>>({});

  // Balance check
  const [checkCode, setCheckCode] = useState('');
  const [checkResult, setCheckResult] = useState<any>(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState('');

  useEffect(() => {
    if (!customer) return;
    fetchGiftCards();
  }, [customer]);

  const fetchGiftCards = async () => {
    if (!customer) return;
    setLoading(true);

    const { data } = await supabase.functions.invoke('manage-gift-cards', {
      body: { action: 'get-by-email', email: customer.email }
    });

    if (data?.success) {
      setGiftCards(data.giftCards || []);
    }
    setLoading(false);
  };

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const toggleCodeVisibility = (id: string) => {
    setVisibleCodes(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCheckBalance = async () => {
    const code = checkCode.trim().toUpperCase();
    if (!code) { setCheckError('Enter a gift card code.'); return; }
    setChecking(true);
    setCheckError('');
    setCheckResult(null);

    const { data } = await supabase.functions.invoke('manage-gift-cards', {
      body: { action: 'validate', code }
    });

    if (data?.success) {
      setCheckResult(data.giftCard);
    } else {
      setCheckError(data?.error || 'Gift card not found.');
    }
    setChecking(false);
  };

  const toggleExpand = async (gc: GiftCard) => {
    if (expandedCard === gc.id) {
      setExpandedCard(null);
      return;
    }
    setExpandedCard(gc.id);

    // Fetch transactions if not already loaded
    if (!transactions[gc.id]) {
      const { data } = await supabase
        .from('gift_card_transactions')
        .select('*')
        .eq('gift_card_id', gc.id)
        .order('created_at', { ascending: false });
      if (data) {
        setTransactions(prev => ({ ...prev, [gc.id]: data }));
      }
    }
  };

  const maskCode = (code: string) => {
    if (code.length <= 8) return code;
    return code.slice(0, 5) + '****' + code.slice(-4);
  };

  const totalBalance = giftCards.reduce((sum, gc) => sum + (gc.current_balance || 0), 0);
  const activeCards = giftCards.filter(gc => gc.status === 'active' && gc.current_balance > 0);
  const usedCards = giftCards.filter(gc => gc.current_balance === 0 || gc.status !== 'active');

  if (!customer) {
    navigate('/login?redirect=/account/gift-cards');
    return null;
  }

  return (
    <AccountLayout title="Gift Cards" subtitle="View your gift card balances and transaction history">
      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <p className="text-[#5A4A3A] font-serif text-xs tracking-wider uppercase">Total Balance</p>
          <p className="text-[#C9A961] font-serif text-3xl font-bold mt-1">${(totalBalance / 100).toFixed(2)}</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <p className="text-[#5A4A3A] font-serif text-xs tracking-wider uppercase">Active Cards</p>
          <p className="text-white font-serif text-3xl font-bold mt-1">{activeCards.length}</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <p className="text-[#5A4A3A] font-serif text-xs tracking-wider uppercase">Used / Expired</p>
          <p className="text-[#5A4A3A] font-serif text-3xl font-bold mt-1">{usedCards.length}</p>
        </div>
      </div>

      {/* Balance Checker */}
      <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 mb-6">
        <h3 className="text-[#C9A961] font-serif text-sm tracking-wider uppercase mb-3 flex items-center gap-2">
          <CreditCard size={16} /> Check Gift Card Balance
        </h3>
        <div className="flex gap-2">
          <input
            value={checkCode}
            onChange={e => { setCheckCode(e.target.value.toUpperCase()); setCheckError(''); setCheckResult(null); }}
            placeholder="WEBBS-XXXX-XXXX-XXXX"
            className="flex-1 bg-[#0D0D0D] border border-[#3E2723] text-[#C9A961] font-mono text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60 uppercase tracking-wider placeholder:text-[#3E2723]"
          />
          <button
            onClick={handleCheckBalance}
            disabled={checking}
            className="px-6 py-3 bg-[#3E2723]/50 border border-[#3E2723] text-[#C9A961] font-serif text-xs tracking-wider uppercase rounded-lg hover:bg-[#3E2723] transition-all disabled:opacity-40"
          >
            {checking ? <Loader2 size={14} className="animate-spin" /> : 'Check'}
          </button>
        </div>
        {checkError && <p className="text-red-400 font-serif text-xs mt-2">{checkError}</p>}
        {checkResult && (
          <div className="mt-3 bg-[#0D0D0D] border border-[#C9A961]/20 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <span className="text-[#8B7355] font-serif text-xs">Balance</span>
              <span className="text-[#C9A961] font-serif text-lg font-bold">${(checkResult.current_balance / 100).toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-[#5A4A3A] font-serif text-xs">Original Value</span>
              <span className="text-[#5A4A3A] font-serif text-xs">${(checkResult.initial_balance / 100).toFixed(2)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Gift Cards List */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={28} className="animate-spin text-[#C9A961]" />
        </div>
      ) : giftCards.length === 0 ? (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-12 text-center">
          <Gift size={40} className="text-[#3E2723] mx-auto mb-4" />
          <h3 className="text-white font-serif text-lg mb-2">No Gift Cards</h3>
          <p className="text-[#5A4A3A] font-serif text-sm mb-6">
            Purchase a gift card or receive one to see it here.
          </p>
          <Link
            to="/gift-cards"
            className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg"
          >
            <Gift size={14} /> Buy Gift Cards
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Active Cards */}
          {activeCards.length > 0 && (
            <>
              <h3 className="text-[#C9A961] font-serif text-xs tracking-wider uppercase">Active Gift Cards</h3>
              {activeCards.map(gc => (
                <GiftCardItem
                  key={gc.id}
                  gc={gc}
                  isExpanded={expandedCard === gc.id}
                  isVisible={visibleCodes.has(gc.id)}
                  isCopied={copiedCode === gc.code}
                  transactions={transactions[gc.id] || []}
                  onToggleExpand={() => toggleExpand(gc)}
                  onToggleVisibility={() => toggleCodeVisibility(gc.id)}
                  onCopy={() => handleCopy(gc.code)}
                />
              ))}
            </>
          )}

          {/* Used Cards */}
          {usedCards.length > 0 && (
            <>
              <h3 className="text-[#5A4A3A] font-serif text-xs tracking-wider uppercase mt-8">Used / Expired</h3>
              {usedCards.map(gc => (
                <GiftCardItem
                  key={gc.id}
                  gc={gc}
                  isExpanded={expandedCard === gc.id}
                  isVisible={visibleCodes.has(gc.id)}
                  isCopied={copiedCode === gc.code}
                  transactions={transactions[gc.id] || []}
                  onToggleExpand={() => toggleExpand(gc)}
                  onToggleVisibility={() => toggleCodeVisibility(gc.id)}
                  onCopy={() => handleCopy(gc.code)}
                  dimmed
                />
              ))}
            </>
          )}
        </div>
      )}

      {/* Buy Gift Cards CTA */}
      <div className="mt-8 bg-gradient-to-r from-[#C9A961]/10 to-[#A8893D]/5 border border-[#C9A961]/20 rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="text-white font-serif text-lg">Give the Gift of Fine Cigars</h3>
          <p className="text-[#8B7355] font-serif text-sm">Digital gift cards from $25 to $250, delivered instantly.</p>
        </div>
        <Link
          to="/gift-cards"
          className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg"
        >
          <Gift size={14} /> Buy Gift Cards
        </Link>
      </div>
    </AccountLayout>
  );
}

// Sub-component for individual gift card
function GiftCardItem({
  gc, isExpanded, isVisible, isCopied, transactions, onToggleExpand, onToggleVisibility, onCopy, dimmed
}: {
  gc: GiftCard;
  isExpanded: boolean;
  isVisible: boolean;
  isCopied: boolean;
  transactions: Transaction[];
  onToggleExpand: () => void;
  onToggleVisibility: () => void;
  onCopy: () => void;
  dimmed?: boolean;
}) {
  const maskCode = (code: string) => {
    if (code.length <= 8) return code;
    return code.slice(0, 5) + '****' + code.slice(-4);
  };

  return (
    <div className={`bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden ${dimmed ? 'opacity-60' : ''}`}>
      <button
        onClick={onToggleExpand}
        className="w-full flex items-center justify-between p-5 hover:bg-[#3E2723]/10 transition-colors text-left"
      >
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
            gc.current_balance > 0 ? 'bg-[#C9A961]/10' : 'bg-[#3E2723]/20'
          }`}>
            <CreditCard size={20} className={gc.current_balance > 0 ? 'text-[#C9A961]' : 'text-[#5A4A3A]'} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[#D4C5A9] font-mono text-sm tracking-wider">
                {isVisible ? gc.code : maskCode(gc.code)}
              </span>
              <button onClick={e => { e.stopPropagation(); onToggleVisibility(); }} className="text-[#5A4A3A] hover:text-[#8B7355] transition-colors">
                {isVisible ? <EyeOff size={12} /> : <Eye size={12} />}
              </button>
              <button onClick={e => { e.stopPropagation(); onCopy(); }} className="text-[#5A4A3A] hover:text-[#C9A961] transition-colors">
                {isCopied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
              </button>
            </div>
            <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">
              Added {new Date(gc.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              {gc.recipient_name && ` · To: ${gc.recipient_name}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className={`font-serif text-lg font-bold ${gc.current_balance > 0 ? 'text-[#C9A961]' : 'text-[#5A4A3A]'}`}>
              ${(gc.current_balance / 100).toFixed(2)}
            </p>
            <p className="text-[#5A4A3A] font-serif text-[10px]">of ${(gc.initial_balance / 100).toFixed(2)}</p>
          </div>
          {isExpanded ? <ChevronUp size={14} className="text-[#5A4A3A]" /> : <ChevronDown size={14} className="text-[#5A4A3A]" />}
        </div>
      </button>

      {isExpanded && (
        <div className="border-t border-[#3E2723]/30 p-5">
          {/* Balance bar */}
          <div className="mb-4">
            <div className="w-full h-2 bg-[#3E2723]/30 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#C9A961] rounded-full transition-all"
                style={{ width: `${gc.initial_balance > 0 ? (gc.current_balance / gc.initial_balance) * 100 : 0}%` }}
              />
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-[#5A4A3A] font-serif text-[10px]">${(gc.current_balance / 100).toFixed(2)} remaining</span>
              <span className="text-[#5A4A3A] font-serif text-[10px]">${((gc.initial_balance - gc.current_balance) / 100).toFixed(2)} used</span>
            </div>
          </div>

          {/* Details */}
          {gc.recipient_message && (
            <div className="bg-[#0D0D0D] rounded-lg p-3 mb-4 border border-[#3E2723]/20">
              <p className="text-[#5A4A3A] font-serif text-[10px] uppercase tracking-wider mb-1">Personal Message</p>
              <p className="text-[#D4C5A9] font-serif text-sm italic">"{gc.recipient_message}"</p>
            </div>
          )}

          {/* Transactions */}
          {transactions.length > 0 && (
            <div>
              <p className="text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-2">Transaction History</p>
              <div className="space-y-2">
                {transactions.map(tx => (
                  <div key={tx.id} className="flex items-center justify-between bg-[#0D0D0D] rounded-lg p-3 border border-[#3E2723]/20">
                    <div>
                      <p className="text-[#D4C5A9] font-serif text-xs">{tx.description || tx.type}</p>
                      <p className="text-[#5A4A3A] font-serif text-[10px]">
                        {new Date(tx.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                    <span className={`font-serif text-sm font-bold ${tx.type === 'purchase' ? 'text-emerald-400' : 'text-red-400'}`}>
                      {tx.type === 'purchase' ? '+' : '-'}${(tx.amount / 100).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
