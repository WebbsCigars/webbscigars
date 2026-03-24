import React from 'react';
import { Link } from 'react-router-dom';
import LegalPageLayout from '@/components/LegalPageLayout';
import { ShieldCheck, AlertTriangle } from 'lucide-react';

export default function AgeVerificationPage() {
  return (
    <LegalPageLayout
      title="Age Verification Policy"
      subtitle="Webb's Cigars Inc."
      lastUpdated="March 10, 2026"
    >
      {/* 21+ Banner */}
      <div className="bg-[#C9A961]/10 border border-[#C9A961]/30 rounded-lg p-5 flex items-start gap-4">
        <ShieldCheck size={24} className="text-[#C9A961] flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-[#D4C5A9] font-semibold text-base">
            Webb's Cigars Inc. complies with all federal and state laws regarding tobacco sales.
          </p>
        </div>
      </div>

      {/* Age Requirement */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Age Requirement</h2>
        <p className="mb-4">
          You must be <span className="text-[#C9A961] font-bold text-lg">21 years or older</span> to purchase products from this website.
        </p>
      </section>

      {/* Verification Process */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Verification Process</h2>
        <p className="mb-4">
          We may use age verification systems or require additional documentation to confirm age before processing orders.
        </p>
        <div className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-5">
          <p className="text-[#D4C5A9] font-semibold">
            Orders that cannot be verified will be canceled.
          </p>
        </div>
      </section>

      {/* Surgeon General Warning */}
      <section className="mt-8 pt-8 border-t border-[#3E2723]/50">
        <h2 className="text-[#C9A961] font-serif text-2xl tracking-wide mb-6">Surgeon General Warning</h2>
        <p className="mb-6 text-[#8B7355]">
          Under U.S. federal law, the following warning applies to all cigar products sold on this website:
        </p>
        <div className="bg-[#1A0000] border-2 border-red-900/60 rounded-lg p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-900 via-red-700 to-red-900" />
          <div className="flex items-start gap-4">
            <AlertTriangle size={28} className="text-red-500 flex-shrink-0 mt-1" />
            <div>
              <p className="text-red-400 font-serif text-xs tracking-[0.4em] uppercase mb-3 font-bold">WARNING</p>
              <p className="text-red-300/90 font-serif text-base leading-relaxed font-semibold">
                Cigar smoking can cause cancers of the mouth and throat, even if you do not inhale.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Related Policies */}
      <section className="mt-8 pt-8 border-t border-[#3E2723]/50">
        <h3 className="text-[#C9A961] font-serif text-sm tracking-wider uppercase mb-4">Related Policies</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            { label: 'Terms of Use', href: '/terms' },
            { label: 'Shipping Policy', href: '/shipping' },
            { label: 'Return Policy', href: '/returns' },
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
