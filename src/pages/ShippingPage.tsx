import React from 'react';
import { Link } from 'react-router-dom';
import LegalPageLayout from '@/components/LegalPageLayout';
import { Truck, Package, Shield, Clock } from 'lucide-react';

export default function ShippingPage() {
  return (
    <LegalPageLayout
      title="Shipping Policy"
      subtitle="Webb's Cigars Inc."
      lastUpdated="March 10, 2026"
    >
      {/* Quick Info Cards */}
      <div className="grid sm:grid-cols-2 gap-4 not-prose">
        {[
          { icon: <Truck size={20} />, title: 'Free Shipping', desc: 'Free shipping on all orders within the United States.' },
          { icon: <Clock size={20} />, title: 'Processing Time', desc: 'Orders are processed within 1–3 business days.' },
          { icon: <Package size={20} />, title: 'Delivery', desc: 'Shipping times vary depending on location and carrier.' },
          { icon: <Shield size={20} />, title: 'Adult Signature', desc: 'Adult signature may be required upon delivery.' },
        ].map((item, i) => (
          <div key={i} className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-4">
            <div className="text-[#C9A961] mb-2">{item.icon}</div>
            <h3 className="text-[#C9A961] font-serif text-sm font-bold mb-1">{item.title}</h3>
            <p className="text-[#8B7355] font-serif text-xs">{item.desc}</p>
          </div>
        ))}
      </div>

      {/* Processing */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Order Processing</h2>
        <p>
          Orders are processed within 1–3 business days.
        </p>
      </section>

      {/* Shipping Times */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Shipping Times</h2>
        <p>
          Shipping times vary depending on location and carrier.
        </p>
      </section>

      {/* Customer Responsibility */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Customer Responsibility</h2>
        <p>
          Customers are responsible for ensuring tobacco products can legally be shipped to their state.
        </p>
        <p className="mt-3">
          Some jurisdictions may restrict tobacco shipments.
        </p>
      </section>

      {/* Adult Signature */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Adult Signature Requirement</h2>
        <div className="bg-[#C9A961]/5 border border-[#C9A961]/20 rounded-lg p-5">
          <p className="text-[#D4C5A9] font-semibold">
            Adult signature may be required upon delivery.
          </p>
        </div>
      </section>

      {/* Related Policies */}
      <section className="mt-8 pt-8 border-t border-[#3E2723]/50">
        <h3 className="text-[#C9A961] font-serif text-sm tracking-wider uppercase mb-4">Related Policies</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            { label: 'Return & Refund Policy', href: '/returns' },
            { label: 'Age Verification Policy', href: '/age-verification' },
            { label: 'Terms of Use', href: '/terms' },
            { label: 'Privacy Policy', href: '/privacy' },
          ].map(link => (
            <Link
              key={link.href}
              to={link.href}
              className="flex items-center gap-2 bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg px-4 py-3 text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 transition-all font-serif text-sm"
            >
              <span className="w-1 h-1 rounded-full bg-[#C9A961]" />
              {link.label}
            </Link>
          ))}
        </div>
      </section>
    </LegalPageLayout>
  );
}
