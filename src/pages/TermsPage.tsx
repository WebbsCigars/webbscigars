import React from 'react';
import { Link } from 'react-router-dom';
import LegalPageLayout from '@/components/LegalPageLayout';

export default function TermsPage() {
  return (
    <LegalPageLayout
      title="Terms of Use"
      subtitle="Webb's Cigars Inc."
      lastUpdated="March 10, 2026"
    >
      <p className="text-[#D4C5A9] text-base leading-relaxed">
        By accessing this website, you agree to comply with these Terms of Use.
      </p>

      {/* Age Requirement */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Age Requirement</h2>
        <div className="bg-[#C9A961]/5 border border-[#C9A961]/20 rounded-lg p-5 mb-4">
          <p className="text-[#D4C5A9] font-semibold">
            This website is intended only for individuals <span className="text-[#C9A961] font-bold">21 years of age or older</span>.
          </p>
        </div>
        <p>
          By using this website, you confirm that you are legally permitted to purchase tobacco products in your jurisdiction.
        </p>
      </section>

      {/* Product Information */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Product Information</h2>
        <p className="mb-4">
          Webb's Cigars Inc. makes reasonable efforts to ensure product descriptions and pricing are accurate. However, errors may occur.
        </p>
        <p className="mb-4">We reserve the right to:</p>
        <ul className="space-y-2 pl-1">
          {[
            'Correct pricing errors',
            'Cancel orders',
            'Update product information',
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C9A961]/60 mt-2 flex-shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Intellectual Property */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Intellectual Property</h2>
        <p className="mb-3">
          All website content including logos, trademarks, text, images, and design elements are the property of Webb's Cigars Inc.
        </p>
        <p>No content may be reproduced without written permission.</p>
      </section>

      {/* Limitation of Liability */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Limitation of Liability</h2>
        <p>
          Webb's Cigars Inc. shall not be liable for any damages arising from the use of this website or products purchased through the site.
        </p>
      </section>

      {/* Governing Law */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Governing Law</h2>
        <p>
          These terms are governed by the laws of the <span className="text-[#D4C5A9] font-semibold">State of Texas</span>.
        </p>
      </section>

      {/* Divider */}
      <div className="border-t border-[#3E2723]/50 pt-8 mt-8">
        <h2 className="text-[#C9A961] font-serif text-2xl tracking-wide mb-2">Acceptable Use Policy</h2>
        <p className="text-[#5A4A3A] font-serif text-xs tracking-wider mb-6">Supplement to Terms of Use</p>
      </div>

      {/* Acceptable Use Policy */}
      <section>
        <p className="mb-4">Users may not use this website to:</p>
        <ul className="space-y-2 pl-1">
          {[
            'Engage in fraudulent activity',
            'Upload malicious software',
            'Violate any applicable laws',
            'Attempt unauthorized access to website systems',
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400/60 mt-2 flex-shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Related Policies */}
      <section className="mt-8 pt-8 border-t border-[#3E2723]/50">
        <h3 className="text-[#C9A961] font-serif text-sm tracking-wider uppercase mb-4">Related Policies</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            { label: 'Privacy Policy', href: '/privacy' },
            { label: 'Return & Refund Policy', href: '/returns' },
            { label: 'Shipping Policy', href: '/shipping' },
            { label: 'Age Verification Policy', href: '/age-verification' },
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
