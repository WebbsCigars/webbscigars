import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import { supabase } from '@/lib/supabase';
import {
  Building2, Store, Wine, UtensilsCrossed, Globe, Truck,
  DollarSign, Award, Users, ShieldCheck, TrendingUp, Package,
  Send, Check, ChevronDown, ChevronUp, Handshake, MapPin,
  Phone, Mail, ArrowRight, Briefcase, BarChart3, Clock, LogIn,
  UserPlus, Gift
} from 'lucide-react';



const partnerTypes = [
  {
    id: 'retailer',
    icon: <Store size={28} />,
    title: 'Retail Stores',
    description: 'Tobacconists, smoke shops, and specialty retail locations looking to carry premium hand-rolled cigars.',
    benefits: ['Competitive wholesale pricing', 'Point-of-sale materials', 'Staff training & education'],
  },
  {
    id: 'distributor',
    icon: <Truck size={28} />,
    title: 'Distributors',
    description: 'Regional and national distributors seeking to add an authentic Texas-made premium cigar brand to their portfolio.',
    benefits: ['Volume-based pricing tiers', 'Exclusive territory options', 'Marketing co-op programs'],
  },
  {
    id: 'lounge',
    icon: <Wine size={28} />,
    title: 'Cigar Lounges & Bars',
    description: 'Lounges, bars, and private clubs looking for a unique 72 ring gauge experience for their members.',
    benefits: ['Custom lounge bundles', 'Private label options', 'Event sponsorship support'],
  },
  {
    id: 'restaurant',
    icon: <UtensilsCrossed size={28} />,
    title: 'Restaurants & Hospitality',
    description: 'Fine dining, hotels, and hospitality venues wanting to offer a premium after-dinner cigar experience.',
    benefits: ['Curated pairing menus', 'Branded humidor programs', 'Concierge training'],
  },
];

const whyPartner = [
  { icon: <Award size={24} />, title: 'Premium Quality', desc: 'Hand-rolled in Houston using the traditional entubado technique. 72 Ring Gauge cigars that stand apart.' },
  { icon: <TrendingUp size={24} />, title: 'Growing Brand', desc: 'Rapidly expanding presence across Texas and beyond with strong consumer demand and brand loyalty.' },
  { icon: <DollarSign size={24} />, title: 'Competitive Margins', desc: 'Tiered wholesale pricing designed to maximize your profit margins while maintaining brand value.' },
  { icon: <Package size={24} />, title: 'Reliable Supply', desc: 'Consistent inventory and dependable fulfillment so you never have to worry about stock-outs.' },
  { icon: <Users size={24} />, title: 'Marketing Support', desc: 'Co-branded marketing materials, social media features, and event support to drive foot traffic.' },
  { icon: <ShieldCheck size={24} />, title: 'Dedicated Team', desc: 'A dedicated wholesale account manager to support your business every step of the way.' },
];

const stats = [
  { value: '72', label: 'Ring Gauge', suffix: '' },
  { value: '100', label: 'Hand Rolled', suffix: '%' },
  { value: '500', label: 'Retail Partners', suffix: '+' },
  { value: '48', label: 'States Shipped', suffix: '' },
];

const faqs = [
  {
    q: 'What are the minimum order quantities?',
    a: 'Our minimum initial order is 50 units for retail partners and 200 units for distributors. Reorder minimums are flexible based on your account tier and volume history.',
  },
  {
    q: 'What are the wholesale pricing tiers?',
    a: 'We offer three pricing tiers based on monthly volume: Standard (50-199 units), Premium (200-499 units), and Elite (500+ units). Specific pricing is shared after application approval.',
  },
  {
    q: 'Do you offer exclusive territory agreements?',
    a: 'Yes, we offer exclusive territory agreements for qualified distributors who meet minimum volume commitments. This ensures you have a competitive advantage in your market.',
  },
  {
    q: 'How long does the application review take?',
    a: 'We typically review applications within 2-3 business days. Once approved, your dedicated account manager will reach out to discuss terms, pricing, and your first order.',
  },
  {
    q: 'Do you provide marketing and POS materials?',
    a: 'Absolutely. All partners receive complimentary point-of-sale displays, branded signage, product cards, and digital marketing assets. Premium and Elite tier partners also receive co-branded event support.',
  },
  {
    q: 'What is your return and exchange policy for wholesale?',
    a: 'We stand behind our product quality. Damaged or defective products are replaced at no cost. We also offer a first-order satisfaction guarantee for new partners.',
  },
  {
    q: 'Can I get custom or private-label cigars?',
    a: 'Yes, we offer private-label and custom blend programs for qualified partners with minimum commitments. This is a popular option for lounges and high-end hospitality venues.',
  },
  {
    q: 'What shipping options are available for wholesale orders?',
    a: 'We offer ground, expedited, and freight shipping options depending on order size. Orders over $2,500 qualify for free ground shipping within the continental US.',
  },
];

