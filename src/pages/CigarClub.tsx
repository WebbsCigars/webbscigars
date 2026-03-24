import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '@/contexts/CartContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import SEOHead from '@/components/SEOHead';
import { Check, Package, Crown, Star, ArrowRight, ShoppingCart, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

const tiers = [
  {
    id: 'sub-rider',
    name: 'Rider',
    price: 4999,
    cigars: 3,
    description: 'The perfect introduction to the Webb\'s experience. Three hand-selected premium cigars delivered to your door every month.',
    features: [
      '3 premium cigars monthly',
      'Tasting notes card',
      'Free shipping',
      'Member pricing on shop',
    ],
  },
  {
    id: 'sub-collector',
    name: 'Collector',
    price: 7999,
    cigars: 5,
    popular: true,
    description: 'For the dedicated aficionado who demands variety. Five cigars including at least one limited edition selection.',
    features: [
      '5 premium cigars monthly',
      'Tasting notes card',
      'Free shipping',
      'Member pricing on shop',
      'Early access to new releases',
      'Quarterly limited edition cigar',
      'Priority event registration',
    ],
  },
  {
    id: 'sub-connoisseur',
    name: 'Connoisseur',
    price: 14999,
    cigars: 10,
    description: 'The ultimate Webb\'s experience. Ten premium cigars plus exclusive merchandise and VIP perks.',
    features: [
      '10 premium cigars monthly',
      'Tasting notes card',
      'Free shipping',
      'Member pricing on shop',
      'Early access to new releases',
      'Monthly limited edition cigar',
      'Exclusive merchandise included',
      'VIP event invitations',
      'Personal cigar concierge',
      'Annual humidor gift',
    ],
  },
];

export default function CigarClub() {
  const { addToCart, cart } = useCart();
  const navigate = useNavigate();

  // Check if a subscription is already in the cart
  const existingSub = cart.find(i => i.item_type === 'subscription');

  const handleSelectTier = (tier: typeof tiers[0]) => {
    addToCart({
      product_id: tier.id,
      name: `The 72 Club — ${tier.name}`,
      price: tier.price,
      item_type: 'subscription',
      sku: `72CLUB-${tier.name.toUpperCase()}`,
      image: 'https://images.unsplash.com/photo-1589647363585-f4a7d3877b10?w=400&h=400&fit=crop',
      metadata: {
        tier_name: tier.name,
        cigars_per_month: tier.cigars,
        recurring: true,
      },
    }, 1);

    toast.success(`${tier.name} subscription added to cart`, {
      description: `$${(tier.price / 100).toFixed(2)}/month · ${tier.cigars} cigars`,
      action: {
        label: 'Checkout',
        onClick: () => navigate('/checkout'),
      },
    });
  };

  const isInCart = (tierId: string) => existingSub?.product_id === tierId;

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <SEOHead
        title="The 72 Club | Monthly Cigar Subscription"
        description="Join the 72 Club — Webb's Cigars monthly subscription. Choose from Rider (3 cigars), Collector (5 cigars), or Connoisseur (10 cigars + exclusive merchandise)."
        canonicalPath="/cigar-club"
      />
      <Header />
      <CartDrawer />

      {/* Hero */}
      <section className="relative pt-28 lg:pt-36 pb-16 overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <img src="https://images.unsplash.com/photo-1589647363585-f4a7d3877b10?w=1920&h=600&fit=crop" alt="" className="w-full h-full object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0D0D0D] via-[#0D0D0D]/90 to-[#0D0D0D]" />
        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <div className="w-16 h-16 rounded-full bg-[#3E2723]/30 border border-[#C9A961]/30 flex items-center justify-center mx-auto mb-6">
            <Package size={28} className="text-[#C9A961]" />
          </div>
          <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">MONTHLY SUBSCRIPTION</p>
          <h1 className="font-serif text-4xl lg:text-6xl text-white tracking-wide mb-6">
            The 72 <span className="text-[#C9A961]">Club</span>
          </h1>
          <div className="w-16 h-[1px] bg-[#C9A961] mx-auto my-6" />
          <p className="font-serif text-lg text-[#8B7355] max-w-2xl mx-auto leading-relaxed">
            Premium Webb's cigars delivered to your door every month. Hand-selected by our master blenders. Choose your tier and pay securely at checkout.
          </p>
        </div>
      </section>

      {/* Tiers */}
      <section className="pb-20 max-w-7xl mx-auto px-6">
        <div className="grid md:grid-cols-3 gap-8">
          {tiers.map((tier) => {
            const inCart = isInCart(tier.id);

            return (
              <div
                key={tier.name}
                className={`relative bg-[#1A1A1A] border rounded-lg overflow-hidden transition-all luxury-card ${
                  inCart ? 'border-[#C9A961] ring-1 ring-[#C9A961]/30' :
                  tier.popular ? 'border-[#C9A961] lg:scale-[1.03]' : 'border-[#3E2723]/50 hover:border-[#C9A961]/30'
                }`}
              >
                {tier.popular && !inCart && (
                  <div className="bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] text-center py-2 font-serif text-xs tracking-[0.3em] uppercase font-bold">
                    Most Popular
                  </div>
                )}
                {inCart && (
                  <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white text-center py-2 font-serif text-xs tracking-[0.3em] uppercase font-bold flex items-center justify-center gap-2">
                    <Check size={14} /> In Your Cart
                  </div>
                )}
                <div className="p-8">
                  <h3 className="text-[#C9A961] font-serif text-2xl mb-2">{tier.name}</h3>
                  <p className="text-[#8B7355] font-serif text-sm mb-6 leading-relaxed">{tier.description}</p>
                  <div className="mb-6">
                    <span className="text-white font-serif text-4xl">${(tier.price / 100).toFixed(2)}</span>
                    <span className="text-[#8B7355] font-serif text-sm">/month</span>
                  </div>
                  <div className="flex items-center gap-2 mb-6 pb-6 border-b border-[#3E2723]/50">
                    <Package size={18} className="text-[#C9A961]" />
                    <span className="text-[#D4C5A9] font-serif">{tier.cigars} cigars per month</span>
                    {tier.name === 'Connoisseur' && (
                      <span className="text-[#C9A961] font-serif text-xs">+ merch</span>
                    )}
                  </div>
                  <ul className="space-y-3 mb-8">
                    {tier.features.map((f, i) => (
                      <li key={i} className="flex items-start gap-3">
                        <Check size={14} className="text-[#C9A961] flex-shrink-0 mt-0.5" />
                        <span className="text-[#8B7355] font-serif text-sm">{f}</span>
                      </li>
                    ))}
                  </ul>

                  {inCart ? (
                    <div className="space-y-2">
                      <button
                        onClick={() => navigate('/checkout')}
                        className="w-full py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded transition-all hover:from-[#D4B872] hover:to-[#B8994D] hover:shadow-[0_0_20px_rgba(201,169,97,0.3)] flex items-center justify-center gap-2"
                      >
                        <Sparkles size={14} /> Proceed to Checkout
                      </button>
                      <button
                        onClick={() => handleSelectTier(tier)}
                        className="w-full py-2 text-[#5A4A3A] font-serif text-xs hover:text-[#8B7355] transition-colors"
                      >
                        Already selected
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleSelectTier(tier)}
                      className={`w-full py-3.5 font-serif font-bold text-xs tracking-[0.2em] uppercase rounded transition-all flex items-center justify-center gap-2 ${
                        tier.popular
                          ? 'bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] hover:from-[#D4B872] hover:to-[#B8994D] hover:shadow-[0_0_20px_rgba(201,169,97,0.3)]'
                          : 'border border-[#C9A961]/50 text-[#C9A961] hover:bg-[#C9A961]/10'
                      }`}
                    >
                      <ShoppingCart size={14} /> Add to Cart — ${(tier.price / 100).toFixed(2)}/mo
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Payment info */}
        <div className="mt-12 max-w-2xl mx-auto text-center">
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
            <div className="flex items-center justify-center gap-2 mb-3">
              <Crown size={16} className="text-[#C9A961]" />
              <p className="text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase">Secure Payment</p>
            </div>
            <p className="text-[#8B7355] font-serif text-sm leading-relaxed">
              Your first month is charged at checkout via secure Stripe payment. You can add cigars, event tickets, and your subscription all in one order. Cancel or change your tier anytime.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-[#1A1A1A]">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">HOW IT WORKS</p>
            <h2 className="font-serif text-2xl lg:text-3xl text-white">Simple. Premium. <span className="text-[#C9A961]">Delivered.</span></h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Choose Your Tier', desc: 'Select the subscription level that fits your smoking preferences and add it to your cart.' },
              { step: '02', title: 'Pay Securely', desc: 'Check out with your cigars, events, and subscription all in one secure Stripe payment.' },
              { step: '03', title: 'Enjoy Monthly', desc: 'Receive your curated box at your door with tasting notes and pairing suggestions every month.' },
            ].map((item, i) => (
              <div key={i} className="text-center">
                <div className="text-[#C9A961] font-serif text-4xl mb-4 opacity-40">{item.step}</div>
                <h3 className="text-[#C9A961] font-serif text-lg mb-2">{item.title}</h3>
                <p className="text-[#8B7355] font-serif text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
