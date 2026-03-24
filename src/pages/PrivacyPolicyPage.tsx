import React from 'react';
import { Link } from 'react-router-dom';
import LegalPageLayout from '@/components/LegalPageLayout';

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout
      title="Privacy Policy"
      subtitle="Webb's Cigars Inc."
      lastUpdated="March 10, 2026"
    >
      <p className="text-[#D4C5A9] text-base leading-relaxed">
        Webb's Cigars Inc. ("Webb's," "we," "our," or "us") respects your privacy and is committed to protecting the personal information you provide when visiting our website.
      </p>

      {/* Information We Collect */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Information We Collect</h2>
        <p className="mb-4">We may collect the following information when you use our website:</p>
        <ul className="space-y-2 pl-1">
          {[
            'Name',
            'Email address',
            'Phone number',
            'Billing and shipping address',
            'Payment information',
            'Account login credentials',
            'IP address',
            'Device and browser information',
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C9A961]/60 mt-2 flex-shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <p className="mt-6 mb-4">This information is collected when you:</p>
        <ul className="space-y-2 pl-1">
          {[
            'Create an account',
            'Place an order',
            'Sign up for newsletters',
            'Submit forms or reviews',
            'Contact us',
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C9A961]/60 mt-2 flex-shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* How We Use Your Information */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">How We Use Your Information</h2>
        <p className="mb-4">We use collected information to:</p>
        <ul className="space-y-2 pl-1">
          {[
            'Process orders and payments',
            'Deliver products',
            'Respond to inquiries',
            'Provide customer support',
            'Improve our website and services',
            'Send promotional communications',
            'Comply with legal requirements',
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C9A961]/60 mt-2 flex-shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Payment Processing */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Payment Processing</h2>
        <p>
          Payments are processed through secure third-party payment processors including Authorize.Net. We do not store full credit card numbers on our servers.
        </p>
      </section>

      {/* Sharing Information */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Sharing Information</h2>
        <p className="mb-4">We do not sell or rent personal information. Information may be shared only with:</p>
        <ul className="space-y-2 pl-1">
          {[
            'Payment processors',
            'Shipping carriers',
            'Website service providers',
            'Legal authorities if required by law',
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C9A961]/60 mt-2 flex-shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Cookies and Tracking */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Cookies and Tracking</h2>
        <p className="mb-3">
          Our website may use cookies and analytics tools to understand user behavior and improve the customer experience.
        </p>
        <p>You may disable cookies through your browser settings.</p>
      </section>

      {/* Data Security */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Data Security</h2>
        <p>
          We implement reasonable security measures to protect personal data, but no internet transmission can be guaranteed 100% secure.
        </p>
      </section>

      {/* Your Rights */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Your Rights</h2>
        <p className="mb-4">You may request to:</p>
        <ul className="space-y-2 pl-1">
          {[
            'Access your personal data',
            'Correct inaccurate data',
            'Delete your account information',
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C9A961]/60 mt-2 flex-shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4">
          Requests can be made through our{' '}
          <Link to="/contact" className="text-[#C9A961] underline underline-offset-2 hover:text-[#D4B872] transition-colors">
            contact page
          </Link>.
        </p>
      </section>

      {/* Contact */}
      <section>
        <h2 className="text-[#C9A961] font-serif text-xl tracking-wide mb-4">Contact</h2>
        <div className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-5">
          <p className="text-[#D4C5A9] font-bold mb-1">Webb's Cigars Inc.</p>
          <p className="text-[#8B7355] text-sm">Houston, TX 77016</p>
          <p className="text-[#8B7355] text-sm">Phone: 281.804.0963</p>

          <p className="mt-3">
            <Link to="/contact" className="text-[#C9A961] underline underline-offset-2 hover:text-[#D4B872] transition-colors text-sm">
              Contact Us
            </Link>
          </p>
        </div>
      </section>
    </LegalPageLayout>
  );
}