const testimonials = [
  {
    quote: "Webb's Cigars have become our best-selling premium line. The 72 ring gauge is a conversation starter that keeps customers coming back.",
    name: 'Marcus Thompson',
    title: 'Owner, Capital City Tobacconist',
    location: 'Austin, TX',
  },
  {
    quote: "The wholesale team at Webb's is exceptional. Fast fulfillment, great margins, and their marketing support has driven real foot traffic to our lounge.",
    name: 'David Chen',
    title: 'General Manager, The Smoke Room',
    location: 'Dallas, TX',
  },
  {
    quote: "We added Webb's to our after-dinner cigar menu and the response has been incredible. The pairing guide they provided was a game-changer for our staff.",
    name: 'Sarah Mitchell',
    title: 'F&B Director, The Grand Hotel',
    location: 'Houston, TX',
  },
];

const volumeOptions = [
  'Under 50 units/month',
  '50-199 units/month',
  '200-499 units/month',
  '500-999 units/month',
  '1,000+ units/month',
];

const locationOptions = [
  '1 location',
  '2-5 locations',
  '6-10 locations',
  '11-25 locations',
  '25+ locations',
];

const yearsOptions = [
  'Less than 1 year',
  '1-3 years',
  '3-5 years',
  '5-10 years',
  '10+ years',
];

const howHeardOptions = [
  'Google / Search Engine',
  'Social Media',
  'Trade Show / Event',
  'Referral from another partner',
  'Industry Publication',
  'Visited a Webb\'s retail location',
  'Other',
];

