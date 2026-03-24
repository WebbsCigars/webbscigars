import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type CartItemType = 'product' | 'event' | 'subscription';

export interface CartItem {
  product_id: string;
  variant_id?: string;
  quantity: number;
  name: string;
  variant_title?: string;
  sku?: string;
  price: number; // in cents
  image?: string;
  item_type?: CartItemType; // defaults to 'product'
  metadata?: Record<string, any>; // extra data for events/subscriptions
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  removeFromCart: (productId: string, variantId?: string) => void;
  updateQuantity: (productId: string, variantId: string | undefined, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartTotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  hasItemType: (type: CartItemType) => boolean;
  getItemsByType: (type: CartItemType) => CartItem[];
}

const CartContext = createContext<CartContextType>({
  cart: [],
  addToCart: () => {},
  removeFromCart: () => {},
  updateQuantity: () => {},
  clearCart: () => {},
  cartCount: 0,
  cartTotal: 0,
  isCartOpen: false,
  setIsCartOpen: () => {},
  hasItemType: () => false,
  getItemsByType: () => [],
});

export const useCart = () => useContext(CartContext);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('ecom_cart') || '[]');
    } catch { return []; }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('ecom_cart', JSON.stringify(cart));
  }, [cart]);

  const addToCart = useCallback((item: Omit<CartItem, 'quantity'>, quantity = 1) => {
    setCart(prev => {
      // For subscriptions, only allow one subscription at a time — replace existing
      if (item.item_type === 'subscription') {
        const withoutSubs = prev.filter(i => i.item_type !== 'subscription');
        return [...withoutSubs, { ...item, quantity: 1 }];
      }

      // For events, match by product_id (event_id) — don't stack, replace quantity
      if (item.item_type === 'event') {
        const existingIdx = prev.findIndex(i => i.product_id === item.product_id && i.item_type === 'event');
        if (existingIdx >= 0) {
          const updated = [...prev];
          updated[existingIdx] = { ...item, quantity };
          return updated;
        }
        return [...prev, { ...item, quantity }];
      }

      // Default product behavior
      const idx = prev.findIndex(i => i.product_id === item.product_id && i.variant_id === item.variant_id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + quantity };
        return updated;
      }
      return [...prev, { ...item, quantity }];
    });
    setIsCartOpen(true);
  }, []);

  const removeFromCart = useCallback((productId: string, variantId?: string) => {
    setCart(prev => prev.filter(i => !(i.product_id === productId && i.variant_id === variantId)));
  }, []);

  const updateQuantity = useCallback((productId: string, variantId: string | undefined, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId, variantId);
      return;
    }
    setCart(prev => prev.map(i =>
      i.product_id === productId && i.variant_id === variantId ? { ...i, quantity } : i
    ));
  }, [removeFromCart]);

  const clearCart = useCallback(() => {
    setCart([]);
    localStorage.removeItem('ecom_cart');
  }, []);

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartTotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const hasItemType = useCallback((type: CartItemType) => {
    return cart.some(i => (i.item_type || 'product') === type);
  }, [cart]);

  const getItemsByType = useCallback((type: CartItemType) => {
    return cart.filter(i => (i.item_type || 'product') === type);
  }, [cart]);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, cartCount, cartTotal, isCartOpen, setIsCartOpen, hasItemType, getItemsByType }}>
      {children}
    </CartContext.Provider>
  );
};
