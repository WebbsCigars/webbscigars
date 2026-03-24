import React from 'react';
import { Link } from 'react-router-dom';
import LegalPageLayout from '@/components/LegalPageLayout';
import { AlertTriangle } from 'lucide-react';

export default function ReturnsPage() {
  return (
    <LegalPageLayout
      title="Return & Refund Policy"
      subtitle="Webb's Cigars Inc."
      lastUpdated="March 10, 2026"
    >
      {/* All Sales Final Banner */}
      <div className="bg-[#C9A961]/10 border border-[#C9A961]/30 rounded-lg p-5 flex items-start gap-4">
        <AlertTriangle size={24} className="text-[#C9A961] flex-shrink-0 mt-0.5" />
        <div>
          <h2 className="text-[#C9A961] font-serif text-lg font-bold mb-1">All Sales Final</h2>
          <p className="text-[#D4C5A9]/80">
            Due to the nature of tobacco products, all cigar sales are final.
          </p>
        </div>
      </div>

      {/* No Refund Policy */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">No Refund Policy</h2>
        <p className="mb-4">Webb's Cigars Inc. does not offer refunds on cigar purchases.</p>
        <p className="mb-4">Returns are not accepted for:</p>
        <ul className="space-y-2 pl-1">
          {[
            'Opened products',
            'Cigars',
            'Tobacco products',
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400/60 mt-2 flex-shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Damaged Orders */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Damaged Orders</h2>
        <p className="mb-4">
          If your order arrives damaged, please contact us within <span className="text-[#C9A961] font-semibold">48 hours</span> of delivery with photos of the packaging and product.
        </p>
        <p className="mb-4">We may offer:</p>
        <ul className="space-y-2 pl-1">
          {[
            'Replacement products',
            'Store credit',
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C9A961]/60 mt-2 flex-shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[#8B7355] italic">At our discretion.</p>
      </section>

      {/* Accessories & Merchandise */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Accessories & Merchandise</h2>
        <p className="mb-3">
          Unused accessories and merchandise may be eligible for exchange within <span className="text-[#C9A961] font-semibold">14 days</span> if returned in original condition.
        </p>
        <p>
          Customers are responsible for return shipping costs unless the item was defective.
        </p>
      </section>

      {/* How to Report Damaged Orders */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">How to Report a Damaged Order</h2>
        <div className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-5">
          <ol className="space-y-4">
            {[
              { step: '1', text: 'Take clear photos of the damaged packaging and product(s).' },
              { step: '2', text: 'Contact us within 48 hours of delivery via our contact page.' },
              { step: '3', text: 'Include your order number and a description of the damage.' },
              { step: '4', text: 'Our team will review your claim and respond within 1-2 business days.' },
            ].map(item => (
              <li key={item.step} className="flex items-start gap-4">
                <span className="w-7 h-7 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/30 flex items-center justify-center flex-shrink-0 text-[#C9A961] font-serif text-xs font-bold">
                  {item.step}
                </span>
                <span className="pt-1">{item.text}</span>
              </li>
            ))}
          </ol>
        </div>
        <p className="mt-4">
          <Link to="/contact" className="text-[#C9A961] underline underline-offset-2 hover:text-[#D4B872] transition-colors">
            Contact us to report a damaged order
          </Link>
        </p>
      </section>

      {/* Related Policies */}
      <section className="mt-8 pt-8 border-t border-[#3E2723]/50">
        <h3 className="text-[#C9A961] font-serif text-sm tracking-wider uppercase mb-4">Related Policies</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            { label: 'Shipping Policy', href: '/shipping' },
            { label: 'Terms of Use', href: '/terms' },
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
