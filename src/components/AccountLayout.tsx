import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import {
  LayoutDashboard, Package, MapPin, Crown, CreditCard, User, Users,
  LogOut, ChevronRight, Menu, X, Shield, Mail, Repeat
} from 'lucide-react';


const navItems = [
  { label: 'Dashboard', href: '/account', icon: LayoutDashboard },
  { label: 'Orders', href: '/account/orders', icon: Package },
  { label: 'Subscription', href: '/account/subscription', icon: Repeat },
  { label: 'Referrals', href: '/account/referral', icon: Users },
  { label: 'Addresses', href: '/account/addresses', icon: MapPin },
  { label: 'Rewards', href: '/account/loyalty', icon: Crown },
  { label: 'Gift Cards', href: '/account/gift-cards', icon: CreditCard },
];



interface AccountLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}

const AccountLayout: React.FC<AccountLayoutProps> = ({ children, title, subtitle }) => {
  const { customer, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <Header />
      <CartDrawer />

      <div className="pt-28 lg:pt-36 pb-20">
        <div className="max-w-7xl mx-auto px-4 lg:px-6">
          {/* Mobile sidebar toggle */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden flex items-center gap-2 text-[#C9A961] font-serif text-sm mb-4"
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            {sidebarOpen ? 'Close Menu' : 'Account Menu'}
          </button>

          <div className="flex gap-8">
            {/* Sidebar */}
            <aside className={`${sidebarOpen ? 'block' : 'hidden'} lg:block w-full lg:w-64 flex-shrink-0`}>
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden sticky top-32">
                {/* Profile header */}
                <div className="p-5 border-b border-[#3E2723]/50 bg-gradient-to-br from-[#1A1A1A] to-[#0D0D0D]">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#C9A961] to-[#8B7355] flex items-center justify-center text-[#0D0D0D] font-serif font-bold text-lg">
                      {customer?.name?.charAt(0)?.toUpperCase() || 'W'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-white font-serif text-sm truncate">{customer?.name || 'Guest'}</p>
                      <p className="text-[#5A4A3A] text-xs truncate">{customer?.email}</p>
                      {customer?.email_verified ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 text-[10px] mt-0.5">
                          <Shield size={10} /> Verified
                        </span>
                      ) : (
                        <Link to="/account" className="inline-flex items-center gap-1 text-amber-400 text-[10px] mt-0.5 hover:text-amber-300">
                          <Mail size={10} /> Verify Email
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                {/* Nav items */}
                <nav className="p-2">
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
                            ? 'bg-[#C9A961]/10 text-[#C9A961] border border-[#C9A961]/20'
                            : 'text-[#8B7355] hover:text-[#D4C5A9] hover:bg-[#3E2723]/20'
                        }`}
                      >
                        <Icon size={18} />
                        <span>{item.label}</span>
                        {isActive && <ChevronRight size={14} className="ml-auto" />}
                      </Link>
                    );
                  })}

                  <div className="border-t border-[#3E2723]/30 my-2" />

                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg font-serif text-sm text-[#5A4A3A] hover:text-red-400 hover:bg-red-500/5 transition-all"
                  >
                    <LogOut size={18} />
                    <span>Sign Out</span>
                  </button>
                </nav>
              </div>
            </aside>

            {/* Main content */}
            <main className="flex-1 min-w-0">
              <div className="mb-8">
                <h1 className="font-serif text-2xl lg:text-3xl text-white tracking-wide">{title}</h1>
                {subtitle && <p className="text-[#8B7355] font-serif text-sm mt-2">{subtitle}</p>}
              </div>
              {children}
            </main>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default AccountLayout;