export default function WholesalePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [activePartnerType, setActivePartnerType] = useState('retailer');

  const [form, setForm] = useState({
    businessName: '',
    contactName: '',
    email: '',
    phone: '',
    businessType: 'retailer',
    website: '',
    addressLine1: '',
    addressCity: '',
    addressState: '',
    addressZip: '',
    taxId: '',
    yearsInBusiness: '',
    currentBrands: '',
    estimatedMonthlyVolume: '',
    numLocations: '',
    howHeard: '',
    notes: '',
    referralSource: 'none' as 'none' | 'code' | 'name',
    referralCode: '',
    referralName: '',
  });


  const updateField = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    // Validation
    if (!form.businessName.trim()) { setFormError('Business name is required.'); return; }
    if (!form.contactName.trim()) { setFormError('Contact name is required.'); return; }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { setFormError('A valid email is required.'); return; }
    if (!form.businessType) { setFormError('Please select a business type.'); return; }

    setSubmitting(true);

    try {
      // Insert into database
      const { error: dbError } = await supabase
        .from('wholesale_applications')
        .insert({
          business_name: form.businessName.trim(),
          contact_name: form.contactName.trim(),
          email: form.email.toLowerCase().trim(),
          phone: form.phone.trim(),
          business_type: form.businessType,
          website: form.website.trim(),
          address_line1: form.addressLine1.trim(),
          address_city: form.addressCity.trim(),
          address_state: form.addressState.trim(),
          address_zip: form.addressZip.trim(),
          tax_id: form.taxId.trim(),
          years_in_business: form.yearsInBusiness,
          current_brands: form.currentBrands.trim(),
          estimated_monthly_volume: form.estimatedMonthlyVolume,
          num_locations: form.numLocations,
          how_heard: form.howHeard,
          notes: form.notes.trim(),
        });

      if (dbError) {
        console.error('DB error:', dbError);
        setFormError('Something went wrong. Please try again.');
        setSubmitting(false);
        return;
      }

      // Send confirmation email to applicant
      await supabase.functions.invoke('send-wholesale-notification', {
        body: {
          type: 'application-received',
          businessName: form.businessName.trim(),
          contactName: form.contactName.trim(),
          email: form.email.toLowerCase().trim(),
          phone: form.phone.trim(),
          businessType: form.businessType,
          website: form.website.trim(),
          addressCity: form.addressCity.trim(),
          addressState: form.addressState.trim(),
          yearsInBusiness: form.yearsInBusiness,
          estimatedMonthlyVolume: form.estimatedMonthlyVolume,
          numLocations: form.numLocations,
          currentBrands: form.currentBrands.trim(),
          notes: form.notes.trim(),
        },
      });


      setSubmitted(true);
    } catch (err) {
      console.error('Submit error:', err);
      setFormError('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = 'w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm px-4 py-3.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 focus:ring-1 focus:ring-[#C9A961]/20 transition-all';
  const labelClass = 'block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2';
  const selectClass = 'w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 focus:ring-1 focus:ring-[#C9A961]/20 transition-all appearance-none cursor-pointer';

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <Header />
      <CartDrawer />


      {/* Hero Section */}

      <section className="relative pt-28 lg:pt-36 pb-24 overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-b from-[#1A1A1A]/80 via-[#0D0D0D] to-[#0D0D0D]" />
          <div className="absolute top-0 left-0 right-0 h-[600px] opacity-[0.03]"
            style={{ backgroundImage: 'repeating-linear-gradient(45deg, #C9A961 0, #C9A961 1px, transparent 0, transparent 50%)', backgroundSize: '40px 40px' }} />
        </div>

        <div className="relative max-w-7xl mx-auto px-6">
          {/* Partner Login Banner */}
          <div className="mb-10 bg-[#1A1A1A]/80 backdrop-blur-sm border border-[#C9A961]/20 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#C9A961]/10 flex items-center justify-center">
                <LogIn size={16} className="text-[#C9A961]" />
              </div>
              <p className="text-[#D4C5A9] font-serif text-sm">
                Already a wholesale partner? Access your B2B portal to place orders and manage your account.
              </p>
            </div>
            <Link
              to="/wholesale/login"
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#C9A961]/10 border border-[#C9A961]/30 text-[#C9A961] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:bg-[#C9A961]/15 hover:border-[#C9A961]/50 transition-all whitespace-nowrap group"
            >
              <LogIn size={14} />
              Partner Login
              <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center">
                  <Handshake className="text-[#C9A961]" size={18} />
                </div>
                <p className="text-[#C9A961] font-serif text-[10px] tracking-[0.5em] uppercase">WHOLESALE PARTNERSHIPS</p>
              </div>
              <h1 className="font-serif text-4xl lg:text-5xl xl:text-6xl text-white tracking-wide mb-6 leading-tight">
                Partner with <span className="text-[#C9A961]">Webb's</span> Cigars
              </h1>
              <p className="font-serif text-lg text-[#8B7355] leading-relaxed mb-8 max-w-lg">
                Bring the bold, unmistakable experience of 72 Ring Gauge hand-rolled cigars to your customers. Join our growing network of premium retail partners, distributors, and lounges.
              </p>
              <div className="flex flex-wrap gap-4">
                <a
                  href="#apply"
                  className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all group"
                >
                  Apply Now <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </a>
                <a
                  href="#learn-more"
                  className="inline-flex items-center gap-2 px-8 py-4 border border-[#C9A961]/30 text-[#C9A961] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded-lg hover:bg-[#C9A961]/5 hover:border-[#C9A961]/50 transition-all"
                >
                  Learn More
                </a>
              </div>
            </div>

            {/* Stats cards */}
            <div className="grid grid-cols-2 gap-4">
              {stats.map((stat, i) => (
                <div key={i} className="bg-[#1A1A1A]/80 backdrop-blur-sm border border-[#3E2723]/50 rounded-xl p-6 text-center hover:border-[#C9A961]/20 transition-all">
                  <p className="font-serif text-4xl lg:text-5xl text-[#C9A961] font-bold mb-1">
                    {stat.value}<span className="text-2xl">{stat.suffix}</span>
                  </p>
                  <p className="text-[#8B7355] font-serif text-xs tracking-[0.2em] uppercase">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>


      {/* Partner Types */}
      <section id="learn-more" className="py-20 bg-[#141414] border-y border-[#3E2723]/30">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-[#C9A961] font-serif text-[10px] tracking-[0.5em] uppercase mb-3">WHO WE WORK WITH</p>
            <h2 className="font-serif text-3xl lg:text-4xl text-white tracking-wide mb-4">
              Partner <span className="text-[#C9A961]">Categories</span>
            </h2>
            <p className="font-serif text-[#8B7355] max-w-2xl mx-auto">
              Whether you're a single-location tobacconist or a national distributor, we have a partnership program tailored to your business.
            </p>
          </div>

          {/* Partner type tabs */}
          <div className="flex flex-wrap justify-center gap-3 mb-12">
            {partnerTypes.map(pt => (
              <button
                key={pt.id}
                onClick={() => setActivePartnerType(pt.id)}
                className={`flex items-center gap-2 px-5 py-3 rounded-lg font-serif text-sm tracking-[0.1em] transition-all ${
                  activePartnerType === pt.id
                    ? 'bg-[#C9A961]/10 border border-[#C9A961]/40 text-[#C9A961]'
                    : 'bg-[#1A1A1A] border border-[#3E2723]/50 text-[#8B7355] hover:text-[#D4C5A9] hover:border-[#3E2723]'
                }`}
              >
                {pt.icon}
                <span className="hidden sm:inline">{pt.title}</span>
              </button>
            ))}
          </div>

          {/* Active partner type detail */}
          {partnerTypes.filter(pt => pt.id === activePartnerType).map(pt => (
            <div key={pt.id} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-2xl p-8 lg:p-12">
              <div className="grid lg:grid-cols-2 gap-8 items-center">
                <div>
                  <div className="text-[#C9A961] mb-4">{pt.icon}</div>
                  <h3 className="font-serif text-2xl lg:text-3xl text-white mb-4">{pt.title}</h3>
                  <p className="font-serif text-[#8B7355] leading-relaxed mb-6">{pt.description}</p>
                  <a
                    href="#apply"
                    className="inline-flex items-center gap-2 text-[#C9A961] font-serif text-sm tracking-[0.15em] uppercase hover:text-[#D4B872] transition-colors group"
                  >
                    Apply as {pt.title.replace(/s$/, '')} <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </a>
                </div>
                <div className="space-y-3">
                  {pt.benefits.map((benefit, i) => (
                    <div key={i} className="flex items-center gap-3 bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-4">
                      <div className="w-8 h-8 rounded-full bg-[#C9A961]/10 flex items-center justify-center flex-shrink-0">
                        <Check size={14} className="text-[#C9A961]" />
                      </div>
                      <p className="text-[#D4C5A9] font-serif text-sm">{benefit}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Why Partner With Webb's */}
      <section className="py-20 bg-[#0D0D0D]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-[#C9A961] font-serif text-[10px] tracking-[0.5em] uppercase mb-3">THE ADVANTAGE</p>
            <h2 className="font-serif text-3xl lg:text-4xl text-white tracking-wide mb-4">
              Why Partner with <span className="text-[#C9A961]">Webb's</span>
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {whyPartner.map((item, i) => (
              <div key={i} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6 hover:border-[#C9A961]/20 transition-all group">
                <div className="w-12 h-12 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center mb-4 group-hover:bg-[#C9A961]/15 transition-colors">
                  <span className="text-[#C9A961]">{item.icon}</span>
                </div>
                <h3 className="font-serif text-lg text-white mb-2">{item.title}</h3>
                <p className="font-serif text-sm text-[#8B7355] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-[#141414] border-y border-[#3E2723]/30">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-[#C9A961] font-serif text-[10px] tracking-[0.5em] uppercase mb-3">PARTNER STORIES</p>
            <h2 className="font-serif text-3xl lg:text-4xl text-white tracking-wide">
              What Our Partners <span className="text-[#C9A961]">Say</span>
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <div key={i} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-8 relative">
                {/* Quote mark */}
                <div className="absolute top-6 right-6 text-[#C9A961]/10 font-serif text-6xl leading-none">"</div>
                <p className="font-serif text-[#D4C5A9] text-sm leading-relaxed mb-6 relative z-10">"{t.quote}"</p>
                <div className="border-t border-[#3E2723]/50 pt-4">
                  <p className="font-serif text-[#C9A961] text-sm font-semibold">{t.name}</p>
                  <p className="font-serif text-[#8B7355] text-xs">{t.title}</p>
                  <div className="flex items-center gap-1 mt-1">
                    <MapPin size={10} className="text-[#5A4A3A]" />
                    <p className="font-serif text-[#5A4A3A] text-xs">{t.location}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Application Form */}
      <section id="apply" className="py-20 bg-[#0D0D0D]">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-12">
            <p className="text-[#C9A961] font-serif text-[10px] tracking-[0.5em] uppercase mb-3">GET STARTED</p>
            <h2 className="font-serif text-3xl lg:text-4xl text-white tracking-wide mb-4">
              Apply for a <span className="text-[#C9A961]">Partnership</span>
            </h2>
            <p className="font-serif text-[#8B7355] max-w-xl mx-auto">
              Fill out the form below and our wholesale team will review your application within 2-3 business days.
            </p>
          </div>

          {submitted ? (
            <div className="bg-[#1A1A1A] border border-[#C9A961]/30 rounded-2xl p-8 lg:p-12 text-center">
              <div className="w-20 h-20 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/30 flex items-center justify-center mx-auto mb-6">
                <Check size={40} className="text-[#C9A961]" />
              </div>
              <h3 className="font-serif text-2xl text-white mb-3">Application Submitted</h3>
              <p className="font-serif text-[#8B7355] max-w-md mx-auto leading-relaxed mb-6">
                Thank you for your interest in partnering with Webb's Cigars! We've sent a confirmation to <span className="text-[#D4C5A9]">{form.email}</span>. Our wholesale team will review your application and reach out within 2-3 business days.
              </p>
              <div className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-xl p-6 max-w-sm mx-auto">
                <p className="text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-3">What's Next?</p>
                <div className="space-y-3 text-left">
                  {[
                    { icon: <Mail size={14} />, text: 'Check your email for confirmation' },
                    { icon: <Clock size={14} />, text: 'Application review (2-3 days)' },
                    { icon: <Phone size={14} />, text: 'Call from your account manager' },
                    { icon: <Package size={14} />, text: 'Place your first order!' },
                  ].map((step, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-full bg-[#C9A961]/10 flex items-center justify-center flex-shrink-0">
                        <span className="text-[#C9A961]">{step.icon}</span>
                      </div>
                      <p className="font-serif text-sm text-[#D4C5A9]">{step.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-2xl p-6 lg:p-10">
              {/* Section: Business Information */}
              <div className="mb-10">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 rounded-full bg-[#C9A961]/10 flex items-center justify-center">
                    <Building2 size={16} className="text-[#C9A961]" />
                  </div>
                  <h3 className="font-serif text-lg text-white tracking-wide">Business Information</h3>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className={labelClass}>Business Name *</label>
                    <input
                      value={form.businessName}
                      onChange={e => updateField('businessName', e.target.value)}
                      placeholder="Your business name"
                      required
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Business Type *</label>
                    <div className="relative">
                      <select
                        value={form.businessType}
                        onChange={e => updateField('businessType', e.target.value)}
                        required
                        className={selectClass}
                      >
                        <option value="retailer">Retail Store / Tobacconist</option>
                        <option value="distributor">Distributor</option>
                        <option value="lounge">Cigar Lounge / Bar</option>
                        <option value="restaurant">Restaurant / Hospitality</option>
                        <option value="online">Online Retailer</option>
                        <option value="other">Other</option>
                      </select>
                      <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5A4A3A] pointer-events-none" />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Website</label>
                    <input
                      value={form.website}
                      onChange={e => updateField('website', e.target.value)}
                      placeholder="https://yourbusiness.com"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Years in Business</label>
                    <div className="relative">
                      <select
                        value={form.yearsInBusiness}
                        onChange={e => updateField('yearsInBusiness', e.target.value)}
                        className={selectClass}
                      >
                        <option value="">Select...</option>
                        {yearsOptions.map(opt => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                      <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5A4A3A] pointer-events-none" />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Number of Locations</label>
                    <div className="relative">
                      <select
                        value={form.numLocations}
                        onChange={e => updateField('numLocations', e.target.value)}
                        className={selectClass}
                      >
                        <option value="">Select...</option>
                        {locationOptions.map(opt => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                      <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5A4A3A] pointer-events-none" />
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelClass}>Tax ID / Business License (Optional)</label>
                    <input
                      value={form.taxId}
                      onChange={e => updateField('taxId', e.target.value)}
                      placeholder="EIN or state license number"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              {/* Section: Contact Information */}
              <div className="mb-10">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 rounded-full bg-[#C9A961]/10 flex items-center justify-center">
                    <Users size={16} className="text-[#C9A961]" />
                  </div>
                  <h3 className="font-serif text-lg text-white tracking-wide">Contact Information</h3>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Contact Name *</label>
                    <input
                      value={form.contactName}
                      onChange={e => updateField('contactName', e.target.value)}
                      placeholder="Full name"
                      required
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Email Address *</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={e => updateField('email', e.target.value)}
                      placeholder="you@business.com"
                      required
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Phone Number</label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={e => updateField('phone', e.target.value)}
                      placeholder="(555) 123-4567"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              {/* Section: Business Address */}
              <div className="mb-10">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 rounded-full bg-[#C9A961]/10 flex items-center justify-center">
                    <MapPin size={16} className="text-[#C9A961]" />
                  </div>
                  <h3 className="font-serif text-lg text-white tracking-wide">Business Address</h3>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className={labelClass}>Street Address</label>
                    <input
                      value={form.addressLine1}
                      onChange={e => updateField('addressLine1', e.target.value)}
                      placeholder="123 Main Street"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>City</label>
                    <input
                      value={form.addressCity}
                      onChange={e => updateField('addressCity', e.target.value)}
                      placeholder="Houston"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>State</label>
                    <input
                      value={form.addressState}
                      onChange={e => updateField('addressState', e.target.value)}
                      placeholder="TX"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>ZIP Code</label>
                    <input
                      value={form.addressZip}
                      onChange={e => updateField('addressZip', e.target.value)}
                      placeholder="77001"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              {/* Section: Partnership Details */}
              <div className="mb-10">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 rounded-full bg-[#C9A961]/10 flex items-center justify-center">
                    <BarChart3 size={16} className="text-[#C9A961]" />
                  </div>
                  <h3 className="font-serif text-lg text-white tracking-wide">Partnership Details</h3>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Estimated Monthly Volume</label>
                    <div className="relative">
                      <select
                        value={form.estimatedMonthlyVolume}
                        onChange={e => updateField('estimatedMonthlyVolume', e.target.value)}
                        className={selectClass}
                      >
                        <option value="">Select...</option>
                        {volumeOptions.map(opt => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                      <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5A4A3A] pointer-events-none" />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>How Did You Hear About Us?</label>
                    <div className="relative">
                      <select
                        value={form.howHeard}
                        onChange={e => updateField('howHeard', e.target.value)}
                        className={selectClass}
                      >
                        <option value="">Select...</option>
                        {howHeardOptions.map(opt => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                      <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5A4A3A] pointer-events-none" />
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelClass}>Current Cigar Brands Carried</label>
                    <input
                      value={form.currentBrands}
                      onChange={e => updateField('currentBrands', e.target.value)}
                      placeholder="e.g., Arturo Fuente, Padron, Oliva, etc."
                      className={inputClass}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelClass}>Additional Notes</label>
                    <textarea
                      value={form.notes}
                      onChange={e => updateField('notes', e.target.value)}
                      placeholder="Tell us about your business, goals, or any questions you have about partnering with Webb's..."
                      rows={4}
                      className={`${inputClass} resize-none`}
                    />
                  </div>
                </div>
              </div>

              {/* Section: Referral Information */}
              <div className="mb-10">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 rounded-full bg-[#C9A961]/10 flex items-center justify-center">
                    <UserPlus size={16} className="text-[#C9A961]" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg text-white tracking-wide">Referral</h3>
                    <p className="text-[#5A4A3A] font-serif text-xs">Were you referred by someone?</p>
                  </div>
                </div>

                {/* Referral source radio buttons */}
                <div className="space-y-3 mb-4">
                  {[
                    { value: 'none', label: 'No, I was not referred', desc: '' },
                    { value: 'code', label: 'Yes, I have a referral code', desc: 'Enter the code shared by a 72 Club member' },
                    { value: 'name', label: 'Yes, I was referred by someone', desc: 'Enter the name of the person who referred you' },
                  ].map(option => (
                    <label
                      key={option.value}
                      className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-all ${
                        form.referralSource === option.value
                          ? 'bg-[#C9A961]/5 border-[#C9A961]/30'
                          : 'bg-[#0D0D0D] border-[#3E2723]/50 hover:border-[#3E2723]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="referralSource"
                        value={option.value}
                        checked={form.referralSource === option.value}
                        onChange={e => {
                          updateField('referralSource', e.target.value);
                          if (e.target.value === 'none') {
                            updateField('referralCode', '');
                            updateField('referralName', '');
                          }
                        }}
                        className="mt-1 accent-[#C9A961]"
                      />
                      <div>
                        <p className={`font-serif text-sm ${form.referralSource === option.value ? 'text-[#C9A961]' : 'text-[#D4C5A9]'}`}>
                          {option.label}
                        </p>
                        {option.desc && (
                          <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">{option.desc}</p>
                        )}
                      </div>
                    </label>
                  ))}
                </div>

                {/* Conditional referral code input */}
                {form.referralSource === 'code' && (
                  <div className="mt-4">
                    <label className={labelClass}>Referral Code</label>
                    <input
                      value={form.referralCode}
                      onChange={e => updateField('referralCode', e.target.value.toUpperCase())}
                      placeholder="e.g., WEBBS-JOHN-A1B2C"
                      className={`${inputClass} font-mono tracking-[0.15em]`}
                    />
                    <p className="text-[#5A4A3A] font-serif text-[10px] mt-1.5 flex items-center gap-1">
                      <Gift size={9} /> The person who referred you will earn 1,000 loyalty points + a free gift when you become a partner
                    </p>
                  </div>
                )}

                {/* Conditional referrer name input */}
                {form.referralSource === 'name' && (
                  <div className="mt-4">
                    <label className={labelClass}>Referrer's Name</label>
                    <input
                      value={form.referralName}
                      onChange={e => updateField('referralName', e.target.value)}
                      placeholder="Full name of the person who referred you"
                      className={inputClass}
                    />
                    <p className="text-[#5A4A3A] font-serif text-[10px] mt-1.5 flex items-center gap-1">
                      <Gift size={9} /> Your referrer will earn 1,000 loyalty points + a free gift when you become a partner
                    </p>
                  </div>
                )}
              </div>

              {/* Error */}
              {formError && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-6">
                  <p className="text-red-400 font-serif text-sm">{formError}</p>
                </div>
              )}



              {/* Submit */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 group"
              >
                {submitting ? (
                  <>
                    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Submitting Application...
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    Submit Application
                    <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>

              <p className="text-center text-[#5A4A3A] font-serif text-xs mt-4">
                By submitting, you agree to be contacted by our wholesale team regarding your application.
              </p>
            </form>
          )}
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 bg-[#141414] border-t border-[#3E2723]/30">
        <div className="max-w-3xl mx-auto px-6">
          <div className="text-center mb-12">
            <p className="text-[#C9A961] font-serif text-[10px] tracking-[0.5em] uppercase mb-3">COMMON QUESTIONS</p>
            <h2 className="font-serif text-3xl lg:text-4xl text-white tracking-wide">
              Wholesale <span className="text-[#C9A961]">FAQ</span>
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className={`bg-[#1A1A1A] border rounded-xl overflow-hidden transition-all ${
                  openFaq === i ? 'border-[#C9A961]/30' : 'border-[#3E2723]/50'
                }`}
              >
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between p-5 text-left"
                >
                  <span className="font-serif text-[#D4C5A9] text-sm pr-4">{faq.q}</span>
                  {openFaq === i ? (
                    <ChevronUp size={18} className="text-[#C9A961] flex-shrink-0" />
                  ) : (
                    <ChevronDown size={18} className="text-[#5A4A3A] flex-shrink-0" />
                  )}
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-5 border-t border-[#3E2723]/30 pt-4">
                    <p className="font-serif text-[#8B7355] text-sm leading-relaxed">{faq.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-20 bg-[#0D0D0D]">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="bg-gradient-to-br from-[#1A1A1A] to-[#141414] border border-[#C9A961]/20 rounded-2xl p-10 lg:p-16">
            <Handshake size={40} className="text-[#C9A961] mx-auto mb-6" />
            <h2 className="font-serif text-2xl lg:text-3xl text-white mb-4">
              Ready to <span className="text-[#C9A961]">Partner</span>?
            </h2>
            <p className="font-serif text-[#8B7355] max-w-lg mx-auto mb-8 leading-relaxed">
              Join the growing family of premium retailers and distributors carrying Webb's Cigars. Have questions? Our wholesale team is here to help.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href="#apply"
                className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all group"
              >
                Apply Now <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </a>
              <a
                href="mailto:wholesale@webbscigars.com"
                className="inline-flex items-center gap-2 text-[#C9A961] font-serif text-sm tracking-[0.15em] hover:text-[#D4B872] transition-colors"
              >
                <Mail size={16} /> wholesale@webbscigars.com
              </a>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
