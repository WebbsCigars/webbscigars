import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import SEOHead from '@/components/SEOHead';
import { Wine, Coffee, Flame, ArrowRight } from 'lucide-react';

const pairings = [
  {
    category: 'Bourbon',
    icon: <Wine className="text-[#C9A961]" size={32} />,
    description: 'The rich, caramel notes of aged bourbon complement the bold flavors of our Maduro and Habano wraps. A classic pairing for the American cigar aficionado.',
    image: 'https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=800&h=400&fit=crop',
    pairs: [
      { cigar: "Webb's 72 Maduro", drink: 'Woodford Reserve Double Oaked', notes: 'The vanilla and caramel of the bourbon enhance the dark chocolate notes of the Maduro. A rich, decadent pairing.' },
      { cigar: "Webb's 72 Barrel Reserve", drink: "Blanton's Single Barrel", notes: "A natural pairing — our barrel-aged cigar mirrors the oak and vanilla of fine bourbon. Like they were made for each other." },
      { cigar: "Webb's 72 Biker's Cut", drink: 'Wild Turkey Rare Breed', notes: 'Bold meets bold. The high-proof bourbon stands up to the full-bodied Corojo wrapper without flinching.' },
      { cigar: "Webb's 72 Lone Star", drink: 'Garrison Brothers Texas Bourbon', notes: 'Texas bourbon meets Texas cigar. Mesquite and brown sugar in perfect harmony. A true Lone Star pairing.' },
    ]
  },
  {
    category: 'Dark Rum',
    icon: <Flame className="text-[#C9A961]" size={32} />,
    description: "Dark rum's molasses sweetness and tropical depth create an extraordinary pairing with our cigars. The Caribbean meets Texas in every sip and draw.",
    image: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800&h=400&fit=crop',
    pairs: [
      { cigar: "Webb's 72 Midnight Ride", drink: 'Diplomatico Reserva Exclusiva', notes: "The rum's toffee sweetness balances the intense dark roast coffee notes of the Midnight Ride. A midnight indulgence." },
      { cigar: "Webb's 72 Habano", drink: 'Ron Zacapa 23', notes: "Spicy Habano meets smooth, aged rum. The rum's honey notes soften the pepper finish beautifully." },
      { cigar: "Webb's 72 Vintage Reserve", drink: 'El Dorado 15 Year', notes: "Two aged treasures. The rum's dried fruit notes complement the cigar's sweet tobacco character perfectly." },
    ]
  },
  {
    category: 'Espresso',
    icon: <Coffee className="text-[#C9A961]" size={32} />,
    description: 'The intensity of espresso creates a powerful, focused pairing that enhances every nuance of the cigar. For the morning ritual or the after-dinner smoke.',
    image: 'https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?w=800&h=400&fit=crop',
    pairs: [
      { cigar: "Webb's 72 Black Label Reserve", drink: 'Double Ristretto', notes: 'The concentrated espresso amplifies the truffle and dark cocoa notes of our finest cigar. Pure intensity.' },
      { cigar: "Webb's 72 Connecticut", drink: 'Café Latte', notes: 'The creamy latte mirrors the smooth, creamy character of the Connecticut shade wrapper. Elegant simplicity.' },
      { cigar: "Webb's 72 Founder's Edition", drink: 'Ethiopian Single Origin Pour Over', notes: "Fruity, complex coffee meets our most complex cigar. A connoisseur's pairing of the highest order." },
    ]
  }
];

export default function PairingGuide() {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <SEOHead
        title="Cigar Pairing Guide | Bourbon, Rum & Espresso"
        description="Elevate your Webb's cigar experience with our curated pairing guide. Discover the perfect bourbon, dark rum, and espresso pairings for each cigar in our collection."
        canonicalPath="/pairing-guide"
      />
      <Header />
      <CartDrawer />

      {/* Hero */}
      <section className="relative pt-28 lg:pt-36 pb-16">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-3">THE ART OF PAIRING</p>
          <h1 className="font-serif text-3xl lg:text-5xl text-white tracking-wide mb-4">Pairing Guide</h1>
          <p className="font-serif text-lg text-[#8B7355] max-w-2xl leading-relaxed">
            Elevate your Webb's experience with our curated pairing recommendations. From aged bourbon to dark espresso, discover the perfect complement to your cigar.
          </p>
          <div className="w-16 h-[1px] bg-[#C9A961] mt-6" />
        </div>
      </section>

      {/* Category Quick Links */}
      <div className="max-w-7xl mx-auto px-6 mb-12">
        <div className="flex flex-wrap gap-3">
          {pairings.map((section) => (
            <button
              key={section.category}
              onClick={() => {
                const el = document.getElementById(section.category.toLowerCase().replace(' ', '-'));
                el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#1A1A1A] border border-[#3E2723] rounded font-serif text-sm text-[#D4C5A9] hover:border-[#C9A961]/50 hover:text-[#C9A961] transition-all"
            >
              {section.icon && React.cloneElement(section.icon as React.ReactElement, { size: 16 })}
              {section.category}
            </button>
          ))}
        </div>
      </div>

      {/* Pairings */}
      <div className="max-w-7xl mx-auto px-6 pb-20 space-y-24">
        {pairings.map((section, i) => (
          <section key={i} id={section.category.toLowerCase().replace(' ', '-')}>
            {/* Section Header with Image */}
            <div className="relative rounded-lg overflow-hidden mb-10">
              <img src={section.image} alt={section.category} className="w-full h-48 lg:h-64 object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0D0D0D]/90 via-[#0D0D0D]/60 to-transparent" />
              <div className="absolute inset-0 flex items-center px-8 lg:px-12">
                <div>
                  <div className="flex items-center gap-4 mb-3">
                    <div className="w-14 h-14 rounded-full bg-[#3E2723]/50 backdrop-blur-sm flex items-center justify-center">
                      {section.icon}
                    </div>
                    <h2 className="font-serif text-3xl lg:text-4xl text-white">{section.category}</h2>
                  </div>
                  <p className="text-[#8B7355] font-serif text-sm max-w-lg">{section.description}</p>
                </div>
              </div>
            </div>

            {/* Pairing Cards */}
            <div className="grid md:grid-cols-2 gap-6">
              {section.pairs.map((pair, j) => (
                <div key={j} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6 lg:p-8 hover:border-[#C9A961]/30 transition-all luxury-card">
                  <div className="mb-4">
                    <h3 className="text-[#C9A961] font-serif text-lg">{pair.cigar}</h3>
                    <p className="text-[#5A4A3A] font-serif text-xs tracking-wider uppercase mt-1">paired with</p>
                    <p className="text-[#D4C5A9] font-serif text-base mt-0.5">{pair.drink}</p>
                  </div>
                  <div className="w-12 h-[1px] bg-gradient-to-r from-[#C9A961] to-transparent my-4" />
                  <p className="text-[#8B7355] font-serif text-sm leading-relaxed">{pair.notes}</p>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* CTA */}
      <section className="py-16 bg-[#1A1A1A] border-t border-[#3E2723]/30 text-center">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="font-serif text-2xl text-white mb-4">Ready to <span className="text-[#C9A961]">Experience</span> It?</h2>
          <p className="text-[#8B7355] font-serif mb-8">Shop the collection and discover your perfect pairing.</p>
          <Link to="/shop" className="inline-flex items-center gap-2 px-10 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all group">
            SHOP THE COLLECTION <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
