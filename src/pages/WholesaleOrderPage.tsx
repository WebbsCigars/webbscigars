import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import WholesalePortalLayout from '@/components/WholesalePortalLayout';
import { useWholesaleAuth } from '@/contexts/WholesaleAuthContext';
import { supabase } from '@/lib/supabase';
import {
  Search, Package, Plus, Minus, Trash2, ShoppingCart,
  Send, ArrowRight, Check, AlertCircle, ChevronDown, Truck
} from 'lucide-react';
import { toast } from 'sonner';

interface Product {
  id: string;
  name: string;
  handle: string;
  price: number;
  sku: string;
  inventory_qty: number;
  images: string[];
  has_variants: boolean;
  product_type: string;
  variants: any[];
}

interface CartItem {
  product_id: string;
  variant_id?: string;
  name: string;
  variant_title?: string;
  sku: string;
  retail_price: number;
  wholesale_price: number;
  quantity: number;
  max_qty: number;
  image?: string;
}

export default function WholesaleOrderPage() {
  const { account } = useWholesaleAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [poNumber, setPONumber] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [step, setStep] = useState<'build' | 'review'>('build');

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

  const getWholesalePrice = (retailPrice: number) => Math.round(retailPrice * (1 - discount / 100));
  const formatCents = (cents: number) => '$' + (cents / 100).toFixed(2);

  const filteredProducts = products.filter(p => {
    if (!search) return true;
    const q = search.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q);
  });

  const addToCart = (product: Product, variant?: any) => {
    const retailPrice = variant?.price || product.price || 0;
    const wholesalePrice = getWholesalePrice(retailPrice);
    const stock = variant?.inventory_qty ?? product.inventory_qty ?? 999;
    const itemKey = product.id + (variant?.id || '');

    setCart(prev => {
      const existing = prev.find(i => i.product_id === product.id && i.variant_id === (variant?.id || undefined));
      if (existing) {
        return prev.map(i =>
          i.product_id === product.id && i.variant_id === (variant?.id || undefined)
            ? { ...i, quantity: Math.min(i.quantity + 1, i.max_qty) }
            : i
        );
      }
      return [...prev, {
        product_id: product.id,
        variant_id: variant?.id || undefined,
        name: product.name,
        variant_title: variant?.title || undefined,
        sku: variant?.sku || product.sku || product.handle,
        retail_price: retailPrice,
        wholesale_price: wholesalePrice,
        quantity: 1,
        max_qty: stock,
        image: product.images?.[0],
      }];
    });
    toast.success(`Added ${product.name}${variant?.title ? ` (${variant.title})` : ''} to order`);
  };

  const updateQuantity = (productId: string, variantId: string | undefined, qty: number) => {
    if (qty <= 0) {
      setCart(prev => prev.filter(i => !(i.product_id === productId && i.variant_id === variantId)));
      return;
    }
    setCart(prev => prev.map(i =>
      i.product_id === productId && i.variant_id === variantId
        ? { ...i, quantity: Math.min(qty, i.max_qty) }
        : i
    ));
  };

  const removeFromCart = (productId: string, variantId: string | undefined) => {
    setCart(prev => prev.filter(i => !(i.product_id === productId && i.variant_id === variantId)));
  };

  const subtotal = cart.reduce((sum, i) => sum + i.wholesale_price * i.quantity, 0);
  const retailTotal = cart.reduce((sum, i) => sum + i.retail_price * i.quantity, 0);
  const savings = retailTotal - subtotal;
  const totalItems = cart.reduce((sum, i) => sum + i.quantity, 0);

  const handleSubmitOrder = async () => {
    if (!account || cart.length === 0) return;
    setSubmitting(true);

    const paymentTermsDays = account.payment_terms_days || 30;
    const creditBalance = account.credit_balance || 0;

    // Check credit availability
    if (subtotal > creditBalance) {
      toast.error(`Insufficient credit. Available: $${(creditBalance / 100).toFixed(2)}, Order: $${(subtotal / 100).toFixed(2)}`);
      setSubmitting(false);
      return;
    }

    try {
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + paymentTermsDays);

      // Create order with credit payment
      const { data: order, error: orderError } = await supabase
        .from('wholesale_orders')
        .insert({
          account_id: account.id,
          status: 'pending',
          subtotal,
          discount: savings,
          shipping: 0,
          tax: 0,
          total: subtotal,
          shipping_address: account.address || null,
          payment_terms: `net${paymentTermsDays}`,
          payment_method: 'credit',
          payment_status: 'invoiced',
          payment_due_date: dueDate.toISOString(),
          po_number: poNumber.trim() || null,
          notes: notes.trim() || null,
        })
        .select('id, order_number')
        .single();

      if (orderError || !order) {
        toast.error('Failed to create order. Please try again.');
        setSubmitting(false);
        return;
      }

      // Create order items
      const items = cart.map(item => ({
        order_id: order.id,
        product_id: item.product_id,
        variant_id: item.variant_id || null,
        product_name: item.name,
        variant_title: item.variant_title || null,
        sku: item.sku,
        quantity: item.quantity,
        retail_price: item.retail_price,
        wholesale_price: item.wholesale_price,
        total: item.wholesale_price * item.quantity,
      }));

      await supabase.from('wholesale_order_items').insert(items);

      // Debit credit balance
      const newBalance = creditBalance - subtotal;
      await supabase.from('wholesale_accounts').update({
        credit_balance: newBalance,
        updated_at: new Date().toISOString(),
      }).eq('id', account.id);

      // Record credit transaction
      await supabase.from('wholesale_credit_transactions').insert({
        account_id: account.id,
        order_id: order.id,
        type: 'debit',
        amount: subtotal,
        balance_after: newBalance,
        description: `Order #${order.order_number || order.id.slice(0, 8)} — ${totalItems} items`,
        due_date: dueDate.toISOString(),
        created_by: 'system',
      });

      // Send notification
      await supabase.functions.invoke('send-wholesale-notification', {
        body: {
          type: 'order',
          orderNumber: order.order_number,
          businessName: account.business_name,
          contactName: account.contact_name,
          email: account.email,
          total: subtotal,
          itemCount: totalItems,
          poNumber: poNumber.trim(),
        }
      });

      setOrderNumber(order.order_number || order.id.slice(0, 8));
      setSubmitted(true);
      setCart([]);
    } catch (err) {
      console.error(err);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };


  if (submitted) {
    return (
      <WholesalePortalLayout>
        <div className="p-6 lg:p-8 max-w-2xl mx-auto">
          <div className="bg-[#1A1A1A] border border-[#C9A961]/30 rounded-2xl p-8 lg:p-12 text-center">
            <div className="w-20 h-20 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/30 flex items-center justify-center mx-auto mb-6">
              <Check size={40} className="text-[#C9A961]" />
            </div>
            <h2 className="font-serif text-2xl text-white mb-3">Order Submitted!</h2>
            <p className="font-serif text-[#8B7355] mb-2">
              Your wholesale order <span className="text-[#C9A961] font-bold">{orderNumber}</span> has been submitted.
            </p>
            <p className="font-serif text-[#5A4A3A] text-sm mb-8">
              Our team will review and process your order within 1-2 business days. Payment terms: Net 30.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => navigate('/wholesale/portal/orders')}
                className="px-6 py-3 bg-[#C9A961]/10 border border-[#C9A961]/30 text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase rounded-lg hover:bg-[#C9A961]/15 transition-all"
              >
                View Orders
              </button>
              <button
                onClick={() => { setSubmitted(false); setStep('build'); }}
                className="px-6 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all"
              >
                Place Another Order
              </button>
            </div>
          </div>
        </div>
      </WholesalePortalLayout>
    );
  }

  return (
    <WholesalePortalLayout>
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="font-serif text-2xl lg:text-3xl text-white tracking-wide mb-2">Place Wholesale Order</h1>
          <p className="font-serif text-[#8B7355] text-sm">
            Build your order below. Your <span className="text-[#C9A961] font-bold">{discount}% discount</span> is applied automatically.
          </p>
        </div>

        {/* Steps indicator */}
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={() => setStep('build')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-serif text-sm transition-all ${
              step === 'build' ? 'bg-[#C9A961]/10 text-[#C9A961] border border-[#C9A961]/30' : 'text-[#5A4A3A] hover:text-[#8B7355]'
            }`}
          >
            <span className="w-6 h-6 rounded-full bg-[#C9A961]/10 flex items-center justify-center text-xs font-bold">1</span>
            Build Order
          </button>
          <ArrowRight size={14} className="text-[#3E2723]" />
          <button
            onClick={() => cart.length > 0 && setStep('review')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-serif text-sm transition-all ${
              step === 'review' ? 'bg-[#C9A961]/10 text-[#C9A961] border border-[#C9A961]/30' : 'text-[#5A4A3A] hover:text-[#8B7355]'
            }`}
          >
            <span className="w-6 h-6 rounded-full bg-[#C9A961]/10 flex items-center justify-center text-xs font-bold">2</span>
            Review & Submit
          </button>
        </div>

        {step === 'build' ? (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Product list */}
            <div className="lg:col-span-2">
              {/* Search */}
              <div className="relative mb-4">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search products..."
                  className="w-full bg-[#1A1A1A] border border-[#3E2723]/50 text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
                />
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-20">
                  <div className="animate-spin w-8 h-8 border-2 border-[#C9A961] border-t-transparent rounded-full" />
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredProducts.map(product => {
                    const hasVariants = product.has_variants && product.variants?.length > 0;

                    if (hasVariants) {
                      return (
                        <div key={product.id} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
                          <div className="p-4 flex items-center gap-3 border-b border-[#3E2723]/30">
                            <div className="w-10 h-10 rounded-lg bg-[#0D0D0D] overflow-hidden flex-shrink-0">
                              {product.images?.[0] ? (
                                <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center"><Package size={14} className="text-[#3E2723]" /></div>
                              )}
                            </div>
                            <div>
                              <p className="text-[#D4C5A9] font-serif text-sm font-semibold">{product.name}</p>
                              <p className="text-[#5A4A3A] font-serif text-[10px]">{product.variants.length} variants</p>
                            </div>
                          </div>
                          <div className="divide-y divide-[#3E2723]/20">
                            {product.variants.sort((a: any, b: any) => (a.position || 0) - (b.position || 0)).map((variant: any) => {
                              const inCart = cart.find(i => i.product_id === product.id && i.variant_id === variant.id);
                              const stock = variant.inventory_qty ?? 999;
                              const outOfStock = stock === 0;

                              return (
                                <div key={variant.id} className="px-4 py-3 flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                                    <div>
                                      <p className="text-[#D4C5A9] font-serif text-xs">{variant.title}</p>
                                      <p className="text-[#5A4A3A] font-serif text-[10px]">SKU: {variant.sku || '—'}</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-4">
                                    <div className="text-right">
                                      <p className="text-[#C9A961] font-serif text-sm font-bold">{formatCents(getWholesalePrice(variant.price))}</p>
                                      <p className="text-[#5A4A3A] font-serif text-[10px] line-through">{formatCents(variant.price)}</p>
                                    </div>
                                    {inCart ? (
                                      <div className="flex items-center gap-1">
                                        <button onClick={() => updateQuantity(product.id, variant.id, inCart.quantity - 1)} className="w-7 h-7 rounded bg-[#0D0D0D] border border-[#3E2723] flex items-center justify-center text-[#8B7355] hover:text-[#C9A961] transition-colors">
                                          <Minus size={12} />
                                        </button>
                                        <input
                                          type="number"
                                          value={inCart.quantity}
                                          onChange={e => updateQuantity(product.id, variant.id, parseInt(e.target.value) || 0)}
                                          className="w-12 text-center bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-xs py-1 rounded"
                                          min={0}
                                          max={stock}
                                        />
                                        <button onClick={() => updateQuantity(product.id, variant.id, inCart.quantity + 1)} className="w-7 h-7 rounded bg-[#0D0D0D] border border-[#3E2723] flex items-center justify-center text-[#8B7355] hover:text-[#C9A961] transition-colors">
                                          <Plus size={12} />
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        onClick={() => !outOfStock && addToCart(product, variant)}
                                        disabled={outOfStock}
                                        className="px-3 py-1.5 bg-[#C9A961]/10 border border-[#C9A961]/30 text-[#C9A961] font-serif text-[10px] tracking-[0.1em] uppercase rounded hover:bg-[#C9A961]/15 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                      >
                                        {outOfStock ? 'Out' : 'Add'}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    // Simple product (no variants)
                    const retailPrice = product.price || 0;
                    const wholesalePrice = getWholesalePrice(retailPrice);
                    const stock = product.inventory_qty ?? 999;
                    const outOfStock = stock === 0;
                    const inCart = cart.find(i => i.product_id === product.id && !i.variant_id);

                    return (
                      <div key={product.id} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-[#0D0D0D] overflow-hidden flex-shrink-0">
                            {product.images?.[0] ? (
                              <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center"><Package size={14} className="text-[#3E2723]" /></div>
                            )}
                          </div>
                          <div>
                            <p className="text-[#D4C5A9] font-serif text-sm font-semibold">{product.name}</p>
                            <p className="text-[#5A4A3A] font-serif text-[10px]">SKU: {product.sku || '—'}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-[#C9A961] font-serif text-sm font-bold">{formatCents(wholesalePrice)}</p>
                            <p className="text-[#5A4A3A] font-serif text-[10px] line-through">{formatCents(retailPrice)}</p>
                          </div>
                          {inCart ? (
                            <div className="flex items-center gap-1">
                              <button onClick={() => updateQuantity(product.id, undefined, inCart.quantity - 1)} className="w-7 h-7 rounded bg-[#0D0D0D] border border-[#3E2723] flex items-center justify-center text-[#8B7355] hover:text-[#C9A961] transition-colors">
                                <Minus size={12} />
                              </button>
                              <input
                                type="number"
                                value={inCart.quantity}
                                onChange={e => updateQuantity(product.id, undefined, parseInt(e.target.value) || 0)}
                                className="w-12 text-center bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-xs py-1 rounded"
                                min={0}
                                max={stock}
                              />
                              <button onClick={() => updateQuantity(product.id, undefined, inCart.quantity + 1)} className="w-7 h-7 rounded bg-[#0D0D0D] border border-[#3E2723] flex items-center justify-center text-[#8B7355] hover:text-[#C9A961] transition-colors">
                                <Plus size={12} />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => !outOfStock && addToCart(product)}
                              disabled={outOfStock}
                              className="px-3 py-1.5 bg-[#C9A961]/10 border border-[#C9A961]/30 text-[#C9A961] font-serif text-[10px] tracking-[0.1em] uppercase rounded hover:bg-[#C9A961]/15 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              {outOfStock ? 'Out' : 'Add'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Cart sidebar */}
            <div className="lg:col-span-1">
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 sticky top-20">
                <div className="flex items-center gap-2 mb-4">
                  <ShoppingCart size={18} className="text-[#C9A961]" />
                  <h3 className="font-serif text-white text-lg">Order Summary</h3>
                </div>

                {cart.length === 0 ? (
                  <div className="text-center py-8">
                    <Package size={28} className="text-[#3E2723] mx-auto mb-2" />
                    <p className="text-[#5A4A3A] font-serif text-xs">Add products to your order</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2 mb-4 max-h-64 overflow-y-auto">
                      {cart.map(item => (
                        <div key={item.product_id + (item.variant_id || '')} className="flex items-center justify-between bg-[#0D0D0D] rounded-lg p-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-[#D4C5A9] font-serif text-xs truncate">{item.name}</p>
                            {item.variant_title && <p className="text-[#5A4A3A] font-serif text-[10px]">{item.variant_title}</p>}
                            <p className="text-[#C9A961] font-serif text-xs font-bold">{item.quantity} x {formatCents(item.wholesale_price)}</p>
                          </div>
                          <div className="flex items-center gap-2 ml-2">
                            <p className="text-[#D4C5A9] font-serif text-xs font-bold">{formatCents(item.wholesale_price * item.quantity)}</p>
                            <button onClick={() => removeFromCart(item.product_id, item.variant_id)} className="text-[#5A4A3A] hover:text-red-400 transition-colors">
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-[#3E2723]/50 pt-4 space-y-2">
                      <div className="flex justify-between text-[#8B7355] font-serif text-xs">
                        <span>Items</span>
                        <span>{totalItems}</span>
                      </div>
                      <div className="flex justify-between text-[#8B7355] font-serif text-xs">
                        <span>Retail Value</span>
                        <span className="line-through">{formatCents(retailTotal)}</span>
                      </div>
                      <div className="flex justify-between text-emerald-400 font-serif text-xs">
                        <span>Your Savings</span>
                        <span>-{formatCents(savings)}</span>
                      </div>
                      <div className="flex justify-between text-[#C9A961] font-serif text-lg font-bold pt-2 border-t border-[#3E2723]/50">
                        <span>Total</span>
                        <span>{formatCents(subtotal)}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => setStep('review')}
                      className="w-full mt-4 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all flex items-center justify-center gap-2"
                    >
                      Review Order <ArrowRight size={14} />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Review Step */
          <div className="max-w-3xl mx-auto">
            <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-2xl p-6 lg:p-8">
              <h2 className="font-serif text-xl text-white mb-6">Review Your Order</h2>

              {/* Items */}
              <div className="space-y-3 mb-6">
                {cart.map(item => (
                  <div key={item.product_id + (item.variant_id || '')} className="flex items-center justify-between bg-[#0D0D0D] rounded-lg p-4">
                    <div className="flex items-center gap-3">
                      {item.image && (
                        <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0">
                          <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div>
                        <p className="text-[#D4C5A9] font-serif text-sm">{item.name}</p>
                        {item.variant_title && <p className="text-[#5A4A3A] font-serif text-[10px]">{item.variant_title}</p>}
                        <p className="text-[#5A4A3A] font-serif text-[10px]">SKU: {item.sku}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[#D4C5A9] font-serif text-sm">{item.quantity} x {formatCents(item.wholesale_price)}</p>
                      <p className="text-[#C9A961] font-serif text-sm font-bold">{formatCents(item.wholesale_price * item.quantity)}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* PO Number & Notes */}
              <div className="grid md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">PO Number (Optional)</label>
                  <input
                    value={poNumber}
                    onChange={e => setPONumber(e.target.value)}
                    placeholder="Your purchase order number"
                    className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">Order Notes (Optional)</label>
                  <input
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="Special instructions..."
                    className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
                  />
                </div>
              </div>

              {/* Summary */}
              <div className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-xl p-5 mb-6">
                <div className="space-y-2">
                  <div className="flex justify-between font-serif text-sm">
                    <span className="text-[#8B7355]">Subtotal ({totalItems} items)</span>
                    <span className="text-[#D4C5A9]">{formatCents(subtotal)}</span>
                  </div>
                  <div className="flex justify-between font-serif text-sm">
                    <span className="text-emerald-400">Wholesale Savings ({discount}%)</span>
                    <span className="text-emerald-400">-{formatCents(savings)}</span>
                  </div>
                  <div className="flex justify-between font-serif text-sm">
                    <span className="text-[#8B7355]">Shipping</span>
                    <span className="text-emerald-400">Free</span>
                  </div>
                  <div className="flex justify-between font-serif text-sm">
                    <span className="text-[#8B7355]">Payment Terms</span>
                    <span className="text-[#D4C5A9]">Net 30</span>
                  </div>
                  <div className="border-t border-[#3E2723]/50 pt-3 flex justify-between font-serif text-xl font-bold">
                    <span className="text-white">Total</span>
                    <span className="text-[#C9A961]">{formatCents(subtotal)}</span>
                  </div>
                </div>
              </div>

              {/* Info box */}
              <div className="flex items-start gap-3 bg-[#C9A961]/5 border border-[#C9A961]/20 rounded-lg p-4 mb-6">
                <Truck size={18} className="text-[#C9A961] flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-[#D4C5A9] font-serif text-sm font-semibold mb-1">Order Processing</p>
                  <p className="text-[#8B7355] font-serif text-xs leading-relaxed">
                    Orders are reviewed and processed within 1-2 business days. You'll receive an email confirmation with tracking once shipped. Payment is due within 30 days of invoice.
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => setStep('build')}
                  className="flex-1 py-3.5 border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-[0.2em] uppercase rounded-lg hover:text-[#D4C5A9] hover:border-[#5A4A3A] transition-all"
                >
                  Back to Edit
                </button>
                <button
                  onClick={handleSubmitOrder}
                  disabled={submitting}
                  className="flex-1 py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send size={14} /> Submit Order
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </WholesalePortalLayout>
  );
}
