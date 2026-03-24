import React from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '@/contexts/CartContext';
import { useSubscription } from '@/contexts/SubscriptionContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import { Minus, Plus, Trash2, ArrowLeft, Truck, Calendar, Crown, Package, Sparkles } from 'lucide-react';

export default function CartPage() {
  const { cart, removeFromCart, updateQuantity, cartTotal } = useCart();
  const { memberStatus, getMemberPrice, getMemberSavings } = useSubscription();

  const isProductItem = (item: any) => !item.item_type || item.item_type === 'product';

  // Calculate total member savings across all product items
  const totalMemberSavings = memberStatus.isMember
    ? cart
        .filter(isProductItem)
        .reduce((sum, item) => sum + getMemberSavings(item.price) * item.quantity, 0)
    : 0;

  const discountedCartTotal = cartTotal - totalMemberSavings;

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <Header />
      <CartDrawer />

      <div className="pt-28 lg:pt-36 pb-20 max-w-5xl mx-auto px-6">
        <Link to="/shop" className="inline-flex items-center gap-2 text-[#8B7355] font-serif text-sm hover:text-[#C9A961] transition-colors mb-8">
          <ArrowLeft size={16} /> Continue Shopping
        </Link>

        <h1 className="font-serif text-3xl lg:text-4xl text-white tracking-wide mb-8">Your Cart</h1>

        {/* ═══════════════════════════════════════════════════════════ */}
        {/* 72 CLUB MEMBER SAVINGS BANNER                             */}
        {/* ═══════════════════════════════════════════════════════════ */}
        {memberStatus.isMember && cart.length > 0 && totalMemberSavings > 0 && (
          <div className="mb-8 bg-gradient-to-r from-[#1A1408] via-[#2A1F0F] to-[#1A1408] border border-[#C9A961]/30 rounded-xl p-5 relative overflow-hidden">
            {/* Decorative elements */}
            <div className="absolute -top-8 -right-8 w-24 h-24 bg-[#C9A961]/5 rounded-full" />
            <div className="absolute -bottom-6 -left-6 w-20 h-20 bg-[#C9A961]/5 rounded-full" />
            
            <div className="relative flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#C9A961] to-[#8B7355] flex items-center justify-center flex-shrink-0 shadow-lg shadow-[#C9A961]/20">
                <Crown size={20} className="text-[#1A1A1A]" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="text-[#C9A961] font-serif text-sm font-bold tracking-[0.15em] uppercase">
                    72 Club {memberStatus.tier} Member
                  </h3>
                  <span className="bg-[#C9A961]/15 border border-[#C9A961]/30 rounded-full px-3 py-1 text-[#C9A961] text-xs font-serif font-bold flex items-center gap-1.5">
                    <Sparkles size={10} /> {memberStatus.discount}% OFF ALL PRODUCTS
                  </span>
                </div>
                <p className="text-[#8B7355] font-serif text-sm mt-1">
                  You're saving <span className="text-[#C9A961] font-bold text-base">${(totalMemberSavings / 100).toFixed(2)}</span> on this order with your member discount
                </p>
              </div>
              <Link
                to="/account/subscription"
                className="hidden sm:flex items-center gap-1.5 text-[#C9A961]/60 hover:text-[#C9A961] text-[10px] font-serif tracking-wider uppercase transition-colors flex-shrink-0"
              >
                Manage
              </Link>
            </div>
          </div>
        )}

        {/* Non-member upsell banner */}
        {!memberStatus.isMember && cart.length > 0 && cart.some(isProductItem) && (
          <Link
            to="/subscribe"
            className="block mb-8 bg-[#1A1A1A] border border-[#3E2723]/50 hover:border-[#C9A961]/30 rounded-xl p-5 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-[#3E2723]/30 border border-[#C9A961]/20 group-hover:border-[#C9A961]/40 flex items-center justify-center flex-shrink-0 transition-colors">
                <Crown size={18} className="text-[#5A4A3A] group-hover:text-[#C9A961] transition-colors" />
              </div>
              <div className="flex-1">
                <p className="text-[#D4C5A9] font-serif text-sm group-hover:text-white transition-colors">
                  Join <span className="text-[#C9A961] font-bold">The 72 Club</span> and save up to 20% on every order
                </p>
                <p className="text-[#5A4A3A] font-serif text-xs mt-0.5 group-hover:text-[#8B7355] transition-colors">
                  Starting at $49.99/month · Premium cigars delivered + member pricing
                </p>
              </div>
              <span className="text-[#5A4A3A] group-hover:text-[#C9A961] font-serif text-xs tracking-wider uppercase transition-colors hidden sm:block">
                Learn More →
              </span>
            </div>
          </Link>
        )}

        {cart.length === 0 ? (
          <div className="text-center py-20 bg-[#1A1A1A] rounded-lg border border-[#3E2723]/50">
            <p className="text-[#8B7355] font-serif text-lg mb-4">Your cart is empty</p>
            <Link to="/shop" className="inline-block px-8 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all">
              Shop Now
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              {cart.map((item, idx) => {
                const isSubscription = item.item_type === 'subscription';
                const isEvent = item.item_type === 'event';
                const isProduct = isProductItem(item);
                const showMemberPrice = memberStatus.isMember && isProduct && getMemberSavings(item.price) > 0;
                const memberPrice = getMemberPrice(item.price);
                const itemSavings = getMemberSavings(item.price) * item.quantity;

                return (
                  <div key={`${item.product_id}-${item.variant_id}-${idx}`} className={`flex gap-4 p-4 bg-[#1A1A1A] rounded-lg border ${
                    isEvent ? 'border-purple-500/20' : isSubscription ? 'border-[#C9A961]/20' : showMemberPrice ? 'border-[#C9A961]/15' : 'border-[#3E2723]/50'
                  }`}>
                    <div className="relative">
                      {item.image ? (
                        <img src={item.image} alt={item.name} className="w-24 h-28 object-cover rounded" />
                      ) : (
                        <div className="w-24 h-28 rounded bg-[#0D0D0D] flex items-center justify-center flex-shrink-0">
                          {isEvent ? <Calendar size={28} className="text-purple-400/40" /> :
                           isSubscription ? <Crown size={28} className="text-[#C9A961]/40" /> :
                           <Package size={28} className="text-[#3E2723]" />}
                        </div>
                      )}
                      {/* Member discount badge on product image */}
                      {showMemberPrice && (
                        <div className="absolute -top-1.5 -left-1.5 bg-gradient-to-br from-[#C9A961] to-[#8B7355] rounded-full w-7 h-7 flex items-center justify-center shadow-md">
                          <Crown size={12} className="text-[#1A1A1A]" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      {/* Type badge */}
                      {(isEvent || isSubscription) && (
                        <div className="flex items-center gap-1.5 mb-1">
                          {isEvent ? <Calendar size={11} className="text-purple-400" /> : <Crown size={11} className="text-[#C9A961]" />}
                          <span className={`text-[10px] font-serif tracking-[0.2em] uppercase ${
                            isEvent ? 'text-purple-400' : 'text-[#C9A961]'
                          }`}>
                            {isEvent ? 'Event Ticket' : 'Monthly Subscription'}
                          </span>
                        </div>
                      )}
                      <h3 className="text-[#D4C5A9] font-serif truncate">{item.name}</h3>
                      {item.variant_title && <p className="text-[#8B7355] text-sm font-serif">{item.variant_title}</p>}

                      {/* Event details */}
                      {isEvent && item.metadata && (
                        <div className="mt-1 space-y-0.5">
                          {item.metadata.event_date && (
                            <p className="text-[#5A4A3A] text-xs font-serif flex items-center gap-1.5">
                              <Calendar size={10} />
                              {new Date(item.metadata.event_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                            </p>
                          )}
                          {item.metadata.location && (
                            <p className="text-[#5A4A3A] text-xs font-serif">{item.metadata.location}</p>
                          )}
                          <p className="text-[#8B7355] text-xs font-serif">
                            {item.quantity} {item.quantity === 1 ? 'guest' : 'guests'} × ${(item.price / 100).toFixed(2)}
                          </p>
                        </div>
                      )}

                      {/* Subscription details */}
                      {isSubscription && item.metadata && (
                        <div className="mt-1">
                          <p className="text-[#5A4A3A] text-xs font-serif">
                            {item.metadata.cigars_per_month} cigars per month · {item.metadata.tier_name} Tier
                          </p>
                          <p className="text-[#8B7355] text-xs font-serif mt-0.5">
                            First month charged at checkout · Recurring monthly
                          </p>
                        </div>
                      )}

                      {/* Price display — member pricing for products */}
                      <div className="mt-1">
                        {showMemberPrice ? (
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[#C9A961] font-serif font-bold">
                              ${(memberPrice / 100).toFixed(2)}
                            </span>
                            <span className="text-[#5A4A3A] font-serif text-sm line-through">
                              ${(item.price / 100).toFixed(2)}
                            </span>
                            <span className="bg-[#C9A961]/10 border border-[#C9A961]/20 rounded px-1.5 py-0.5 text-[#C9A961] text-[9px] font-serif font-bold flex items-center gap-0.5">
                              <Crown size={8} /> -{memberStatus.discount}%
                            </span>
                          </div>
                        ) : (
                          <p className="text-[#C9A961] font-serif mt-1">
                            ${(item.price / 100).toFixed(2)}
                            {isSubscription && <span className="text-[#5A4A3A] text-sm">/mo</span>}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-4 mt-3">
                        {/* Quantity controls — not for subscriptions */}
                        {!isSubscription && (
                          <div className="flex items-center gap-3 border border-[#3E2723] rounded">
                            <button onClick={() => updateQuantity(item.product_id, item.variant_id, item.quantity - 1)} className="p-2 text-[#8B7355] hover:text-[#C9A961]">
                              <Minus size={14} />
                            </button>
                            <span className="text-[#D4C5A9] font-serif text-sm w-6 text-center">
                              {item.quantity}
                            </span>
                            <button onClick={() => updateQuantity(item.product_id, item.variant_id, item.quantity + 1)} className="p-2 text-[#8B7355] hover:text-[#C9A961]">
                              <Plus size={14} />
                            </button>
                          </div>
                        )}
                        {/* Line total with member pricing */}
                        {showMemberPrice ? (
                          <div className="flex items-center gap-2">
                            <p className="text-[#C9A961] font-serif font-bold">${((memberPrice * item.quantity) / 100).toFixed(2)}</p>
                            {item.quantity > 1 && (
                              <p className="text-[#5A4A3A] font-serif text-xs line-through">${((item.price * item.quantity) / 100).toFixed(2)}</p>
                            )}
                          </div>
                        ) : (
                          <p className="text-[#C9A961] font-serif font-bold">${((item.price * item.quantity) / 100).toFixed(2)}</p>
                        )}
                        <button onClick={() => removeFromCart(item.product_id, item.variant_id)} className="ml-auto text-[#5A4A3A] hover:text-red-400 transition-colors">
                          <Trash2 size={16} />
                        </button>
                      </div>

                      {/* Per-item savings callout */}
                      {showMemberPrice && itemSavings > 0 && (
                        <p className="text-[#C9A961]/60 font-serif text-[10px] mt-1.5 flex items-center gap-1">
                          <Sparkles size={8} /> Saving ${(itemSavings / 100).toFixed(2)} with member pricing
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Summary */}
            <div className="bg-[#1A1A1A] rounded-lg border border-[#3E2723]/50 p-6 h-fit sticky top-32">
              <h3 className="text-[#C9A961] font-serif text-lg tracking-wider mb-6">Order Summary</h3>
              <div className="space-y-3 pb-4 border-b border-[#3E2723]/50">
                <div className="flex justify-between">
                  <span className="text-[#8B7355] font-serif text-sm">Subtotal</span>
                  {memberStatus.isMember && totalMemberSavings > 0 ? (
                    <span className="text-[#5A4A3A] font-serif line-through">${(cartTotal / 100).toFixed(2)}</span>
                  ) : (
                    <span className="text-[#D4C5A9] font-serif">${(cartTotal / 100).toFixed(2)}</span>
                  )}
                </div>

                {/* Member discount line */}
                {memberStatus.isMember && totalMemberSavings > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-[#C9A961] font-serif text-sm flex items-center gap-1.5">
                      <Crown size={12} /> Member Discount ({memberStatus.discount}%)
                    </span>
                    <span className="text-[#C9A961] font-serif font-bold">-${(totalMemberSavings / 100).toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between items-center">
                  <span className="text-[#8B7355] font-serif text-sm">Shipping</span>
                  <span className="flex items-center gap-1 text-green-500 font-serif text-sm">
                    <Truck size={14} /> Free
                  </span>
                </div>
              </div>
              <div className="flex justify-between pt-4 mb-2">
                <span className="text-[#C9A961] font-serif font-bold">Estimated Total</span>
                <span className="text-[#C9A961] font-serif font-bold text-lg">
                  ${(discountedCartTotal / 100).toFixed(2)}
                </span>
              </div>

              {/* Savings callout */}
              {memberStatus.isMember && totalMemberSavings > 0 && (
                <div className="bg-[#C9A961]/5 border border-[#C9A961]/10 rounded-lg p-2.5 mb-4">
                  <p className="text-[#C9A961] font-serif text-xs text-center flex items-center justify-center gap-1.5">
                    <Sparkles size={10} />
                    You're saving <span className="font-bold">${(totalMemberSavings / 100).toFixed(2)}</span> with your 72 Club membership
                  </p>
                </div>
              )}

              <Link
                to="/checkout"
                className="block w-full py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase text-center rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all"
              >
                Proceed to Checkout
              </Link>
              <p className="text-[#5A4A3A] text-xs font-serif text-center mt-3">Tax calculated at checkout</p>
            </div>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
