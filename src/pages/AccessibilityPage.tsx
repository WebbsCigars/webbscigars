import React from 'react';
import { Link } from 'react-router-dom';
import LegalPageLayout from '@/components/LegalPageLayout';

export default function AccessibilityPage() {
  return (
    <LegalPageLayout
      title="Accessibility Statement"
      subtitle="Webb's Cigars Inc."
      lastUpdated="March 10, 2026"
    >
      <section>
        <p className="text-[#D4C5A9] text-base leading-relaxed mb-4">
          Webb's Cigars Inc. is committed to making our website accessible to all users.
        </p>
        <p>
          We strive to ensure our website follows accessibility best practices and standards.
        </p>
      </section>

      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Need Assistance?</h2>
        <p className="mb-4">
          If you experience difficulty accessing any part of our website, please contact us and we will make reasonable efforts to assist you.
        </p>
        <div className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-5">
          <p className="text-[#D4C5A9] font-semibold mb-2">Contact Us</p>
          <p className="text-[#8B7355] text-sm mb-3">
            We're here to help ensure you can access all of our products and services.
          </p>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#C9A961]/10 border border-[#C9A961]/30 rounded-lg text-[#C9A961] font-serif text-sm hover:bg-[#C9A961]/20 transition-all"
          >
            Get in Touch
          </Link>
        </div>
      </section>

      {/* Related Policies */}
      <section className="mt-8 pt-8 border-t border-[#3E2723]/50">
        <h3 className="text-[#C9A961] font-serif text-sm tracking-wider uppercase mb-4">Related Policies</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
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
