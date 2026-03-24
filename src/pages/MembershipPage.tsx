import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import SEOHead from '@/components/SEOHead';
import { Crown, Gift, Calendar, Star, Check, Lock, Wine, Package, Users } from 'lucide-react';

const benefits = [
  { icon: <Gift size={24} />, title: 'Exclusive Cigars', text: 'Access to members-only cigars not available to the public, including pre-release blends and limited runs.' },
  { icon: <Calendar size={24} />, title: 'Event Invitations', text: 'Private invitations to Webb\'s tasting events, cigar dinners, and exclusive gatherings.' },
  { icon: <Star size={24} />, title: 'Early Access', text: 'Be the first to shop new releases and limited editions before they go public.' },
  { icon: <Crown size={24} />, title: 'Members-Only Pricing', text: 'Enjoy special pricing on all products in the Webb\'s collection.' },
  { icon: <Wine size={24} />, title: 'Curated Pairings', text: 'Receive quarterly pairing boxes with cigars matched to premium spirits.' },
  { icon: <Package size={24} />, title: 'Welcome Package', text: 'Receive a premium welcome package including exclusive merchandise and cigars.' },
];

export default function MembershipPage() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <SEOHead
        title="Webb's Lounge | VIP Membership"
        description="Join the Webb's Lounge — an exclusive VIP membership for cigar aficionados. Receive exclusive cigars, event invitations, and early access to limited releases."
        canonicalPath="/membership"
      />
      <Header />
      <CartDrawer />

      {/* Hero */}
      <section className="relative pt-28 lg:pt-36 pb-20 overflow-hidden">
        <div className="absolute inset-0 opacity-15">
          <img src="https://d64gsuwffb70l.cloudfront.net/69af94019892aa601e15a269_1773114555878_8ad2a167.png" alt="" className="w-full h-full object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0D0D0D] via-[#0D0D0D]/80 to-[#0D0D0D]" />
        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <div className="w-20 h-20 rounded-full bg-[#3E2723]/30 border border-[#C9A961]/30 flex items-center justify-center mx-auto mb-8">
            <Crown size={36} className="text-[#C9A961]" />
          </div>
          <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">EXCLUSIVE ACCESS</p>
          <h1 className="font-serif text-4xl lg:text-6xl text-white tracking-wide mb-6">
            Webb's <span className="text-[#C9A961]">Lounge</span>
          </h1>
          <div className="w-16 h-[1px] bg-[#C9A961] mx-auto my-6" />
          <p className="font-serif text-lg text-[#8B7355] max-w-2xl mx-auto leading-relaxed">
            Join an exclusive circle of cigar aficionados who appreciate the finer things. The Webb's Lounge is more than a membership — it's an experience reserved for those who demand the best.
          </p>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-20 bg-[#1A1A1A]">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">MEMBERSHIP</p>
            <h2 className="font-serif text-2xl lg:text-3xl text-white">Member <span className="text-[#C9A961]">Benefits</span></h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {benefits.map((b, i) => (
              <div key={i} className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-8 hover:border-[#C9A961]/30 transition-all luxury-card group">
                <div className="text-[#C9A961] mb-4 group-hover:scale-110 transition-transform">{b.icon}</div>
                <h3 className="text-[#C9A961] font-serif text-lg mb-2">{b.title}</h3>
                <p className="text-[#8B7355] font-serif text-sm leading-relaxed">{b.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Membership Tiers */}
      <section className="py-20 bg-[#0D0D0D]">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="font-serif text-2xl lg:text-3xl text-white">Membership is <span className="text-[#C9A961]">Invitation Only</span></h2>
            <p className="font-serif text-[#8B7355] mt-4 max-w-xl mx-auto">
              The Webb's Lounge maintains an exclusive membership. Submit your application below and our team will review it personally.
            </p>
          </div>

          <div className="bg-[#1A1A1A] border border-[#C9A961]/20 rounded-lg p-8 lg:p-12 max-w-lg mx-auto">
            <div className="flex items-center justify-center gap-2 mb-6">
              <Lock size={16} className="text-[#C9A961]" />
              <p className="text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase">Application</p>
            </div>

            {submitted ? (
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/30 flex items-center justify-center mx-auto mb-6">
                  <Check size={32} className="text-[#C9A961]" />
                </div>
                <h3 className="text-[#C9A961] font-serif text-xl mb-3">Application Received</h3>
                <p className="text-[#8B7355] font-serif leading-relaxed">
                  Thank you for your interest in the Webb's Lounge. Our team will review your application and be in touch within 48 hours.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-[#8B7355] font-serif text-xs tracking-wider uppercase block mb-2">Full Name</label>
                  <input placeholder="Your full name" value={name} onChange={e => setName(e.target.value)} required
                    className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] transition-colors" />
                </div>
                <div>
                  <label className="text-[#8B7355] font-serif text-xs tracking-wider uppercase block mb-2">Email</label>
                  <input placeholder="your@email.com" type="email" value={email} onChange={e => setEmail(e.target.value)} required
                    className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] transition-colors" />
                </div>
                <div>
                  <label className="text-[#8B7355] font-serif text-xs tracking-wider uppercase block mb-2">Phone</label>
                  <input placeholder="(555) 555-5555" type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                    className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] transition-colors" />
                </div>
                <button type="submit" className="w-full py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all hover:shadow-[0_0_20px_rgba(201,169,97,0.3)]">
                  Request Membership
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* CTA to Club */}
      <section className="py-16 bg-[#1A1A1A] border-t border-[#3E2723]/30 text-center">
        <div className="max-w-4xl mx-auto px-6">
          <p className="text-[#8B7355] font-serif mb-4">Looking for a monthly cigar subscription instead?</p>
          <Link to="/cigar-club" className="inline-flex items-center gap-2 text-[#C9A961] font-serif text-sm tracking-wider hover:underline">
            Explore the 72 Club <Star size={14} />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
