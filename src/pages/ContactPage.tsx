import React, { useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import SEOHead from '@/components/SEOHead';
import { Mail, Phone, MapPin, Clock, Send, Check } from 'lucide-react';
import SocialIcons from '@/components/SocialIcons';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <SEOHead
        title="Contact Us"
        description="Get in touch with Webb's Cigars. Questions about our cigars, wholesale inquiries, or just want to say hello — we'd love to hear from you."
        canonicalPath="/contact"
      />
      <Header />
      <CartDrawer />

      <div className="pt-28 lg:pt-36 pb-20 max-w-7xl mx-auto px-6">
        <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-3">GET IN TOUCH</p>
        <h1 className="font-serif text-3xl lg:text-5xl text-white tracking-wide mb-4">Contact <span className="text-[#C9A961]">Us</span></h1>
        <div className="w-16 h-[1px] bg-[#C9A961] mt-4 mb-12" />

        <div className="grid lg:grid-cols-2 gap-16">
          {/* Contact Info */}
          <div>
            <h2 className="font-serif text-xl text-white mb-8">Webb's Cigars Inc.</h2>
            <div className="space-y-6">
              {[
                { icon: <MapPin size={20} />, label: 'Address', value: 'Houston, TX 77016' },
                { icon: <Phone size={20} />, label: 'Phone', value: '(281) 804-0963', href: 'tel:2818040963' },
                { icon: <Mail size={20} />, label: 'Email', value: 'info@webbscigars.com', href: 'mailto:info@webbscigars.com' },
                { icon: <Clock size={20} />, label: 'Hours', value: 'Mon-Fri: 9am-6pm CST' },
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-[#3E2723]/30 flex items-center justify-center flex-shrink-0 text-[#C9A961]">
                    {item.icon}
                  </div>
                  <div>
                    <p className="text-[#5A4A3A] font-serif text-xs tracking-wider uppercase mb-1">{item.label}</p>
                    {item.href ? (
                      <a href={item.href} className="text-[#D4C5A9] font-serif hover:text-[#C9A961] transition-colors">{item.value}</a>
                    ) : (
                      <p className="text-[#D4C5A9] font-serif">{item.value}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-8">
              <p className="text-[#5A4A3A] font-serif text-xs tracking-wider uppercase mb-3">Follow Us</p>
              <SocialIcons size="md" variant="outlined" gap="gap-3" />
            </div>
          </div>

          {/* Contact Form */}
          <div>
            {submitted ? (
              <div className="bg-[#1A1A1A] border border-[#C9A961]/30 rounded-lg p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/30 flex items-center justify-center mx-auto mb-6">
                  <Check size={32} className="text-[#C9A961]" />
                </div>
                <h3 className="text-[#C9A961] font-serif text-xl mb-3">Message Sent</h3>
                <p className="text-[#8B7355] font-serif">Thank you for reaching out. We'll get back to you within 24 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-8 space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[#8B7355] font-serif text-xs tracking-wider uppercase block mb-2">Name</label>
                    <input placeholder="Your name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required
                      className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] transition-colors" />
                  </div>
                  <div>
                    <label className="text-[#8B7355] font-serif text-xs tracking-wider uppercase block mb-2">Email</label>
                    <input placeholder="your@email.com" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required
                      className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] transition-colors" />
                  </div>
                </div>
                <div>
                  <label className="text-[#8B7355] font-serif text-xs tracking-wider uppercase block mb-2">Subject</label>
                  <select value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} required
                    className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961]">
                    <option value="">Select a subject</option>
                    <option value="general">General Inquiry</option>
                    <option value="order">Order Question</option>
                    <option value="wholesale">Wholesale Inquiry</option>
                    <option value="membership">Membership Question</option>
                    <option value="press">Press / Media</option>
                  </select>
                </div>
                <div>
                  <label className="text-[#8B7355] font-serif text-xs tracking-wider uppercase block mb-2">Message</label>
                  <textarea placeholder="How can we help?" value={form.message} onChange={e => setForm({...form, message: e.target.value})} required rows={5}
                    className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] resize-none transition-colors" />
                </div>
                <button type="submit" className="w-full py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all flex items-center justify-center gap-2 hover:shadow-[0_0_20px_rgba(201,169,97,0.3)]">
                  <Send size={16} /> Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
