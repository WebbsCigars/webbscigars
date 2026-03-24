import React from 'react';
import { Link } from 'react-router-dom';
import { useWishlist } from '@/contexts/WishlistContext';
import { useCart } from '@/contexts/CartContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import { Heart, ShoppingBag, Trash2, ArrowRight } from 'lucide-react';

export default function WishlistPage() {
  const { wishlist, removeFromWishlist, clearWishlist } = useWishlist();
  const { addToCart } = useCart();

  const handleAddToCart = (item: any) => {
    addToCart({
      product_id: item.product_id,
      name: item.name,
      sku: item.handle,
      price: item.price,
      image: item.image,
    });
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <Header />
      <CartDrawer />

      <div className="pt-28 lg:pt-36 pb-20 max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-3">YOUR COLLECTION</p>
            <h1 className="font-serif text-3xl lg:text-5xl text-white tracking-wide">
              Saved <span className="text-[#C9A961]">Favorites</span>
            </h1>
          </div>
          {wishlist.length > 0 && (
            <button
              onClick={clearWishlist}
              className="text-[#5A4A3A] hover:text-red-400 font-serif text-sm transition-colors flex items-center gap-2"
            >
              <Trash2 size={14} /> Clear All
            </button>
          )}
        </div>
        <p className="font-serif text-lg text-[#8B7355] max-w-2xl mb-12">
          {wishlist.length > 0
            ? `You have ${wishlist.length} ${wishlist.length === 1 ? 'item' : 'items'} saved to your wishlist.`
            : 'Your wishlist is empty. Browse our collection and save your favorites.'}
        </p>

        {wishlist.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 rounded-full bg-[#1A1A1A] border border-[#3E2723]/50 flex items-center justify-center mx-auto mb-6">
              <Heart size={32} className="text-[#3E2723]" />
            </div>
            <h2 className="font-serif text-xl text-[#D4C5A9] mb-3">No Favorites Yet</h2>
            <p className="font-serif text-[#5A4A3A] mb-8 max-w-md mx-auto">
              Explore our premium cigar collection and tap the heart icon to save items you love.
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all"
            >
              Browse Collection <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {wishlist.map((item) => (
              <div
                key={item.product_id}
                className="group relative bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg overflow-hidden hover:border-[#C9A961]/30 transition-all duration-500"
              >
                {/* Remove heart button - positioned over image */}
                <button
                  onClick={() => removeFromWishlist(item.product_id)}
                  className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-[#0D0D0D]/70 backdrop-blur-sm border border-[#C9A961]/30 flex items-center justify-center text-[#C9A961] hover:bg-red-900/50 hover:border-red-500/50 hover:text-red-400 transition-all"
                  title="Remove from wishlist"
                >
                  <Heart size={16} className="fill-current" />
                </button>

                {/* Image */}
                <Link to={`/product/${item.handle}`} className="block relative aspect-[4/5] overflow-hidden">
                  <img
                    src={item.image || '/placeholder.svg'}
                    alt={item.name}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0D]/80 via-transparent to-transparent" />
                </Link>

                {/* Info */}
                <div className="p-4">
                  {item.metadata?.strength && (
                    <p className="text-[#8B7355] text-[10px] tracking-[0.3em] uppercase font-serif mb-1">
                      {item.metadata.strength} Body
                    </p>
                  )}
                  <Link to={`/product/${item.handle}`}>
                    <h3 className="text-[#D4C5A9] font-serif text-sm lg:text-base group-hover:text-[#C9A961] transition-colors line-clamp-1">
                      {item.name}
                    </h3>
                  </Link>
                  <p className="text-[#C9A961] font-serif text-sm mt-1.5">
                    ${(item.price / 100).toFixed(2)}
                  </p>

                  {/* Actions */}
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => handleAddToCart(item)}
                      className="flex-1 py-2.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-[10px] tracking-[0.2em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all flex items-center justify-center gap-1.5"
                    >
                      <ShoppingBag size={13} /> Add to Cart
                    </button>
                    <button
                      onClick={() => removeFromWishlist(item.product_id)}
                      className="px-3 py-2.5 border border-[#3E2723] text-[#8B7355] hover:text-red-400 hover:border-red-500/30 rounded transition-all"
                      title="Remove"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Continue shopping */}
        {wishlist.length > 0 && (
          <div className="text-center mt-12 pt-12 border-t border-[#3E2723]/50">
            <Link
              to="/shop"
              className="inline-flex items-center gap-3 text-[#C9A961] font-serif text-sm hover:underline underline-offset-4 transition-all"
            >
              Continue Shopping <ArrowRight size={16} />
            </Link>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
