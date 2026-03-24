import React, { useState, useEffect } from 'react';
import WholesalePortalLayout from '@/components/WholesalePortalLayout';
import { useWholesaleAuth } from '@/contexts/WholesaleAuthContext';
import { supabase } from '@/lib/supabase';
import { Search, Filter, Grid3X3, List, Package, Tag, ArrowUpDown } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  handle: string;
  description: string;
  price: number;
  sku: string;
  inventory_qty: number;
  images: string[];
  status: string;
  has_variants: boolean;
  product_type: string;
  tags: string[];
  metadata: any;
  variants: any[];
}

export default function WholesaleCatalog() {
  const { account } = useWholesaleAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedType, setSelectedType] = useState('all');

  const discount = account?.discount_percent || 30;

  useEffect(() => {
    const fetchProducts = async () => {
      const { data } = await supabase
        .from('ecom_products')
        .select('*, variants:ecom_product_variants(*)')
        .eq('status', 'active')
        .order('name');

      if (data) setProducts(data);
      setLoading(false);
    };
    fetchProducts();
  }, []);

  const productTypes = ['all', ...new Set(products.map(p => p.product_type).filter(Boolean))];

  const filtered = products
    .filter(p => {
      if (selectedType !== 'all' && p.product_type !== selectedType) return false;
      if (search) {
        const q = search.toLowerCase();
        return p.name.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q);
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'price-asc') return (a.price || 0) - (b.price || 0);
      if (sortBy === 'price-desc') return (b.price || 0) - (a.price || 0);
      return 0;
    });

  const getWholesalePrice = (retailPrice: number) => Math.round(retailPrice * (1 - discount / 100));
  const formatCents = (cents: number) => '$' + (cents / 100).toFixed(2);

  const getEffectivePrice = (product: Product) => {
    if (product.has_variants && product.variants?.length > 0) {
      const prices = product.variants.map(v => v.price).filter(Boolean);
      return prices.length > 0 ? Math.min(...prices) : product.price || 0;
    }
    return product.price || 0;
  };

  const getStock = (product: Product) => {
    if (product.has_variants && product.variants?.length > 0) {
      return product.variants.reduce((sum: number, v: any) => sum + (v.inventory_qty || 0), 0);
    }
    return product.inventory_qty || 0;
  };

  return (
    <WholesalePortalLayout>
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="font-serif text-2xl lg:text-3xl text-white tracking-wide mb-2">Product Catalog</h1>
          <p className="font-serif text-[#8B7355] text-sm">
            Browse our full product line with your <span className="text-[#C9A961] font-bold">{discount}% wholesale discount</span> applied.
          </p>
        </div>

        {/* Filters bar */}
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-4 mb-6">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search products by name or SKU..."
                className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm pl-10 pr-4 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
              />
            </div>

            {/* Type filter */}
            <div className="flex items-center gap-2">
              <Filter size={14} className="text-[#5A4A3A]" />
              <select
                value={selectedType}
                onChange={e => setSelectedType(e.target.value)}
                className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
              >
                {productTypes.map(t => (
                  <option key={t} value={t}>{t === 'all' ? 'All Types' : t}</option>
                ))}
              </select>
            </div>

            {/* Sort */}
            <div className="flex items-center gap-2">
              <ArrowUpDown size={14} className="text-[#5A4A3A]" />
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
                className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
              >
                <option value="name">Name A-Z</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>

            {/* View toggle */}
            <div className="flex items-center gap-1 bg-[#0D0D0D] border border-[#3E2723] rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded ${viewMode === 'grid' ? 'bg-[#C9A961]/10 text-[#C9A961]' : 'text-[#5A4A3A] hover:text-[#8B7355]'} transition-all`}
              >
                <Grid3X3 size={16} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded ${viewMode === 'list' ? 'bg-[#C9A961]/10 text-[#C9A961]' : 'text-[#5A4A3A] hover:text-[#8B7355]'} transition-all`}
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Results count */}
        <p className="text-[#5A4A3A] font-serif text-xs mb-4">{filtered.length} products found</p>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin w-8 h-8 border-2 border-[#C9A961] border-t-transparent rounded-full" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <Package size={40} className="text-[#3E2723] mx-auto mb-4" />
            <p className="text-[#5A4A3A] font-serif">No products match your search.</p>
          </div>
        ) : viewMode === 'grid' ? (
          /* Grid View */
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map(product => {
              const retailPrice = getEffectivePrice(product);
              const wholesalePrice = getWholesalePrice(retailPrice);
              const stock = getStock(product);
              const hasMultiplePrices = product.has_variants && product.variants?.length > 1;

              return (
                <div key={product.id} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden hover:border-[#C9A961]/20 transition-all group">
                  {/* Image */}
                  <div className="aspect-square bg-[#0D0D0D] relative overflow-hidden">
                    {product.images?.[0] ? (
                      <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package size={40} className="text-[#3E2723]" />
                      </div>
                    )}
                    {/* Discount badge */}
                    <div className="absolute top-3 right-3 bg-[#C9A961] text-[#1A1A1A] font-serif text-[10px] font-bold tracking-[0.1em] px-2 py-1 rounded">
                      {discount}% OFF
                    </div>
                    {stock <= 10 && stock > 0 && (
                      <div className="absolute top-3 left-3 bg-amber-500/90 text-white font-serif text-[10px] font-bold px-2 py-1 rounded">
                        LOW STOCK
                      </div>
                    )}
                    {stock === 0 && (
                      <div className="absolute top-3 left-3 bg-red-500/90 text-white font-serif text-[10px] font-bold px-2 py-1 rounded">
                        OUT OF STOCK
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="p-4">
                    <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase mb-1">{product.product_type || 'Cigar'}</p>
                    <h3 className="text-[#D4C5A9] font-serif text-sm font-semibold mb-2 line-clamp-2">{product.name}</h3>
                    {product.sku && (
                      <p className="text-[#5A4A3A] font-serif text-[10px] mb-2">SKU: {product.sku}</p>
                    )}

                    {/* Pricing */}
                    <div className="flex items-baseline gap-2 mb-2">
                      <span className="text-[#C9A961] font-serif text-lg font-bold">
                        {hasMultiplePrices ? 'From ' : ''}{formatCents(wholesalePrice)}
                      </span>
                      <span className="text-[#5A4A3A] font-serif text-xs line-through">{formatCents(retailPrice)}</span>
                    </div>

                    {/* Stock */}
                    <div className="flex items-center justify-between">
                      <span className="text-[#5A4A3A] font-serif text-[10px]">
                        {stock > 0 ? `${stock} in stock` : 'Out of stock'}
                      </span>
                      {product.has_variants && product.variants?.length > 0 && (
                        <span className="text-[#5A4A3A] font-serif text-[10px]">
                          {product.variants.length} variants
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* List View */
          <div className="space-y-2">
            {/* Table header */}
            <div className="hidden md:grid grid-cols-12 gap-4 px-4 py-2 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">
              <div className="col-span-5">Product</div>
              <div className="col-span-1">SKU</div>
              <div className="col-span-2 text-right">Retail</div>
              <div className="col-span-2 text-right">Wholesale</div>
              <div className="col-span-2 text-right">Stock</div>
            </div>

            {filtered.map(product => {
              const retailPrice = getEffectivePrice(product);
              const wholesalePrice = getWholesalePrice(retailPrice);
              const stock = getStock(product);

              return (
                <div key={product.id} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4 hover:border-[#3E2723] transition-all">
                  <div className="grid md:grid-cols-12 gap-4 items-center">
                    {/* Product */}
                    <div className="md:col-span-5 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg bg-[#0D0D0D] overflow-hidden flex-shrink-0">
                        {product.images?.[0] ? (
                          <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package size={16} className="text-[#3E2723]" />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-[#D4C5A9] font-serif text-sm font-semibold">{product.name}</p>
                        <p className="text-[#5A4A3A] font-serif text-[10px]">{product.product_type || 'Cigar'}</p>
                      </div>
                    </div>

                    {/* SKU */}
                    <div className="md:col-span-1">
                      <p className="text-[#5A4A3A] font-serif text-xs">{product.sku || '—'}</p>
                    </div>

                    {/* Retail */}
                    <div className="md:col-span-2 text-right">
                      <p className="text-[#5A4A3A] font-serif text-sm line-through">{formatCents(retailPrice)}</p>
                    </div>

                    {/* Wholesale */}
                    <div className="md:col-span-2 text-right">
                      <p className="text-[#C9A961] font-serif text-sm font-bold">{formatCents(wholesalePrice)}</p>
                    </div>

                    {/* Stock */}
                    <div className="md:col-span-2 text-right">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded font-serif text-[10px] tracking-[0.1em] ${
                        stock === 0 ? 'bg-red-500/10 text-red-400' : stock <= 10 ? 'bg-amber-500/10 text-amber-400' : 'bg-emerald-500/10 text-emerald-400'
                      }`}>
                        {stock > 0 ? `${stock} units` : 'Out of stock'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </WholesalePortalLayout>
  );
}
