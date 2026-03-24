import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useWholesaleAuth } from '@/contexts/WholesaleAuthContext';
import {
  LayoutDashboard, ShoppingCart, Package, ClipboardList, Settings,
  LogOut, Menu, X, Building2, ChevronDown, User, FileSpreadsheet, CreditCard
} from 'lucide-react';


const navItems = [
  { label: 'Dashboard', href: '/wholesale/portal', icon: LayoutDashboard },
  { label: 'Product Catalog', href: '/wholesale/portal/catalog', icon: Package },
  { label: 'Price List', href: '/wholesale/portal/price-list', icon: FileSpreadsheet },
  { label: 'Place Order', href: '/wholesale/portal/order', icon: ShoppingCart },
  { label: 'Order History', href: '/wholesale/portal/orders', icon: ClipboardList },
  { label: 'Credit & Billing', href: '/wholesale/portal/credit', icon: CreditCard },
  { label: 'Account Settings', href: '/wholesale/portal/settings', icon: Settings },
];



const tierColors: Record<string, string> = {
  standard: 'bg-[#3E2723] text-[#D4C5A9]',
  premium: 'bg-[#C9A961]/20 text-[#C9A961]',
  elite: 'bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A]',
};

export default function WholesalePortalLayout({ children }: { children: React.ReactNode }) {
  const { account, logout, loading, isAuthenticated } = useWholesaleAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-[#C9A961] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    navigate('/wholesale/login');
    return null;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/wholesale/login');
  };

  const tierClass = tierColors[account?.pricing_tier || 'standard'] || tierColors.standard;

  return (
    <div className="min-h-screen bg-[#0D0D0D] flex">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex flex-col w-72 bg-[#141414] border-r border-[#3E2723]/50 fixed inset-y-0 left-0 z-40">
        {/* Logo */}
        <div className="p-6 border-b border-[#3E2723]/50">
          <Link to="/" className="block">
            <img
              src="https://d64gsuwffb70l.cloudfront.net/68805874dfbe753c68dde7b4_1773114209637_f612f17e.png"
              alt="Webb's Cigars"
              className="h-10 w-auto"
            />
          </Link>
          <p className="text-[#C9A961] font-serif text-[9px] tracking-[0.4em] uppercase mt-2">WHOLESALE PORTAL</p>
        </div>

        {/* Account info */}
        <div className="p-4 border-b border-[#3E2723]/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center flex-shrink-0">
              <Building2 size={18} className="text-[#C9A961]" />
            </div>
            <div className="min-w-0">
              <p className="text-[#D4C5A9] font-serif text-sm truncate">{account?.business_name}</p>
              <p className="text-[#5A4A3A] font-serif text-xs truncate">{account?.contact_name}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className={`inline-flex items-center px-2.5 py-1 rounded-md font-serif text-[10px] tracking-[0.2em] uppercase font-bold ${tierClass}`}>
              {account?.pricing_tier}
            </span>
            <span className="text-[#C9A961] font-serif text-xs font-bold">{account?.discount_percent}% off</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map(item => {
            const isActive = location.pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                to={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg font-serif text-sm tracking-[0.05em] transition-all ${
                  isActive
                    ? 'bg-[#C9A961]/10 text-[#C9A961] border border-[#C9A961]/20'
                    : 'text-[#8B7355] hover:text-[#D4C5A9] hover:bg-[#1A1A1A]'
                }`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-[#3E2723]/50 space-y-2">
          <Link
            to="/"
            className="flex items-center gap-3 px-4 py-2.5 text-[#5A4A3A] hover:text-[#8B7355] font-serif text-xs tracking-[0.1em] transition-colors rounded-lg hover:bg-[#1A1A1A]"
          >
            <Package size={16} /> Visit Storefront
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-[#5A4A3A] hover:text-red-400 font-serif text-xs tracking-[0.1em] transition-colors rounded-lg hover:bg-red-500/5"
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-[#141414] border-b border-[#3E2723]/50">
        <div className="flex items-center justify-between px-4 h-14">
          <button onClick={() => setSidebarOpen(true)} className="text-[#C9A961]">
            <Menu size={22} />
          </button>
          <div className="text-center">
            <p className="text-[#D4C5A9] font-serif text-sm">{account?.business_name}</p>
          </div>
          <div className="relative">
            <button onClick={() => setAccountMenuOpen(!accountMenuOpen)} className="text-[#C9A961]">
              <User size={20} />
            </button>
            {accountMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-[#1A1A1A] border border-[#3E2723] rounded-lg shadow-2xl py-2 z-50">
                <Link to="/wholesale/portal/settings" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2 text-[#D4C5A9] hover:text-[#C9A961] font-serif text-xs">
                  Settings
                </Link>
                <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-[#5A4A3A] hover:text-red-400 font-serif text-xs">
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-72 bg-[#141414] border-r border-[#3E2723]/50 flex flex-col">
            <div className="p-4 flex items-center justify-between border-b border-[#3E2723]/50">
              <img
                src="https://d64gsuwffb70l.cloudfront.net/68805874dfbe753c68dde7b4_1773114209637_f612f17e.png"
                alt="Webb's Cigars"
                className="h-8 w-auto"
              />
              <button onClick={() => setSidebarOpen(false)} className="text-[#5A4A3A]">
                <X size={20} />
              </button>
            </div>
            <div className="p-4 border-b border-[#3E2723]/50">
              <p className="text-[#D4C5A9] font-serif text-sm">{account?.business_name}</p>
              <div className="mt-2 flex items-center gap-2">
                <span className={`inline-flex items-center px-2 py-0.5 rounded font-serif text-[10px] tracking-[0.2em] uppercase font-bold ${tierClass}`}>
                  {account?.pricing_tier}
                </span>
                <span className="text-[#C9A961] font-serif text-xs font-bold">{account?.discount_percent}% off</span>
              </div>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map(item => {
                const isActive = location.pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg font-serif text-sm transition-all ${
                      isActive
                        ? 'bg-[#C9A961]/10 text-[#C9A961]'
                        : 'text-[#8B7355] hover:text-[#D4C5A9]'
                    }`}
                  >
                    <Icon size={18} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#3E2723]/50">
              <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-2.5 text-[#5A4A3A] hover:text-red-400 font-serif text-xs">
                <LogOut size={16} /> Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 lg:ml-72 pt-14 lg:pt-0 min-h-screen">
        {children}
      </main>
    </div>
  );
}
