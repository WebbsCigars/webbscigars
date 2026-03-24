import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AgeVerification from '@/components/AgeVerification';
import CartDrawer from '@/components/CartDrawer';
import ProductCard from '@/components/ProductCard';
import NewsletterPopup from '@/components/NewsletterPopup';
import SEOHead from '@/components/SEOHead';
import { getWebSiteSchema, getLocalBusinessSchema } from '@/lib/seo';
import { useCart } from '@/contexts/CartContext';
import { cigarProducts } from '@/data/products';
import { ArrowRight, Flame, Wind, Clock, Award, Star, ShoppingBag, Crown, Package, MapPin } from 'lucide-react';
function StaticFeaturedCard({
  product
}: {
  product: any;
}) {
  const {
    addToCart
  } = useCart();
  const price = product.variants?.[0]?.price || product.price;
  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const firstVariant = product.variants?.[0];
    addToCart({
      product_id: product.id,
      variant_id: firstVariant?.id || undefined,
      name: product.name,
      variant_title: firstVariant?.title || undefined,
      sku: firstVariant?.sku || product.handle,
      price: firstVariant?.price || product.price,
      image: product.images?.[0]
    });
  };
  return <Link to={`/product/${product.handle}`} className="group block">
      <div className="relative overflow-hidden rounded-lg bg-[#1A1A1A] border border-[#3E2723]/50 hover:border-[#C9A961]/30 transition-all duration-500 luxury-card">
        <div className="relative aspect-[4/5] overflow-hidden">
          <img src={product.images?.[0] || '/placeholder.svg'} alt={product.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0D]/80 via-transparent to-transparent" />
          <div className="absolute top-3 left-3 flex flex-col gap-1.5">
            {product.tags?.includes('limited') && <span className="bg-[#C9A961] text-[#1A1A1A] text-[10px] font-serif font-bold tracking-wider px-2.5 py-1 rounded uppercase">Limited</span>}
            {product.tags?.includes('best-seller') && <span className="bg-[#3E2723] text-[#C9A961] text-[10px] font-serif font-bold tracking-wider px-2.5 py-1 rounded uppercase border border-[#C9A961]/30">Best Seller</span>}
          </div>
          <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-500">
            <button onClick={handleQuickAdd} className="w-full py-3 font-serif font-bold text-xs tracking-[0.2em] uppercase rounded bg-[#C9A961] text-[#1A1A1A] hover:bg-[#D4B872] transition-colors">
              Quick Add
            </button>
          </div>
        </div>
        <div className="p-4">
          {product.metadata?.strength && <p className="text-[#8B7355] text-[10px] tracking-[0.3em] uppercase font-serif mb-1" data-mixed-content="true" data-mixed-content="true">{product.metadata.strength} Body</p>}
          <h3 className="text-[#D4C5A9] font-serif text-sm lg:text-base group-hover:text-[#C9A961] transition-colors line-clamp-1">{product.name}</h3>
          <p className="text-[#C9A961] font-serif text-sm mt-1.5" data-mixed-content="true" data-mixed-content="true">${(price / 100).toFixed(2)}</p>
          {product.metadata?.flavor_notes && <p className="text-[#5A4A3A] text-xs font-serif mt-2 line-clamp-1">{product.metadata.flavor_notes}</p>}
        </div>
      </div>
    </Link>;
}
const AppLayout: React.FC = () => {
  const [featuredProducts, setFeaturedProducts] = useState<any[]>([]);
  const [limitedProducts, setLimitedProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
  useEffect(() => {
    const fetchProducts = async () => {
      const {
        data: featured
      } = await supabase.from('ecom_products').select('*, variants:ecom_product_variants(*)').eq('status', 'active').eq('product_type', 'Cigars').contains('tags', ['featured']).limit(6);
      const {
        data: limited
      } = await supabase.from('ecom_products').select('*, variants:ecom_product_variants(*)').eq('status', 'active').contains('tags', ['limited']).limit(4);
      if (featured && featured.length > 0) setFeaturedProducts(featured);
      if (limited && limited.length > 0) setLimitedProducts(limited);
      setLoading(false);
    };
    fetchProducts();
  }, []);

  // Fallback to static data
  const displayFeatured = featuredProducts.length > 0 ? featuredProducts : cigarProducts.filter(p => p.tags.includes('featured')).slice(0, 6);
  const displayLimited = limitedProducts.length > 0 ? limitedProducts : cigarProducts.filter(p => p.tags.includes('limited'));
  const useStaticCards = featuredProducts.length === 0 && !loading;
  return <div className="min-h-screen bg-[#0D0D0D] text-[#D4C5A9]">
      <SEOHead title="Webb's Cigars | Hand Rolled in Texas | DAMNEAR PERFECT" noSuffix description="Webb's Cigars — Hand-rolled 72 Ring Gauge cigars from Houston, TX. Built for a bigger smoke. A rarer experience. Shop premium cigars crafted using the traditional entubado technique." canonicalPath="/" jsonLd={[getWebSiteSchema(baseUrl), getLocalBusinessSchema(baseUrl)]} />
      <AgeVerification />
      <Header />
      <CartDrawer />
      <NewsletterPopup />

      {/* Hero Section */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden vignette">
        <div className="absolute inset-0">
          <img src="https://d64gsuwffb70l.cloudfront.net/68805874dfbe753c68dde7b4_1773114220946_49c38abf.png" alt="Webb's Cigars" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0D0D0D]/70 via-[#0D0D0D]/30 to-[#0D0D0D]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0D0D0D]/60 via-transparent to-[#0D0D0D]/60" />
        </div>
        <div className="relative z-10 text-center max-w-4xl mx-auto px-6 animate-fade-in-up">
          <img src="https://d64gsuwffb70l.cloudfront.net/68805874dfbe753c68dde7b4_1773114209637_f612f17e.png" alt="Webb's Cigars" className="w-40 sm:w-52 lg:w-80 mx-auto mb-8" />
          <div className="w-24 h-[1px] from-transparent via-[#C9A961] to-transparent mx-auto mb-8 bg-transparent text-xs" />
          <h1 className="font-serif text-4xl lg:text-6xl xl:text-7xl text-white leading-tight tracking-wide">
            A Bigger Smoke.<br />
            <span className="text-[#fbc64a]">A Rarer Experience.</span>
          </h1>
          <p className="font-serif text-base lg:text-lg mt-6 max-w-2xl mx-auto leading-relaxed bg-transparent text-white">
            Originally created for bikers seeking a large ring, high-quality cigar on par with Cuban character, but with the consistency of a Honduran hand-rolled Maduro.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-10">
            <Link to="/shop" className="px-10 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all duration-300 hover:shadow-[0_0_30px_rgba(201,169,97,0.3)]">
              Shop the Collection
            </Link>
            <Link to="/craft" className="px-10 py-4 border border-[#C9A961]/50 text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase rounded hover:bg-[#C9A961]/10 hover:border-[#C9A961] transition-all duration-300">
              Discover the Craft
            </Link>
          </div>
        </div>
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="w-[1px] h-12 bg-gradient-to-b from-[#C9A961] to-transparent" />
        </div>
      </section>

      {/* Brand Taglines Bar */}
      <section className="py-6 bg-[#0A0A0A] border-y border-[#3E2723]/30 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-wrap justify-center gap-8 lg:gap-16">
            {['Hand Rolled in Texas', 'DAMNEAR PERFECT', '72 Ring. No Apologies.', 'Built for a Bigger Smoke'].map((tagline, i) => <p key={i} className="text-[#C9A961]/60 font-serif text-xs tracking-[0.4em] uppercase whitespace-nowrap">
                {tagline}
              </p>)}
          </div>
        </div>
      </section>

      {/* 72 Ring Statement */}
      <section className="py-20 lg:py-28 bg-[#0D0D0D] texture-overlay">
        <div className="relative z-10 max-w-5xl mx-auto px-6 text-center">
          <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">THE WEBB'S STANDARD</p>
          <h2 className="font-serif text-3xl lg:text-5xl text-white tracking-wide">
            72 Ring. <span className="text-[#C9A961]">No Apologies.</span>
          </h2>
          <div className="w-16 h-[1px] bg-[#C9A961] mx-auto my-8" />
          <p className="font-serif text-lg text-[#8B7355] max-w-3xl mx-auto leading-relaxed">
            Built for a bigger smoke. Our signature 72 ring gauge delivers an unmatched smoking experience — slow-burning, complex, and unapologetically bold. Each cigar is a testament to the art of hand-rolling.
          </p>
        </div>
      </section>

      {/* Brand Story */}
      <section className="py-20 lg:py-28 bg-[#1A1A1A] relative overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0" style={{
          backgroundImage: 'url("https://d64gsuwffb70l.cloudfront.net/69af94019892aa601e15a269_1773114555878_8ad2a167.png")',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }} />
        </div>
        <div className="relative max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">OUR STORY</p>
              <h2 className="font-serif text-3xl lg:text-4xl text-white tracking-wide mb-8">
                Born on the <span className="text-[#C9A961]">Open Road</span>
              </h2>
              <div className="space-y-6 font-serif text-[#8B7355] leading-relaxed">
                <p>Originally created for bikers seeking a large ring, high-quality cigar on par with a Cuban in character, but with the consistency of a Honduran hand-rolled Maduro.</p>
                <p>Webb’s 70 Ring Cigars are hand-rolled in Houston, Texas, using the entubado technique and are respected by cigar cognoscenti. </p>
                <p>Selective leaf sourcing and limited quantities make Webb’s 70 Ring Cigar a rare experience.</p>
              </div>
              <Link to="/craft" className="inline-flex items-center gap-2 text-[#C9A961] font-serif text-sm tracking-wider mt-8 hover:gap-3 transition-all group">
                DISCOVER THE CRAFT <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
            <div className="relative">
              <div className="absolute -inset-4 border border-[#C9A961]/10 rounded-lg" />
              <img src="https://d64gsuwffb70l.cloudfront.net/69af94019892aa601e15a269_1773114556228_71c95366.png" alt="Webb's Cigar Lounge" className="w-full rounded-lg" />
            </div>
          </div>
        </div>
      </section>

      {/* Craftsmanship */}
      <section className="py-20 lg:py-28 bg-[#0D0D0D]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">CRAFTSMANSHIP</p>
            <h2 className="font-serif text-3xl lg:text-4xl text-white tracking-wide">
              The Entubado <span className="text-[#C9A961]">Technique</span>
            </h2>
            <p className="font-serif text-[#8B7355] mt-4 max-w-2xl mx-auto">
              The entubado rolling technique is one of the most demanding methods in cigar making. Each filler leaf is rolled into individual tubes, creating channels for an effortless draw and impossibly slow burn.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 stagger-children">
            {[{
            icon: <Flame className="text-[#C9A961]" size={28} />,
            title: 'Slow Burn',
            desc: 'The entubado technique creates a cigar that burns slowly and evenly, extending your smoking experience to over two hours.'
          }, {
            icon: <Wind className="text-[#C9A961]" size={28} />,
            title: 'Effortless Draw',
            desc: 'Each leaf is rolled into individual tubes, creating channels for a smooth, effortless draw every time.'
          }, {
            icon: <Clock className="text-[#C9A961]" size={28} />,
            title: 'Aged Perfection',
            desc: 'Our tobaccos are aged to perfection, developing complex flavors that evolve throughout the smoke.'
          }, {
            icon: <Award className="text-[#C9A961]" size={28} />,
            title: 'Master Rolled',
            desc: 'Only the most skilled torcedores can roll a 72 ring gauge cigar using the demanding entubado method.'
          }].map((item, i) => <div key={i} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-8 text-center hover:border-[#C9A961]/30 transition-all duration-500 group luxury-card">
                <div className="w-14 h-14 rounded-full bg-[#3E2723]/30 flex items-center justify-center mx-auto mb-5 group-hover:bg-[#C9A961]/10 transition-colors">
                  {item.icon}
                </div>
                <h3 className="text-[#C9A961] font-serif text-lg mb-3">{item.title}</h3>
                <p className="text-[#8B7355] font-serif text-sm leading-relaxed">{item.desc}</p>
              </div>)}
          </div>
        </div>
      </section>

      {/* Featured Collection */}
      <section className="py-20 lg:py-28 bg-[#1A1A1A]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-end justify-between mb-12">
            <div>
              <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">THE COLLECTION</p>
              <h2 className="font-serif text-3xl lg:text-4xl text-white tracking-wide">
                Signature <span className="text-[#C9A961]">Cigars</span>
              </h2>
            </div>
            <Link to="/shop" className="hidden md:inline-flex items-center gap-2 text-[#C9A961] font-serif text-sm tracking-wider hover:gap-3 transition-all group">
              VIEW ALL <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
          {loading && featuredProducts.length === 0 ? <div className="grid grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => <div key={i} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg animate-pulse">
                  <div className="aspect-[4/5] bg-[#3E2723]/20 rounded-t-lg" />
                  <div className="p-4 space-y-3">
                    <div className="h-3 bg-[#3E2723]/20 rounded w-1/3" />
                    <div className="h-4 bg-[#3E2723]/20 rounded w-2/3" />
                    <div className="h-3 bg-[#3E2723]/20 rounded w-1/4" />
                  </div>
                </div>)}
            </div> : <div className="grid grid-cols-2 lg:grid-cols-3 gap-6">
              {useStaticCards ? displayFeatured.map(product => <StaticFeaturedCard key={product.id} product={product} />) : displayFeatured.map(product => <ProductCard key={product.id} product={product} />)}
            </div>}
          <div className="md:hidden text-center mt-8">
            <Link to="/shop" className="inline-flex items-center gap-2 text-[#C9A961] font-serif text-sm tracking-wider">
              VIEW ALL <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Limited Editions */}
      {displayLimited.length > 0 && <section className="py-20 lg:py-28 bg-[#0D0D0D]">
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex items-end justify-between mb-12">
              <div>
                <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">RARE & EXCLUSIVE</p>
                <h2 className="font-serif text-3xl lg:text-4xl text-white tracking-wide">
                  Limited <span className="text-[#C9A961]">Editions</span>
                </h2>
              </div>
              <Link to="/shop" className="hidden md:inline-flex items-center gap-2 text-[#C9A961] font-serif text-sm tracking-wider hover:gap-3 transition-all group">
                VIEW ALL <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {useStaticCards ? displayLimited.map(product => <StaticFeaturedCard key={product.id} product={product} />) : displayLimited.map(product => <ProductCard key={product.id} product={product} />)}
            </div>
          </div>
        </section>}

      {/* Pairing Preview */}
      <section className="py-20 lg:py-28 bg-[#1A1A1A] relative overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0 bg-gradient-to-r from-[#3E2723] via-[#1A1A1A] to-[#3E2723]" />
        </div>
        <div className="relative max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">THE ART OF PAIRING</p>
            <h2 className="font-serif text-3xl lg:text-4xl text-white tracking-wide">
              Elevate Your <span className="text-[#C9A961]">Experience</span>
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[{
            icon: <Star className="text-[#C9A961]" size={28} />,
            title: 'Bourbon',
            desc: 'Rich caramel and vanilla notes of aged bourbon complement the bold flavors of our Maduro and Habano wraps.',
            link: '/pairing-guide'
          }, {
            icon: <Flame className="text-[#C9A961]" size={28} />,
            title: 'Dark Rum',
            desc: "Dark rum's molasses sweetness and tropical depth create an extraordinary pairing with our full-bodied cigars.",
            link: '/pairing-guide'
          }, {
            icon: <Wind className="text-[#C9A961]" size={28} />,
            title: 'Espresso',
            desc: 'The intensity of espresso creates a powerful, focused pairing that enhances every nuance of the cigar.',
            link: '/pairing-guide'
          }].map((item, i) => <Link key={i} to={item.link} className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-8 text-center hover:border-[#C9A961]/30 transition-all duration-500 group luxury-card">
                <div className="w-14 h-14 rounded-full bg-[#3E2723]/30 flex items-center justify-center mx-auto mb-5 group-hover:bg-[#C9A961]/10 transition-colors">
                  {item.icon}
                </div>
                <h3 className="text-[#C9A961] font-serif text-xl mb-3">{item.title}</h3>
                <p className="text-[#8B7355] font-serif text-sm leading-relaxed mb-4">{item.desc}</p>
                <span className="text-[#C9A961] font-serif text-xs tracking-wider uppercase group-hover:underline">Explore Pairings</span>
              </Link>)}
          </div>
        </div>
      </section>

      {/* Lounge Membership CTA */}
      <section className="py-20 lg:py-28 relative overflow-hidden">
        <div className="absolute inset-0">
          <img src="https://d64gsuwffb70l.cloudfront.net/69af94019892aa601e15a269_1773114555878_8ad2a167.png" alt="Webb's Lounge" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-[#0D0D0D]/85" />
        </div>
        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">EXCLUSIVE ACCESS</p>
          <h2 className="font-serif text-3xl lg:text-5xl text-white tracking-wide mb-6">
            Webb's <span className="text-white">Lounge</span>
          </h2>
          <p className="font-serif text-lg max-w-2xl mx-auto leading-relaxed mb-10 text-white">
            Join an exclusive circle of cigar aficionados. Members receive exclusive cigars, event invitations, and early access to limited releases.
          </p>
          <div className="grid sm:grid-cols-3 gap-6 max-w-2xl mx-auto mb-10">
            {[{
            icon: <Crown size={20} />,
            text: 'Exclusive Cigars'
          }, {
            icon: <Star size={20} />,
            text: 'Event Invitations'
          }, {
            icon: <Package size={20} />,
            text: 'Early Access'
          }].map((item, i) => <div key={i} className="flex items-center justify-center gap-2 text-[#C9A961]">
                {item.icon}
                <span className="font-serif text-sm">{item.text}</span>
              </div>)}
          </div>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/membership" className="px-10 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all hover:shadow-[0_0_30px_rgba(201,169,97,0.3)]">
              Join the Lounge
            </Link>
            <Link to="/cigar-club" className="px-10 py-4 border border-[#C9A961]/50 font-serif text-xs tracking-[0.3em] uppercase rounded hover:bg-[#C9A961]/10 transition-all text-white">
              72 Club Subscription
            </Link>
          </div>
        </div>
      </section>

      {/* 72 Club Preview */}
      <section className="py-20 lg:py-28 bg-[#0D0D0D]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">MONTHLY SUBSCRIPTION</p>
            <h2 className="font-serif text-3xl lg:text-4xl text-white tracking-wide">
              The 72 <span className="text-[#C9A961]">Club</span>
            </h2>
            <p className="font-serif text-[#8B7355] mt-4 max-w-xl mx-auto">Premium cigars delivered to your door every month.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {[{
            name: 'Rider',
            cigars: '3 cigars/month',
            price: '$49.99'
          }, {
            name: 'Collector',
            cigars: '5 cigars/month',
            price: '$79.99',
            popular: true
          }, {
            name: 'Connoisseur',
            cigars: '10 cigars/month + merch',
            price: '$149.99'
          }].map((tier, i) => <Link key={i} to="/cigar-club" className={`relative bg-[#1A1A1A] border rounded-lg p-8 text-center hover:border-[#C9A961]/50 transition-all luxury-card ${tier.popular ? 'border-[#C9A961]' : 'border-[#3E2723]/50'}`}>
                {tier.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#C9A961] text-[#1A1A1A] text-[10px] font-serif font-bold tracking-wider px-4 py-1 rounded uppercase">Most Popular</div>}
                <h3 className="text-[#C9A961] font-serif text-xl mb-2 mt-2">{tier.name}</h3>
                <p className="text-[#8B7355] font-serif text-sm mb-4">{tier.cigars}</p>
                <p className="text-white font-serif text-2xl mb-4">{tier.price}<span className="text-[#8B7355] text-sm">/mo</span></p>
                <span className="text-[#C9A961] font-serif text-xs tracking-wider uppercase">Learn More</span>
              </Link>)}
          </div>
        </div>
      </section>

      {/* Find Us */}
      <section className="py-20 lg:py-28 bg-[#1A1A1A]">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">FIND US</p>
          <h2 className="font-serif text-3xl lg:text-4xl text-white tracking-wide mb-6">
            Authorized <span className="text-[#C9A961]">Retailers</span>
          </h2>
          <p className="font-serif text-lg text-[#8B7355] max-w-2xl mx-auto leading-relaxed mb-10">
            Experience Webb's Cigars at select premium retailers across Texas and beyond.
          </p>
          <Link to="/store-locator" className="inline-flex items-center gap-2 px-10 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all group">
            <MapPin size={16} /> FIND A RETAILER <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </section>

      {/* Philanthropy */}
      <section className="py-20 lg:py-28 bg-[#0D0D0D]">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-4">GIVING BACK</p>
          <h2 className="font-serif text-3xl lg:text-4xl text-white tracking-wide mb-6">
            Proudly Supporting <span className="text-[#C9A961]">St. Jude</span>
          </h2>
          <p className="font-serif text-lg text-[#8B7355] max-w-2xl mx-auto leading-relaxed mb-8">
            Webb's Cigars proudly supports St. Jude Children's Research Hospital. We believe in giving back to help advance treatment for children facing serious illnesses.
          </p>
          <Link to="/philanthropy" className="inline-flex items-center gap-2 text-[#C9A961] font-serif text-sm tracking-wider hover:gap-3 transition-all group">
            LEARN MORE <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </section>

      {/* Final Brand Statement */}
      <section className="py-16 bg-[#0A0A0A] border-t border-[#3E2723]/30">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <img src="https://d64gsuwffb70l.cloudfront.net/68805874dfbe753c68dde7b4_1773114209637_f612f17e.png" alt="Webb's Cigars" className="w-32 mx-auto mb-6 opacity-60" />
          <p className="text-[#C9A961]/40 font-serif text-xs tracking-[0.5em] uppercase text-center">Hand Rolled in Texas • DAMNEAR PERFECT • 
72 Ring. No Apologies.</p>
        </div>
      </section>

      <Footer />
    </div>;
};
export default AppLayout;