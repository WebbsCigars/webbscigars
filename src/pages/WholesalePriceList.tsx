import React, { useState, useEffect, useRef, useMemo } from 'react';
import WholesalePortalLayout from '@/components/WholesalePortalLayout';
import { useWholesaleAuth } from '@/contexts/WholesaleAuthContext';
import { supabase } from '@/lib/supabase';
import {
  Printer, Download, Search, Filter, Package, ArrowUpDown,
  ChevronDown, ChevronRight, Eye, EyeOff, DollarSign, TrendingDown,
  FileText, Calendar, Building2, Tag, Layers, Info
} from 'lucide-react';

interface Product {
  id: string;
  name: string;
  handle: string;
  description: string;
  price: number;
  sku: string;
  inventory_qty: number;
  images: string[];
  status: string;
  has_variants: boolean;
  product_type: string;
  tags: string[];
  metadata: any;
  variants: any[];
}

const tierInfo: Record<string, { label: string; color: string; bgColor: string; borderColor: string; description: string }> = {
  standard: {
    label: 'Standard',
    color: 'text-[#D4C5A9]',
    bgColor: 'bg-[#3E2723]',
    borderColor: 'border-[#3E2723]',
    description: 'Standard wholesale pricing tier',
  },
  premium: {
    label: 'Premium',
    color: 'text-[#C9A961]',
    bgColor: 'bg-[#C9A961]/20',
    borderColor: 'border-[#C9A961]/30',
    description: 'Premium partner pricing with enhanced discounts',
  },
  elite: {
    label: 'Elite',
    color: 'text-[#1A1A1A]',
    bgColor: 'bg-gradient-to-r from-[#C9A961] to-[#A8893D]',
    borderColor: 'border-[#C9A961]',
    description: 'Elite partner pricing with maximum discounts',
  },
};

const MOQ_BY_TYPE: Record<string, number> = {
  'Single Cigar': 25,
  'Cigar Box': 5,
  'Sampler Pack': 10,
  'Accessories': 12,
  'Humidor': 3,
  'Lighter': 12,
  'Cutter': 12,
};

const DEFAULT_MOQ = 10;

