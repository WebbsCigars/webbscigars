import React from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '@/contexts/CartContext';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { X, Minus, Plus, Trash2, Calendar, Package, Crown, Sparkles } from 'lucide-react';

const CartDrawer: React.FC = () => {
  const { cart, isCartOpen, setIsCartOpen, removeFromCart, updateQuantity, cartTotal } = useCart();
  const { memberStatus, getMemberPrice, getMemberSavings } = useSubscription();

  if (!isCartOpen) return null;

  const isProductItem = (item: any) => !item.item_type || item.item_type === 'product';

  // Calculate total member savings across all product items
  const totalMemberSavings = memberStatus.isMember
    ? cart
        .filter(isProductItem)
        .reduce((sum, item) => sum + getMemberSavings(item.price) * item.quantity, 0)
    : 0;

  // Calculate the discounted cart total (original total minus member savings)
  const discountedCartTotal = cartTotal - totalMemberSavings;

  const getItemTypeLabel = (item: any) => {
    const type = item.item_type || 'product';
    if (type === 'event') return 'Event Ticket';
    if (type === 'subscription') return 'Monthly Subscription';
    return null;
  };

  const getItemTypeIcon = (item: any) => {
    const type = item.item_type || 'product';
    if (type === 'event') return <Calendar size={10} className="text-purple-400" />;
    if (type === 'subscription') return <Crown size={10} className="text-[#C9A961]" />;
    return null;
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/60 z-[80] backdrop-blur-sm" onClick={() => setIsCartOpen(false)} />
      <div className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-[#0D0D0D] z-[90] shadow-2xl border-l border-[#3E2723] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#3E2723]">
          <h2 className="text-[#C9A961] font-serif text-lg tracking-[0.2em] uppercase">Your Cart</h2>
          <button onClick={() => setIsCartOpen(false)} className="text-[#8B7355] hover:text-[#C9A961] transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Member Savings Banner */}
        {memberStatus.isMember && cart.length > 0 && totalMemberSavings > 0 && (
          <div className="mx-4 mt-4 bg-gradient-to-r from-[#1A1408] via-[#2A1F0F] to-[#1A1408] border border-[#C9A961]/30 rounded-lg px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#C9A961] to-[#8B7355] flex items-center justify-center flex-shrink-0">
                <Crown size={14} className="text-[#1A1A1A]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-[#C9A961] font-serif text-xs font-bold tracking-wider">
                    72 Club {memberStatus.tier}
                  </p>
                  <span className="bg-[#C9A961]/15 border border-[#C9A961]/30 rounded-full px-2 py-0.5 text-[#C9A961] text-[10px] font-serif font-bold">
                    {memberStatus.discount}% OFF
                  </span>
                </div>
                <p className="text-[#8B7355] font-serif text-[10px] mt-0.5">
                  You're saving <span className="text-[#C9A961] font-bold">${(totalMemberSavings / 100).toFixed(2)}</span> on this order
                </p>
              </div>
              <Sparkles size={14} className="text-[#C9A961]/40 flex-shrink-0" />
            </div>
          </div>
        )}

        {/* Non-member upsell banner */}
        {!memberStatus.isMember && cart.length > 0 && cart.some(isProductItem) && (
          <Link
            to="/subscribe"
            onClick={() => setIsCartOpen(false)}
            className="mx-4 mt-4 block bg-[#1A1A1A] border border-[#3E2723]/50 hover:border-[#C9A961]/30 rounded-lg px-4 py-3 transition-colors group"
          >
            <div className="flex items-center gap-2.5">
              <Crown size={14} className="text-[#5A4A3A] group-hover:text-[#C9A961] transition-colors flex-shrink-0" />
              <p className="text-[#5A4A3A] group-hover:text-[#8B7355] font-serif text-[11px] transition-colors">
                Join <span className="text-[#C9A961]">The 72 Club</span> for up to 20% off all products
              </p>
            </div>
          </Link>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {cart.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-[#8B7355] font-serif text-sm">Your cart is empty</p>
              <button onClick={() => setIsCartOpen(false)} className="mt-4 text-[#C9A961] font-serif text-sm underline underline-offset-4 hover:text-[#D4B872]">
                Continue Shopping
              </button>
            </div>
          ) : (
            cart.map((item, idx) => {
              const typeLabel = getItemTypeLabel(item);
              const typeIcon = getItemTypeIcon(item);
              const isSubscription = item.item_type === 'subscription';
              const isEvent = item.item_type === 'event';
              const isProduct = isProductItem(item);
              const showMemberPrice = memberStatus.isMember && isProduct && getMemberSavings(item.price) > 0;
              const memberPrice = getMemberPrice(item.price);

              return (
                <div key={`${item.product_id}-${item.variant_id}-${idx}`} className="flex gap-4 pb-6 border-b border-[#3E2723]/50">
                  {item.image ? (
                    <img src={item.image} alt={item.name} className="w-20 h-24 object-cover rounded bg-[#1A1A1A]" />
                  ) : (
                    <div className="w-20 h-24 rounded bg-[#1A1A1A] flex items-center justify-center flex-shrink-0">
                      {isEvent ? <Calendar size={24} className="text-purple-400/40" /> :
                       isSubscription ? <Crown size={24} className="text-[#C9A961]/40" /> :
                       <Package size={24} className="text-[#3E2723]" />}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    {typeLabel && (
                      <div className="flex items-center gap-1.5 mb-1">
                        {typeIcon}
                        <span className={`text-[10px] font-serif tracking-wider uppercase ${
                          isEvent ? 'text-purple-400' : 'text-[#C9A961]'
                        }`}>
                          {typeLabel}
                        </span>
                      </div>
                    )}
                    <h4 className="text-[#D4C5A9] font-serif text-sm truncate">{item.name}</h4>
                    {item.variant_title && (
                      <p className="text-[#8B7355] text-xs font-serif mt-0.5">{item.variant_title}</p>
                    )}
                    {/* Event details */}
                    {isEvent && item.metadata?.event_date && (
                      <p className="text-[#5A4A3A] text-[10px] font-serif mt-0.5">
                        {new Date(item.metadata.event_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        {item.metadata.location && ` · ${item.metadata.location}`}
                      </p>
                    )}
                    {/* Subscription details */}
                    {isSubscription && item.metadata?.tier_name && (
                      <p className="text-[#5A4A3A] text-[10px] font-serif mt-0.5">
                        {item.metadata.cigars_per_month} cigars/month · {item.metadata.tier_name} Tier
                      </p>
                    )}

                    {/* Price display with member pricing */}
                    <div className="mt-1">
                      {showMemberPrice ? (
                        <div className="flex items-center gap-2">
                          <span className="text-[#C9A961] font-serif text-sm font-bold">
                            ${(memberPrice / 100).toFixed(2)}
                          </span>
                          <span className="text-[#5A4A3A] font-serif text-xs line-through">
                            ${(item.price / 100).toFixed(2)}
                          </span>
                          <span className="bg-[#C9A961]/10 border border-[#C9A961]/20 rounded px-1.5 py-0.5 text-[#C9A961] text-[9px] font-serif font-bold flex items-center gap-0.5">
                            <Crown size={8} /> -{memberStatus.discount}%
                          </span>
                        </div>
                      ) : (
                        <p className="text-[#C9A961] font-serif text-sm">
                          ${(item.price / 100).toFixed(2)}
                          {isSubscription && <span className="text-[#5A4A3A] text-xs">/mo</span>}
                          {isEvent && item.quantity > 1 && <span className="text-[#5A4A3A] text-xs"> × {item.quantity} guests</span>}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 mt-2">
                      {/* Subscriptions are always qty 1, events use guest count */}
                      {!isSubscription && (
                        <>
                          <button onClick={() => updateQuantity(item.product_id, item.variant_id, item.quantity - 1)} className="text-[#8B7355] hover:text-[#C9A961] transition-colors">
                            <Minus size={14} />
                          </button>
                          <span className="text-[#D4C5A9] font-serif text-sm w-6 text-center">
                            {item.quantity}
                          </span>
                          <button onClick={() => updateQuantity(item.product_id, item.variant_id, item.quantity + 1)} className="text-[#8B7355] hover:text-[#C9A961] transition-colors">
                            <Plus size={14} />
                          </button>
                        </>
                      )}
                      <button onClick={() => removeFromCart(item.product_id, item.variant_id)} className="ml-auto text-[#5A4A3A] hover:text-red-400 transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="p-6 border-t border-[#3E2723]">
            {/* Subtotal with member discount breakdown */}
            {memberStatus.isMember && totalMemberSavings > 0 ? (
              <div className="space-y-1.5 mb-2">
                <div className="flex justify-between">
                  <span className="text-[#8B7355] font-serif text-sm">Subtotal</span>
                  <span className="text-[#5A4A3A] font-serif text-sm line-through">${(cartTotal / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#C9A961] font-serif text-xs flex items-center gap-1">
                    <Crown size={10} /> Member Discount
                  </span>
                  <span className="text-[#C9A961] font-serif text-xs">-${(totalMemberSavings / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-[#3E2723]/30">
                  <span className="text-[#D4C5A9] font-serif text-sm font-bold">Your Price</span>
                  <span className="text-[#C9A961] font-serif text-sm font-bold">${(discountedCartTotal / 100).toFixed(2)}</span>
                </div>
              </div>
            ) : (
              <div className="flex justify-between mb-2">
                <span className="text-[#8B7355] font-serif text-sm">Subtotal</span>
                <span className="text-[#C9A961] font-serif text-sm">${(cartTotal / 100).toFixed(2)}</span>
              </div>
            )}
            <p className="text-[#5A4A3A] text-xs font-serif mb-4">Free shipping on all orders</p>
            <Link
              to="/checkout"
              onClick={() => setIsCartOpen(false)}
              className="block w-full py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase text-center rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all"
            >
              Checkout
            </Link>
            <Link
              to="/cart"
              onClick={() => setIsCartOpen(false)}
              className="block w-full py-3 mt-2 border border-[#3E2723] text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase text-center rounded hover:border-[#C9A961]/50 transition-colors"
            >
              View Cart
            </Link>
          </div>
        )}
      </div>
    </>
  );
};

export default CartDrawer;
