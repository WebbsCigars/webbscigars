import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Search, X, Clock, TrendingUp, ArrowRight, Star, Loader2 } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import WishlistButton from '@/components/WishlistButton';

const RECENT_SEARCHES_KEY = 'webbs_recent_searches';
const MAX_RECENT_SEARCHES = 8;

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

const SearchOverlay: React.FC<SearchOverlayProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<any[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load recent searches from localStorage
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) || '[]');
      setRecentSearches(stored);
    } catch {
      setRecentSearches([]);
    }
  }, [isOpen]);

  // Fetch featured products on open
  useEffect(() => {
    if (!isOpen) return;
    const fetchFeatured = async () => {
      const { data } = await supabase
        .from('ecom_products')
        .select('*, variants:ecom_product_variants(*)')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(6);
      if (data) setFeaturedProducts(data);
    };
    fetchFeatured();
  }, [isOpen]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      setQuery('');
      setResults([]);
      setHasSearched(false);
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Escape key to close
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  // Debounced search
  const searchProducts = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      setHasSearched(false);
      setLoading(false);
      return;
    }

    setLoading(true);
    setHasSearched(true);

    const trimmed = searchQuery.trim();

    // Search by name, description, product_type, and tags
    const { data } = await supabase
      .from('ecom_products')
      .select('*, variants:ecom_product_variants(*)')
      .eq('status', 'active')
      .or(`name.ilike.%${trimmed}%,description.ilike.%${trimmed}%,product_type.ilike.%${trimmed}%,vendor.ilike.%${trimmed}%`)
      .order('created_at', { ascending: false })
      .limit(12);

    setResults(data || []);
    setLoading(false);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      searchProducts(value);
    }, 300);
  };

  const saveRecentSearch = (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    const updated = [trimmed, ...recentSearches.filter(s => s.toLowerCase() !== trimmed.toLowerCase())].slice(0, MAX_RECENT_SEARCHES);
    setRecentSearches(updated);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  };

  const removeRecentSearch = (term: string) => {
    const updated = recentSearches.filter(s => s !== term);
    setRecentSearches(updated);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  };

  const handleResultClick = (product: any) => {
    if (query.trim()) saveRecentSearch(query);
    onClose();
    navigate(`/product/${product.handle}`);
  };

  const handleRecentSearchClick = (term: string) => {
    setQuery(term);
    searchProducts(term);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      saveRecentSearch(query);
      if (results.length === 1) {
        handleResultClick(results[0]);
      }
    }
  };

  const handleQuickAdd = (e: React.MouseEvent, product: any) => {
    e.stopPropagation();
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

  const getPrice = (product: any) => {
    if (product.variants && product.variants.length > 0) {
      const sorted = [...product.variants].sort((a: any, b: any) => (a.position || 0) - (b.position || 0));
      return sorted[0]?.price || product.price;
    }
    return product.price;
  };

  const handleViewAll = () => {
    if (query.trim()) saveRecentSearch(query);
    onClose();
    navigate('/shop');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex flex-col">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-[#0D0D0D]/95 backdrop-blur-xl"
        onClick={onClose}
      />

      {/* Content */}
      <div ref={overlayRef} className="relative z-10 flex flex-col h-full animate-in fade-in duration-200">
        {/* Header with search input */}
        <div className="border-b border-[#C9A961]/10 bg-[#0D0D0D]/80 backdrop-blur-md">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
            {/* Close button */}
            <div className="flex justify-end mb-4">
              <button
                onClick={onClose}
                className="text-[#8B7355] hover:text-[#C9A961] transition-colors p-1"
                aria-label="Close search"
              >
                <X size={24} />
              </button>
            </div>

            {/* Search form */}
            <form onSubmit={handleSubmit} className="relative">
              <Search
                size={22}
                className="absolute left-5 top-1/2 -translate-y-1/2 text-[#8B7355] pointer-events-none"
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={handleInputChange}
                placeholder="Search cigars, collections, flavors..."
                className="w-full bg-[#1A1A1A] border border-[#3E2723] rounded-xl pl-14 pr-14 py-5 text-[#D4C5A9] text-lg font-serif placeholder:text-[#5A4A3A] focus:outline-none focus:border-[#C9A961]/40 focus:ring-1 focus:ring-[#C9A961]/20 transition-all"
                autoComplete="off"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setResults([]);
                    setHasSearched(false);
                    inputRef.current?.focus();
                  }}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-[#8B7355] hover:text-[#C9A961] transition-colors"
                >
                  <X size={18} />
                </button>
              )}
              {loading && (
                <Loader2
                  size={18}
                  className="absolute right-14 top-1/2 -translate-y-1/2 text-[#C9A961] animate-spin"
                />
              )}
            </form>
          </div>
        </div>

        {/* Scrollable results area */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
            {/* Search Results */}
            {hasSearched && !loading && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <p className="text-[#8B7355] text-sm font-serif tracking-wider">
                    {results.length} {results.length === 1 ? 'RESULT' : 'RESULTS'} FOR &ldquo;{query}&rdquo;
                  </p>
                  {results.length > 0 && (
                    <button
                      onClick={handleViewAll}
                      className="flex items-center gap-1.5 text-[#C9A961] text-xs tracking-[0.2em] uppercase font-serif hover:text-[#D4B872] transition-colors"
                    >
                      View All <ArrowRight size={14} />
                    </button>
                  )}
                </div>

                {results.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-[#1A1A1A] border border-[#3E2723] flex items-center justify-center">
                      <Search size={32} className="text-[#3E2723]" />
                    </div>
                    <h3 className="text-[#D4C5A9] font-serif text-xl mb-2">No cigars found</h3>
                    <p className="text-[#8B7355] font-serif text-sm max-w-md mx-auto">
                      We couldn't find any products matching your search. Try different keywords or browse our collections.
                    </p>
                    <button
                      onClick={() => { onClose(); navigate('/shop'); }}
                      className="mt-6 px-8 py-3 bg-gradient-to-r from-[#C9A961] to-[#D4B872] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#C9A961] transition-all"
                    >
                      Browse All Products
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {results.map(product => (
                      <SearchResultCard
                        key={product.id}
                        product={product}
                        onClick={() => handleResultClick(product)}
                        onQuickAdd={(e) => handleQuickAdd(e, product)}
                        getPrice={getPrice}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Empty state: Recent searches + Featured */}
            {!hasSearched && (
              <div className="space-y-10">
                {/* Recent Searches */}
                {recentSearches.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Clock size={14} className="text-[#8B7355]" />
                        <h3 className="text-[#8B7355] text-xs tracking-[0.3em] uppercase font-serif">
                          Recent Searches
                        </h3>
                      </div>
                      <button
                        onClick={clearRecentSearches}
                        className="text-[#5A4A3A] hover:text-[#C9A961] text-xs font-serif tracking-wider uppercase transition-colors"
                      >
                        Clear All
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {recentSearches.map((term, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleRecentSearchClick(term)}
                          className="group flex items-center gap-2 bg-[#1A1A1A] border border-[#3E2723]/50 hover:border-[#C9A961]/30 rounded-full px-4 py-2 transition-all"
                        >
                          <Clock size={12} className="text-[#5A4A3A] group-hover:text-[#8B7355] transition-colors" />
                          <span className="text-[#D4C5A9] text-sm font-serif group-hover:text-[#C9A961] transition-colors">
                            {term}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              removeRecentSearch(term);
                            }}
                            className="text-[#3E2723] hover:text-[#C9A961] transition-colors ml-1"
                          >
                            <X size={12} />
                          </button>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Popular Suggestions */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp size={14} className="text-[#C9A961]" />
                    <h3 className="text-[#8B7355] text-xs tracking-[0.3em] uppercase font-serif">
                      Popular Searches
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-2 mb-8">
                    {['Robusto', 'Toro', 'Churchill', 'Maduro', 'Connecticut', 'Sampler'].map(term => (
                      <button
                        key={term}
                        onClick={() => handleRecentSearchClick(term)}
                        className="bg-[#1A1A1A] border border-[#3E2723]/50 hover:border-[#C9A961]/30 rounded-full px-4 py-2 text-[#D4C5A9] text-sm font-serif hover:text-[#C9A961] transition-all"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Featured Products */}
                {featuredProducts.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className="flex items-center gap-2">
                        <Star size={14} className="text-[#C9A961] fill-[#C9A961]" />
                        <h3 className="text-[#8B7355] text-xs tracking-[0.3em] uppercase font-serif">
                          Featured Products
                        </h3>
                      </div>
                      <button
                        onClick={() => { onClose(); navigate('/shop'); }}
                        className="flex items-center gap-1.5 text-[#C9A961] text-xs tracking-[0.2em] uppercase font-serif hover:text-[#D4B872] transition-colors"
                      >
                        View All <ArrowRight size={14} />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4">
                      {featuredProducts.map(product => (
                        <SearchResultCard
                          key={product.id}
                          product={product}
                          onClick={() => handleResultClick(product)}
                          onQuickAdd={(e) => handleQuickAdd(e, product)}
                          getPrice={getPrice}
                          featured
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer hint */}
        <div className="border-t border-[#C9A961]/10 bg-[#0D0D0D]/80 backdrop-blur-md">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="hidden sm:flex items-center gap-1.5 text-[#5A4A3A] text-xs font-serif">
                <kbd className="bg-[#1A1A1A] border border-[#3E2723] rounded px-1.5 py-0.5 text-[10px] text-[#8B7355]">ESC</kbd>
                to close
              </span>
              <span className="hidden sm:flex items-center gap-1.5 text-[#5A4A3A] text-xs font-serif">
                <kbd className="bg-[#1A1A1A] border border-[#3E2723] rounded px-1.5 py-0.5 text-[10px] text-[#8B7355]">ENTER</kbd>
                to search
              </span>
            </div>
            <p className="text-[#5A4A3A] text-xs font-serif tracking-wider">
              WEBB'S CIGARS
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─── Search Result Card ─── */
interface SearchResultCardProps {
  product: any;
  onClick: () => void;
  onQuickAdd: (e: React.MouseEvent) => void;
  getPrice: (product: any) => number;
  featured?: boolean;
}

const SearchResultCard: React.FC<SearchResultCardProps> = ({
  product,
  onClick,
  onQuickAdd,
  getPrice,
  featured = false,
}) => {
  const price = getPrice(product);
  const hasMultiplePrices = product.variants && product.variants.length > 1;

  return (
    <div
      onClick={onClick}
      className={`group cursor-pointer rounded-lg overflow-hidden border transition-all duration-300 hover:shadow-lg hover:shadow-[#C9A961]/5 ${
        featured
          ? 'bg-[#1A1A1A] border-[#C9A961]/15 hover:border-[#C9A961]/40'
          : 'bg-[#1A1A1A] border-[#3E2723]/50 hover:border-[#C9A961]/30'
      }`}
    >
      {/* Image */}
      <div className="relative aspect-[4/5] overflow-hidden">
        <img
          src={product.images?.[0] || '/placeholder.svg'}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0D]/80 via-transparent to-transparent" />

        {/* Tags */}
        <div className="absolute top-2 left-2 flex gap-1.5">
          {product.tags?.includes('limited') && (
            <span className="bg-[#C9A961] text-[#1A1A1A] text-[9px] font-serif font-bold tracking-wider px-2 py-0.5 rounded uppercase">
              Limited
            </span>
          )}
          {product.tags?.includes('best-seller') && (
            <span className="bg-[#3E2723] text-[#C9A961] text-[9px] font-serif font-bold tracking-wider px-2 py-0.5 rounded uppercase border border-[#C9A961]/30">
              Best Seller
            </span>
          )}
          {featured && !product.tags?.includes('limited') && !product.tags?.includes('best-seller') && (
            <span className="bg-[#C9A961]/20 text-[#C9A961] text-[9px] font-serif font-bold tracking-wider px-2 py-0.5 rounded uppercase border border-[#C9A961]/30 backdrop-blur-sm">
              Featured
            </span>
          )}
        </div>

        {/* Wishlist button */}
        <div className="absolute top-2 right-2 z-10" onClick={(e) => e.stopPropagation()}>
          <WishlistButton product={product} size="sm" />
        </div>

        {/* Quick add on hover */}
        <div className="absolute bottom-0 left-0 right-0 p-3 translate-y-full group-hover:translate-y-0 transition-transform duration-400">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onQuickAdd(e);
            }}
            className="w-full py-2.5 bg-[#C9A961] text-[#1A1A1A] font-serif font-bold text-[10px] tracking-[0.2em] uppercase rounded hover:bg-[#D4B872] transition-colors"
          >
            Quick Add
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="p-3">
        {product.metadata?.strength && (
          <p className="text-[#8B7355] text-[9px] tracking-[0.3em] uppercase font-serif mb-0.5">
            {product.metadata.strength} Body
          </p>
        )}
        <h4 className="text-[#D4C5A9] font-serif text-sm group-hover:text-[#C9A961] transition-colors line-clamp-1">
          {product.name}
        </h4>
        <p className="text-[#C9A961] font-serif text-sm mt-1">
          {hasMultiplePrices ? 'From ' : ''}${(price / 100).toFixed(2)}
        </p>
        {product.metadata?.flavor_notes && (
          <p className="text-[#5A4A3A] text-[11px] font-serif mt-1.5 line-clamp-1">
            {product.metadata.flavor_notes}
          </p>
        )}
      </div>
    </div>
  );
};

export default SearchOverlay;
