import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowRight, Check, Sparkles, Gift, Tag, Crown, MessageCircle } from 'lucide-react';
import SocialIcons from '@/components/SocialIcons';
import { supabase } from '@/lib/supabase';
const Footer: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [pointsAwarded, setPointsAwarded] = useState(false);
  const validateEmail = (em: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em);
  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Please enter your email.');
      return;
    }
    if (!validateEmail(email)) {
      setError('Please enter a valid email.');
      return;
    }
    setLoading(true);
    try {
      const normalizedEmail = email.toLowerCase().trim();
      const {
        error: insertError
      } = await supabase.from('newsletter_subscribers').insert({
        email: normalizedEmail,
        source: 'footer',
        subscribed: true
      });
      if (insertError && insertError.code === '23505') {
        const {
          error: updateError
        } = await supabase.from('newsletter_subscribers').update({
          source: 'footer',
          subscribed: true,
          updated_at: new Date().toISOString()
        }).eq('email', normalizedEmail);
        if (updateError) {
          setError('Something went wrong. Please try again.');
          setLoading(false);
          return;
        }
      } else if (insertError) {
        setError('Something went wrong. Please try again.');
        setLoading(false);
        return;
      }
      setSuccess(true);
      localStorage.setItem('webbs_newsletter_subscribed', 'true');
      try {
        const {
          data: loyaltyData
        } = await supabase.functions.invoke('award-loyalty-points', {
          body: {
            action: 'award-newsletter',
            email: normalizedEmail
          }
        });
        if (loyaltyData?.pointsEarned > 0) {
          setPointsAwarded(true);
          localStorage.setItem('webbs_rewards_email', normalizedEmail);
          window.dispatchEvent(new Event('webbs-points-updated'));
        }
      } catch (loyaltyErr) {
        console.error('Loyalty points error:', loyaltyErr);
      }
      try {
        await supabase.functions.invoke('send-welcome-email', {
          body: {
            email: normalizedEmail
          }
        });
      } catch (emailErr) {
        console.error('Welcome email error:', emailErr);
      }
      setEmail('');
    } catch (err) {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  return <footer className="bg-[#0A0A0A] border-t border-[#3E2723]/30 text-base">
      {/* Newsletter Section */}
      <div className="border-b border-[#3E2723]/30">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center">
                  <Sparkles className="text-[#C9A961]" size={18} />
                </div>
                <p className="text-[#C9A961] font-serif text-[10px] tracking-[0.5em] uppercase">THE INNER CIRCLE</p>
              </div>
              <h3 className="font-serif text-2xl lg:text-3xl text-white tracking-wide mb-4">Stay in the <span className="text-[#C9A961]">Loop</span></h3>
              <p className="font-serif text-sm text-[#8B7355] leading-relaxed mb-6 max-w-md">Join our community of cigar aficionados. Get exclusive access to new releases, member-only incentives, and expert cigar tips.</p>
              <div className="flex flex-wrap gap-6">
                {[{
                icon: <Gift size={14} />,
                label: 'Exclusive Releases'
              }, {
                icon: <Tag size={14} />,
                label: 'Member Incentives'
              }, {
                icon: <Mail size={14} />,
                label: 'Expert Cigar Tips'
              }].map((item, i) => <div key={i} className="flex items-center gap-2 text-[#8B7355]">
                    <span className="text-[#C9A961]">{item.icon}</span>
                    <span className="font-serif text-xs">{item.label}</span>
                  </div>)}
              </div>
            </div>
            <div>
              {!success ? <div className="bg-[#141414] border border-[#3E2723]/50 rounded-xl p-6 lg:p-8">
                  <p className="font-serif text-sm text-[#D4C5A9] mb-4">Enter your email to join the Inner Circle:</p>
                  <form onSubmit={handleNewsletterSubmit} className="space-y-3">
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A4A3A]" size={18} />
                      <input type="email" value={email} onChange={e => {
                    setEmail(e.target.value);
                    setError('');
                  }} placeholder="your@email.com" className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] pl-12 pr-4 py-3.5 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60 transition-all" />
                    </div>
                    {error && <p className="text-red-400/80 font-serif text-xs">{error}</p>}
                    <button type="submit" disabled={loading} className="w-full py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 flex items-center justify-center gap-2 group">
                      {loading ? <span>Joining...</span> : <><span>Join Now</span><ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" /></>}
                    </button>
                  </form>
                  <p className="text-[#3E2723] font-serif text-[10px] mt-3">No spam, ever. Unsubscribe anytime.</p>
                </div> : <div className="bg-[#141414] border border-green-500/20 rounded-xl p-6 lg:p-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center mx-auto mb-4">
                    <Check className="text-green-400" size={24} />
                  </div>
                  <h4 className="font-serif text-lg text-white mb-2">Welcome to the Inner Circle</h4>
                  <p className="font-serif text-sm text-[#8B7355] leading-relaxed">You're in! Check your inbox for a special welcome offer.</p>
                  {pointsAwarded && <div className="mt-4 bg-[#C9A961]/10 border border-[#C9A961]/20 rounded-lg p-3 inline-flex items-center gap-2">
                      <Crown size={14} className="text-[#C9A961]" />
                      <span className="text-[#C9A961] font-serif text-sm font-bold">+100 Rewards Points Earned!</span>
                    </div>}
                </div>}
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          {/* Brand Column */}
          <div>
            <img src="https://d64gsuwffb70l.cloudfront.net/68805874dfbe753c68dde7b4_1773114209637_f612f17e.png" alt="Webb's Cigars" className="h-20 w-auto mb-6" />
            <p className="text-[#8B7355] font-serif text-sm leading-relaxed mb-2">Hand Rolled in Texas</p>
            <p className="text-[#8B7355] font-serif text-sm leading-relaxed mb-4">DAMNEAR PERFECT</p>
            <div className="space-y-2 mb-5">
              <a href="tel:2818040963" className="flex items-center gap-2 text-[#8B7355] hover:text-[#C9A961] font-serif text-sm transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                281.804.0963
              </a>
              <p className="flex items-center gap-2 text-[#8B7355] font-serif text-sm">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>
                Houston, TX 77016
              </p>
            </div>
            <SocialIcons size="sm" variant="outlined" gap="gap-2" />
          </div>

          {/* Shop Column */}
          <div>
            <h4 className="text-[#C9A961] font-serif text-sm tracking-[0.3em] uppercase mb-6">Shop</h4>
            <ul className="space-y-3">
              {[{
              label: 'All Cigars',
              href: '/shop'
            }, {
              label: 'Gift Cards',
              href: '/gift-cards'
            }, {
              label: 'Rewards Program',
              href: '/rewards'
            }, {
              label: 'Limited Editions',
              href: '/collections/limited-editions'
            }, {
              label: 'Best Sellers',
              href: '/collections/best-sellers'
            }].map(link => <li key={link.href}><Link to={link.href} className="text-[#8B7355] hover:text-[#C9A961] text-sm font-serif transition-colors">{link.label}</Link></li>)}
            </ul>
          </div>

          {/* Company Column */}
          <div>
            <h4 className="text-[#C9A961] font-serif text-sm tracking-[0.3em] uppercase mb-6">Company</h4>
            <ul className="space-y-3">
              {[{
              label: "About Webb's",
              href: '/craft'
            }, {
              label: 'The Lounge',
              href: '/membership'
            }, {
              label: 'Cigar Club',
              href: '/cigar-club'
            }, {
              label: "Find Webb's",
              href: '/store-locator'
            }, {
              label: 'Philanthropy',
              href: '/philanthropy'
            }, {
              label: 'Wholesale Partners',
              href: '/wholesale'
            }].map(link => <li key={link.href}><Link to={link.href} className="text-[#8B7355] hover:text-[#C9A961] text-sm font-serif transition-colors">{link.label}</Link></li>)}
            </ul>
          </div>

          {/* Support Column */}
          <div>
            <h4 className="text-[#C9A961] font-serif text-sm tracking-[0.3em] uppercase mb-6">Support</h4>
            <ul className="space-y-3">
              {[{
              label: 'Contact',
              href: '/contact'
            }, {
              label: 'Shipping Policy',
              href: '/shipping'
            }, {
              label: 'Pairing Guide',
              href: '/pairing-guide'
            }, {
              label: 'Customer Experience',
              href: '/experience'
            }, {
              label: 'Age Verification',
              href: '/age-verification'
            }, {
              label: 'FAQ',
              href: '/faq'
            }, {
              label: 'Privacy Policy',
              href: '/privacy'
            }, {
              label: 'Terms of Use',
              href: '/terms'
            }, {
              label: 'Return Policy',
              href: '/returns'
            }, {
              label: 'Accessibility',
              href: '/accessibility'
            }].map(link => <li key={link.href}><Link to={link.href} className="text-[#8B7355] hover:text-[#C9A961] text-sm font-serif transition-colors">{link.label}</Link></li>)}
              <li>
                <button onClick={() => window.dispatchEvent(new Event('webbs-open-chat'))} className="text-[#8B7355] hover:text-[#C9A961] text-sm font-serif transition-colors flex items-center gap-1.5">
                  <MessageCircle size={13} /> Live Chat
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-[#3E2723]/30">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div className="text-center md:text-left">
              <p className="text-[#C9A961] font-serif text-sm tracking-[0.3em]">WEBB'S CIGARS</p>
              <p className="text-[#5A4A3A] text-xs font-serif tracking-[0.15em] mt-1 p-6">DAMNEAR PERFECT</p>
            </div>
            <div className="hidden md:block">
              <SocialIcons size="sm" variant="ghost" gap="gap-1" />
            </div>
          </div>
          <div className="flex items-center gap-4 flex-wrap justify-center">
            <Link to="/rewards" className="text-[#C9A961] hover:text-[#D4B872] text-xs font-serif transition-colors flex items-center gap-1"><Crown size={10} /> Rewards</Link>
            <button onClick={() => window.dispatchEvent(new Event('webbs-open-chat'))} className="text-[#C9A961] hover:text-[#D4B872] text-xs font-serif transition-colors flex items-center gap-1"><MessageCircle size={10} /> Live Chat</button>
            <Link to="/faq" className="text-[#5A4A3A] hover:text-[#8B7355] text-xs font-serif transition-colors">FAQ</Link>
            <Link to="/privacy" className="text-[#5A4A3A] hover:text-[#8B7355] text-xs font-serif transition-colors">Privacy</Link>
            <Link to="/terms" className="text-[#5A4A3A] hover:text-[#8B7355] text-xs font-serif transition-colors">Terms</Link>
            <Link to="/returns" className="text-[#5A4A3A] hover:text-[#8B7355] text-xs font-serif transition-colors">Returns</Link>
            <Link to="/shipping" className="text-[#5A4A3A] hover:text-[#8B7355] text-xs font-serif transition-colors">Shipping</Link>
            <span className="text-[#3E2723] text-xs" data-mixed-content="true" data-mixed-content="true" data-mixed-content="true">&copy; {new Date().getFullYear()} Webb's Cigars Inc.</span>
          </div>
        </div>
      </div>
    </footer>;
};
export default Footer;