import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import SEOHead from '@/components/SEOHead';
import { getBreadcrumbSchema } from '@/lib/seo';
import { useCart } from '@/contexts/CartContext';
import { Search, SlidersHorizontal, Grid3X3, LayoutGrid, Star, ArrowRight } from 'lucide-react';
import { allProducts, cigarProducts, accessoryProducts } from '@/data/products';

function StaticProductCard({ product }: { product: any }) {
  const { addToCart } = useCart();
  const price = product.variants?.[0]?.price || product.price;
  const hasMultiplePrices = product.variants && product.variants.length > 1;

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
      image: product.images?.[0],
    });
  };

  return (
    <Link to={`/product/${product.handle}`} className="group block">
      <div className="relative overflow-hidden rounded-lg bg-[#1A1A1A] border border-[#3E2723]/50 hover:border-[#C9A961]/30 transition-all duration-500 luxury-card">
        <div className="relative aspect-[4/5] overflow-hidden">
          <img
            src={product.images?.[0] || '/placeholder.svg'}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0D]/80 via-transparent to-transparent" />
          <div className="absolute top-3 left-3 flex flex-col gap-1.5">
            {product.tags?.includes('limited') && (
              <span className="bg-[#C9A961] text-[#1A1A1A] text-[10px] font-serif font-bold tracking-wider px-2.5 py-1 rounded uppercase">Limited</span>
            )}
            {product.tags?.includes('best-seller') && (
              <span className="bg-[#3E2723] text-[#C9A961] text-[10px] font-serif font-bold tracking-wider px-2.5 py-1 rounded uppercase border border-[#C9A961]/30">Best Seller</span>
            )}
          </div>
          <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-500">
            <button
              onClick={handleQuickAdd}
              className="w-full py-3 font-serif font-bold text-xs tracking-[0.2em] uppercase rounded transition-colors bg-[#C9A961] text-[#1A1A1A] hover:bg-[#D4B872]"
            >
              Quick Add
            </button>
          </div>
        </div>
        <div className="p-4">
          {product.metadata?.strength && (
            <p className="text-[#8B7355] text-[10px] tracking-[0.3em] uppercase font-serif mb-1">{product.metadata.strength} Body</p>
          )}
          <h3 className="text-[#D4C5A9] font-serif text-sm lg:text-base group-hover:text-[#C9A961] transition-colors line-clamp-1">
            {product.name}
          </h3>
          <div className="flex items-center gap-2 mt-1.5">
            <p className="text-[#C9A961] font-serif text-sm">
              {hasMultiplePrices ? 'From ' : ''}${(price / 100).toFixed(2)}
            </p>
          </div>
          {product.metadata?.flavor_notes && (
            <p className="text-[#5A4A3A] text-xs font-serif mt-2 line-clamp-1">
              {product.metadata.flavor_notes}
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}

export default function ShopPage() {
  const [dbProducts, setDbProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [filterType, setFilterType] = useState('all');
  const [gridCols, setGridCols] = useState(3);

  useEffect(() => {
    const fetchProducts = async () => {
      const { data } = await supabase
        .from('ecom_products')
        .select('*, variants:ecom_product_variants(*)')
        .eq('status', 'active')
        .order('name');
      if (data && data.length > 0) setDbProducts(data);
      setLoading(false);
    };
    fetchProducts();
  }, []);

  // Use database products if available, otherwise use static fallback
  const products = dbProducts.length > 0 ? dbProducts : allProducts;
  const productTypes = [...new Set(products.map(p => p.product_type).filter(Boolean))];

  const filtered = products
    .filter(p => {
      if (filterType !== 'all' && p.product_type !== filterType) return false;
      if (search && !p.name.toLowerCase().includes(search.toLowerCase()) && !p.description?.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => {
      const priceA = a.variants?.[0]?.price || a.price || 0;
      const priceB = b.variants?.[0]?.price || b.price || 0;
      if (sortBy === 'price-asc') return priceA - priceB;
      if (sortBy === 'price-desc') return priceB - priceA;
      return a.name.localeCompare(b.name);
    });

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const shopJsonLd = useMemo(() => getBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Shop', url: '/shop' },
  ], baseUrl), [baseUrl]);

  const isStatic = dbProducts.length === 0 && !loading;

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <SEOHead
        title="Shop All Cigars & Accessories"
        description="Browse the full collection of Webb's Cigars hand-rolled 72 ring gauge premium cigars and luxury accessories. Free shipping on all orders."
        canonicalPath="/shop"
        jsonLd={shopJsonLd}
      />
      <Header />
      <CartDrawer />

      {/* Hero Banner */}
      <section className="relative pt-24 lg:pt-32 pb-16 overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <img src="https://images.unsplash.com/photo-1589647363585-f4a7d3877b10?w=1920&h=600&fit=crop" alt="" className="w-full h-full object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0D0D0D] via-[#0D0D0D]/90 to-[#0D0D0D]" />
        <div className="relative max-w-7xl mx-auto px-6">
          <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-3">WEBB'S CIGARS INC.</p>
          <h1 className="font-serif text-3xl lg:text-5xl text-white tracking-wide mb-4">The Collection</h1>
          <p className="font-serif text-lg text-[#8B7355] max-w-2xl leading-relaxed">
            72 Ring. No Apologies. Hand-rolled in Houston, Texas using the traditional entubado technique.
          </p>
          <div className="w-16 h-[1px] bg-[#C9A961] mt-6" />
        </div>
      </section>

      {/* Category Quick Links */}
      <div className="max-w-7xl mx-auto px-6 mb-8">
        <div className="flex flex-wrap gap-3">
          {[
            { label: 'All Products', value: 'all' },
            { label: 'Cigars', value: 'Cigars' },
            { label: 'Accessories', value: 'Accessories' },
            { label: 'Merchandise', value: 'Merchandise' },
          ].map(cat => (
            <button
              key={cat.value}
              onClick={() => setFilterType(cat.value)}
              className={`px-5 py-2.5 rounded font-serif text-xs tracking-[0.2em] uppercase transition-all ${
                filterType === cat.value
                  ? 'bg-[#C9A961] text-[#1A1A1A] font-bold'
                  : 'bg-[#1A1A1A] border border-[#3E2723] text-[#8B7355] hover:border-[#C9A961]/50 hover:text-[#C9A961]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 pb-20">
        {/* Filters Bar */}
        <div className="flex flex-col md:flex-row gap-4 mb-8 items-start md:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-3 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8B7355]" />
              <input
                type="text"
                placeholder="Search cigars, accessories..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-2.5 rounded focus:outline-none focus:border-[#C9A961] transition-colors"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-2.5 rounded focus:outline-none focus:border-[#C9A961]"
            >
              <option value="name">Sort by Name</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
          <div className="flex items-center gap-4">
            <p className="text-[#8B7355] font-serif text-sm">{filtered.length} products</p>
            <div className="hidden md:flex items-center gap-1 border border-[#3E2723] rounded overflow-hidden">
              <button onClick={() => setGridCols(3)} className={`p-2 ${gridCols === 3 ? 'bg-[#3E2723] text-[#C9A961]' : 'text-[#5A4A3A] hover:text-[#8B7355]'}`}>
                <Grid3X3 size={16} />
              </button>
              <button onClick={() => setGridCols(4)} className={`p-2 ${gridCols === 4 ? 'bg-[#3E2723] text-[#C9A961]' : 'text-[#5A4A3A] hover:text-[#8B7355]'}`}>
                <LayoutGrid size={16} />
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg animate-pulse">
                <div className="aspect-[4/5] bg-[#3E2723]/20 rounded-t-lg" />
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-[#3E2723]/20 rounded w-2/3" />
                  <div className="h-3 bg-[#3E2723]/20 rounded w-1/4" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-[#8B7355] font-serif text-lg mb-2">No products found</p>
            <p className="text-[#5A4A3A] font-serif text-sm">Try adjusting your search or filters.</p>
            <button onClick={() => { setSearch(''); setFilterType('all'); }} className="mt-4 text-[#C9A961] font-serif text-sm hover:underline">Clear all filters</button>
          </div>
        ) : (
          <div className={`grid grid-cols-2 ${gridCols === 4 ? 'lg:grid-cols-3 xl:grid-cols-4' : 'lg:grid-cols-3'} gap-6`}>
            {filtered.map(product => (
              isStatic
                ? <StaticProductCard key={product.id} product={product} />
                : <StaticProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>

      {/* Bottom CTA */}
      <section className="py-16 bg-[#1A1A1A] border-t border-[#3E2723]/30">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-3">CAN'T DECIDE?</p>
          <h2 className="font-serif text-2xl lg:text-3xl text-white tracking-wide mb-4">
            Join the 72 <span className="text-[#C9A961]">Club</span>
          </h2>
          <p className="font-serif text-[#8B7355] max-w-xl mx-auto mb-8">
            Let us curate your experience. Our monthly subscription delivers premium Webb's cigars right to your door.
          </p>
          <Link to="/cigar-club" className="inline-flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all group">
            EXPLORE SUBSCRIPTIONS <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