export default function WholesalePriceList() {
  const { account } = useWholesaleAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('category');
  const [selectedType, setSelectedType] = useState('all');
  const [showImages, setShowImages] = useState(true);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [showVariants, setShowVariants] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const discount = account?.discount_percent || 30;
  const tier = account?.pricing_tier || 'standard';
  const tierData = tierInfo[tier] || tierInfo.standard;

  useEffect(() => {
    const fetchProducts = async () => {
      const { data } = await supabase
        .from('ecom_products')
        .select('*, variants:ecom_product_variants(*)')
        .eq('status', 'active')
        .order('name');

      if (data) {
        setProducts(data);
        // Expand all categories by default
        const types = new Set(data.map(p => p.product_type || 'Uncategorized'));
        setExpandedCategories(types);
      }
      setLoading(false);
    };
    fetchProducts();
  }, []);

  const productTypes = useMemo(() => {
    return ['all', ...new Set(products.map(p => p.product_type || 'Uncategorized').filter(Boolean))];
  }, [products]);

  const filtered = useMemo(() => {
    return products
      .filter(p => {
        const type = p.product_type || 'Uncategorized';
        if (selectedType !== 'all' && type !== selectedType) return false;
        if (search) {
          const q = search.toLowerCase();
          return (
            p.name.toLowerCase().includes(q) ||
            p.sku?.toLowerCase().includes(q) ||
            p.description?.toLowerCase().includes(q) ||
            p.product_type?.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'category') {
          const catA = a.product_type || 'Uncategorized';
          const catB = b.product_type || 'Uncategorized';
          if (catA !== catB) return catA.localeCompare(catB);
          return a.name.localeCompare(b.name);
        }
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'price-asc') return getEffectivePrice(a) - getEffectivePrice(b);
        if (sortBy === 'price-desc') return getEffectivePrice(b) - getEffectivePrice(a);
        if (sortBy === 'savings') {
          const savA = getEffectivePrice(a) * (discount / 100);
          const savB = getEffectivePrice(b) * (discount / 100);
          return savB - savA;
        }
        return 0;
      });
  }, [products, selectedType, search, sortBy, discount]);

  // Group by category
  const groupedProducts = useMemo(() => {
    if (sortBy !== 'category') return null;
    const groups: Record<string, Product[]> = {};
    filtered.forEach(p => {
      const cat = p.product_type || 'Uncategorized';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(p);
    });
    return groups;
  }, [filtered, sortBy]);

  const getEffectivePrice = (product: Product) => {
    if (product.has_variants && product.variants?.length > 0) {
      const prices = product.variants.map(v => v.price).filter(Boolean);
      return prices.length > 0 ? Math.min(...prices) : product.price || 0;
    }
    return product.price || 0;
  };

  const getMaxPrice = (product: Product) => {
    if (product.has_variants && product.variants?.length > 0) {
      const prices = product.variants.map(v => v.price).filter(Boolean);
      return prices.length > 0 ? Math.max(...prices) : product.price || 0;
    }
    return product.price || 0;
  };

  const getWholesalePrice = (retailPrice: number) => Math.round(retailPrice * (1 - discount / 100));
  const getSavings = (retailPrice: number) => retailPrice - getWholesalePrice(retailPrice);
  const formatCents = (cents: number) => '$' + (cents / 100).toFixed(2);

  const getMOQ = (product: Product) => {
    return MOQ_BY_TYPE[product.product_type || ''] || DEFAULT_MOQ;
  };

  const getStock = (product: Product) => {
    if (product.has_variants && product.variants?.length > 0) {
      return product.variants.reduce((sum: number, v: any) => sum + (v.inventory_qty || 0), 0);
    }
    return product.inventory_qty || 0;
  };

  const toggleCategory = (cat: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const expandAll = () => {
    const allTypes = new Set(products.map(p => p.product_type || 'Uncategorized'));
    setExpandedCategories(allTypes);
  };

  const collapseAll = () => {
    setExpandedCategories(new Set());
  };

  // Summary stats
  const totalProducts = filtered.length;
  const totalVariants = filtered.reduce((sum, p) => sum + (p.variants?.length || 0), 0);
  const avgSavings = totalProducts > 0
    ? filtered.reduce((sum, p) => sum + getSavings(getEffectivePrice(p)), 0) / totalProducts
    : 0;

  const handlePrint = () => {
    window.print();
  };

  const currentDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const renderProductRow = (product: Product, showCategoryCol: boolean = false) => {
    const retailPrice = getEffectivePrice(product);
    const maxRetailPrice = getMaxPrice(product);
    const wholesalePrice = getWholesalePrice(retailPrice);
    const maxWholesalePrice = getWholesalePrice(maxRetailPrice);
    const savings = getSavings(retailPrice);
    const moq = getMOQ(product);
    const stock = getStock(product);
    const hasRange = product.has_variants && retailPrice !== maxRetailPrice;

    return (
      <React.Fragment key={product.id}>
        <tr className="border-b border-[#3E2723]/30 hover:bg-[#C9A961]/[0.03] transition-colors print:hover:bg-transparent">
          {/* Image */}
          {showImages && (
            <td className="py-3 px-3 print:py-2 print:px-1">
              <div className="w-12 h-12 rounded-lg bg-[#0D0D0D] overflow-hidden flex-shrink-0 print:w-8 print:h-8 print:rounded">
                {product.images?.[0] ? (
                  <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Package size={14} className="text-[#3E2723]" />
                  </div>
                )}
              </div>
            </td>
          )}

          {/* Product Name */}
          <td className="py-3 px-3 print:py-2 print:px-1">
            <p className="text-[#D4C5A9] font-serif text-sm font-semibold print:text-[10px] print:text-black">{product.name}</p>
            {showCategoryCol && (
              <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5 print:text-gray-500">{product.product_type || 'Uncategorized'}</p>
            )}
            {product.has_variants && product.variants?.length > 0 && (
              <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5 print:text-gray-500">
                {product.variants.length} variant{product.variants.length !== 1 ? 's' : ''} available
              </p>
            )}
          </td>

          {/* SKU */}
          <td className="py-3 px-3 print:py-2 print:px-1">
            <span className="text-[#8B7355] font-mono text-xs print:text-[9px] print:text-gray-600">{product.sku || '—'}</span>
          </td>

          {/* Retail Price */}
          <td className="py-3 px-3 text-right print:py-2 print:px-1">
            <span className="text-[#5A4A3A] font-serif text-sm line-through print:text-[10px] print:text-gray-400">
              {hasRange ? `${formatCents(retailPrice)} – ${formatCents(maxRetailPrice)}` : formatCents(retailPrice)}
            </span>
          </td>

          {/* Wholesale Price */}
          <td className="py-3 px-3 text-right print:py-2 print:px-1">
            <span className="text-[#C9A961] font-serif text-sm font-bold print:text-[10px] print:text-black print:font-bold">
              {hasRange ? `${formatCents(wholesalePrice)} – ${formatCents(maxWholesalePrice)}` : formatCents(wholesalePrice)}
            </span>
          </td>

          {/* Savings */}
          <td className="py-3 px-3 text-right print:py-2 print:px-1">
            <span className="text-emerald-400 font-serif text-sm print:text-[10px] print:text-green-700">
              {formatCents(savings)}
            </span>
          </td>

          {/* MOQ */}
          <td className="py-3 px-3 text-center print:py-2 print:px-1">
            <span className="text-[#8B7355] font-serif text-sm print:text-[10px] print:text-gray-600">{moq}</span>
          </td>

          {/* Stock */}
          <td className="py-3 px-3 text-right print:py-2 print:px-1 print:hidden">
            <span className={`inline-flex items-center px-2 py-0.5 rounded font-serif text-[10px] tracking-[0.05em] ${
              stock === 0
                ? 'bg-red-500/10 text-red-400'
                : stock <= 10
                ? 'bg-amber-500/10 text-amber-400'
                : 'bg-emerald-500/10 text-emerald-400'
            }`}>
              {stock > 0 ? `${stock}` : 'Out'}
            </span>
          </td>
        </tr>

        {/* Expanded variant rows */}
        {showVariants && product.has_variants && product.variants?.length > 0 && product.variants.map(variant => (
          <tr key={variant.id} className="border-b border-[#3E2723]/15 bg-[#0D0D0D]/30">
            {showImages && (
              <td className="py-2 px-3 print:py-1 print:px-1">
                <div className="w-8 h-8 rounded bg-[#0D0D0D] overflow-hidden ml-2 print:w-6 print:h-6">
                  {variant.image_url ? (
                    <img src={variant.image_url} alt={variant.title} className="w-full h-full object-cover" />
                  ) : product.images?.[0] ? (
                    <img src={product.images[0]} alt={variant.title} className="w-full h-full object-cover opacity-50" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package size={10} className="text-[#3E2723]" />
                    </div>
                  )}
                </div>
              </td>
            )}
            <td className="py-2 px-3 pl-8 print:py-1 print:px-1 print:pl-4">
              <p className="text-[#8B7355] font-serif text-xs print:text-[9px] print:text-gray-500">
                <span className="text-[#5A4A3A] mr-1">└</span>
                {variant.title || [variant.option1, variant.option2, variant.option3].filter(Boolean).join(' / ')}
              </p>
            </td>
            <td className="py-2 px-3 print:py-1 print:px-1">
              <span className="text-[#5A4A3A] font-mono text-[10px] print:text-[8px] print:text-gray-400">{variant.sku || '—'}</span>
            </td>
            <td className="py-2 px-3 text-right print:py-1 print:px-1">
              <span className="text-[#5A4A3A] font-serif text-xs line-through print:text-[9px] print:text-gray-400">
                {formatCents(variant.price || 0)}
              </span>
            </td>
            <td className="py-2 px-3 text-right print:py-1 print:px-1">
              <span className="text-[#C9A961]/80 font-serif text-xs font-bold print:text-[9px] print:text-black">
                {formatCents(getWholesalePrice(variant.price || 0))}
              </span>
            </td>
            <td className="py-2 px-3 text-right print:py-1 print:px-1">
              <span className="text-emerald-400/70 font-serif text-xs print:text-[9px] print:text-green-700">
                {formatCents(getSavings(variant.price || 0))}
              </span>
            </td>
            <td className="py-2 px-3 text-center print:py-1 print:px-1">
              <span className="text-[#5A4A3A] font-serif text-xs print:text-[9px] print:text-gray-400">—</span>
            </td>
            <td className="py-2 px-3 text-right print:py-1 print:px-1 print:hidden">
              <span className={`inline-flex items-center px-1.5 py-0.5 rounded font-serif text-[9px] ${
                (variant.inventory_qty || 0) === 0
                  ? 'bg-red-500/10 text-red-400'
                  : (variant.inventory_qty || 0) <= 10
                  ? 'bg-amber-500/10 text-amber-400'
                  : 'bg-emerald-500/10 text-emerald-400'
              }`}>
                {(variant.inventory_qty || 0) > 0 ? variant.inventory_qty : 'Out'}
              </span>
            </td>
          </tr>
        ))}
      </React.Fragment>
    );
  };

  const renderCategoryGroup = (category: string, categoryProducts: Product[]) => {
    const isExpanded = expandedCategories.has(category);
    const catRetailTotal = categoryProducts.reduce((sum, p) => sum + getEffectivePrice(p), 0);
    const catWholesaleTotal = categoryProducts.reduce((sum, p) => sum + getWholesalePrice(getEffectivePrice(p)), 0);

    return (
      <div key={category} className="mb-2 print:mb-1">
        {/* Category header */}
        <button
          onClick={() => toggleCategory(category)}
          className="w-full flex items-center gap-3 px-4 py-3 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-t-lg hover:bg-[#1A1A1A]/80 transition-all print:bg-gray-100 print:border-gray-300 print:py-2"
        >
          <span className="print:hidden">
            {isExpanded ? <ChevronDown size={16} className="text-[#C9A961]" /> : <ChevronRight size={16} className="text-[#5A4A3A]" />}
          </span>
          <Layers size={14} className="text-[#C9A961] print:text-black" />
          <span className="text-[#D4C5A9] font-serif text-sm font-semibold tracking-[0.05em] print:text-black">{category}</span>
          <span className="text-[#5A4A3A] font-serif text-xs print:text-gray-500">({categoryProducts.length} product{categoryProducts.length !== 1 ? 's' : ''})</span>
          <span className="ml-auto text-[#5A4A3A] font-serif text-xs print:text-gray-500">
            Avg savings: <span className="text-emerald-400 print:text-green-700">{formatCents(Math.round((catRetailTotal - catWholesaleTotal) / categoryProducts.length))}</span> per item
          </span>
        </button>

        {/* Products table */}
        {(isExpanded || true) && (
          <div className={`overflow-x-auto border border-t-0 border-[#3E2723]/50 rounded-b-lg print:border-gray-300 ${isExpanded ? '' : 'hidden print:block'}`}>
            <table className="w-full">
              <thead>
                <tr className="bg-[#0D0D0D]/50 print:bg-gray-50">
                  {showImages && <th className="py-2 px-3 text-left font-serif text-[10px] tracking-[0.15em] uppercase text-[#5A4A3A] print:text-gray-500 print:text-[8px] w-16 print:w-10"></th>}
                  <th className="py-2 px-3 text-left font-serif text-[10px] tracking-[0.15em] uppercase text-[#5A4A3A] print:text-gray-500 print:text-[8px]">Product</th>
                  <th className="py-2 px-3 text-left font-serif text-[10px] tracking-[0.15em] uppercase text-[#5A4A3A] print:text-gray-500 print:text-[8px]">SKU</th>
                  <th className="py-2 px-3 text-right font-serif text-[10px] tracking-[0.15em] uppercase text-[#5A4A3A] print:text-gray-500 print:text-[8px]">Retail</th>
                  <th className="py-2 px-3 text-right font-serif text-[10px] tracking-[0.15em] uppercase text-[#5A4A3A] print:text-gray-500 print:text-[8px]">Your Price</th>
                  <th className="py-2 px-3 text-right font-serif text-[10px] tracking-[0.15em] uppercase text-[#5A4A3A] print:text-gray-500 print:text-[8px]">Savings</th>
                  <th className="py-2 px-3 text-center font-serif text-[10px] tracking-[0.15em] uppercase text-[#5A4A3A] print:text-gray-500 print:text-[8px]">MOQ</th>
                  <th className="py-2 px-3 text-right font-serif text-[10px] tracking-[0.15em] uppercase text-[#5A4A3A] print:text-gray-500 print:text-[8px] print:hidden">Stock</th>
                </tr>
              </thead>
              <tbody>
                {categoryProducts.map(p => renderProductRow(p, false))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  return (
    <WholesalePortalLayout>
      {/* Print-specific styles */}
      <style>{`
        @media print {
          /* Hide everything except the print content */
          body * { visibility: hidden; }
          #price-list-print, #price-list-print * { visibility: visible; }
          #price-list-print { 
            position: absolute; 
            left: 0; 
            top: 0; 
            width: 100%; 
            padding: 20px;
            background: white !important;
            color: black !important;
          }
          
          /* Hide sidebar, header, nav, and controls */
          aside, nav, header, .no-print { display: none !important; }
          main { margin-left: 0 !important; padding-top: 0 !important; }
          
          /* Print-friendly table */
          table { page-break-inside: auto; }
          tr { page-break-inside: avoid; }
          thead { display: table-header-group; }
          
          /* Category sections */
          .print\\:block { display: block !important; }
          
          /* Colors for print */
          .print\\:bg-white { background: white !important; }
          .print\\:text-black { color: black !important; }
          .print\\:border-gray-300 { border-color: #d1d5db !important; }
        }
      `}</style>

      <div id="price-list-print" ref={printRef} className="p-6 lg:p-8 max-w-7xl mx-auto">
        {/* Print Header - only visible in print */}
        <div className="hidden print:block mb-6 border-b-2 border-black pb-4">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold font-serif">Webb's Cigars</h1>
              <p className="text-sm text-gray-500 font-serif">Wholesale Price List</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold font-serif">{account?.business_name}</p>
              <p className="text-xs text-gray-500 font-serif">{tierData.label} Tier — {discount}% Discount</p>
              <p className="text-xs text-gray-500 font-serif">Generated: {currentDate}</p>
            </div>
          </div>
          <div className="mt-3 bg-gray-100 rounded p-3 text-xs font-serif text-gray-600">
            <strong>Note:</strong> Prices are exclusive to your wholesale account. MOQ = Minimum Order Quantity per product.
            All prices in USD. Prices subject to change without notice. Contact your account manager for custom quotes.
          </div>
        </div>

        {/* Screen Header */}
        <div className="mb-6 print:hidden">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div>
              <h1 className="font-serif text-2xl lg:text-3xl text-white tracking-wide mb-2">Wholesale Price List</h1>
              <p className="font-serif text-[#8B7355] text-sm">
                Your personalized pricing as a <span className={`font-bold ${tier === 'elite' ? 'text-[#C9A961]' : tier === 'premium' ? 'text-[#C9A961]' : 'text-[#D4C5A9]'}`}>{tierData.label}</span> partner with{' '}
                <span className="text-[#C9A961] font-bold">{discount}% discount</span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handlePrint}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#C9A961] hover:bg-[#A8893D] text-[#1A1A1A] font-serif text-sm font-bold tracking-[0.05em] rounded-lg transition-all"
              >
                <Download size={16} />
                Download PDF
              </button>
            </div>
          </div>
        </div>

        {/* Tier Info Card */}
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5 mb-6 print:hidden">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center">
                <Building2 size={18} className="text-[#C9A961]" />
              </div>
              <div>
                <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Partner</p>
                <p className="text-[#D4C5A9] font-serif text-sm font-semibold truncate max-w-[140px]">{account?.business_name}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center">
                <Tag size={18} className="text-[#C9A961]" />
              </div>
              <div>
                <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Pricing Tier</p>
                <p className="text-[#C9A961] font-serif text-sm font-bold capitalize">{tier}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center">
                <DollarSign size={18} className="text-[#C9A961]" />
              </div>
              <div>
                <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Your Discount</p>
                <p className="text-emerald-400 font-serif text-sm font-bold">{discount}% off retail</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center">
                <Calendar size={18} className="text-[#C9A961]" />
              </div>
              <div>
                <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Price List Date</p>
                <p className="text-[#D4C5A9] font-serif text-sm">{currentDate}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6 print:hidden">
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-4 text-center">
            <p className="text-[#C9A961] font-serif text-2xl font-bold">{totalProducts}</p>
            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mt-1">Products Available</p>
          </div>
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-4 text-center">
            <p className="text-emerald-400 font-serif text-2xl font-bold">{formatCents(Math.round(avgSavings))}</p>
            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mt-1">Avg Savings / Item</p>
          </div>
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-4 text-center">
            <p className="text-[#C9A961] font-serif text-2xl font-bold">{totalVariants}</p>
            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mt-1">Total Variants</p>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-4 mb-6 print:hidden">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search products by name, SKU, or category..."
                className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm pl-10 pr-4 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
              />
            </div>

            {/* Type filter */}
            <div className="flex items-center gap-2">
              <Filter size={14} className="text-[#5A4A3A]" />
              <select
                value={selectedType}
                onChange={e => setSelectedType(e.target.value)}
                className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
              >
                {productTypes.map(t => (
                  <option key={t} value={t}>{t === 'all' ? 'All Categories' : t}</option>
                ))}
              </select>
            </div>

            {/* Sort */}
            <div className="flex items-center gap-2">
              <ArrowUpDown size={14} className="text-[#5A4A3A]" />
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
                className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
              >
                <option value="category">Group by Category</option>
                <option value="name">Name A–Z</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="savings">Highest Savings</option>
              </select>
            </div>

            {/* Toggle options */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowImages(!showImages)}
                className={`flex items-center gap-1.5 px-3 py-2.5 rounded-lg font-serif text-xs transition-all border ${
                  showImages
                    ? 'bg-[#C9A961]/10 text-[#C9A961] border-[#C9A961]/20'
                    : 'text-[#5A4A3A] border-[#3E2723] hover:text-[#8B7355]'
                }`}
                title={showImages ? 'Hide images' : 'Show images'}
              >
                {showImages ? <Eye size={14} /> : <EyeOff size={14} />}
                Images
              </button>
              <button
                onClick={() => setShowVariants(!showVariants)}
                className={`flex items-center gap-1.5 px-3 py-2.5 rounded-lg font-serif text-xs transition-all border ${
                  showVariants
                    ? 'bg-[#C9A961]/10 text-[#C9A961] border-[#C9A961]/20'
                    : 'text-[#5A4A3A] border-[#3E2723] hover:text-[#8B7355]'
                }`}
                title={showVariants ? 'Hide variants' : 'Show variants'}
              >
                <Layers size={14} />
                Variants
              </button>
            </div>
          </div>

          {/* Category expand/collapse */}
          {sortBy === 'category' && (
            <div className="flex items-center gap-3 mt-3 pt-3 border-t border-[#3E2723]/30">
              <button onClick={expandAll} className="text-[#C9A961] font-serif text-xs hover:underline">Expand All</button>
              <span className="text-[#3E2723]">|</span>
              <button onClick={collapseAll} className="text-[#C9A961] font-serif text-xs hover:underline">Collapse All</button>
              <span className="ml-auto text-[#5A4A3A] font-serif text-xs">{filtered.length} products across {Object.keys(groupedProducts || {}).length} categories</span>
            </div>
          )}
        </div>

        {/* Loading */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin w-8 h-8 border-2 border-[#C9A961] border-t-transparent rounded-full" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <Package size={40} className="text-[#3E2723] mx-auto mb-4" />
            <p className="text-[#5A4A3A] font-serif">No products match your search.</p>
          </div>
        ) : sortBy === 'category' && groupedProducts ? (
          /* Category grouped view */
          <div className="space-y-2">
            {Object.entries(groupedProducts).map(([category, categoryProducts]) =>
              renderCategoryGroup(category, categoryProducts)
            )}
          </div>
        ) : (
          /* Flat table view */
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-x-auto print:border-gray-300">
            <table className="w-full">
              <thead>
                <tr className="bg-[#0D0D0D]/50 border-b border-[#3E2723]/50 print:bg-gray-50 print:border-gray-300">
                  {showImages && <th className="py-3 px-3 text-left font-serif text-[10px] tracking-[0.15em] uppercase text-[#5A4A3A] print:text-gray-500 print:text-[8px] w-16 print:w-10"></th>}
                  <th className="py-3 px-3 text-left font-serif text-[10px] tracking-[0.15em] uppercase text-[#5A4A3A] print:text-gray-500 print:text-[8px]">Product</th>
                  <th className="py-3 px-3 text-left font-serif text-[10px] tracking-[0.15em] uppercase text-[#5A4A3A] print:text-gray-500 print:text-[8px]">SKU</th>
                  <th className="py-3 px-3 text-right font-serif text-[10px] tracking-[0.15em] uppercase text-[#5A4A3A] print:text-gray-500 print:text-[8px]">Retail</th>
                  <th className="py-3 px-3 text-right font-serif text-[10px] tracking-[0.15em] uppercase text-[#5A4A3A] print:text-gray-500 print:text-[8px]">Your Price</th>
                  <th className="py-3 px-3 text-right font-serif text-[10px] tracking-[0.15em] uppercase text-[#5A4A3A] print:text-gray-500 print:text-[8px]">Savings</th>
                  <th className="py-3 px-3 text-center font-serif text-[10px] tracking-[0.15em] uppercase text-[#5A4A3A] print:text-gray-500 print:text-[8px]">MOQ</th>
                  <th className="py-3 px-3 text-right font-serif text-[10px] tracking-[0.15em] uppercase text-[#5A4A3A] print:text-gray-500 print:text-[8px] print:hidden">Stock</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => renderProductRow(p, true))}
              </tbody>
            </table>
          </div>
        )}

        {/* Print Footer */}
        <div className="hidden print:block mt-8 pt-4 border-t-2 border-black">
          <div className="flex justify-between items-end">
            <div>
              <p className="text-xs text-gray-500 font-serif">Webb's Cigars — Wholesale Division</p>
              <p className="text-xs text-gray-500 font-serif">Prices valid as of {currentDate}. Subject to change without notice.</p>
              <p className="text-xs text-gray-500 font-serif">MOQ = Minimum Order Quantity. All prices in USD.</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500 font-serif">Confidential — For {account?.business_name} use only</p>
              <p className="text-xs text-gray-500 font-serif">{tierData.label} Tier — {discount}% Discount</p>
            </div>
          </div>
        </div>

        {/* Screen Footer Note */}
        <div className="mt-6 print:hidden">
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-4 flex items-start gap-3">
            <Info size={16} className="text-[#C9A961] flex-shrink-0 mt-0.5" />
            <div className="font-serif text-xs text-[#5A4A3A] space-y-1">
              <p>
                <span className="text-[#8B7355] font-semibold">MOQ (Minimum Order Quantity)</span> — The minimum number of units required per product in a wholesale order.
              </p>
              <p>
                <span className="text-[#8B7355] font-semibold">Your Price</span> — Your exclusive {tierData.label} tier pricing with {discount}% discount applied to retail price.
              </p>
              <p>
                Prices are confidential and exclusive to your wholesale account. Click <strong className="text-[#C9A961]">Download PDF</strong> to save a printable version of this price list.
              </p>
            </div>
          </div>
        </div>
      </div>
    </WholesalePortalLayout>
  );
}
