import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import ProductCard from '@/components/ProductCard';
import SEOHead from '@/components/SEOHead';
import { getCollectionSchema, getBreadcrumbSchema } from '@/lib/seo';

export default function CollectionPage() {
  const { handle } = useParams<{ handle: string }>();
  const [collection, setCollection] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('position');

  useEffect(() => {
    const fetchCollectionProducts = async () => {
      if (!handle) return;
      setLoading(true);

      const { data: collectionData } = await supabase
        .from('ecom_collections')
        .select('*')
        .eq('handle', handle)
        .single();

      if (!collectionData) { setLoading(false); return; }
      setCollection(collectionData);

      const { data: productLinks } = await supabase
        .from('ecom_product_collections')
        .select('product_id, position')
        .eq('collection_id', collectionData.id)
        .order('position');

      if (!productLinks || productLinks.length === 0) {
        setProducts([]);
        setLoading(false);
        return;
      }

      const productIds = productLinks.map(pl => pl.product_id);
      const { data: productsData } = await supabase
        .from('ecom_products')
        .select('*, variants:ecom_product_variants(*)')
        .in('id', productIds)
        .eq('status', 'active');

      const sorted = productIds.map(id => productsData?.find(p => p.id === id)).filter(Boolean);
      setProducts(sorted as any[]);
      setLoading(false);
    };

    fetchCollectionProducts();
  }, [handle]);

  const sortedProducts = [...products].sort((a, b) => {
    if (sortBy === 'price-asc') return (a.price || 0) - (b.price || 0);
    if (sortBy === 'price-desc') return (b.price || 0) - (a.price || 0);
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    return 0;
  });

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const collectionJsonLd = useMemo(() => {
    if (!collection || products.length === 0) return undefined;
    return [
      getCollectionSchema(collection, products, baseUrl),
      getBreadcrumbSchema([
        { name: 'Home', url: '/' },
        { name: 'Shop', url: '/shop' },
        { name: collection.title, url: `/collections/${collection.handle}` },
      ], baseUrl),
    ];
  }, [collection, products, baseUrl]);

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      {collection && (
        <SEOHead
          title={collection.title}
          description={collection.description || `Shop the ${collection.title} collection from Webb's Cigars. Premium hand-rolled 72 ring gauge cigars with free shipping.`}
          canonicalPath={`/collections/${handle}`}
          image={collection.image_url}
          jsonLd={collectionJsonLd}
        />
      )}
      <Header />
      <CartDrawer />


      <div className="pt-28 lg:pt-36 pb-20">
        {/* Collection header */}
        <div className="max-w-7xl mx-auto px-6 mb-12">
          <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-3">COLLECTION</p>
          <h1 className="font-serif text-3xl lg:text-5xl text-white tracking-wide">
            {collection?.title || 'Loading...'}
          </h1>
          {collection?.description && (
            <p className="font-serif text-lg text-[#8B7355] mt-4 max-w-2xl">{collection.description}</p>
          )}
          <div className="w-16 h-[1px] bg-[#C9A961] mt-6" />
        </div>

        <div className="max-w-7xl mx-auto px-6">
          {/* Sort & count */}
          <div className="flex items-center justify-between mb-8">
            <p className="text-[#8B7355] font-serif text-sm">{products.length} {products.length === 1 ? 'product' : 'products'}</p>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-2 rounded focus:outline-none focus:border-[#C9A961]"
            >
              <option value="position">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name">Name</option>
            </select>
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
          ) : products.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-[#8B7355] font-serif text-lg">No products in this collection yet.</p>
              <Link to="/shop" className="text-[#C9A961] font-serif text-sm mt-4 inline-block hover:underline">Browse All Products</Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {sortedProducts.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}
