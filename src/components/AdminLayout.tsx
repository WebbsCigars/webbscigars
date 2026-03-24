import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import {
  LayoutDashboard, Package, Tag, Star, ShoppingCart, BarChart3,
  Shield, Lock, LogOut, ArrowLeft, Menu, X, ChevronRight,
  Gift, Crown, Settings, Store, HelpCircle, Users, Truck, Building2,
  Mail, Sparkles, Calendar
} from 'lucide-react';





const ADMIN_PASSWORD = 'webbs2026';

interface AdminLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}

const navItems = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { label: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
  { label: 'Orders', href: '/admin/orders', icon: ShoppingCart },
  { label: 'Shipments', href: '/admin/shipments', icon: Truck },
  { label: 'Customers', href: '/admin/customers', icon: Users },
  { label: 'Inner Circle', href: '/admin/inner-circle', icon: Sparkles },
  { label: 'VIP Events', href: '/admin/events', icon: Calendar },
  { label: 'Inventory', href: '/admin/inventory', icon: Package },
  { label: 'Discounts', href: '/admin/discounts', icon: Tag },
  { label: 'Reviews', href: '/admin/reviews', icon: Star },
  { label: 'Questions', href: '/admin/questions', icon: HelpCircle },
  { label: 'Messages', href: '/admin/messages', icon: Mail },
  { label: 'Gift Cards', href: '/admin/gift-cards', icon: Gift },
  { label: 'Loyalty', href: '/admin/loyalty', icon: Crown },
  { label: 'Wholesale', href: '/admin/wholesale', icon: Building2 },
];






