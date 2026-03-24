import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useCart } from '@/contexts/CartContext';
import { useWishlist } from '@/contexts/WishlistContext';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { ShoppingBag, Menu, X, ChevronDown, Heart, Search, Crown, Gift, User, LogOut, Package, MapPin, CreditCard, Handshake, Repeat, Sparkles } from 'lucide-react';



import SearchOverlay from '@/components/SearchOverlay';

const Header: React.FC = () => {
  const [collections, setCollections] = useState<any[]>([]);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [rewardsPoints, setRewardsPoints] = useState<number | null>(null);
  const { cartCount, setIsCartOpen } = useCart();
  const { wishlistCount } = useWishlist();
  const { customer, isAuthenticated, logout } = useAuth();
  const { memberStatus } = useSubscription();

  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchCollections = async () => {
      const { data } = await supabase
        .from('ecom_collections')
        .select('id, title, handle')
        .eq('is_visible', true);
      if (data) setCollections(data);
    };
    fetchCollections();
  }, []);

  // Fetch rewards points if email is stored
  useEffect(() => {
    const email = localStorage.getItem('webbs_rewards_email');
    if (email) {
      supabase.functions.invoke('award-loyalty-points', {
        body: { action: 'get-balance', email }
      }).then(({ data }) => {
        if (data?.success) {
          setRewardsPoints(data.balance);
        }
      });
    }
  }, []);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShopOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handlePointsUpdate = () => {
      const email = localStorage.getItem('webbs_rewards_email');
      if (email) {
        supabase.functions.invoke('award-loyalty-points', {
          body: { action: 'get-balance', email }
        }).then(({ data }) => {
          if (data?.success) {
            setRewardsPoints(data.balance);
          }
        });
      }
    };
    window.addEventListener('webbs-points-updated', handlePointsUpdate);
    return () => window.removeEventListener('webbs-points-updated', handlePointsUpdate);
  }, []);

  const handleLogout = async () => {
    await logout();
    setAccountOpen(false);
    navigate('/');
  };

  const navLinks = [
    { label: 'The Craft', href: '/craft' },
    { label: 'Pairing Guide', href: '/pairing-guide' },
    { label: 'The Lounge', href: '/membership' },
    { label: 'VIP Events', href: '/vip-events' },
    { label: 'Find Us', href: '/store-locator' },
    { label: 'Directory', href: '/directory' },
    { label: 'Subscribe', href: '/subscribe' },
  ];




  return (
    <>
      {/* ═══════════════════════════════════════════════════════════ */}
      {/* 72 CLUB SUBSCRIPTION HEADER BANNER — Prominent & Always Visible */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {memberStatus.isMember && (
        <div className="fixed top-0 left-0 right-0 z-[60] bg-gradient-to-r from-[#1A1408] via-[#2A1F0F] to-[#1A1408] border-b border-[#C9A961]/30 shadow-lg shadow-[#C9A961]/5">
          <div className="max-w-7xl mx-auto px-4 lg:px-6 py-2 flex items-center justify-between">
            {/* Left: Crown + Tier Badge */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-[#C9A961] to-[#8B7355] flex items-center justify-center flex-shrink-0 shadow-md shadow-[#C9A961]/20">
                <Crown size={14} className="text-[#1A1A1A]" />
              </div>
              <div className="hidden sm:block">
                <p className="text-[#C9A961] text-xs font-serif font-bold tracking-[0.15em] uppercase leading-tight">
                  The 72 Club
                </p>
                <p className="text-[#8B7355] text-[10px] font-serif tracking-wider">
                  {memberStatus.tier} Member
                </p>
              </div>
              <span className="sm:hidden text-[#C9A961] text-xs font-serif font-bold tracking-wider">
                72 Club {memberStatus.tier}
              </span>
            </div>

            {/* Center: Discount Highlight */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="bg-[#C9A961]/15 border border-[#C9A961]/30 rounded-full px-3 py-1 sm:px-4 sm:py-1.5 flex items-center gap-1.5 sm:gap-2">
                <Sparkles size={12} className="text-[#C9A961]" />
                <span className="text-[#C9A961] text-[11px] sm:text-xs font-serif font-bold tracking-wider">
                  {memberStatus.discount}% OFF
                </span>
                <span className="hidden md:inline text-[#8B7355] text-[10px] font-serif tracking-wider">
                  ALL PRODUCTS
                </span>
              </div>
            </div>

            {/* Right: Manage Link */}
            <Link
              to="/account/subscription"
              className="flex items-center gap-1.5 text-[#C9A961]/70 hover:text-[#C9A961] text-[10px] sm:text-xs font-serif tracking-wider uppercase transition-colors group"
            >
              <span className="hidden sm:inline">Manage</span>
              <Repeat size={12} className="group-hover:rotate-180 transition-transform duration-500" />
            </Link>
          </div>
        </div>
      )}

      <header className={`fixed left-0 right-0 z-50 transition-all duration-500 ${scrolled ? 'bg-[#0D0D0D]/95 backdrop-blur-md shadow-2xl' : 'bg-transparent'}`} style={{ top: memberStatus.isMember ? '44px' : '0' }}>


        {/* Top bar */}
        <div className="hidden lg:block border-b border-[#C9A961]/10">
          <div className="max-w-7xl mx-auto px-6 py-1.5 flex justify-between items-center">
            <p className="text-[#8B7355] text-xs tracking-[0.3em] font-serif">HAND ROLLED IN TEXAS</p>
            <p className="text-[#8B7355] text-xs tracking-[0.3em] font-serif">FREE SHIPPING ON ALL ORDERS</p>
            <div className="flex items-center gap-4">
              <Link to="/wholesale" className="flex items-center gap-1.5 text-[#D4C5A9] hover:text-[#C9A961] text-xs tracking-[0.2em] font-serif transition-colors group">
                <Handshake size={12} className="group-hover:scale-110 transition-transform" />
                <span>WHOLESALE</span>
              </Link>
              <span className="text-[#3E2723]">|</span>
              <Link to="/gift-cards" className="flex items-center gap-1.5 text-[#D4C5A9] hover:text-[#C9A961] text-xs tracking-[0.2em] font-serif transition-colors group">
                <Gift size={12} className="group-hover:scale-110 transition-transform" />
                <span>GIFT CARDS</span>
              </Link>
              <span className="text-[#3E2723]">|</span>
              <Link to="/rewards" className="flex items-center gap-1.5 text-[#C9A961] hover:text-[#D4B872] text-xs tracking-[0.2em] font-serif transition-colors group">
                <Crown size={12} className="group-hover:scale-110 transition-transform" />
                {rewardsPoints !== null ? (
                  <span>{rewardsPoints.toLocaleString()} PTS</span>
                ) : (
                  <span>REWARDS</span>
                )}
              </Link>
              <span className="text-[#3E2723]">|</span>
              {isAuthenticated ? (
                <Link to="/account" className="flex items-center gap-1.5 text-[#D4C5A9] hover:text-[#C9A961] text-xs tracking-[0.2em] font-serif transition-colors group">
                  <User size={12} className="group-hover:scale-110 transition-transform" />
                  <span>MY ACCOUNT</span>
                </Link>
              ) : (
                <Link to="/login" className="flex items-center gap-1.5 text-[#D4C5A9] hover:text-[#C9A961] text-xs tracking-[0.2em] font-serif transition-colors group">
                  <User size={12} className="group-hover:scale-110 transition-transform" />
                  <span>SIGN IN</span>
                </Link>
              )}
            </div>
          </div>
        </div>


        <div className="max-w-7xl mx-auto px-4 lg:px-6">
          <div className="flex items-center justify-between h-16 lg:h-20">
            {/* Mobile menu */}
            <button onClick={() => setMobileOpen(!mobileOpen)} className="lg:hidden text-[#C9A961]">
              {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            {/* Left nav */}
            <nav className="hidden lg:flex items-center gap-6">
              <div ref={dropdownRef} className="relative">
                <button
                  onClick={() => setShopOpen(!shopOpen)}
                  className="flex items-center gap-1 text-[#D4C5A9] hover:text-[#C9A961] text-xs tracking-[0.2em] uppercase font-serif transition-colors"
                >
                  Shop <ChevronDown size={12} className={`transition-transform ${shopOpen ? 'rotate-180' : ''}`} />
                </button>
                {shopOpen && (
                  <div className="absolute top-full left-0 mt-4 w-56 bg-[#1A1A1A] border border-[#3E2723] rounded-lg shadow-2xl py-2 z-50">
                    <Link to="/shop" onClick={() => setShopOpen(false)} className="block px-5 py-2.5 text-[#D4C5A9] hover:text-[#C9A961] hover:bg-[#3E2723]/30 text-xs tracking-[0.15em] uppercase font-serif transition-colors">
                      All Products
                    </Link>
                    <div className="border-t border-[#3E2723] my-1" />
                    {collections.map(col => (
                      <Link key={col.id} to={`/collections/${col.handle}`} onClick={() => setShopOpen(false)} className="block px-5 py-2.5 text-[#D4C5A9] hover:text-[#C9A961] hover:bg-[#3E2723]/30 text-xs tracking-[0.15em] uppercase font-serif transition-colors">
                        {col.title}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
              {navLinks.slice(0, 2).map(link => (
                <Link key={link.href} to={link.href} className="text-[#D4C5A9] hover:text-[#C9A961] text-xs tracking-[0.2em] uppercase font-serif transition-colors">
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Logo */}
            <Link to="/" className="flex-shrink-0">
              <img
                src="https://d64gsuwffb70l.cloudfront.net/68805874dfbe753c68dde7b4_1773114209637_f612f17e.png"
                alt="Webb's Cigars"
                className="h-12 lg:h-16 w-auto"
              />
            </Link>

            {/* Right nav */}
            <nav className="hidden lg:flex items-center gap-6">
              {navLinks.slice(2).map(link => (
                <Link key={link.href} to={link.href} className="text-[#D4C5A9] hover:text-[#C9A961] text-xs tracking-[0.2em] uppercase font-serif transition-colors">
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Icons: Search + Account + Wishlist + Cart */}
            <div className="flex items-center gap-3 sm:gap-4">
              {/* Search */}
              <button
                onClick={() => setSearchOpen(true)}
                className="relative text-[#D4C5A9] hover:text-[#C9A961] transition-colors group"
                aria-label="Search products"
              >
                <Search size={20} />
                <span className="hidden lg:flex absolute -bottom-5 left-1/2 -translate-x-1/2 items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                  <kbd className="bg-[#1A1A1A] border border-[#3E2723] rounded px-1 py-0.5 text-[8px] text-[#5A4A3A] font-sans whitespace-nowrap">
                    ⌘K
                  </kbd>
                </span>
              </button>

              {/* Account icon with dropdown */}
              <div ref={accountRef} className="relative">
                <button
                  onClick={() => {
                    if (isAuthenticated) {
                      setAccountOpen(!accountOpen);
                    } else {
                      navigate('/login');
                    }
                  }}
                  className={`relative transition-colors ${isAuthenticated ? 'text-[#C9A961] hover:text-[#D4B872]' : 'text-[#D4C5A9] hover:text-[#C9A961]'}`}
                  aria-label="Account"
                >
                  <User size={20} />
                  {isAuthenticated && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full border border-[#0D0D0D]" />
                  )}
                </button>

                {/* Account dropdown */}
                {accountOpen && isAuthenticated && (
                  <div className="absolute top-full right-0 mt-4 w-64 bg-[#1A1A1A] border border-[#3E2723] rounded-lg shadow-2xl py-2 z-50">
                    {/* User info */}
                    <div className="px-4 py-3 border-b border-[#3E2723]/50">
                      <p className="text-[#D4C5A9] font-serif text-sm truncate">{customer?.name}</p>
                      <p className="text-[#5A4A3A] font-serif text-xs truncate">{customer?.email}</p>
                    </div>

                    <Link to="/account" onClick={() => setAccountOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-[#D4C5A9] hover:text-[#C9A961] hover:bg-[#3E2723]/30 text-xs tracking-[0.1em] font-serif transition-colors">
                      <User size={14} /> Dashboard
                    </Link>
                    <Link to="/account/orders" onClick={() => setAccountOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-[#D4C5A9] hover:text-[#C9A961] hover:bg-[#3E2723]/30 text-xs tracking-[0.1em] font-serif transition-colors">
                      <Package size={14} /> My Orders
                    </Link>
                    <Link to="/account/addresses" onClick={() => setAccountOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-[#D4C5A9] hover:text-[#C9A961] hover:bg-[#3E2723]/30 text-xs tracking-[0.1em] font-serif transition-colors">
                      <MapPin size={14} /> Addresses
                    </Link>
                    <Link to="/account/loyalty" onClick={() => setAccountOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-[#D4C5A9] hover:text-[#C9A961] hover:bg-[#3E2723]/30 text-xs tracking-[0.1em] font-serif transition-colors">
                      <Crown size={14} /> Rewards
                    </Link>
                    <Link to="/account/gift-cards" onClick={() => setAccountOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-[#D4C5A9] hover:text-[#C9A961] hover:bg-[#3E2723]/30 text-xs tracking-[0.1em] font-serif transition-colors">
                      <CreditCard size={14} /> Gift Cards
                    </Link>

                    <div className="border-t border-[#3E2723]/50 my-1" />
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-[#5A4A3A] hover:text-red-400 hover:bg-red-500/5 text-xs tracking-[0.1em] font-serif transition-colors"
                    >
                      <LogOut size={14} /> Sign Out
                    </button>
                  </div>
                )}
              </div>

              {/* Rewards - mobile visible */}
              <Link
                to="/rewards"
                className="relative text-[#C9A961] hover:text-[#D4B872] transition-colors lg:hidden"
                aria-label="Rewards"
              >
                <Crown size={20} />
                {rewardsPoints !== null && rewardsPoints > 0 && (
                  <span className="absolute -top-2 -right-2 bg-[#C9A961] text-[#1A1A1A] text-[8px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center">
                    {rewardsPoints > 999 ? '1k+' : rewardsPoints}
                  </span>
                )}
              </Link>

              {/* Wishlist */}
              <Link to="/wishlist" className="relative text-[#D4C5A9] hover:text-[#C9A961] transition-colors">
                <Heart size={20} />
                {wishlistCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-[#C9A961] text-[#1A1A1A] text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {/* Cart */}
              <button onClick={() => setIsCartOpen(true)} className="relative text-[#C9A961] hover:text-[#D4B872] transition-colors">
                <ShoppingBag size={22} />
                {cartCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-[#C9A961] text-[#1A1A1A] text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="lg:hidden bg-[#0D0D0D]/98 backdrop-blur-md border-t border-[#3E2723]">
            <nav className="max-w-7xl mx-auto px-4 py-6 space-y-1">
              {/* Mobile search bar */}
              <button
                onClick={() => {
                  setMobileOpen(false);
                  setSearchOpen(true);
                }}
                className="w-full flex items-center gap-3 bg-[#1A1A1A] border border-[#3E2723] rounded-lg px-4 py-3 mb-4 text-[#5A4A3A] font-serif text-sm"
              >
                <Search size={16} />
                <span>Search cigars...</span>
              </button>

              <Link to="/shop" onClick={() => setMobileOpen(false)} className="block py-3 text-[#C9A961] text-sm tracking-[0.2em] uppercase font-serif border-b border-[#3E2723]/50">
                Shop All
              </Link>
              {collections.map(col => (
                <Link key={col.id} to={`/collections/${col.handle}`} onClick={() => setMobileOpen(false)} className="block py-3 text-[#D4C5A9] text-sm tracking-[0.15em] uppercase font-serif pl-4 border-b border-[#3E2723]/30">
                  {col.title}
                </Link>
              ))}
              {navLinks.map(link => (
                <Link key={link.href} to={link.href} onClick={() => setMobileOpen(false)} className="block py-3 text-[#D4C5A9] text-sm tracking-[0.2em] uppercase font-serif border-b border-[#3E2723]/50">
                  {link.label}
                </Link>
              ))}
              <Link to="/wholesale" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 py-3 text-[#D4C5A9] text-sm tracking-[0.2em] uppercase font-serif border-b border-[#3E2723]/50">
                <Handshake size={16} /> Wholesale
              </Link>
              <Link to="/gift-cards" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 py-3 text-[#D4C5A9] text-sm tracking-[0.2em] uppercase font-serif border-b border-[#3E2723]/50">
                <Gift size={16} /> Gift Cards
              </Link>

              <Link to="/rewards" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 py-3 text-[#C9A961] text-sm tracking-[0.2em] uppercase font-serif border-b border-[#3E2723]/50">
                <Crown size={16} /> Rewards {rewardsPoints !== null && <span className="text-[#D4B872]">({rewardsPoints} pts)</span>}
              </Link>
              <Link to="/wishlist" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 py-3 text-[#D4C5A9] text-sm tracking-[0.2em] uppercase font-serif border-b border-[#3E2723]/50">
                <Heart size={16} /> Wishlist {wishlistCount > 0 && <span className="text-[#C9A961]">({wishlistCount})</span>}
              </Link>

              {/* Account section in mobile */}
              <div className="border-t border-[#3E2723]/50 mt-2 pt-2">
                {isAuthenticated ? (
                  <>
                    <Link to="/account" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 py-3 text-[#C9A961] text-sm tracking-[0.2em] uppercase font-serif border-b border-[#3E2723]/50">
                      <User size={16} /> My Account
                    </Link>
                    <Link to="/account/orders" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 py-3 text-[#D4C5A9] text-sm tracking-[0.15em] uppercase font-serif pl-4 border-b border-[#3E2723]/30">
                      <Package size={14} /> Orders
                    </Link>
                    <button
                      onClick={() => { handleLogout(); setMobileOpen(false); }}
                      className="flex items-center gap-2 py-3 text-[#5A4A3A] text-sm tracking-[0.2em] uppercase font-serif w-full"
                    >
                      <LogOut size={16} /> Sign Out
                    </button>
                  </>
                ) : (
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 py-3 text-[#C9A961] text-sm tracking-[0.2em] uppercase font-serif">
                    <User size={16} /> Sign In / Register
                  </Link>
                )}
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Search Overlay */}
      <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
};

export default Header;
