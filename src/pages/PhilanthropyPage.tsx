import React from 'react';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import SEOHead from '@/components/SEOHead';
import { Heart, ArrowRight, Users, DollarSign, Calendar } from 'lucide-react';

export default function PhilanthropyPage() {
  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <SEOHead
        title="Philanthropy | Supporting St. Jude"
        description="Webb's Cigars proudly supports St. Jude Children's Research Hospital. Learn about our commitment to giving back and helping children facing serious illnesses."
        canonicalPath="/philanthropy"
      />
      <Header />
      <CartDrawer />

      {/* Hero */}
      <section className="relative pt-28 lg:pt-36 pb-20 overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0 bg-gradient-to-br from-[#C9A961]/20 via-transparent to-[#3E2723]/20" />
        </div>
        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <div className="w-20 h-20 rounded-full bg-[#3E2723]/30 border border-[#C9A961]/30 flex items-center justify-center mx-auto mb-8">
            <Heart size={36} className="text-[#C9A961]" />
          </div>
          <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">GIVING BACK</p>
          <h1 className="font-serif text-4xl lg:text-6xl text-white tracking-wide mb-6">
            Our <span className="text-[#C9A961]">Commitment</span>
          </h1>
          <div className="w-16 h-[1px] bg-[#C9A961] mx-auto my-8" />
        </div>
      </section>

      {/* Main Content */}
      <section className="pb-20">
        <div className="max-w-4xl mx-auto px-6">
          <div className="space-y-8 font-serif text-lg text-[#8B7355] leading-relaxed">
            <p>
              At Webb's Cigars, we believe that success carries a responsibility to give back. That's why we proudly support <span className="text-[#C9A961] font-semibold">St. Jude Children's Research Hospital</span> in their mission to advance treatment and find cures for children facing serious illnesses.
            </p>
            <p>
              St. Jude is leading the way the world understands, treats, and defeats childhood cancer and other life-threatening diseases. No family ever receives a bill from St. Jude for treatment, travel, housing, or food — because all a family should worry about is helping their child live.
            </p>
            <p>
              Webb's Cigars believes in giving back to help advance treatment for children facing serious illnesses. A portion of every Webb's Cigars purchase goes directly to supporting St. Jude's mission. When you enjoy a Webb's cigar, you're not just experiencing a premium smoke — you're helping to give children a fighting chance.
            </p>
          </div>

          {/* Impact Stats */}
          <div className="grid sm:grid-cols-3 gap-6 my-16">
            {[
              { icon: <DollarSign size={24} />, stat: 'Every Purchase', desc: 'A portion of every sale supports St. Jude' },
              { icon: <Calendar size={24} />, stat: 'Annual Events', desc: 'Charity cigar nights and fundraisers' },
              { icon: <Users size={24} />, stat: 'Community', desc: 'Our aficionados making a difference' },
            ].map((item, i) => (
              <div key={i} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6 text-center">
                <div className="text-[#C9A961] flex justify-center mb-3">{item.icon}</div>
                <p className="text-[#C9A961] font-serif text-lg font-bold mb-1">{item.stat}</p>
                <p className="text-[#8B7355] font-serif text-sm">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="space-y-8 font-serif text-lg text-[#8B7355] leading-relaxed">
            <p>
              We also host annual charity events, cigar nights, and fundraisers dedicated to raising awareness and funds for St. Jude. Our community of cigar enthusiasts has come together time and again to make a real difference in the lives of children and families who need it most.
            </p>
          </div>

          {/* Quote */}
          <div className="mt-12 bg-[#1A1A1A] border border-[#C9A961]/20 rounded-lg p-8 lg:p-10">
            <div className="w-8 h-[1px] bg-[#C9A961] mb-6" />
            <blockquote className="font-serif text-xl lg:text-2xl text-[#C9A961] italic leading-relaxed mb-4">
              "Every cigar we roll, every box we ship, carries with it our commitment to something bigger than ourselves."
            </blockquote>
            <p className="text-[#8B7355] font-serif">— The Webb's Cigars Family</p>
          </div>

          {/* CTA */}
          <div className="mt-16 text-center">
            <h2 className="font-serif text-2xl text-white mb-4">Smoke with <span className="text-[#C9A961]">Purpose</span></h2>
            <p className="text-[#8B7355] font-serif mb-8 max-w-xl mx-auto">
              Every Webb's cigar you enjoy helps support children and families in need. Shop the collection and make a difference.
            </p>
            <Link to="/shop" className="inline-flex items-center gap-2 px-10 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all group hover:shadow-[0_0_30px_rgba(201,169,97,0.3)]">
              SHOP & SUPPORT <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