export default function AdminLayout({ children, title, subtitle }: AdminLayoutProps) {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadMessageCount, setUnreadMessageCount] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const saved = sessionStorage.getItem('admin_auth');
    if (saved === 'true') setAuthenticated(true);
  }, []);

  // Fetch unread message count
  useEffect(() => {
    if (!authenticated) return;

    const fetchUnreadCount = async () => {
      const { count, error } = await supabase
        .from('contact_messages')
        .select('*', { count: 'exact', head: true })
        .eq('is_read', false);

      if (!error && count !== null) {
        setUnreadMessageCount(count);
      }
    };

    fetchUnreadCount();

    // Refresh every 30 seconds
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [authenticated]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setAuthenticated(true);
      sessionStorage.setItem('admin_auth', 'true');
      setPasswordError('');
    } else {
      setPasswordError('Incorrect password. Please try again.');
    }
  };

  const handleLogout = () => {
    setAuthenticated(false);
    sessionStorage.removeItem('admin_auth');
    navigate('/');
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-full bg-[#1A1A1A] border border-[#C9A961]/30 flex items-center justify-center mx-auto mb-4">
              <Lock size={28} className="text-[#C9A961]" />
            </div>
            <h1 className="font-serif text-2xl text-white tracking-wide mb-2">Admin Access</h1>
            <p className="font-serif text-[#8B7355] text-sm">Enter the admin password to access the dashboard.</p>
          </div>
          <form onSubmit={handleLogin} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-8">
            <label className="block text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-3">Password</label>
            <input
              type="password"
              value={password}
              onChange={e => { setPassword(e.target.value); setPasswordError(''); }}
              placeholder="Enter admin password"
              autoFocus
              className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] mb-4"
            />
            {passwordError && <p className="text-red-400 font-serif text-sm mb-4">{passwordError}</p>}
            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all flex items-center justify-center gap-2"
            >
              <Shield size={16} /> Access Admin Panel
            </button>
          </form>
          <div className="text-center mt-6">
            <Link to="/" className="text-[#5A4A3A] hover:text-[#8B7355] font-serif text-sm transition-colors flex items-center justify-center gap-2">
              <ArrowLeft size={14} /> Back to Store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isActive = (href: string) => {
    if (href === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(href);
  };

  const renderNavItem = (item: typeof navItems[0]) => {
    const active = isActive(item.href);
    const isMessages = item.label === 'Messages';

    return (
      <Link
        key={item.href}
        to={item.href}
        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-serif text-sm transition-all group ${
          active
            ? 'bg-[#C9A961]/10 text-[#C9A961] border border-[#C9A961]/20'
            : 'text-[#8B7355] hover:text-[#D4C5A9] hover:bg-[#1A1A1A] border border-transparent'
        }`}
      >
        <item.icon size={18} className={active ? 'text-[#C9A961]' : 'text-[#5A4A3A] group-hover:text-[#8B7355]'} />
        <span className="tracking-wide flex-1">{item.label}</span>
        {isMessages && unreadMessageCount > 0 && (
          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#C9A961] text-[#1A1A1A] text-[10px] font-bold flex items-center justify-center leading-none">
            {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
          </span>
        )}
        {active && !isMessages && <ChevronRight size={14} className="ml-auto text-[#C9A961]/50" />}
      </Link>
    );
  };

  const renderMobileNavItem = (item: typeof navItems[0]) => {
    const active = isActive(item.href);
    const isMessages = item.label === 'Messages';

    return (
      <Link
        key={item.href}
        to={item.href}
        onClick={() => setSidebarOpen(false)}
        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-serif text-sm transition-all ${
          active
            ? 'bg-[#C9A961]/10 text-[#C9A961] border border-[#C9A961]/20'
            : 'text-[#8B7355] hover:text-[#D4C5A9] hover:bg-[#1A1A1A] border border-transparent'
        }`}
      >
        <item.icon size={18} />
        <span className="tracking-wide flex-1">{item.label}</span>
        {isMessages && unreadMessageCount > 0 && (
          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#C9A961] text-[#1A1A1A] text-[10px] font-bold flex items-center justify-center leading-none">
            {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
          </span>
        )}
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D] flex">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-[#111111] border-r border-[#3E2723]/40 fixed inset-y-0 left-0 z-40">
        {/* Logo area */}
        <div className="p-5 border-b border-[#3E2723]/40">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#C9A961] to-[#A8893D] flex items-center justify-center flex-shrink-0">
              <Store size={18} className="text-[#1A1A1A]" />
            </div>
            <div>
              <h2 className="text-[#D4C5A9] font-serif text-sm font-bold tracking-wide group-hover:text-[#C9A961] transition-colors">Webb's Cigars</h2>
              <p className="text-[#5A4A3A] text-[10px] tracking-[0.2em] uppercase font-serif">Admin Panel</p>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          <p className="px-3 py-2 text-[#5A4A3A] font-serif text-[10px] tracking-[0.3em] uppercase">Management</p>
          {navItems.map(item => renderNavItem(item))}

          <div className="border-t border-[#3E2723]/30 my-4" />
          <p className="px-3 py-2 text-[#5A4A3A] font-serif text-[10px] tracking-[0.3em] uppercase">Quick Links</p>
          <Link
            to="/shop"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg font-serif text-sm text-[#8B7355] hover:text-[#D4C5A9] hover:bg-[#1A1A1A] transition-all group"
          >
            <Store size={18} className="text-[#5A4A3A] group-hover:text-[#8B7355]" />
            <span className="tracking-wide">View Store</span>
          </Link>
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-[#3E2723]/40">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-serif text-sm text-[#5A4A3A] hover:text-red-400 hover:bg-red-900/10 transition-all"
          >
            <LogOut size={18} />
            <span className="tracking-wide">Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-[#111111] border-r border-[#3E2723]/40 flex flex-col">
            <div className="p-5 border-b border-[#3E2723]/40 flex items-center justify-between">
              <Link to="/" className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#C9A961] to-[#A8893D] flex items-center justify-center">
                  <Store size={18} className="text-[#1A1A1A]" />
                </div>
                <div>
                  <h2 className="text-[#D4C5A9] font-serif text-sm font-bold tracking-wide">Webb's Cigars</h2>
                  <p className="text-[#5A4A3A] text-[10px] tracking-[0.2em] uppercase font-serif">Admin Panel</p>
                </div>
              </Link>
              <button onClick={() => setSidebarOpen(false)} className="text-[#5A4A3A] hover:text-[#D4C5A9]">
                <X size={20} />
              </button>
            </div>
            <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
              {navItems.map(item => renderMobileNavItem(item))}
            </nav>
            <div className="p-3 border-t border-[#3E2723]/40">
              <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-serif text-sm text-[#5A4A3A] hover:text-red-400 hover:bg-red-900/10 transition-all">
                <LogOut size={18} />
                <span className="tracking-wide">Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 lg:ml-64">
        {/* Top header */}
        <header className="sticky top-0 z-30 bg-[#0D0D0D]/95 backdrop-blur-md border-b border-[#3E2723]/40">
          <div className="flex items-center justify-between px-4 lg:px-8 py-4">
            <div className="flex items-center gap-4">
              <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-[#8B7355] hover:text-[#C9A961]">
                <Menu size={22} />
              </button>
              <div>
                <h1 className="text-white font-serif text-lg lg:text-xl tracking-wide">{title}</h1>
                {subtitle && <p className="text-[#5A4A3A] font-serif text-xs tracking-wide mt-0.5">{subtitle}</p>}
              </div>
            </div>
            <div className="flex items-center gap-3">
              {/* Unread messages indicator in header */}
              {unreadMessageCount > 0 && (
                <Link
                  to="/admin/messages"
                  className="relative flex items-center gap-2 px-3 py-2 rounded-lg border border-[#C9A961]/20 bg-[#C9A961]/5 text-[#C9A961] hover:bg-[#C9A961]/10 hover:border-[#C9A961]/30 font-serif text-xs tracking-wider transition-all"
                >
                  <Mail size={14} />
                  <span className="hidden sm:inline">{unreadMessageCount} unread</span>
                  <span className="sm:hidden min-w-[18px] h-[18px] px-1 rounded-full bg-[#C9A961] text-[#1A1A1A] text-[10px] font-bold flex items-center justify-center">
                    {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
                  </span>
                </Link>
              )}
              <Link
                to="/"
                className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-lg border border-[#3E2723] text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-xs tracking-wider transition-all"
              >
                <Store size={14} /> View Store
              </Link>
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#C9A961] to-[#A8893D] flex items-center justify-center">
                <Shield size={14} className="text-[#1A1A1A]" />
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
