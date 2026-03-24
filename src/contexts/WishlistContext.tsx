import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export interface WishlistItem {
  product_id: string;
  name: string;
  handle: string;
  price: number;
  image?: string;
  product_type?: string;
  metadata?: any;
}

interface WishlistContextType {
  wishlist: WishlistItem[];
  addToWishlist: (item: WishlistItem) => void;
  removeFromWishlist: (productId: string) => void;
  toggleWishlist: (item: WishlistItem) => void;
  isInWishlist: (productId: string) => boolean;
  wishlistCount: number;
  clearWishlist: () => void;
}

const WishlistContext = createContext<WishlistContextType>({
  wishlist: [],
  addToWishlist: () => {},
  removeFromWishlist: () => {},
  toggleWishlist: () => {},
  isInWishlist: () => false,
  wishlistCount: 0,
  clearWishlist: () => {},
});

export const useWishlist = () => useContext(WishlistContext);

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [wishlist, setWishlist] = useState<WishlistItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('ecom_wishlist') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('ecom_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  const addToWishlist = useCallback((item: WishlistItem) => {
    setWishlist(prev => {
      if (prev.some(i => i.product_id === item.product_id)) return prev;
      return [...prev, item];
    });
  }, []);

  const removeFromWishlist = useCallback((productId: string) => {
    setWishlist(prev => prev.filter(i => i.product_id !== productId));
  }, []);

  const toggleWishlist = useCallback((item: WishlistItem) => {
    setWishlist(prev => {
      if (prev.some(i => i.product_id === item.product_id)) {
        return prev.filter(i => i.product_id !== item.product_id);
      }
      return [...prev, item];
    });
  }, []);

  const isInWishlist = useCallback((productId: string) => {
    return wishlist.some(i => i.product_id === productId);
  }, [wishlist]);

  const clearWishlist = useCallback(() => {
    setWishlist([]);
    localStorage.removeItem('ecom_wishlist');
  }, []);

  return (
    <WishlistContext.Provider value={{
      wishlist,
      addToWishlist,
      removeFromWishlist,
      toggleWishlist,
      isInWishlist,
      wishlistCount: wishlist.length,
      clearWishlist,
    }}>
      {children}
    </WishlistContext.Provider>
  );
};
