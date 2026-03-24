import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import SEOHead from '@/components/SEOHead';
import { useCart } from '@/contexts/CartContext';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { allProducts } from '@/data/products';
import { ArrowLeft, Minus, Plus, ShoppingBag, Star, Wine, Coffee, Flame, Award, Clock, Wind, Check, Crown } from 'lucide-react';

export default function ProductPage() {
  const { handle } = useParams<{ handle: string }>();
  const { addToCart } = useCart();
  const { memberStatus, getMemberPrice, getMemberSavings } = useSubscription();
  const [product, setProduct] = useState<any>(null);

  const [loading, setLoading] = useState(true);
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [addedToCart, setAddedToCart] = useState(false);

  useEffect(() => {
    const fetchProduct = async () => {
      // Try database first
      const { data } = await supabase
        .from('ecom_products')
        .select('*, variants:ecom_product_variants(*)')
        .eq('handle', handle)
        .single();

      if (data) {
        setProduct(data);
        if (data.variants?.length > 0) {
          const sorted = [...data.variants].sort((a: any, b: any) => (a.position || 0) - (b.position || 0));
          setSelectedVariant(sorted[0]);
        }
      } else {
        // Fallback to static data
        const staticProduct = allProducts.find(p => p.handle === handle);
        if (staticProduct) {
          setProduct(staticProduct);
          if (staticProduct.variants?.length > 0) {
            setSelectedVariant(staticProduct.variants[0]);
          }
        }
      }
      setLoading(false);
    };
    fetchProduct();
  }, [handle]);

  const handleAddToCart = () => {
    if (!product) return;
    addToCart({
      product_id: product.id,
      variant_id: selectedVariant?.id || undefined,
      name: product.name,
      variant_title: selectedVariant?.title || undefined,
      sku: selectedVariant?.sku || product.handle,
      price: selectedVariant?.price || product.price,
      image: product.images?.[0],
    }, quantity);
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  };

  const price = selectedVariant?.price || product?.price || 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0D0D0D]">
        <Header />
        <CartDrawer />
        <div className="pt-32 pb-20 max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-12">
            <div className="aspect-square bg-[#1A1A1A] rounded-lg animate-pulse" />
            <div className="space-y-6">
              <div className="h-4 bg-[#3E2723]/30 rounded w-1/4" />
              <div className="h-8 bg-[#3E2723]/30 rounded w-3/4" />
              <div className="h-4 bg-[#3E2723]/30 rounded w-1/3" />
              <div className="space-y-2">
                <div className="h-3 bg-[#3E2723]/30 rounded" />
                <div className="h-3 bg-[#3E2723]/30 rounded w-5/6" />
                <div className="h-3 bg-[#3E2723]/30 rounded w-4/6" />
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#0D0D0D]">
        <Header />
        <CartDrawer />
        <div className="pt-32 pb-20 max-w-4xl mx-auto px-6 text-center">
          <h1 className="font-serif text-3xl text-white mb-4">Product Not Found</h1>
          <p className="text-[#8B7355] font-serif mb-8">The product you're looking for doesn't exist.</p>
          <Link to="/shop" className="inline-flex items-center gap-2 text-[#C9A961] font-serif hover:underline">
            <ArrowLeft size={16} /> Back to Shop
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const meta = product.metadata || {};

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <SEOHead
        title={product.name}
        description={product.description?.slice(0, 160)}
        canonicalPath={`/product/${handle}`}
      />
      <Header />
      <CartDrawer />

      <div className="pt-28 lg:pt-32 pb-20 max-w-7xl mx-auto px-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 mb-8 text-sm font-serif">
          <Link to="/" className="text-[#5A4A3A] hover:text-[#C9A961]">Home</Link>
          <span className="text-[#3E2723]">/</span>
          <Link to="/shop" className="text-[#5A4A3A] hover:text-[#C9A961]">Shop</Link>
          <span className="text-[#3E2723]">/</span>
          <span className="text-[#8B7355]">{product.name}</span>
        </nav>

        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16">
          {/* Image */}
          <div className="space-y-4">
            <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-[#1A1A1A] border border-[#3E2723]/50">
              <img
                src={product.images?.[activeImage] || product.images?.[0] || '/placeholder.svg'}
                alt={product.name}
                className="w-full h-full object-cover"
              />
              {product.tags?.includes('limited') && (
                <div className="absolute top-4 left-4">
                  <span className="bg-[#C9A961] text-[#1A1A1A] text-[10px] font-serif font-bold tracking-wider px-3 py-1.5 rounded uppercase">Limited Edition</span>
                </div>
              )}
            </div>
            {product.images?.length > 1 && (
              <div className="flex gap-3">
                {product.images.map((img: string, i: number) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    className={`w-20 h-20 rounded border overflow-hidden transition-all ${activeImage === i ? 'border-[#C9A961]' : 'border-[#3E2723]/50 opacity-60 hover:opacity-100'}`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div>
            {meta.strength && (
              <p className="text-[#8B7355] text-xs tracking-[0.4em] uppercase font-serif mb-2">{meta.strength} Body</p>
            )}
            <h1 className="font-serif text-3xl lg:text-4xl text-white tracking-wide mb-4">{product.name}</h1>

            <div className="flex items-center flex-wrap gap-4 mb-2">
              <p className="text-[#C9A961] font-serif text-2xl">${(price / 100).toFixed(2)}</p>
              {product.compare_at_price && (
                <p className="text-[#5A4A3A] font-serif text-lg line-through">${(product.compare_at_price / 100).toFixed(2)}</p>
              )}
            </div>

            {/* Member Price Banner */}
            {memberStatus.isMember && memberStatus.discount > 0 && (
              <div className="bg-gradient-to-r from-[#C9A961]/10 to-[#A8893D]/5 border border-[#C9A961]/30 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#C9A961]/20 border border-[#C9A961]/30 flex items-center justify-center">
                      <Crown size={18} className="text-[#C9A961]" />
                    </div>
                    <div>
                      <p className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase font-bold">72 Club {memberStatus.tier} Price</p>
                      <p className="text-[#C9A961] font-serif text-xl font-bold">${(getMemberPrice(price) / 100).toFixed(2)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[#C9A961]/70 font-serif text-sm">You save ${(getMemberSavings(price) / 100).toFixed(2)}</p>
                    <p className="text-[#C9A961]/50 font-serif text-xs">{memberStatus.discount}% member discount</p>
                  </div>
                </div>
              </div>
            )}



            <p className="font-serif text-[#8B7355] leading-relaxed mb-8">{product.description}</p>

            {/* Product Specs */}
            {(meta.wrapper || meta.origin || meta.ring_gauge) && (
              <div className="grid grid-cols-2 gap-4 mb-8 p-6 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg">
                {meta.ring_gauge && (
                  <div>
                    <p className="text-[#5A4A3A] font-serif text-xs tracking-wider uppercase mb-1">Ring Gauge</p>
                    <p className="text-[#D4C5A9] font-serif">{meta.ring_gauge}</p>
                  </div>
                )}
                {meta.length && (
                  <div>
                    <p className="text-[#5A4A3A] font-serif text-xs tracking-wider uppercase mb-1">Length</p>
                    <p className="text-[#D4C5A9] font-serif">{meta.length}</p>
                  </div>
                )}
                {meta.wrapper && (
                  <div>
                    <p className="text-[#5A4A3A] font-serif text-xs tracking-wider uppercase mb-1">Wrapper</p>
                    <p className="text-[#D4C5A9] font-serif">{meta.wrapper}</p>
                  </div>
                )}
                {meta.strength && (
                  <div>
                    <p className="text-[#5A4A3A] font-serif text-xs tracking-wider uppercase mb-1">Strength</p>
                    <p className="text-[#D4C5A9] font-serif">{meta.strength}</p>
                  </div>
                )}
                {meta.origin && (
                  <div className="col-span-2">
                    <p className="text-[#5A4A3A] font-serif text-xs tracking-wider uppercase mb-1">Origin</p>
                    <p className="text-[#D4C5A9] font-serif">{meta.origin}</p>
                  </div>
                )}
              </div>
            )}

            {/* Flavor Notes */}
            {meta.flavor_notes && product.product_type === 'Cigars' && (
              <div className="mb-8">
                <p className="text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-3">Flavor Notes</p>
                <div className="flex flex-wrap gap-2">
                  {meta.flavor_notes.split(',').map((note: string, i: number) => (
                    <span key={i} className="bg-[#3E2723]/30 border border-[#3E2723]/50 text-[#D4C5A9] font-serif text-sm px-3 py-1.5 rounded">
                      {note.trim()}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Pairing */}
            {meta.pairing && (
              <div className="mb-8 p-4 bg-[#1A1A1A] border border-[#C9A961]/20 rounded-lg">
                <p className="text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-2">Recommended Pairing</p>
                <p className="text-[#D4C5A9] font-serif">{meta.pairing}</p>
              </div>
            )}

            {/* Variants */}
            {product.variants?.length > 1 && (
              <div className="mb-8">
                <p className="text-[#8B7355] font-serif text-sm mb-3">Select Option</p>
                <div className="flex flex-wrap gap-3">
                  {product.variants
                    .sort((a: any, b: any) => (a.position || 0) - (b.position || 0))
                    .map((v: any) => (
                      <button
                        key={v.id}
                        onClick={() => setSelectedVariant(v)}
                        className={`px-5 py-2.5 rounded font-serif text-sm transition-all ${
                          selectedVariant?.id === v.id
                            ? 'bg-[#C9A961] text-[#1A1A1A] font-bold'
                            : 'bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] hover:border-[#C9A961]/50'
                        }`}
                      >
                        {v.title} — ${(v.price / 100).toFixed(2)}
                      </button>
                    ))}
                </div>
              </div>
            )}

            {/* Quantity + Add to Cart */}
            <div className="flex items-center gap-4 mb-8">
              <div className="flex items-center border border-[#3E2723] rounded">
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-3 py-3 text-[#8B7355] hover:text-[#C9A961] transition-colors">
                  <Minus size={16} />
                </button>
                <span className="px-4 py-3 text-[#D4C5A9] font-serif text-sm min-w-[48px] text-center">{quantity}</span>
                <button onClick={() => setQuantity(quantity + 1)} className="px-3 py-3 text-[#8B7355] hover:text-[#C9A961] transition-colors">
                  <Plus size={16} />
                </button>
              </div>
              <button
                onClick={handleAddToCart}
                className={`flex-1 py-3.5 font-serif font-bold text-xs tracking-[0.2em] uppercase rounded transition-all flex items-center justify-center gap-2 ${
                  addedToCart
                    ? 'bg-green-600 text-white'
                    : 'bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] hover:from-[#D4B872] hover:to-[#B8994D]'
                }`}
              >
                {addedToCart ? (
                  <><Check size={16} /> Added to Cart</>
                ) : (
                  <><ShoppingBag size={16} /> Add to Cart</>
                )}
              </button>
            </div>

            {/* Trust badges */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#3E2723]/50">
              {[
                { icon: <Award size={18} />, text: 'Hand Rolled in Texas' },
                { icon: <Clock size={18} />, text: 'Free Shipping' },
                { icon: <Wind size={18} />, text: 'Entubado Technique' },
              ].map((badge, i) => (
                <div key={i} className="text-center">
                  <div className="text-[#C9A961] flex justify-center mb-1">{badge.icon}</div>
                  <p className="text-[#8B7355] font-serif text-[10px] tracking-wider uppercase">{badge.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
