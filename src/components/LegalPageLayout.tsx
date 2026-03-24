import React from 'react';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import { ChevronRight } from 'lucide-react';

interface LegalPageLayoutProps {
  title: string;
  subtitle?: string;
  lastUpdated?: string;
  children: React.ReactNode;
}

const LEGAL_NAV = [
  { label: 'FAQ', href: '/faq' },
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms of Use', href: '/terms' },
  { label: 'Return Policy', href: '/returns' },
  { label: 'Shipping Policy', href: '/shipping' },
  { label: 'Age Verification', href: '/age-verification' },
  { label: 'Accessibility', href: '/accessibility' },
];


export default function LegalPageLayout({ title, subtitle, lastUpdated, children }: LegalPageLayoutProps) {
  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <Header />
      <CartDrawer />

      <div className="pt-28 lg:pt-36 pb-20">
        <div className="max-w-6xl mx-auto px-6">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs font-serif mb-8">
            <Link to="/" className="text-[#5A4A3A] hover:text-[#C9A961] transition-colors">Home</Link>
            <ChevronRight size={12} className="text-[#3E2723]" />
            <span className="text-[#8B7355]">{title}</span>
          </nav>

          <div className="grid lg:grid-cols-4 gap-12">
            {/* Sidebar Navigation */}
            <aside className="lg:col-span-1">
              <div className="sticky top-32">
                <p className="text-[#C9A961] font-serif text-[10px] tracking-[0.4em] uppercase mb-4">Legal & Policies</p>
                <nav className="space-y-1">
                  {LEGAL_NAV.map(item => {
                    const isActive = window.location.pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        to={item.href}
                        className={`block px-3 py-2 rounded-lg font-serif text-sm transition-all ${
                          isActive
                            ? 'bg-[#C9A961]/10 text-[#C9A961] border-l-2 border-[#C9A961]'
                            : 'text-[#8B7355] hover:text-[#D4C5A9] hover:bg-[#1A1A1A]'
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>

                {/* Contact callout */}
                <div className="mt-8 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4">
                  <p className="text-[#C9A961] font-serif text-xs tracking-wider uppercase mb-2">Questions?</p>
                  <p className="text-[#8B7355] font-serif text-xs leading-relaxed mb-3">
                    If you have questions about our policies, please don't hesitate to reach out.
                  </p>
                  <Link
                    to="/contact"
                    className="inline-block text-[#C9A961] font-serif text-xs underline underline-offset-4 hover:text-[#D4B872] transition-colors"
                  >
                    Contact Us
                  </Link>
                </div>
              </div>
            </aside>

            {/* Main Content */}
            <main className="lg:col-span-3">
              <div className="mb-8">
                {subtitle && (
                  <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-3">{subtitle}</p>
                )}
                <h1 className="font-serif text-3xl lg:text-4xl text-white tracking-wide mb-3">{title}</h1>
                {lastUpdated && (
                  <p className="text-[#5A4A3A] font-serif text-xs tracking-wider">
                    Last Updated: {lastUpdated}
                  </p>
                )}
              </div>

              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6 lg:p-10">
                <div className="legal-content space-y-8 font-serif text-[#D4C5A9]/80 text-sm leading-relaxed">
                  {children}
                </div>
              </div>
            </main>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
