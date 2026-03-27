import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useCart } from '@/contexts/CartContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import {
  Gift, CreditCard, Mail, User, MessageSquare, ArrowRight, Check,
  Sparkles, Shield, Clock, Send, Search, Loader2, ChevronDown, ChevronUp
} from 'lucide-react';

interface GiftCardProduct {
  id: string;
  name: string;
  handle: string;
  price: number;
  description: string;
  images: string[];
  metadata: any;
}

const DENOMINATIONS = [
  { value: 2500, label: '$25', tagline: 'A Thoughtful Start', description: 'Perfect for trying a premium single cigar or sampler.', popular: false },
  { value: 5000, label: '$50', tagline: 'The Perfect Gift', description: 'Ideal for a curated selection of hand-rolled cigars.', popular: true },
  { value: 10000, label: '$100', tagline: 'For the Aficionado', description: 'A generous gift for exploring our finest blends.', popular: false },
  { value: 25000, label: '$250', tagline: 'The Connoisseur', description: 'The ultimate gift for the distinguished cigar lover.', popular: false },
];

export default function GiftCardsPage() {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [products, setProducts] = useState<GiftCardProduct[]>([]);
  const [selectedDenom, setSelectedDenom] = useState(5000);
  const [step, setStep] = useState<'select' | 'details' | 'success'>('select');
  const [loading, setLoading] = useState(false);

  // Gift card details form
  const [form, setForm] = useState({
    senderName: '',
    senderEmail: '',
    recipientName: '',
    recipientEmail: '',
    message: '',
    deliveryMethod: 'email' as 'email' | 'self',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Balance checker
  const [balanceCode, setBalanceCode] = useState('');
  const [balanceResult, setBalanceResult] = useState<any>(null);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [balanceError, setBalanceError] = useState('');

  // FAQ
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useEffect(() => {
    const fetchProducts = async () => {
      const { data } = await supabase
        .from('ecom_products')
        .select('*')
        .eq('product_type', 'Gift Card')
        .eq('status', 'active')
        .order('price');
      if (data) setProducts(data);
    };
    fetchProducts();
  }, []);

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!form.senderName.trim()) errors.senderName = 'Your name is required';
    if (!form.senderEmail.trim()) errors.senderEmail = 'Your email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.senderEmail)) errors.senderEmail = 'Invalid email';

    if (form.deliveryMethod === 'email') {
      if (!form.recipientEmail.trim()) errors.recipientEmail = "Recipient's email is required";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.recipientEmail)) errors.recipientEmail = 'Invalid email';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddToCart = () => {
    if (!validateForm()) return;

    let product = products.find(p => p.price === selectedDenom);
    if (!product) {
      // Fallback if gift card products are not initialized in the database yet
      const denomInfo = DENOMINATIONS.find(d => d.value === selectedDenom);
      if (!denomInfo) return;
      
      product = {
        id: `gift-card-${selectedDenom}`,
        name: `${denomInfo.label} Gift Card`,
        handle: `gift-card-${selectedDenom}`,
        price: selectedDenom,
        description: denomInfo.description,
        images: [],
        metadata: {}
      };
    }

    setLoading(true);

    // Store gift card details in localStorage for checkout processing
    const giftCardDetails = {
      senderName: form.senderName,
      senderEmail: form.senderEmail,
      recipientName: form.recipientName,
      recipientEmail: form.recipientEmail,
      message: form.message,
      deliveryMethod: form.deliveryMethod,
      denomination: selectedDenom,
    };

    // Save gift card info keyed by product_id
    const existingGiftCards = JSON.parse(localStorage.getItem('webbs_gift_card_details') || '{}');
    existingGiftCards[product.id] = giftCardDetails;
    localStorage.setItem('webbs_gift_card_details', JSON.stringify(existingGiftCards));

    addToCart({
      product_id: product.id,
      name: product.name,
      price: product.price,
      image: product.images?.[0],
      sku: `GC-${selectedDenom / 100}`,
    }, 1);

    setStep('success');
    setLoading(false);
  };

  const handleCheckBalance = async () => {
    if (!balanceCode.trim()) {
      setBalanceError('Please enter a gift card code.');
      return;
    }
    setBalanceLoading(true);
    setBalanceError('');
    setBalanceResult(null);

    const { data, error } = await supabase.functions.invoke('manage-gift-cards', {
      body: { action: 'check-balance', code: balanceCode.trim() }
    });

    if (error || !data?.success) {
      setBalanceError(data?.error || 'Unable to check balance. Please try again.');
    } else {
      setBalanceResult(data);
    }
    setBalanceLoading(false);
  };

  const faqs = [
    {
      q: 'How are gift cards delivered?',
      a: 'Digital gift cards are delivered instantly via email to the recipient with a unique redemption code. You can also choose to receive the code yourself and share it personally.'
    },
    {
      q: 'Do gift cards expire?',
      a: "No, Webb's Cigars gift cards never expire. The recipient can use them at any time."
    },
    {
      q: 'Can I use a gift card with other discounts?',
      a: 'Yes! Gift cards can be combined with promo codes and loyalty rewards at checkout for maximum savings.'
    },
    {
      q: 'What if my order total is less than the gift card balance?',
      a: 'The remaining balance stays on the gift card and can be used for future purchases.'
    },
    {
      q: 'Can I check my gift card balance?',
      a: 'Yes, use the balance checker on this page or enter your code at checkout to see your remaining balance.'
    },
    {
      q: 'Can I send a gift card to myself?',
      a: 'Absolutely! Select "Send to myself" during purchase and the code will be delivered to your email.'
    },
  ];

  const selectedInfo = DENOMINATIONS.find(d => d.value === selectedDenom);

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <Header />
      <CartDrawer />

      {/* Hero */}
      <section className="relative pt-28 lg:pt-36 pb-16 lg:pb-24 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#1A1A1A] via-[#0D0D0D] to-[#0D0D0D]" />
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(#C9A961 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
        <div className="relative max-w-5xl mx-auto px-6 text-center">
          <div className="inline-flex items-center gap-2 bg-[#C9A961]/10 border border-[#C9A961]/20 rounded-full px-5 py-2 mb-6">
            <Gift size={14} className="text-[#C9A961]" />
            <span className="text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase">Digital Gift Cards</span>
          </div>
          <h1 className="font-serif text-4xl lg:text-6xl text-white tracking-wide mb-6 leading-tight">
            Give the Gift of<br />
            <span className="text-[#C9A961]">Premium Cigars</span>
          </h1>
          <p className="text-[#8B7355] font-serif text-lg max-w-2xl mx-auto leading-relaxed">
            The perfect present for the cigar aficionado in your life. Delivered instantly via email with a unique redemption code. Never expires.
          </p>
        </div>
      </section>

      {/* Gift Card Selection */}
      <section className="max-w-6xl mx-auto px-6 pb-20">
        {step === 'select' && (
          <>
            {/* Denomination Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
              {DENOMINATIONS.map((denom) => (
                <button
                  key={denom.value}
                  onClick={() => setSelectedDenom(denom.value)}
                  className={`relative group text-left rounded-xl border-2 p-6 transition-all duration-300 ${
                    selectedDenom === denom.value
                      ? 'border-[#C9A961] bg-gradient-to-br from-[#C9A961]/10 to-[#1A1A1A] shadow-[0_0_30px_rgba(201,169,97,0.15)]'
                      : 'border-[#3E2723]/50 bg-[#1A1A1A] hover:border-[#C9A961]/40 hover:bg-[#1A1A1A]/80'
                  }`}
                >
                  {denom.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#C9A961] text-[#0D0D0D] text-[10px] font-serif font-bold tracking-[0.2em] uppercase px-4 py-1 rounded-full">
                      Most Popular
                    </div>
                  )}

                  {/* Card visual */}
                  <div className={`relative w-full aspect-[1.6/1] rounded-lg mb-4 overflow-hidden ${
                    selectedDenom === denom.value
                      ? 'bg-gradient-to-br from-[#C9A961]/20 via-[#2A1F1A] to-[#1A1A1A]'
                      : 'bg-gradient-to-br from-[#2A1F1A] via-[#1A1A1A] to-[#0D0D0D]'
                  } border border-[#3E2723]/50`}>
                    <div className="absolute top-3 left-3">
                      <p className="text-[#C9A961] font-serif text-[8px] tracking-[0.3em] uppercase">Webb's Cigars</p>
                    </div>
                    <div className="absolute top-3 right-3">
                      <CreditCard size={14} className="text-[#C9A961]/40" />
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className={`font-serif text-4xl font-bold ${
                        selectedDenom === denom.value ? 'text-[#C9A961]' : 'text-[#C9A961]/60'
                      }`}>
                        {denom.label}
                      </span>
                    </div>
                    <div className="absolute bottom-3 left-3 right-3 flex justify-between items-end">
                      <p className="text-[#5A4A3A] text-[8px] tracking-[0.15em]">GIFT CARD</p>
                      <div className="flex gap-1">
                        {[...Array(4)].map((_, i) => (
                          <div key={i} className="w-1.5 h-1.5 rounded-full bg-[#C9A961]/20" />
                        ))}
                      </div>
                    </div>
                  </div>

                  <h3 className={`font-serif text-sm tracking-wider mb-1 ${
                    selectedDenom === denom.value ? 'text-[#C9A961]' : 'text-[#D4C5A9]'
                  }`}>
                    {denom.tagline}
                  </h3>
                  <p className="text-[#8B7355] font-serif text-xs leading-relaxed">
                    {denom.description}
                  </p>

                  {/* Selection indicator */}
                  {selectedDenom === denom.value && (
                    <div className="absolute top-4 right-4 w-6 h-6 rounded-full bg-[#C9A961] flex items-center justify-center">
                      <Check size={14} className="text-[#0D0D0D]" />
                    </div>
                  )}
                </button>
              ))}
            </div>

            {/* Continue button */}
            <div className="text-center">
              <button
                onClick={() => setStep('details')}
                className="inline-flex items-center gap-3 px-12 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all group shadow-[0_4px_20px_rgba(201,169,97,0.3)]"
              >
                <Gift size={16} />
                Continue with {selectedInfo?.label} Gift Card
                <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </>
        )}

        {step === 'details' && (
          <div className="max-w-3xl mx-auto">
            <button
              onClick={() => setStep('select')}
              className="text-[#8B7355] font-serif text-sm hover:text-[#C9A961] transition-colors mb-8 flex items-center gap-2"
            >
              <ArrowRight size={14} className="rotate-180" /> Change denomination
            </button>

            <div className="grid lg:grid-cols-5 gap-8">
              {/* Form */}
              <div className="lg:col-span-3">
                <div className="bg-[#1A1A1A] rounded-xl border border-[#3E2723]/50 p-6 lg:p-8">
                  <h2 className="text-[#C9A961] font-serif text-lg tracking-wider mb-6">Gift Card Details</h2>

                  {/* Delivery method toggle */}
                  <div className="flex gap-3 mb-6">
                    <button
                      onClick={() => setForm({ ...form, deliveryMethod: 'email' })}
                      className={`flex-1 py-3 rounded-lg font-serif text-xs tracking-wider uppercase border transition-all flex items-center justify-center gap-2 ${
                        form.deliveryMethod === 'email'
                          ? 'bg-[#C9A961]/10 border-[#C9A961] text-[#C9A961]'
                          : 'bg-[#0D0D0D] border-[#3E2723] text-[#8B7355] hover:border-[#5A4A3A]'
                      }`}
                    >
                      <Send size={14} /> Send to Someone
                    </button>
                    <button
                      onClick={() => setForm({ ...form, deliveryMethod: 'self' })}
                      className={`flex-1 py-3 rounded-lg font-serif text-xs tracking-wider uppercase border transition-all flex items-center justify-center gap-2 ${
                        form.deliveryMethod === 'self'
                          ? 'bg-[#C9A961]/10 border-[#C9A961] text-[#C9A961]'
                          : 'bg-[#0D0D0D] border-[#3E2723] text-[#8B7355] hover:border-[#5A4A3A]'
                      }`}
                    >
                      <User size={14} /> Send to Myself
                    </button>
                  </div>

                  {/* Sender info */}
                  <div className="space-y-4 mb-6">
                    <p className="text-[#8B7355] font-serif text-xs tracking-wider uppercase">Your Information</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <div className="relative">
                          <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
                          <input
                            value={form.senderName}
                            onChange={e => { setForm({ ...form, senderName: e.target.value }); setFormErrors({ ...formErrors, senderName: '' }); }}
                            placeholder="Your Name *"
                            className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
                          />
                        </div>
                        {formErrors.senderName && <p className="text-red-400 text-xs font-serif mt-1">{formErrors.senderName}</p>}
                      </div>
                      <div>
                        <div className="relative">
                          <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
                          <input
                            type="email"
                            value={form.senderEmail}
                            onChange={e => { setForm({ ...form, senderEmail: e.target.value }); setFormErrors({ ...formErrors, senderEmail: '' }); }}
                            placeholder="Your Email *"
                            className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
                          />
                        </div>
                        {formErrors.senderEmail && <p className="text-red-400 text-xs font-serif mt-1">{formErrors.senderEmail}</p>}
                      </div>
                    </div>
                  </div>

                  {/* Recipient info */}
                  {form.deliveryMethod === 'email' && (
                    <div className="space-y-4 mb-6">
                      <p className="text-[#8B7355] font-serif text-xs tracking-wider uppercase">Recipient Information</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="relative">
                          <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
                          <input
                            value={form.recipientName}
                            onChange={e => setForm({ ...form, recipientName: e.target.value })}
                            placeholder="Recipient's Name"
                            className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
                          />
                        </div>
                        <div>
                          <div className="relative">
                            <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
                            <input
                              type="email"
                              value={form.recipientEmail}
                              onChange={e => { setForm({ ...form, recipientEmail: e.target.value }); setFormErrors({ ...formErrors, recipientEmail: '' }); }}
                              placeholder="Recipient's Email *"
                              className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
                            />
                          </div>
                          {formErrors.recipientEmail && <p className="text-red-400 text-xs font-serif mt-1">{formErrors.recipientEmail}</p>}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Personal message */}
                  <div className="space-y-4 mb-8">
                    <p className="text-[#8B7355] font-serif text-xs tracking-wider uppercase">Personal Message (Optional)</p>
                    <div className="relative">
                      <MessageSquare size={16} className="absolute left-3 top-3 text-[#5A4A3A]" />
                      <textarea
                        value={form.message}
                        onChange={e => setForm({ ...form, message: e.target.value })}
                        placeholder="Add a personal message to your gift card..."
                        maxLength={200}
                        rows={3}
                        className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all resize-none"
                      />
                    </div>
                    <p className="text-[#3E2723] font-serif text-xs text-right">{form.message.length}/200</p>
                  </div>

                  {/* Add to cart */}
                  <button
                    onClick={handleAddToCart}
                    disabled={loading}
                    className="w-full py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(201,169,97,0.3)]"
                  >
                    {loading ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <>
                        <Gift size={16} />
                        Add {selectedInfo?.label} Gift Card to Cart
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Preview card */}
              <div className="lg:col-span-2">
                <div className="sticky top-32">
                  <p className="text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-4 text-center">Preview</p>
                  <div className="relative bg-gradient-to-br from-[#2A1F1A] via-[#1A1A1A] to-[#0D0D0D] border-2 border-[#C9A961]/40 rounded-2xl p-8 overflow-hidden shadow-[0_8px_40px_rgba(201,169,97,0.15)]">
                    {/* Decorative elements */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#C9A961]/5 rounded-full -translate-y-1/2 translate-x-1/2" />
                    <div className="absolute bottom-0 left-0 w-24 h-24 bg-[#C9A961]/5 rounded-full translate-y-1/2 -translate-x-1/2" />

                    <div className="relative">
                      <div className="flex justify-between items-start mb-8">
                        <div>
                          <p className="text-[#C9A961] font-serif text-[10px] tracking-[0.4em] uppercase">Webb's Cigars</p>
                          <p className="text-[#5A4A3A] font-serif text-[8px] tracking-[0.2em] mt-0.5">GIFT CARD</p>
                        </div>
                        <Gift size={20} className="text-[#C9A961]/40" />
                      </div>

                      <p className="font-serif text-5xl font-bold text-[#C9A961] mb-2">{selectedInfo?.label}</p>
                      <p className="text-[#8B7355] font-serif text-sm mb-6">{selectedInfo?.tagline}</p>

                      {form.recipientName && (
                        <div className="mb-4">
                          <p className="text-[#5A4A3A] text-[10px] tracking-[0.2em] uppercase mb-1">To</p>
                          <p className="text-[#D4C5A9] font-serif text-sm">{form.recipientName}</p>
                        </div>
                      )}

                      {form.message && (
                        <div className="bg-[#0D0D0D]/50 border border-[#3E2723]/30 rounded-lg p-3 mb-4">
                          <p className="text-[#D4C5A9] font-serif text-xs italic leading-relaxed">"{form.message}"</p>
                        </div>
                      )}

                      {form.senderName && (
                        <p className="text-[#8B7355] font-serif text-xs">From {form.senderName}</p>
                      )}

                      <div className="mt-6 pt-4 border-t border-[#3E2723]/30 flex justify-between items-center">
                        <p className="text-[#5A4A3A] text-[8px] tracking-[0.3em] uppercase">Never Expires</p>
                        <div className="flex gap-1">
                          {[...Array(4)].map((_, i) => (
                            <div key={i} className="w-2 h-2 rounded-full bg-[#C9A961]/20" />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 'success' && (
          <div className="max-w-lg mx-auto text-center">
            <div className="bg-[#1A1A1A] rounded-xl border border-[#C9A961]/30 p-10">
              <div className="w-16 h-16 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/30 flex items-center justify-center mx-auto mb-6">
                <Check size={32} className="text-[#C9A961]" />
              </div>
              <h2 className="font-serif text-2xl text-white mb-3">Gift Card Added to Cart!</h2>
              <p className="text-[#8B7355] font-serif text-sm leading-relaxed mb-8">
                Your {selectedInfo?.label} gift card has been added to your cart.
                {form.deliveryMethod === 'email' && form.recipientEmail
                  ? ` After purchase, the gift card code will be sent to ${form.recipientEmail}.`
                  : ' After purchase, the gift card code will be sent to your email.'
                }
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={() => navigate('/cart')}
                  className="px-8 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all"
                >
                  Go to Cart
                </button>
                <button
                  onClick={() => { setStep('select'); setForm({ senderName: '', senderEmail: '', recipientName: '', recipientEmail: '', message: '', deliveryMethod: 'email' }); }}
                  className="px-8 py-4 bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:border-[#C9A961]/50 hover:text-[#C9A961] transition-all"
                >
                  Buy Another
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Features */}
      <section className="border-t border-[#3E2723]/30 py-16">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { icon: <Send size={20} />, title: 'Instant Delivery', desc: 'Sent via email within minutes of purchase' },
              { icon: <Clock size={20} />, title: 'Never Expires', desc: 'Use anytime — no expiration date' },
              { icon: <Shield size={20} />, title: 'Secure & Unique', desc: 'Each card has a unique redemption code' },
              { icon: <Sparkles size={20} />, title: 'Earn Rewards', desc: 'Gift card purchases earn loyalty points' },
            ].map((feat, i) => (
              <div key={i} className="text-center">
                <div className="w-12 h-12 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center mx-auto mb-4 text-[#C9A961]">
                  {feat.icon}
                </div>
                <h3 className="text-[#D4C5A9] font-serif text-sm tracking-wider mb-2">{feat.title}</h3>
                <p className="text-[#8B7355] font-serif text-xs leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Balance Checker */}
      <section className="border-t border-[#3E2723]/30 py-16 lg:py-20">
        <div className="max-w-xl mx-auto px-6">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 bg-[#C9A961]/10 border border-[#C9A961]/20 rounded-full px-4 py-1.5 mb-4">
              <Search size={12} className="text-[#C9A961]" />
              <span className="text-[#C9A961] font-serif text-[10px] tracking-[0.3em] uppercase">Balance Checker</span>
            </div>
            <h2 className="font-serif text-2xl text-white tracking-wide mb-3">Check Your Gift Card Balance</h2>
            <p className="text-[#8B7355] font-serif text-sm">Enter your gift card code below to check the remaining balance.</p>
          </div>

          <div className="bg-[#1A1A1A] rounded-xl border border-[#3E2723]/50 p-6 lg:p-8">
            <div className="flex gap-3">
              <input
                value={balanceCode}
                onChange={e => { setBalanceCode(e.target.value.toUpperCase()); setBalanceError(''); setBalanceResult(null); }}
                placeholder="WEBBS-XXXX-XXXX-XXXX"
                className="flex-1 bg-[#0D0D0D] border border-[#3E2723] text-[#C9A961] font-mono text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60 tracking-wider uppercase placeholder:text-[#3E2723]"
              />
              <button
                onClick={handleCheckBalance}
                disabled={balanceLoading}
                className="px-6 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-wider uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {balanceLoading ? <Loader2 size={14} className="animate-spin" /> : 'Check'}
              </button>
            </div>

            {balanceError && (
              <div className="mt-4 bg-red-900/10 border border-red-400/20 rounded-lg p-4">
                <p className="text-red-400 font-serif text-sm">{balanceError}</p>
              </div>
            )}

            {balanceResult && (
              <div className="mt-4 bg-[#C9A961]/5 border border-[#C9A961]/20 rounded-lg p-6 text-center">
                <p className="text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-2">Remaining Balance</p>
                <p className="font-serif text-4xl font-bold text-[#C9A961] mb-2">
                  ${(balanceResult.balance / 100).toFixed(2)}
                </p>
                <p className="text-[#5A4A3A] font-serif text-xs">
                  Original value: ${(balanceResult.initialBalance / 100).toFixed(2)} &middot;
                  Status: <span className={balanceResult.status === 'active' ? 'text-green-400' : 'text-red-400'}>{balanceResult.status}</span>
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-[#3E2723]/30 py-16 lg:py-20">
        <div className="max-w-2xl mx-auto px-6">
          <h2 className="font-serif text-2xl text-white tracking-wide mb-8 text-center">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <div key={i} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between p-5 text-left"
                >
                  <span className="text-[#D4C5A9] font-serif text-sm pr-4">{faq.q}</span>
                  {openFaq === i ? (
                    <ChevronUp size={16} className="text-[#C9A961] flex-shrink-0" />
                  ) : (
                    <ChevronDown size={16} className="text-[#5A4A3A] flex-shrink-0" />
                  )}
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-5 pt-0">
                    <p className="text-[#8B7355] font-serif text-sm leading-relaxed">{faq.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-[#3E2723]/30 py-16 bg-gradient-to-b from-[#0D0D0D] to-[#1A1A1A]">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <Gift size={32} className="text-[#C9A961] mx-auto mb-4" />
          <h2 className="font-serif text-2xl lg:text-3xl text-white tracking-wide mb-4">
            Not Sure Which Amount?
          </h2>
          <p className="text-[#8B7355] font-serif text-sm leading-relaxed mb-8 max-w-lg mx-auto">
            Our $50 gift card is our most popular choice — enough for a premium cigar experience. 
            But you can't go wrong with any denomination.
          </p>
          <button
            onClick={() => { setSelectedDenom(5000); setStep('select'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            className="inline-flex items-center gap-2 px-10 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all group shadow-[0_4px_20px_rgba(201,169,97,0.3)]"
          >
            <Gift size={16} />
            Browse Gift Cards
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </section>

      <Footer />
    </div>
  );
}
