import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import SEOHead from '@/components/SEOHead';
import { getFAQPageSchema, getBreadcrumbSchema } from '@/lib/seo';

import {
  ChevronRight,
  ChevronDown,
  Search,
  ShoppingCart,
  Truck,
  RotateCcw,
  Thermometer,
  ShieldCheck,
  Gift,
  Crown,
  Handshake,
  HelpCircle,
  X,
  ExternalLink,
} from 'lucide-react';

// ─── FAQ Data ──────────────────────────────────────────────────────────────────

interface FAQItem {
  question: string;
  answer: React.ReactNode;
}

interface FAQCategory {
  id: string;
  label: string;
  icon: React.ReactNode;
  description: string;
  items: FAQItem[];
}

const FAQ_DATA: FAQCategory[] = [
  {
    id: 'ordering',
    label: 'Ordering',
    icon: <ShoppingCart size={18} />,
    description: 'Placing orders, payment methods, and order management.',
    items: [
      {
        question: 'How do I place an order?',
        answer: (
          <>
            Browse our <Link to="/shop" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">shop</Link> to find the cigars you love. Add items to your cart, then proceed to checkout. You'll need to provide your shipping address and payment information. All orders require age verification — you must be 21 or older to purchase.
          </>
        ),
      },
      {
        question: 'What payment methods do you accept?',
        answer: 'We accept all major credit and debit cards including Visa, Mastercard, American Express, and Discover. Payments are processed securely through Stripe. We also accept Webb\'s Cigars gift cards and store credit at checkout.',
      },
      {
        question: 'Can I modify or cancel my order after placing it?',
        answer: 'Orders are processed quickly to ensure fast delivery. If you need to modify or cancel an order, please contact us immediately through our contact page. We can only make changes before the order has been shipped. Once a package is in transit, modifications are no longer possible.',
      },
      {
        question: 'Do you offer bulk or corporate orders?',
        answer: (
          <>
            Yes! We offer special pricing for bulk and corporate orders. For large quantities, custom branding, or event orders, please visit our <Link to="/wholesale" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">Wholesale Partners</Link> page or <Link to="/contact" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">contact us</Link> directly for a custom quote.
          </>
        ),
      },
      {
        question: 'Is my payment information secure?',
        answer: 'Absolutely. We use Stripe, an industry-leading payment processor, to handle all transactions. Your full credit card number is never stored on our servers. All data is encrypted using SSL/TLS technology to ensure your information remains safe.',
      },
      {
        question: 'Can I apply a discount code to my order?',
        answer: 'Yes. During checkout, you\'ll see a field to enter your discount or promo code. Enter the code and click "Apply" to see the discount reflected in your order total. Discount codes cannot be combined with other offers unless otherwise stated.',
      },
      {
        question: 'Will I receive an order confirmation?',
        answer: 'Yes. After your order is successfully placed and payment is confirmed, you\'ll receive an order confirmation email with your order number, items purchased, and estimated delivery timeline. Please check your spam folder if you don\'t see it within a few minutes.',
      },
    ],
  },
  {
    id: 'shipping',
    label: 'Shipping & Delivery',
    icon: <Truck size={18} />,
    description: 'Shipping methods, delivery times, and tracking information.',
    items: [
      {
        question: 'How much does shipping cost?',
        answer: (
          <>
            We offer <strong className="text-[#C9A961]">free shipping on all orders</strong>. No minimum purchase required. Every order ships at no additional cost to you. For full details, see our <Link to="/shipping" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">Shipping Policy</Link>.
          </>
        ),
      },
      {
        question: 'How long does shipping take?',
        answer: 'Orders are processed within 1–3 business days. Shipping times vary depending on your location and the carrier used. Most domestic orders arrive within 5–7 business days after processing. You\'ll receive a tracking number via email once your order ships.',
      },
      {
        question: 'Do you ship internationally?',
        answer: 'Currently, we ship within the United States only. International shipping is not available at this time due to varying tobacco import regulations. We are exploring international options and will update our customers when this changes.',
      },
      {
        question: 'Will I need to sign for my package?',
        answer: 'Yes. Due to federal and state regulations regarding tobacco products, an adult signature (21+) may be required upon delivery. Please ensure someone of legal age is available to sign for the package. Failure to receive the shipment does not qualify for a refund.',
      },
      {
        question: 'Can I track my order?',
        answer: (
          <>
            Yes. Once your order ships, you'll receive a tracking number via email. You can also track your order by logging into your <Link to="/account/orders" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">account</Link> and viewing your order history. Tracking information is typically available within 24 hours of shipment.
          </>
        ),
      },
      {
        question: 'What if my package is lost or stolen?',
        answer: (
          <>
            If your tracking shows the package was delivered but you did not receive it, please contact the carrier first to file a claim. Then reach out to us through our <Link to="/contact" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">contact page</Link> within 48 hours. We will work with you and the carrier to resolve the issue.
          </>
        ),
      },
      {
        question: 'Are there any shipping restrictions?',
        answer: 'Yes. Customers are responsible for ensuring tobacco products can legally be shipped to their state. Some jurisdictions may restrict or prohibit tobacco shipments. Orders to restricted areas will be canceled and refunded. Please check your local laws before ordering.',
      },
    ],
  },
  {
    id: 'returns',
    label: 'Returns & Exchanges',
    icon: <RotateCcw size={18} />,
    description: 'Return policy, damaged orders, and exchanges.',
    items: [
      {
        question: 'What is your return policy?',
        answer: (
          <>
            Due to the nature of tobacco products, <strong className="text-[#C9A961]">all cigar sales are final</strong>. We do not offer refunds or accept returns on cigars or tobacco products. For full details, please review our <Link to="/returns" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">Return & Refund Policy</Link>.
          </>
        ),
      },
      {
        question: 'What if my order arrives damaged?',
        answer: (
          <>
            If your order arrives damaged, please <Link to="/contact" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">contact us</Link> within 48 hours of delivery with photos of the packaging and product. We may offer replacement products or store credit at our discretion. Claims submitted after 48 hours may not be honored.
          </>
        ),
      },
      {
        question: 'Can I exchange a product?',
        answer: 'Cigars and tobacco products cannot be exchanged. However, unused accessories and merchandise may be eligible for exchange within 14 days if returned in their original, unopened condition. Customers are responsible for return shipping costs unless the item was defective.',
      },
      {
        question: 'Do you offer refunds?',
        answer: 'Webb\'s Cigars does not offer refunds on cigar purchases. This is a standard industry practice due to the perishable and regulated nature of tobacco products. If you received a defective or incorrect item, please contact us and we will make it right.',
      },
      {
        question: 'What about accessories and merchandise?',
        answer: 'Unused accessories and merchandise (cutters, lighters, humidors, apparel, etc.) may be eligible for exchange within 14 days of delivery if returned in their original condition with all packaging. Customers are responsible for return shipping costs unless the item was defective or incorrect.',
      },
      {
        question: 'How do I file a claim for a damaged order?',
        answer: (
          <>
            To file a damage claim: (1) Take clear photos of the damaged packaging and product. (2) Visit our <Link to="/contact" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">contact page</Link> and submit a claim within 48 hours of delivery. (3) Include your order number, photos, and a description of the damage. Our team will review your claim and respond within 1–2 business days.
          </>
        ),
      },
    ],
  },
  {
    id: 'cigar-care',
    label: 'Cigar Care & Storage',
    icon: <Thermometer size={18} />,
    description: 'Proper storage, humidity, and cigar maintenance tips.',
    items: [
      {
        question: 'How should I store my cigars?',
        answer: 'Cigars should be stored in a humidor at 65–72% relative humidity and 65–70°F (18–21°C). This maintains the oils, flavors, and structural integrity of the tobacco. Without proper storage, cigars can dry out, crack, or develop mold.',
      },
      {
        question: 'What is the ideal humidity for cigar storage?',
        answer: 'The ideal humidity range is 65–72% relative humidity (RH). Many aficionados prefer the "70/70 rule" — 70% RH at 70°F. However, slightly lower humidity (65–68%) can enhance the smoking experience for some cigars by reducing burn issues.',
      },
      {
        question: 'How long can cigars be stored?',
        answer: 'When properly stored in a well-maintained humidor, premium cigars can be stored for years — even decades. In fact, many cigars improve with age as the tobacco flavors meld and mature. The key is consistent humidity and temperature control.',
      },
      {
        question: 'What if my cigars arrived dry?',
        answer: 'If your cigars seem dry upon arrival, don\'t worry. Place them in your humidor and allow them to rehydrate gradually over 1–2 weeks. Avoid rapid rehydration as it can cause the wrapper to crack. If they appear severely damaged, contact us within 48 hours.',
      },
      {
        question: 'Can I store different cigar brands together?',
        answer: 'Yes, you can store different brands together in the same humidor. However, strongly flavored or infused cigars should be stored separately, as their aromas can transfer to other cigars over time. Use dividers or separate humidors for infused varieties.',
      },
      {
        question: 'How do I season a new humidor?',
        answer: 'To season a new humidor: (1) Wipe the interior cedar with a damp (not wet) cloth or sponge using distilled water. (2) Place a small dish of distilled water inside and close the lid. (3) Wait 24–48 hours and repeat if necessary. (4) Once the humidity stabilizes at 65–72%, your humidor is ready for cigars.',
      },
      {
        question: 'What is the 72 Ring Gauge?',
        answer: (
          <>
            The 72 Ring Gauge is Webb\'s Cigars signature size — a bold, oversized cigar that delivers an extended, luxurious smoking experience. It\'s our hallmark and what sets us apart. Learn more about our craft on the <Link to="/craft" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">Our Craft</Link> page.
          </>
        ),
      },
      {
        question: 'How do I properly cut and light a cigar?',
        answer: 'Use a sharp guillotine cutter or punch to make a clean cut just above the cap line. To light, use a butane torch or cedar spill — avoid regular lighters or matches with sulfur tips. Hold the flame just below the foot of the cigar and rotate it slowly until the entire foot is evenly lit. Take slow, gentle puffs to establish an even burn.',
      },
    ],
  },
  {
    id: 'age-verification',
    label: 'Age Verification',
    icon: <ShieldCheck size={18} />,
    description: 'Age requirements, verification process, and compliance.',
    items: [
      {
        question: 'What is the minimum age to purchase?',
        answer: (
          <>
            You must be <strong className="text-[#C9A961]">21 years of age or older</strong> to purchase tobacco products from Webb\'s Cigars. This is in compliance with federal law (the Tobacco 21 Act) and applicable state laws. For more details, see our <Link to="/age-verification" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">Age Verification Policy</Link>.
          </>
        ),
      },
      {
        question: 'How do you verify my age?',
        answer: 'We use age verification systems during the checkout process. You may be asked to confirm your date of birth, and we may use third-party verification services to confirm your identity. Additional documentation may be requested if verification cannot be completed automatically.',
      },
      {
        question: 'What happens if my age cannot be verified?',
        answer: 'If we are unable to verify your age through our standard process, we may request additional documentation such as a government-issued photo ID. Orders that cannot be verified will be canceled and any payment will be refunded.',
      },
      {
        question: 'Is age verification required at delivery?',
        answer: 'Yes. An adult signature (21+) may be required upon delivery of tobacco products. The delivery carrier may ask for a valid photo ID to confirm the recipient\'s age. Please ensure someone of legal age is available to accept the delivery.',
      },
      {
        question: 'Do you comply with state tobacco laws?',
        answer: (
          <>
            Yes. Webb\'s Cigars complies with all federal and state laws regarding tobacco sales and shipments. Some states have additional restrictions on tobacco shipments. It is the customer\'s responsibility to ensure they can legally receive tobacco products in their jurisdiction. See our <Link to="/terms" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">Terms of Use</Link> for more information.
          </>
        ),
      },
      {
        question: 'What is the Surgeon General\'s warning?',
        answer: (
          <div>
            <p className="mb-3">Under U.S. federal law, the following warning applies to all cigar products sold on this website:</p>
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
              <p className="text-red-300 font-bold text-xs tracking-wider uppercase mb-1">WARNING</p>
              <p className="text-red-200/90 text-sm">Cigar smoking can cause cancers of the mouth and throat, even if you do not inhale.</p>
            </div>
          </div>
        ),
      },
    ],
  },
  {
    id: 'gift-cards',
    label: 'Gift Cards',
    icon: <Gift size={18} />,
    description: 'Purchasing, redeeming, and managing gift cards.',
    items: [
      {
        question: 'How do I purchase a gift card?',
        answer: (
          <>
            Visit our <Link to="/gift-cards" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">Gift Cards</Link> page to purchase a digital gift card. Choose your desired amount, add a personal message, and provide the recipient\'s email address. The gift card will be delivered electronically.
          </>
        ),
      },
      {
        question: 'How do I redeem a gift card?',
        answer: 'During checkout, enter your gift card code in the discount/gift card field. The balance will be applied to your order total. If your order exceeds the gift card balance, you can pay the remaining amount with a credit card.',
      },
      {
        question: 'Do gift cards expire?',
        answer: 'No. Webb\'s Cigars gift cards do not expire and have no dormancy or service fees. Your gift card balance remains available until fully redeemed.',
      },
      {
        question: 'Can I check my gift card balance?',
        answer: (
          <>
            Yes. You can check your gift card balance on the <Link to="/gift-cards" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">Gift Cards</Link> page or in your <Link to="/account/gift-cards" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">account dashboard</Link>. Enter your gift card code to see the remaining balance.
          </>
        ),
      },
      {
        question: 'Can I use multiple gift cards on one order?',
        answer: 'Yes. You can apply multiple gift cards to a single order. Enter each gift card code one at a time during checkout. The balances will be combined and applied to your order total.',
      },
      {
        question: 'Can gift cards be refunded or returned?',
        answer: 'Gift cards are non-refundable and cannot be returned or exchanged for cash. They can only be redeemed for merchandise on the Webb\'s Cigars website.',
      },
    ],
  },
  {
    id: 'rewards',
    label: 'Rewards Program',
    icon: <Crown size={18} />,
    description: 'Earning points, redeeming rewards, and membership tiers.',
    items: [
      {
        question: 'How does the rewards program work?',
        answer: (
          <>
            The Webb\'s Cigars Rewards Program lets you earn points on every purchase and through various activities. Points can be redeemed for discounts on future orders. Visit our <Link to="/rewards" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">Rewards</Link> page to learn more and start earning.
          </>
        ),
      },
      {
        question: 'How do I earn points?',
        answer: 'You earn points in several ways: making purchases (1 point per dollar spent), signing up for our newsletter (50 bonus points), writing product reviews (25 points per review), referring friends, and through special promotional events. Points are automatically credited to your account.',
      },
      {
        question: 'How do I redeem my points?',
        answer: 'Points can be redeemed for discount codes during checkout. Visit your rewards dashboard to see available redemption options. Discount codes are generated instantly and can be applied to your next order.',
      },
      {
        question: 'Do points expire?',
        answer: 'Points remain active as long as your account has activity within a 12-month period. If there is no earning or redemption activity for 12 consecutive months, points may expire. We\'ll send you a reminder email before any points are set to expire.',
      },
      {
        question: 'Are there membership tiers?',
        answer: (
          <>
            Yes! Our rewards program features tiered membership levels that unlock additional benefits as you earn more points. Higher tiers offer perks like early access to new releases, exclusive discounts, and invitations to special events. Check out the <Link to="/cigar-club" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">72 Club</Link> for our premium membership experience.
          </>
        ),
      },
      {
        question: 'Can I earn points on gift card purchases?',
        answer: 'Points are earned on the purchase of gift cards. However, when a gift card is redeemed, the recipient does not earn additional points on the gift card portion of their order — only on any amount paid with a credit card.',
      },
      {
        question: 'How do I check my points balance?',
        answer: (
          <>
            Your points balance is displayed in the header of our website when you\'re logged in. You can also view your full rewards history and balance in your <Link to="/account/loyalty" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">account loyalty dashboard</Link>.
          </>
        ),
      },
    ],
  },
  {
    id: 'wholesale',
    label: 'Wholesale',
    icon: <Handshake size={18} />,
    description: 'Wholesale accounts, pricing, and partnership inquiries.',
    items: [
      {
        question: 'Do you offer wholesale pricing?',
        answer: (
          <>
            Yes! We offer competitive wholesale pricing for retailers, lounges, and distributors. Visit our <Link to="/wholesale" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">Wholesale Partners</Link> page to learn about our program and apply for an account.
          </>
        ),
      },
      {
        question: 'How do I apply for a wholesale account?',
        answer: (
          <>
            To apply for a wholesale account, visit our <Link to="/wholesale" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">Wholesale</Link> page and complete the application form. You\'ll need to provide your business name, tax ID, tobacco license information, and other relevant details. Our team reviews applications within 2–3 business days.
          </>
        ),
      },
      {
        question: 'What are the minimum order requirements?',
        answer: 'Minimum order quantities and amounts vary by product and account tier. Details are provided upon account approval. Generally, wholesale orders require a minimum purchase to qualify for wholesale pricing. Your account manager can provide specific minimums.',
      },
      {
        question: 'Do you offer credit terms for wholesale accounts?',
        answer: (
          <>
            Approved wholesale accounts may be eligible for Net 30 credit terms after establishing a positive payment history. New accounts typically start with prepayment or credit card terms. Visit the <Link to="/wholesale/portal/credit" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">wholesale credit page</Link> for more information.
          </>
        ),
      },
      {
        question: 'Can I get custom-branded cigars for my business?',
        answer: (
          <>
            Yes! We offer custom branding and private label options for qualified wholesale partners. This includes custom bands, packaging, and exclusive blends. <Link to="/contact" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">Contact us</Link> to discuss your custom branding needs.
          </>
        ),
      },
      {
        question: 'How do I access the wholesale portal?',
        answer: (
          <>
            Once your wholesale application is approved, you\'ll receive login credentials for our <Link to="/wholesale/login" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">Wholesale Portal</Link>. The portal provides access to wholesale pricing, product catalogs, order management, and account settings.
          </>
        ),
      },
    ],
  },
];

