import React from 'react';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import SEOHead from '@/components/SEOHead';
import { ArrowRight, Flame, Wind, Clock, Award, Leaf, Eye } from 'lucide-react';

export default function CraftPage() {
  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <SEOHead
        title="The Craft | Our Story"
        description="Discover the art behind Webb's Cigars. Hand-rolled in Houston, Texas using the traditional entubado technique. Learn about our selective leaf sourcing and master craftsmanship."
        canonicalPath="/craft"
      />
      <Header />
      <CartDrawer />

      {/* Hero */}
      <section className="relative pt-28 lg:pt-36 pb-20 overflow-hidden">
        <div className="absolute inset-0 opacity-15">
          <img src="https://d64gsuwffb70l.cloudfront.net/69af94019892aa601e15a269_1773114556228_71c95366.png" alt="" className="w-full h-full object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0D0D0D] via-[#0D0D0D]/80 to-[#0D0D0D]" />
        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">THE WEBB'S STORY</p>
          <h1 className="font-serif text-4xl lg:text-6xl text-white tracking-wide mb-6">
            The <span className="text-[#C9A961]">Craft</span>
          </h1>
          <div className="w-16 h-[1px] bg-[#C9A961] mx-auto my-6" />
          <p className="font-serif text-lg text-[#8B7355] max-w-2xl mx-auto leading-relaxed">
            Every Webb's cigar begins with a vision: to create the finest large ring gauge cigar ever rolled in Texas. A vision born on the open road.
          </p>
        </div>
      </section>

      {/* Origin Story */}
      <section className="py-20 bg-[#1A1A1A]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="font-serif text-3xl text-white mb-8">Born on the <span className="text-[#C9A961]">Open Road</span></h2>
              <div className="space-y-6 font-serif text-[#8B7355] leading-relaxed">
                <p>
                  Originally created for riders seeking a large ring cigar with Cuban character, Webb's 72 Ring Cigars are hand-rolled in Houston, Texas using the traditional entubado technique.
                </p>
                <p>
                  What started as a passion project became a pursuit of perfection. We spent years sourcing the finest leaves from Honduras, Nicaragua, and the Dominican Republic, testing blends, and perfecting our technique.
                </p>
                <p>
                  Selective leaf sourcing and limited production make Webb's a rare cigar experience. The result is the Webb's 72 — a cigar unlike anything else on the market. At 72 ring gauge, it demands respect. It demands skill to roll. And it delivers an experience that smaller cigars simply cannot match.
                </p>
              </div>
              <div className="mt-8 p-6 bg-[#0D0D0D] border border-[#C9A961]/20 rounded-lg">
                <blockquote className="font-serif text-[#C9A961] italic text-lg">
                  "72 Ring. No Apologies."
                </blockquote>
              </div>
            </div>
            <img src="https://d64gsuwffb70l.cloudfront.net/69af94019892aa601e15a269_1773114480699_c0fcb4d2.png" alt="Webb's Cigar" className="w-full rounded-lg" />
          </div>
        </div>
      </section>

      {/* Entubado Technique */}
      <section className="py-20 bg-[#0D0D0D]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <img src="https://d64gsuwffb70l.cloudfront.net/69af94019892aa601e15a269_1773114483235_df2193a5.png" alt="Entubado Technique" className="w-full rounded-lg order-2 lg:order-1" />
            <div className="order-1 lg:order-2">
              <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">THE TECHNIQUE</p>
              <h2 className="font-serif text-3xl text-white mb-8">The Entubado <span className="text-[#C9A961]">Method</span></h2>
              <div className="space-y-6 font-serif text-[#8B7355] leading-relaxed">
                <p>
                  The entubado rolling technique is one of the most demanding methods in cigar making. Unlike the more common accordion or book method, entubado requires each individual filler leaf to be rolled into a small tube before being bundled together.
                </p>
                <p>
                  This creates tiny channels throughout the cigar's core, allowing air to flow freely and evenly. The result is a remarkably smooth draw and an incredibly slow, even burn — essential qualities for a cigar of this magnitude.
                </p>
                <p>
                  At 72 ring gauge, the entubado technique becomes even more critical. Only the most experienced torcedores can achieve the precision required to roll a cigar this large while maintaining the perfect draw and burn characteristics that define the Webb's experience.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Craftsmanship Features */}
      <section className="py-20 bg-[#1A1A1A]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">THE RESULT</p>
            <h2 className="font-serif text-3xl text-white">What Makes Webb's <span className="text-[#C9A961]">Different</span></h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              { icon: <Flame size={28} />, title: 'Slow Burn', desc: 'The entubado technique creates a cigar that burns slowly and evenly — over two hours of uninterrupted smoking pleasure.' },
              { icon: <Wind size={28} />, title: 'Effortless Draw', desc: 'Individual tube-rolled filler leaves create natural channels for a smooth, effortless draw from first light to final inch.' },
              { icon: <Clock size={28} />, title: 'Aged Tobaccos', desc: 'Our tobaccos are aged a minimum of 18 months, developing complex flavors that evolve throughout the smoke.' },
              { icon: <Award size={28} />, title: 'Master Rolled', desc: 'Only the most skilled torcedores can roll a 72 ring gauge cigar using the demanding entubado method.' },
              { icon: <Leaf size={28} />, title: 'Selective Sourcing', desc: 'We hand-select leaves from the finest growing regions in Honduras, Nicaragua, Ecuador, and Mexico.' },
              { icon: <Eye size={28} />, title: 'Quality Control', desc: 'Every cigar passes a rigorous 7-point inspection before earning the Webb\'s band.' },
            ].map((item, i) => (
              <div key={i} className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-8 hover:border-[#C9A961]/30 transition-all duration-500 group luxury-card">
                <div className="text-[#C9A961] mb-4 group-hover:scale-110 transition-transform">{item.icon}</div>
                <h3 className="text-[#C9A961] font-serif text-lg mb-3">{item.title}</h3>
                <p className="text-[#8B7355] font-serif text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Leaf Sourcing */}
      <section className="py-20 bg-[#0D0D0D]">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">SELECTIVE SOURCING</p>
          <h2 className="font-serif text-3xl text-white mb-8">The Finest <span className="text-[#C9A961]">Leaves</span></h2>
          <p className="font-serif text-lg text-[#8B7355] leading-relaxed mb-12">
            We source our tobacco from the most renowned growing regions in the world. Each leaf is hand-selected for its quality, flavor profile, and aging potential.
          </p>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { region: 'Honduras', desc: 'Rich, earthy filler tobaccos from the Jamastran Valley provide the backbone of our blends.' },
              { region: 'Nicaragua', desc: 'Bold, spicy Ligero leaves from Estelí and Jalapa add complexity and strength.' },
              { region: 'Ecuador & Mexico', desc: 'Premium wrapper leaves — from silky Connecticut Shade to dark San Andrés Maduro.' },
            ].map((item, i) => (
              <div key={i} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-8 hover:border-[#C9A961]/30 transition-all luxury-card">
                <h3 className="text-[#C9A961] font-serif text-xl mb-3">{item.region}</h3>
                <p className="text-[#8B7355] font-serif text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Brand Lines */}
      <section className="py-16 bg-[#1A1A1A] border-y border-[#3E2723]/30">
        <div className="max-w-4xl mx-auto px-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            {['Hand Rolled in Texas', 'DAMNEAR PERFECT', '72 Ring. No Apologies.', 'Built for a Bigger Smoke'].map((line, i) => (
              <div key={i}>
                <p className="text-[#C9A961] font-serif text-sm tracking-[0.2em] uppercase">{line}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-[#0D0D0D] text-center">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="font-serif text-3xl text-white mb-6">Experience the <span className="text-[#C9A961]">Difference</span></h2>
          <p className="font-serif text-[#8B7355] max-w-xl mx-auto mb-8">
            From the first light to the final draw, a Webb's cigar delivers what others only promise.
          </p>
          <Link to="/shop" className="inline-flex items-center gap-2 px-10 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all group hover:shadow-[0_0_30px_rgba(201,169,97,0.3)]">
            SHOP THE COLLECTION <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
