import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Mail, ChevronRight, Check, Crown, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';

const STORAGE_KEY = 'webbs_newsletter_popup_shown';
const STORAGE_SUBSCRIBED_KEY = 'webbs_newsletter_subscribed';

const NewsletterPopup: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [pointsAwarded, setPointsAwarded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const alreadySubscribed = localStorage.getItem(STORAGE_SUBSCRIBED_KEY);
    const alreadyShown = sessionStorage.getItem(STORAGE_KEY);
    if (alreadySubscribed || alreadyShown) return;

    const timer = setTimeout(() => {
      setIsVisible(true);
      sessionStorage.setItem(STORAGE_KEY, 'true');
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (isVisible && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 400);
    }
  }, [isVisible]);

  useEffect(() => {
    if (isVisible) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isVisible]);

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsVisible(false);
      setIsClosing(false);
    }, 300);
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === backdropRef.current) handleClose();
  };

  const validateEmail = (em: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) { setError('Please enter your email address.'); return; }
    if (!validateEmail(email)) { setError('Please enter a valid email address.'); return; }

    setLoading(true);
    try {
      const normalizedEmail = email.toLowerCase().trim();

      const { error: insertError } = await supabase
        .from('newsletter_subscribers')
        .insert({ email: normalizedEmail, source: 'popup', subscribed: true });

      if (insertError && insertError.code === '23505') {
        const { error: updateError } = await supabase
          .from('newsletter_subscribers')
          .update({ source: 'popup', subscribed: true, updated_at: new Date().toISOString() })
          .eq('email', normalizedEmail);
        if (updateError) {
          console.error('Newsletter update error:', updateError);
          setError('Something went wrong. Please try again.');
          setLoading(false);
          return;
        }
      } else if (insertError) {
        console.error('Newsletter insert error:', insertError);
        setError('Something went wrong. Please try again.');
        setLoading(false);
        return;
      }

      setSuccess(true);
      localStorage.setItem(STORAGE_SUBSCRIBED_KEY, 'true');

      // Award 100 loyalty points for joining the Inner Circle
      try {
        const { data } = await supabase.functions.invoke('award-loyalty-points', {
          body: { action: 'award-newsletter', email: normalizedEmail }
        });
        if (data?.pointsEarned > 0) {
          setPointsAwarded(true);
          localStorage.setItem('webbs_rewards_email', normalizedEmail);
          window.dispatchEvent(new Event('webbs-points-updated'));
        }
      } catch (loyaltyErr) {
        console.error('Loyalty points error:', loyaltyErr);
      }

      // Send welcome email (don't block on failure)
      try {
        await supabase.functions.invoke('send-welcome-email', {
          body: { email: normalizedEmail }
        });
      } catch (emailErr) {
        console.error('Welcome email error:', emailErr);
      }

      // Auto-close after delay
      setTimeout(() => { handleClose(); }, 6000);
    } catch (err) {
      console.error('Newsletter signup error:', err);
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isVisible) return null;

  return (
    <div
      ref={backdropRef}
      onClick={handleBackdropClick}
      className={`fixed inset-0 z-[100] flex items-center justify-center p-4 transition-all duration-300 ${
        isClosing ? 'opacity-0' : 'opacity-100'
      }`}
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.75)', backdropFilter: 'blur(8px)' }}
    >
      <div
        className={`relative w-full max-w-sm transform transition-all duration-500 ease-out ${
          isClosing ? 'scale-95 opacity-0 translate-y-4' : 'scale-100 opacity-100 translate-y-0'
        }`}
      >
        {/* Gold border glow */}
        <div className="absolute -inset-[1px] bg-gradient-to-br from-[#C9A961]/40 via-[#C9A961]/10 to-[#C9A961]/40 rounded-xl blur-sm" />

        <div className="relative bg-gradient-to-br from-[#141414] via-[#1A1A1A] to-[#0D0D0D] rounded-xl overflow-hidden border border-[#C9A961]/20">
          {/* Top gold line */}
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#C9A961] to-transparent" />

          <div className="px-6 pt-7 pb-5">
            {!success ? (
              <>
                {/* Icon */}
                <div className="flex justify-center mb-4">
                  <div className="relative">
                    <div className="absolute -inset-2 bg-[#C9A961]/10 rounded-full blur-md animate-pulse" />
                    <div className="relative w-12 h-12 rounded-full bg-gradient-to-br from-[#C9A961]/20 to-[#3E2723]/30 border border-[#C9A961]/30 flex items-center justify-center">
                      <Sparkles className="text-[#C9A961]" size={22} />
                    </div>
                  </div>
                </div>

                {/* Heading */}
                <div className="text-center mb-4">
                  <p className="text-[#C9A961] font-serif text-[9px] tracking-[0.5em] uppercase mb-2">EXCLUSIVE MEMBERSHIP</p>
                  <h2 className="font-serif text-2xl text-white tracking-wide leading-tight">
                    Join the <span className="text-[#C9A961]">Inner Circle</span>
                  </h2>
                  <div className="w-10 h-[1px] bg-gradient-to-r from-transparent via-[#C9A961] to-transparent mx-auto mt-3 mb-3" />
                  <p className="font-serif text-xs text-[#8B7355] leading-relaxed max-w-xs mx-auto">
                    First access to new releases, exclusive offers, and expert cigar guides.
                  </p>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-2.5">
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" size={16} />
                    <input
                      ref={inputRef}
                      type="email"
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); setError(''); }}
                      placeholder="Enter your email address"
                      className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] pl-10 pr-4 py-3 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60 focus:ring-1 focus:ring-[#C9A961]/20 transition-all"
                    />
                  </div>
                  {error && <p className="text-red-400/80 font-serif text-[11px] text-center">{error}</p>}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-[11px] tracking-[0.25em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 group"
                  >
                    {loading ? (
                      <>
                        <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <span>Joining...</span>
                      </>
                    ) : (
                      <>
                        <span>Join the Inner Circle</span>
                        <ChevronRight size={13} className="group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </button>
                </form>

                {/* Privacy note */}
                <p className="text-[#3E2723] font-serif text-[9px] text-center mt-3 leading-relaxed">
                  No spam, ever. Unsubscribe anytime.
                </p>

                {/* Divider */}
                <div className="h-[1px] bg-gradient-to-r from-transparent via-[#3E2723]/60 to-transparent my-4" />

                {/* Close / No Thanks button at bottom */}
                <button
                  onClick={handleClose}
                  className="w-full flex items-center justify-center gap-1.5 py-2 text-[#5A4A3A] hover:text-[#8B7355] font-serif text-[11px] tracking-wide transition-colors duration-200"
                >
                  <X size={12} />
                  <span>No thanks, maybe later</span>
                </button>
              </>
            ) : (
              <div className="text-center py-3">
                {/* Success icon */}
                <div className="flex justify-center mb-4">
                  <div className="relative">
                    <div className="absolute -inset-2 bg-green-500/10 rounded-full blur-md animate-pulse" />
                    <div className="relative w-12 h-12 rounded-full bg-gradient-to-br from-green-500/20 to-green-700/20 border border-green-500/30 flex items-center justify-center">
                      <Check className="text-green-400" size={24} />
                    </div>
                  </div>
                </div>

                <p className="text-[#C9A961] font-serif text-[9px] tracking-[0.5em] uppercase mb-2">WELCOME TO THE CIRCLE</p>
                <h3 className="font-serif text-xl text-white tracking-wide mb-2">
                  You're <span className="text-[#C9A961]">In</span>
                </h3>
                <div className="w-10 h-[1px] bg-gradient-to-r from-transparent via-[#C9A961] to-transparent mx-auto mb-3" />
                <p className="font-serif text-xs text-[#8B7355] max-w-xs mx-auto leading-relaxed">
                  Check your inbox for a special welcome offer.
                </p>

                {/* Points earned badge */}
                {pointsAwarded && (
                  <div className="mt-3 bg-[#C9A961]/10 border border-[#C9A961]/20 rounded-lg p-2.5 inline-flex items-center gap-2">
                    <Crown size={13} className="text-[#C9A961]" />
                    <span className="text-[#C9A961] font-serif text-xs font-bold">+100 Rewards Points Earned!</span>
                  </div>
                )}

                {/* Check spam note */}
                <p className="font-serif text-[9px] text-[#5A4A3A] mt-2.5 flex items-center justify-center gap-1">
                  <Mail size={9} className="opacity-60" />
                  Don't see our email? Check your spam folder.
                </p>

                {/* Register CTA */}
                <div className="mt-3">
                  <p className="font-serif text-[11px] text-[#8B7355]/70 mb-2">
                    Create an account to earn <span className="text-[#C9A961] font-bold">100 more points</span>
                  </p>
                  <Link
                    to="/login?tab=register"
                    onClick={handleClose}
                    className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#1A1A1A] border border-[#C9A961]/30 text-[#C9A961] font-serif text-[11px] tracking-[0.15em] uppercase rounded-lg hover:bg-[#C9A961]/10 hover:border-[#C9A961]/50 transition-all"
                  >
                    <span>Create Account</span>
                    <ChevronRight size={12} />
                  </Link>
                </div>

                {/* Divider */}
                <div className="h-[1px] bg-gradient-to-r from-transparent via-[#3E2723]/60 to-transparent my-4" />

                {/* Close button at bottom */}
                <button
                  onClick={handleClose}
                  className="w-full flex items-center justify-center gap-1.5 py-1 text-[#5A4A3A] hover:text-[#8B7355] font-serif text-[11px] tracking-wide transition-colors duration-200"
                >
                  <X size={12} />
                  <span>Close</span>
                </button>
              </div>
            )}
          </div>

          {/* Bottom gold line */}
          <div className="h-[2px] bg-gradient-to-r from-transparent via-[#C9A961]/30 to-transparent" />
        </div>
      </div>
    </div>
  );
};

export default NewsletterPopup;
