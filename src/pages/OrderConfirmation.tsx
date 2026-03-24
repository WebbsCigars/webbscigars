import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import { CheckCircle, Package, Crown, Sparkles, ArrowRight, Gift, Coins } from 'lucide-react';

interface PointsInfo {
  pointsEarned: number;
  bonusPoints: number;
  totalAwarded: number;
  message: string;
  pointsRedeemed?: number;
  redeemDiscount?: number;
}

export default function OrderConfirmation() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('order');
  const [pointsInfo, setPointsInfo] = useState<PointsInfo | null>(null);
  const [showPointsAnimation, setShowPointsAnimation] = useState(false);

  useEffect(() => {
    // Get points info from localStorage (set during checkout)
    const stored = localStorage.getItem('webbs_last_order_points');
    if (stored) {
      try {
        const data = JSON.parse(stored);
        setPointsInfo(data);
        // Trigger animation after a short delay
        setTimeout(() => setShowPointsAnimation(true), 800);
        // Clean up
        localStorage.removeItem('webbs_last_order_points');
      } catch (e) {
        // ignore
      }
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <Header />
      <CartDrawer />
      <div className="pt-32 pb-20 max-w-2xl mx-auto px-6 text-center">
        <div className="bg-[#1A1A1A] rounded-lg border border-[#3E2723]/50 p-12">
          <CheckCircle size={64} className="text-[#C9A961] mx-auto mb-6" />
          <h1 className="font-serif text-3xl text-white tracking-wide mb-4">Order Confirmed</h1>
          <p className="text-[#8B7355] font-serif leading-relaxed mb-2">
            Thank you for your order. A confirmation email has been sent to your inbox.
          </p>
          {orderId && (
            <p className="text-[#5A4A3A] font-serif text-sm mb-8">
              Order #{orderId.slice(0, 8).toUpperCase()}
            </p>
          )}

          {/* Points Redeemed Section */}
          {pointsInfo && pointsInfo.pointsRedeemed && pointsInfo.pointsRedeemed > 0 && (
            <div className={`transition-all duration-700 ${showPointsAnimation ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
              <div className="bg-[#C9A961]/5 border border-[#C9A961]/15 rounded-xl p-4 mb-4">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Coins size={16} className="text-[#C9A961]" />
                  <span className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase">Points Redeemed</span>
                </div>
                <p className="text-[#D4C5A9] font-serif text-sm">
                  You used <span className="text-[#C9A961] font-bold">{pointsInfo.pointsRedeemed.toLocaleString()} points</span> for{' '}
                  <span className="text-[#C9A961] font-bold">${((pointsInfo.redeemDiscount || 0) / 100).toFixed(2)} off</span> this order
                </p>
              </div>
            </div>
          )}

          {/* Points Earned Section */}
          {pointsInfo && pointsInfo.totalAwarded > 0 && (
            <div className={`transition-all duration-700 ${showPointsAnimation ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
              <div className="w-16 h-[1px] bg-[#C9A961]/30 mx-auto my-6" />
              <div className="bg-gradient-to-br from-[#C9A961]/10 to-[#A8893D]/5 border border-[#C9A961]/20 rounded-xl p-6 mb-6">
                <div className="flex items-center justify-center gap-2 mb-3">
                  <Crown size={20} className="text-[#C9A961]" />
                  <span className="text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase">Rewards Earned</span>
                </div>

                <div className="flex items-center justify-center gap-3 mb-4">
                  <div className={`transition-all duration-1000 delay-300 ${showPointsAnimation ? 'scale-100' : 'scale-0'}`}>
                    <p className="font-serif text-4xl font-bold text-[#C9A961]">
                      +{pointsInfo.totalAwarded}
                    </p>
                    <p className="text-[#8B7355] font-serif text-xs">points</p>
                  </div>
                </div>

                <div className="space-y-2">
                  {pointsInfo.pointsEarned > 0 && (
                    <div className="flex items-center justify-center gap-2">
                      <Sparkles size={12} className="text-[#C9A961]" />
                      <span className="text-[#D4C5A9] font-serif text-sm">
                        {pointsInfo.pointsEarned} pts from purchase
                      </span>
                    </div>
                  )}
                  {pointsInfo.bonusPoints > 0 && (
                    <div className="flex items-center justify-center gap-2">
                      <Gift size={12} className="text-[#C9A961]" />
                      <span className="text-[#C9A961] font-serif text-sm font-bold">
                        +{pointsInfo.bonusPoints} first purchase bonus!
                      </span>
                    </div>
                  )}
                </div>

                {/* Net points summary when both earned and redeemed */}
                {pointsInfo.pointsRedeemed && pointsInfo.pointsRedeemed > 0 && (
                  <div className="mt-4 pt-3 border-t border-[#C9A961]/10">
                    <p className="text-[#8B7355] font-serif text-xs">
                      Net change: <span className="text-[#C9A961] font-bold">
                        {pointsInfo.totalAwarded - pointsInfo.pointsRedeemed > 0 ? '+' : ''}
                        {pointsInfo.totalAwarded - pointsInfo.pointsRedeemed} pts
                      </span>
                      <span className="text-[#5A4A3A] ml-1">
                        (+{pointsInfo.totalAwarded} earned, -{pointsInfo.pointsRedeemed} redeemed)
                      </span>
                    </p>
                  </div>
                )}

                <Link
                  to="/rewards"
                  className="inline-flex items-center gap-1.5 mt-4 text-[#C9A961] font-serif text-xs tracking-wider hover:gap-2.5 transition-all group"
                >
                  View Your Rewards <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </div>
          )}

          <div className="w-16 h-[1px] bg-[#C9A961] mx-auto my-8" />
          <p className="text-[#C9A961] font-serif italic mb-8">DAMNEAR PERFECT.</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/shop"
              className="inline-block px-10 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all"
            >
              Continue Shopping
            </Link>
            <Link
              to={`/orders${orderId ? `?order=${orderId}` : ''}`}
              className="inline-flex items-center gap-2 px-8 py-4 bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded hover:border-[#C9A961]/50 hover:text-[#C9A961] transition-all"
            >
              <Package size={14} /> Track Order
            </Link>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
