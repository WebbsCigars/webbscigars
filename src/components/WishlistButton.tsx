import React from 'react';
import { Heart } from 'lucide-react';
import { useWishlist, WishlistItem } from '@/contexts/WishlistContext';

interface WishlistButtonProps {
  product: any;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  variant?: 'overlay' | 'inline';
}

const WishlistButton: React.FC<WishlistButtonProps> = ({
  product,
  size = 'md',
  className = '',
  variant = 'overlay',
}) => {
  const { toggleWishlist, isInWishlist } = useWishlist();
  const inWishlist = isInWishlist(product.id);

  const iconSize = size === 'sm' ? 14 : size === 'lg' ? 20 : 16;

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const item: WishlistItem = {
      product_id: product.id,
      name: product.name,
      handle: product.handle,
      price: product.variants?.length > 0
        ? [...product.variants].sort((a: any, b: any) => (a.position || 0) - (b.position || 0))[0]?.price || product.price
        : product.price,
      image: product.images?.[0],
      product_type: product.product_type,
      metadata: product.metadata,
    };

    toggleWishlist(item);
  };

  if (variant === 'inline') {
    return (
      <button
        onClick={handleClick}
        className={`flex items-center gap-2 px-4 py-3 border rounded font-serif text-sm transition-all ${
          inWishlist
            ? 'border-[#C9A961]/50 text-[#C9A961] bg-[#C9A961]/10'
            : 'border-[#3E2723] text-[#8B7355] hover:border-[#C9A961]/30 hover:text-[#C9A961]'
        } ${className}`}
        title={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
      >
        <Heart size={iconSize} className={inWishlist ? 'fill-current' : ''} />
        <span className="text-xs tracking-[0.15em] uppercase">
          {inWishlist ? 'Saved' : 'Save'}
        </span>
      </button>
    );
  }

  // Overlay variant (for product cards)
  return (
    <button
      onClick={handleClick}
      className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 ${
        inWishlist
          ? 'bg-[#C9A961]/20 backdrop-blur-sm border border-[#C9A961]/50 text-[#C9A961]'
          : 'bg-[#0D0D0D]/60 backdrop-blur-sm border border-[#D4C5A9]/20 text-[#D4C5A9] hover:text-[#C9A961] hover:border-[#C9A961]/40'
      } ${className}`}
      title={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
    >
      <Heart size={iconSize} className={inWishlist ? 'fill-current' : ''} />
    </button>
  );
};

export default WishlistButton;
