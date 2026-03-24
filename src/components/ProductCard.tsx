import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useCart } from '@/contexts/CartContext';
import { useSubscription } from '@/contexts/SubscriptionContext';
import WishlistButton from '@/components/WishlistButton';
import StockBadge, { getStockStatus } from '@/components/StockBadge';
import { Star, Crown } from 'lucide-react';

interface ProductCardProps {
  product: any;
}
// UUID v4 pattern for validating product IDs before DB queries
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Simple in-memory cache for review stats to avoid repeated queries
const reviewCache: Record<string, { avg: number; count: number }> = {};

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart } = useCart();
  const { memberStatus, getMemberPrice } = useSubscription();
  const [reviewStats, setReviewStats] = useState<{ avg: number; count: number } | null>(
    reviewCache[product.id] || null
  );

  useEffect(() => {
    if (reviewCache[product.id]) {
      setReviewStats(reviewCache[product.id]);
      return;
    }
    // Only query reviews if product.id is a valid UUID (skip for hardcoded slug IDs)
    if (!UUID_REGEX.test(product.id)) return;

    const fetchReviews = async () => {
      try {
        const { data } = await supabase
          .from('ecom_reviews')
          .select('rating')
          .eq('product_id', product.id)
          .eq('status', 'approved');

        if (data && data.length > 0) {
          const avg = data.reduce((s: number, r: any) => s + r.rating, 0) / data.length;
          const stats = { avg: Math.round(avg * 10) / 10, count: data.length };
          reviewCache[product.id] = stats;
          setReviewStats(stats);
        }
      } catch {
        // Silently fail — reviews are non-critical for card display
      }
    };
    fetchReviews();
  }, [product.id]);


  const getPrice = () => {
    if (product.variants && product.variants.length > 0) {
      const sorted = [...product.variants].sort((a: any, b: any) => (a.position || 0) - (b.position || 0));
      return sorted[0]?.price || product.price;
    }
    return product.price;
  };

  const price = getPrice();
  const hasMultiplePrices = product.variants && product.variants.length > 1;
  const stockInfo = getStockStatus(product);
  const isOutOfStock = stockInfo.status === 'out-of-stock';

  // Member pricing
  const isMember = memberStatus.isMember && memberStatus.discount > 0;
  const memberPrice = isMember ? getMemberPrice(price) : price;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    const firstVariant = product.variants?.sort((a: any, b: any) => (a.position || 0) - (b.position || 0))?.[0];
    addToCart({
      product_id: product.id,
      variant_id: firstVariant?.id || undefined,
      name: product.name,
      variant_title: firstVariant?.title || undefined,
      sku: firstVariant?.sku || product.sku || product.handle,
      price: firstVariant?.price || product.price,
      image: product.images?.[0],
    });
  };

  return (
    <Link to={`/product/${product.handle}`} className="group block">
      <div className={`relative overflow-hidden rounded-lg bg-[#1A1A1A] border border-[#3E2723]/50 hover:border-[#C9A961]/30 transition-all duration-500 ${isOutOfStock ? 'opacity-75' : ''}`}>
        {/* Image */}
        <div className="relative aspect-[4/5] overflow-hidden">
          <img
            src={product.images?.[0] || '/placeholder.svg'}
            alt={product.name}
            className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 ${isOutOfStock ? 'grayscale-[30%]' : ''}`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0D]/80 via-transparent to-transparent" />
          
          {/* Tags */}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5">
            {product.tags?.includes('limited') && (
              <span className="bg-[#C9A961] text-[#1A1A1A] text-[10px] font-serif font-bold tracking-wider px-2.5 py-1 rounded uppercase">Limited</span>
            )}
            {product.tags?.includes('best-seller') && (
              <span className="bg-[#3E2723] text-[#C9A961] text-[10px] font-serif font-bold tracking-wider px-2.5 py-1 rounded uppercase border border-[#C9A961]/30">Best Seller</span>
            )}
            {/* Member Price Badge */}
            {isMember && !isOutOfStock && (
              <span className="bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] text-[10px] font-serif font-bold tracking-wider px-2.5 py-1 rounded uppercase flex items-center gap-1">
                <Crown size={10} /> {memberStatus.discount}% Off
              </span>
            )}
            {/* Stock Badge */}
            <StockBadge product={product} size="sm" />
          </div>

          {/* Wishlist button */}
          <div className="absolute top-3 right-3 z-10">
            <WishlistButton product={product} size="sm" />
          </div>

          {/* Quick add overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-500">
            <button
              onClick={handleQuickAdd}
              disabled={isOutOfStock}
              className={`w-full py-3 font-serif font-bold text-xs tracking-[0.2em] uppercase rounded transition-colors ${
                isOutOfStock
                  ? 'bg-[#3E2723] text-[#5A4A3A] cursor-not-allowed'
                  : 'bg-[#C9A961] text-[#1A1A1A] hover:bg-[#D4B872]'
              }`}
            >
              {isOutOfStock ? 'Out of Stock' : 'Quick Add'}
            </button>
          </div>
        </div>

        {/* Info */}
        <div className="p-4">
          {product.metadata?.strength && (
            <p className="text-[#8B7355] text-[10px] tracking-[0.3em] uppercase font-serif mb-1">{product.metadata.strength} Body</p>
          )}
          <h3 className="text-[#D4C5A9] font-serif text-sm lg:text-base group-hover:text-[#C9A961] transition-colors line-clamp-1">
            {product.name}
          </h3>
          
          {/* Rating */}
          {reviewStats && reviewStats.count > 0 && (
            <div className="flex items-center gap-1.5 mt-1.5">
              <div className="flex gap-0.5">
                {[1,2,3,4,5].map(n => (
                  <Star key={n} size={11} className={n <= Math.round(reviewStats.avg) ? 'text-[#C9A961] fill-[#C9A961]' : 'text-[#3E2723]'} />
                ))}
              </div>
              <span className="text-[#8B7355] text-[10px] font-serif">({reviewStats.count})</span>
            </div>
          )}

          {/* Pricing */}
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            {isMember ? (
              <>
                <p className="text-[#C9A961] font-serif text-sm font-bold flex items-center gap-1">
                  <Crown size={11} />
                  {hasMultiplePrices ? 'From ' : ''}${(memberPrice / 100).toFixed(2)}
                </p>
                <p className="text-[#5A4A3A] font-serif text-xs line-through">
                  ${(price / 100).toFixed(2)}
                </p>
              </>
            ) : (
              <p className="text-[#C9A961] font-serif text-sm">
                {hasMultiplePrices ? 'From ' : ''}${(price / 100).toFixed(2)}
              </p>
            )}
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
};

export default ProductCard;