// ─── Accordion Item Component ──────────────────────────────────────────────────

function AccordionItem({
  question,
  answer,
  isOpen,
  onToggle,
  highlight,
}: {
  question: string;
  answer: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  highlight?: string;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (contentRef.current) {
      setHeight(isOpen ? contentRef.current.scrollHeight : 0);
    }
  }, [isOpen]);

  const highlightText = (text: string, query: string) => {
    if (!query || query.length < 2) return text;
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? (
        <mark key={i} className="bg-[#C9A961]/30 text-[#C9A961] rounded px-0.5">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <div className="border border-[#3E2723]/40 rounded-lg overflow-hidden transition-all duration-300 hover:border-[#C9A961]/30">
      <button
        onClick={onToggle}
        className={`w-full flex items-start gap-4 px-5 py-4 text-left transition-all duration-300 group ${
          isOpen ? 'bg-[#C9A961]/5' : 'bg-[#141414] hover:bg-[#1A1A1A]'
        }`}
        aria-expanded={isOpen}
      >
        <div className={`mt-0.5 flex-shrink-0 w-6 h-6 rounded-full border flex items-center justify-center transition-all duration-300 ${
          isOpen
            ? 'border-[#C9A961] bg-[#C9A961]/10'
            : 'border-[#3E2723] group-hover:border-[#5A4A3A]'
        }`}>
          <ChevronDown
            size={14}
            className={`transition-transform duration-300 ${
              isOpen ? 'rotate-180 text-[#C9A961]' : 'text-[#5A4A3A] group-hover:text-[#8B7355]'
            }`}
          />
        </div>
        <span className={`font-serif text-sm leading-relaxed transition-colors duration-300 ${
          isOpen ? 'text-[#C9A961]' : 'text-[#D4C5A9] group-hover:text-white'
        }`}>
          {highlight ? highlightText(question, highlight) : question}
        </span>
      </button>
      <div
        style={{ maxHeight: height }}
        className="overflow-hidden transition-all duration-300 ease-in-out"
      >
        <div ref={contentRef} className="px-5 pb-5 pt-1 pl-[3.25rem]">
          <div className="font-serif text-sm text-[#8B7355] leading-relaxed">
            {typeof answer === 'string' && highlight
              ? highlightText(answer, highlight)
              : answer}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main FAQ Page ─────────────────────────────────────────────────────────────

export default function FAQPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('ordering');
  const [openItems, setOpenItems] = useState<Set<string>>(new Set());
  const categoryRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const searchInputRef = useRef<HTMLInputElement>(null);

  const toggleItem = (key: string) => {
    setOpenItems(prev => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const expandAll = () => {
    const allKeys = new Set<string>();
    filteredCategories.forEach(cat => {
      cat.items.forEach((_, idx) => {
        allKeys.add(`${cat.id}-${idx}`);
      });
    });
    setOpenItems(allKeys);
  };

  const collapseAll = () => {
    setOpenItems(new Set());
  };

  // Filter FAQ items by search query
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) return FAQ_DATA;

    const query = searchQuery.toLowerCase();
    return FAQ_DATA.map(cat => ({
      ...cat,
      items: cat.items.filter(
        item =>
          item.question.toLowerCase().includes(query) ||
          (typeof item.answer === 'string' && item.answer.toLowerCase().includes(query))
      ),
    })).filter(cat => cat.items.length > 0);
  }, [searchQuery]);

  const totalResults = filteredCategories.reduce((sum, cat) => sum + cat.items.length, 0);
  const isSearching = searchQuery.trim().length >= 2;

  // Scroll to category
  const scrollToCategory = (id: string) => {
    setActiveCategory(id);
    const el = categoryRefs.current[id];
    if (el) {
      const offset = 140;
      const top = el.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  // Track active category on scroll
  useEffect(() => {
    if (isSearching) return;

    const handleScroll = () => {
      const offset = 200;
      for (const cat of FAQ_DATA) {
        const el = categoryRefs.current[cat.id];
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= offset && rect.bottom > offset) {
            setActiveCategory(cat.id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isSearching]);

  // Build FAQ schema for Google rich snippets (plain text answers only)
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const faqJsonLd = useMemo(() => {
    const plainTextFaqs: Array<{ question: string; answer: string }> = [];
    FAQ_DATA.forEach(cat => {
      cat.items.forEach(item => {
        // Only include items with string answers for JSON-LD (React nodes can't be serialized)
        const answerText = typeof item.answer === 'string'
          ? item.answer
          : `Please visit our FAQ page at webbscigars.com/faq for the full answer to: ${item.question}`;
        plainTextFaqs.push({ question: item.question, answer: answerText });
      });
    });
    return [
      getFAQPageSchema(plainTextFaqs),
      getBreadcrumbSchema([
        { name: 'Home', url: '/' },
        { name: 'FAQ', url: '/faq' },
      ], baseUrl),
    ];
  }, [baseUrl]);

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <SEOHead
        title="Frequently Asked Questions"
        description="Find answers to common questions about Webb's Cigars — ordering, shipping, returns, cigar care & storage, age verification, gift cards, rewards, and wholesale partnerships."
        canonicalPath="/faq"
        jsonLd={faqJsonLd}
      />
      <Header />
      <CartDrawer />

      {/* Hero Section */}
      <section className="pt-28 lg:pt-36 pb-12 relative overflow-hidden">
        {/* Background decorative elements */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 left-1/4 w-96 h-96 bg-[#C9A961]/3 rounded-full blur-[120px]" />
          <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-[#C9A961]/2 rounded-full blur-[100px]" />
        </div>

        <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
          {/* Breadcrumb */}
          <nav className="flex items-center justify-center gap-2 text-xs font-serif mb-8">
            <Link to="/" className="text-[#5A4A3A] hover:text-[#C9A961] transition-colors">Home</Link>
            <ChevronRight size={12} className="text-[#3E2723]" />
            <span className="text-[#8B7355]">FAQ</span>
          </nav>

          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center">
              <HelpCircle className="text-[#C9A961]" size={20} />
            </div>
          </div>
          <p className="text-[#C9A961] font-serif text-[10px] tracking-[0.5em] uppercase mb-3">
            HELP CENTER
          </p>
          <h1 className="font-serif text-3xl lg:text-5xl text-white tracking-wide mb-4">
            Frequently Asked <span className="text-[#C9A961]">Questions</span>
          </h1>
          <p className="font-serif text-sm lg:text-base text-[#8B7355] leading-relaxed max-w-2xl mx-auto mb-10">
            Find answers to common questions about ordering, shipping, cigar care, and more. Can't find what you're looking for? <Link to="/contact" className="text-[#C9A961] underline underline-offset-4 hover:text-[#D4B872]">Contact our team</Link>.
          </p>

          {/* Search Bar */}
          <div className="relative max-w-xl mx-auto">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions... (e.g., shipping, humidor, returns)"
              className="w-full bg-[#141414] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] pl-12 pr-12 py-4 rounded-xl font-serif text-sm focus:outline-none focus:border-[#C9A961]/60 focus:ring-1 focus:ring-[#C9A961]/20 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => { setSearchQuery(''); searchInputRef.current?.focus(); }}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5A4A3A] hover:text-[#C9A961] transition-colors"
              >
                <X size={18} />
              </button>
            )}
          </div>

          {/* Search results count */}
          {isSearching && (
            <p className="mt-4 font-serif text-xs text-[#8B7355]">
              {totalResults === 0 ? (
                <>No results found for "<span className="text-[#C9A961]">{searchQuery}</span>". Try a different search term.</>
              ) : (
                <>Found <span className="text-[#C9A961] font-bold">{totalResults}</span> result{totalResults !== 1 ? 's' : ''} across <span className="text-[#C9A961] font-bold">{filteredCategories.length}</span> categor{filteredCategories.length !== 1 ? 'ies' : 'y'}</>
              )}
            </p>
          )}
        </div>
      </section>

      {/* Category Quick Links (horizontal scroll on mobile) */}
      <section className="sticky top-[64px] lg:top-[88px] z-30 bg-[#0D0D0D]/95 backdrop-blur-md border-y border-[#3E2723]/30">
        <div className="max-w-7xl mx-auto px-4 lg:px-6">
          <div className="flex items-center gap-1 overflow-x-auto py-3 scrollbar-hide">
            {FAQ_DATA.map(cat => {
              const hasResults = filteredCategories.some(fc => fc.id === cat.id);
              return (
                <button
                  key={cat.id}
                  onClick={() => scrollToCategory(cat.id)}
                  disabled={isSearching && !hasResults}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-serif text-xs tracking-wider whitespace-nowrap transition-all flex-shrink-0 ${
                    activeCategory === cat.id && !isSearching
                      ? 'bg-[#C9A961]/15 text-[#C9A961] border border-[#C9A961]/30'
                      : isSearching && !hasResults
                      ? 'text-[#3E2723] cursor-not-allowed'
                      : 'text-[#8B7355] hover:text-[#D4C5A9] hover:bg-[#1A1A1A] border border-transparent'
                  }`}
                >
                  {cat.icon}
                  <span className="hidden sm:inline">{cat.label}</span>
                  <span className="sm:hidden">{cat.label.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-4 gap-10 lg:gap-14">
            {/* Sidebar (desktop only) */}
            <aside className="hidden lg:block lg:col-span-1">
              <div className="sticky top-36">
                <p className="text-[#C9A961] font-serif text-[10px] tracking-[0.4em] uppercase mb-4">
                  CATEGORIES
                </p>
                <nav className="space-y-1 mb-8">
                  {FAQ_DATA.map(cat => {
                    const filteredCat = filteredCategories.find(fc => fc.id === cat.id);
                    const count = filteredCat?.items.length || 0;
                    const hasResults = count > 0;

                    return (
                      <button
                        key={cat.id}
                        onClick={() => scrollToCategory(cat.id)}
                        disabled={isSearching && !hasResults}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg font-serif text-sm transition-all text-left ${
                          activeCategory === cat.id && !isSearching
                            ? 'bg-[#C9A961]/10 text-[#C9A961] border-l-2 border-[#C9A961]'
                            : isSearching && !hasResults
                            ? 'text-[#3E2723] cursor-not-allowed'
                            : 'text-[#8B7355] hover:text-[#D4C5A9] hover:bg-[#1A1A1A]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          {cat.icon}
                          {cat.label}
                        </span>
                        {isSearching && hasResults && (
                          <span className="text-[10px] bg-[#C9A961]/15 text-[#C9A961] px-2 py-0.5 rounded-full">
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>

                {/* Expand / Collapse All */}
                <div className="flex gap-2 mb-8">
                  <button
                    onClick={expandAll}
                    className="flex-1 px-3 py-2 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-[10px] tracking-wider uppercase transition-all"
                  >
                    Expand All
                  </button>
                  <button
                    onClick={collapseAll}
                    className="flex-1 px-3 py-2 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-[10px] tracking-wider uppercase transition-all"
                  >
                    Collapse All
                  </button>
                </div>

                {/* Quick Links */}
                <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4">
                  <p className="text-[#C9A961] font-serif text-[10px] tracking-wider uppercase mb-3">
                    QUICK LINKS
                  </p>
                  <nav className="space-y-2">
                    {[
                      { label: 'Shipping Policy', href: '/shipping' },
                      { label: 'Return Policy', href: '/returns' },
                      { label: 'Privacy Policy', href: '/privacy' },
                      { label: 'Terms of Use', href: '/terms' },
                      { label: 'Age Verification', href: '/age-verification' },
                    ].map(link => (
                      <Link
                        key={link.href}
                        to={link.href}
                        className="flex items-center gap-2 text-[#8B7355] hover:text-[#C9A961] font-serif text-xs transition-colors"
                      >
                        <ExternalLink size={10} />
                        {link.label}
                      </Link>
                    ))}
                  </nav>
                </div>

                {/* Contact CTA */}
                <div className="mt-6 bg-gradient-to-br from-[#C9A961]/10 to-[#C9A961]/5 border border-[#C9A961]/20 rounded-lg p-5">
                  <p className="text-white font-serif text-sm mb-2">Still have questions?</p>
                  <p className="text-[#8B7355] font-serif text-xs leading-relaxed mb-4">
                    Our team is here to help. Reach out and we'll get back to you promptly.
                  </p>
                  <Link
                    to="/contact"
                    className="inline-flex items-center gap-2 bg-[#C9A961] text-[#1A1A1A] px-4 py-2 rounded-lg font-serif text-xs font-bold tracking-wider uppercase hover:bg-[#D4B872] transition-colors"
                  >
                    Contact Us
                    <ChevronRight size={12} />
                  </Link>
                </div>
              </div>
            </aside>

            {/* FAQ Content */}
            <main className="lg:col-span-3">
              {/* No results state */}
              {isSearching && filteredCategories.length === 0 && (
                <div className="text-center py-20">
                  <div className="w-16 h-16 rounded-full bg-[#1A1A1A] border border-[#3E2723] flex items-center justify-center mx-auto mb-6">
                    <Search size={24} className="text-[#5A4A3A]" />
                  </div>
                  <h3 className="font-serif text-xl text-white mb-3">No results found</h3>
                  <p className="font-serif text-sm text-[#8B7355] mb-6 max-w-md mx-auto">
                    We couldn't find any questions matching "<span className="text-[#C9A961]">{searchQuery}</span>". Try different keywords or browse the categories.
                  </p>
                  <button
                    onClick={() => { setSearchQuery(''); searchInputRef.current?.focus(); }}
                    className="inline-flex items-center gap-2 bg-[#1A1A1A] border border-[#3E2723] text-[#C9A961] px-5 py-2.5 rounded-lg font-serif text-xs tracking-wider uppercase hover:border-[#C9A961]/30 transition-all"
                  >
                    Clear Search
                  </button>
                </div>
              )}

              {/* Categories */}
              {filteredCategories.map(cat => (
                <div
                  key={cat.id}
                  ref={(el) => { categoryRefs.current[cat.id] = el; }}
                  className="mb-12 last:mb-0"
                >
                  {/* Category Header */}
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-9 h-9 rounded-lg bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center text-[#C9A961]">
                      {cat.icon}
                    </div>
                    <div>
                      <h2 className="font-serif text-xl lg:text-2xl text-white tracking-wide">
                        {cat.label}
                      </h2>
                    </div>
                  </div>
                  <p className="font-serif text-xs text-[#5A4A3A] mb-5 ml-12">
                    {cat.description}
                  </p>

                  {/* Accordion Items */}
                  <div className="space-y-2">
                    {cat.items.map((item, idx) => {
                      const key = `${cat.id}-${idx}`;
                      return (
                        <AccordionItem
                          key={key}
                          question={item.question}
                          answer={item.answer}
                          isOpen={openItems.has(key)}
                          onToggle={() => toggleItem(key)}
                          highlight={isSearching ? searchQuery : undefined}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Bottom CTA (mobile-visible) */}
              <div className="lg:hidden mt-12 bg-gradient-to-br from-[#C9A961]/10 to-[#C9A961]/5 border border-[#C9A961]/20 rounded-xl p-6 text-center">
                <p className="text-white font-serif text-lg mb-2">Still have questions?</p>
                <p className="text-[#8B7355] font-serif text-sm leading-relaxed mb-5">
                  Our team is here to help with anything you need.
                </p>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 bg-[#C9A961] text-[#1A1A1A] px-6 py-3 rounded-lg font-serif text-xs font-bold tracking-wider uppercase hover:bg-[#D4B872] transition-colors"
                >
                  Contact Us
                  <ChevronRight size={14} />
                </Link>
              </div>

              {/* Related Policy Links */}
              <div className="mt-16 border-t border-[#3E2723]/30 pt-10">
                <p className="text-[#C9A961] font-serif text-[10px] tracking-[0.4em] uppercase mb-6">
                  RELATED POLICIES
                </p>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    { label: 'Shipping Policy', href: '/shipping', desc: 'Processing times, carriers, and delivery details.' },
                    { label: 'Return Policy', href: '/returns', desc: 'All sales final policy and damage claims.' },
                    { label: 'Privacy Policy', href: '/privacy', desc: 'How we collect and protect your data.' },
                    { label: 'Terms of Use', href: '/terms', desc: 'Website usage terms and conditions.' },
                    { label: 'Age Verification', href: '/age-verification', desc: '21+ requirement and verification process.' },
                    { label: 'Accessibility', href: '/accessibility', desc: 'Our commitment to web accessibility.' },
                  ].map(policy => (
                    <Link
                      key={policy.href}
                      to={policy.href}
                      className="group bg-[#141414] border border-[#3E2723]/40 rounded-lg p-4 hover:border-[#C9A961]/30 hover:bg-[#1A1A1A] transition-all"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-serif text-sm text-[#D4C5A9] group-hover:text-[#C9A961] transition-colors">
                          {policy.label}
                        </span>
                        <ChevronRight size={14} className="text-[#3E2723] group-hover:text-[#C9A961] transition-colors" />
                      </div>
                      <p className="font-serif text-[11px] text-[#5A4A3A] leading-relaxed">
                        {policy.desc}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            </main>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
