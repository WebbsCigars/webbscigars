import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import { supabase } from '@/lib/supabase';
import {
  Search, MapPin, Phone, Globe, Mail, Star, ChevronRight,
  Store, Truck, Wine, UtensilsCrossed, ArrowRight, Filter, X
} from 'lucide-react';

interface DirectoryListing {
  id: string;
  name: string;
  category: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  email: string;
  website: string;
  description: string;
  image_url: string;
  is_featured: boolean;
  is_active: boolean;
  hours: any;
}

const CATEGORIES = [
  { key: 'all', label: 'All Partners', icon: <Star size={18} />, description: 'Browse all authorized partners' },
  { key: 'retail', label: 'Retail Stores', icon: <Store size={18} />, description: 'Authorized cigar shops & tobacconists' },
  { key: 'distributor', label: 'Distributors', icon: <Truck size={18} />, description: 'Wholesale & distribution partners' },
  { key: 'lounge', label: 'Lounges & Bars', icon: <Wine size={18} />, description: 'Cigar lounges & cocktail bars' },
  { key: 'restaurant', label: 'Restaurants & Hospitality', icon: <UtensilsCrossed size={18} />, description: 'Fine dining & hotels' },
];

const CATEGORY_LABELS: Record<string, string> = {
  retail: 'Retail Store',
  distributor: 'Distributor',
  lounge: 'Lounge & Bar',
  restaurant: 'Restaurant & Hospitality',
};

const CATEGORY_COLORS: Record<string, string> = {
  retail: 'from-amber-600/20 to-amber-800/10 border-amber-600/30',
  distributor: 'from-blue-600/20 to-blue-800/10 border-blue-600/30',
  lounge: 'from-purple-600/20 to-purple-800/10 border-purple-600/30',
  restaurant: 'from-rose-600/20 to-rose-800/10 border-rose-600/30',
};

const CATEGORY_BADGE_COLORS: Record<string, string> = {
  retail: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  distributor: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  lounge: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  restaurant: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
};

export default function DirectoryPage() {
  const [listings, setListings] = useState<DirectoryListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedListing, setSelectedListing] = useState<DirectoryListing | null>(null);

  useEffect(() => {
    fetchListings();
  }, []);

  const fetchListings = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('retail_directory')
      .select('*')
      .eq('is_active', true)
      .order('is_featured', { ascending: false })
      .order('name');

    if (data) setListings(data);
    if (error) console.error('Error fetching directory:', error);
    setLoading(false);
  };

  const filteredListings = listings.filter(listing => {
    const matchesCategory = activeCategory === 'all' || listing.category === activeCategory;
    const query = searchQuery.toLowerCase();
    const matchesSearch = !query ||
      listing.name.toLowerCase().includes(query) ||
      listing.city?.toLowerCase().includes(query) ||
      listing.state?.toLowerCase().includes(query) ||
      listing.zip?.includes(query) ||
      listing.description?.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  const featuredListings = filteredListings.filter(l => l.is_featured);
  const regularListings = filteredListings.filter(l => !l.is_featured);

  const getCategoryCount = (key: string) => {
    if (key === 'all') return listings.length;
    return listings.filter(l => l.category === key).length;
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <Header />
      <CartDrawer />

      {/* Hero Section */}
      <div className="relative pt-24 lg:pt-32 pb-16 overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0" style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #C9A961 1px, transparent 0)',
            backgroundSize: '40px 40px'
          }} />
        </div>
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#C9A961]/30 to-transparent" />

        <div className="max-w-7xl mx-auto px-6 relative">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-[#C9A961]/10 border border-[#C9A961]/20 rounded-full px-4 py-1.5 mb-6">
              <MapPin size={14} className="text-[#C9A961]" />
              <span className="text-[#C9A961] font-serif text-[10px] tracking-[0.4em] uppercase">Partner Directory</span>
            </div>
            <h1 className="font-serif text-4xl lg:text-6xl text-white tracking-wide mb-5">
              Find <span className="text-[#C9A961]">Webb's</span> Near You
            </h1>
            <p className="font-serif text-lg text-[#8B7355] leading-relaxed mb-8 max-w-2xl mx-auto">
              Discover our network of authorized retailers, distributors, lounges, and restaurants carrying Webb's Cigars across the region.
            </p>

            {/* Search Bar */}
            <div className="relative max-w-xl mx-auto">
              <Search size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
              <input
                type="text"
                placeholder="Search by name, city, state, or zip code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm pl-13 pr-12 py-4 rounded-xl focus:outline-none focus:border-[#C9A961]/60 focus:ring-1 focus:ring-[#C9A961]/20 transition-all placeholder-[#5A4A3A]"
                style={{ paddingLeft: '3.25rem' }}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5A4A3A] hover:text-[#C9A961] transition-colors"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="border-y border-[#3E2723]/30 bg-[#0A0A0A]/80 backdrop-blur-sm sticky top-[72px] z-30">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex overflow-x-auto scrollbar-hide -mx-2">
            {CATEGORIES.map(cat => (
              <button
                key={cat.key}
                onClick={() => setActiveCategory(cat.key)}
                className={`flex items-center gap-2.5 px-5 py-4 font-serif text-sm tracking-wide whitespace-nowrap border-b-2 transition-all duration-200 ${
                  activeCategory === cat.key
                    ? 'text-[#C9A961] border-[#C9A961]'
                    : 'text-[#8B7355] border-transparent hover:text-[#D4C5A9] hover:border-[#3E2723]'
                }`}
              >
                {cat.icon}
                <span>{cat.label}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                  activeCategory === cat.key
                    ? 'bg-[#C9A961]/20 text-[#C9A961]'
                    : 'bg-[#1A1A1A] text-[#5A4A3A]'
                }`}>
                  {getCategoryCount(cat.key)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden animate-pulse">
                <div className="h-4 bg-[#3E2723]/30 rounded m-6 w-2/3" />
                <div className="h-3 bg-[#3E2723]/20 rounded mx-6 mb-4 w-1/2" />
                <div className="h-20 bg-[#3E2723]/10 rounded mx-6 mb-6" />
              </div>
            ))}
          </div>
        ) : filteredListings.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-full bg-[#1A1A1A] border border-[#3E2723]/50 flex items-center justify-center mx-auto mb-6">
              <Search size={24} className="text-[#5A4A3A]" />
            </div>
            <h3 className="font-serif text-xl text-white mb-3">No Partners Found</h3>
            <p className="font-serif text-sm text-[#8B7355] max-w-md mx-auto mb-6">
              We couldn't find any partners matching your search. Try a different search term or browse all categories.
            </p>
            <button
              onClick={() => { setSearchQuery(''); setActiveCategory('all'); }}
              className="px-6 py-3 bg-[#C9A961]/10 border border-[#C9A961]/30 text-[#C9A961] font-serif text-sm rounded-lg hover:bg-[#C9A961]/20 transition-all"
            >
              View All Partners
            </button>
          </div>
        ) : (
          <>
            {/* Featured Partners */}
            {featuredListings.length > 0 && (
              <div className="mb-12">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center">
                    <Star size={14} className="text-[#C9A961]" />
                  </div>
                  <div>
                    <h2 className="font-serif text-lg text-white tracking-wide">Featured Partners</h2>
                    <p className="font-serif text-xs text-[#5A4A3A]">Our premier authorized partners</p>
                  </div>
                </div>
                <div className="grid md:grid-cols-2 gap-6">
                  {featuredListings.map(listing => (
                    <FeaturedCard
                      key={listing.id}
                      listing={listing}
                      onSelect={() => setSelectedListing(listing)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Regular Listings */}
            {regularListings.length > 0 && (
              <div>
                {featuredListings.length > 0 && (
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 rounded-full bg-[#1A1A1A] border border-[#3E2723]/50 flex items-center justify-center">
                      <Filter size={14} className="text-[#8B7355]" />
                    </div>
                    <div>
                      <h2 className="font-serif text-lg text-white tracking-wide">All Partners</h2>
                      <p className="font-serif text-xs text-[#5A4A3A]">{regularListings.length} locations</p>
                    </div>
                  </div>
                )}
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {regularListings.map(listing => (
                    <ListingCard
                      key={listing.id}
                      listing={listing}
                      onSelect={() => setSelectedListing(listing)}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Results count */}
        {!loading && filteredListings.length > 0 && (
          <div className="text-center mt-12 pt-8 border-t border-[#3E2723]/30">
            <p className="font-serif text-sm text-[#5A4A3A]">
              Showing {filteredListings.length} of {listings.length} partners
            </p>
          </div>
        )}
      </div>

      {/* Become a Partner CTA */}
      <div className="border-t border-[#3E2723]/30">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="bg-gradient-to-br from-[#1A1A1A] to-[#141414] border border-[#3E2723]/50 rounded-2xl p-8 lg:p-12 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#C9A961]/30 to-transparent" />
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-[#C9A961]/5 rounded-full blur-3xl" />
            <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-[#C9A961]/5 rounded-full blur-3xl" />

            <div className="relative">
              <div className="w-14 h-14 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center mx-auto mb-6">
                <Store size={24} className="text-[#C9A961]" />
              </div>
              <h3 className="font-serif text-2xl lg:text-3xl text-white tracking-wide mb-4">
                Become a <span className="text-[#C9A961]">Webb's Partner</span>
              </h3>
              <p className="font-serif text-sm text-[#8B7355] max-w-lg mx-auto leading-relaxed mb-8">
                Interested in carrying Webb's Cigars at your establishment? Join our growing network of premium partners and offer your customers the finest hand-rolled cigars from Houston, Texas.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  to="/wholesale"
                  className="px-8 py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all flex items-center gap-2 group"
                >
                  Apply for Wholesale
                  <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link
                  to="/contact"
                  className="px-8 py-3.5 border border-[#3E2723] text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase rounded-lg hover:border-[#C9A961]/50 transition-all"
                >
                  Contact Us
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedListing && (
        <ListingModal listing={selectedListing} onClose={() => setSelectedListing(null)} />
      )}

      <Footer />
    </div>
  );
}

/* Featured Card Component */
function FeaturedCard({ listing, onSelect }: { listing: DirectoryListing; onSelect: () => void }) {
  return (
    <div
      onClick={onSelect}
      className={`bg-gradient-to-br ${CATEGORY_COLORS[listing.category] || 'from-[#1A1A1A] to-[#141414] border-[#3E2723]/50'} border rounded-xl p-6 lg:p-8 cursor-pointer hover:scale-[1.01] transition-all duration-300 group relative overflow-hidden`}
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-[#C9A961]/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />

      <div className="relative">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-serif tracking-wider uppercase ${CATEGORY_BADGE_COLORS[listing.category]}`}>
              {listing.category === 'retail' && <Store size={10} />}
              {listing.category === 'distributor' && <Truck size={10} />}
              {listing.category === 'lounge' && <Wine size={10} />}
              {listing.category === 'restaurant' && <UtensilsCrossed size={10} />}
              {CATEGORY_LABELS[listing.category]}
            </div>
          </div>
          <div className="flex items-center gap-1.5 bg-[#C9A961]/10 border border-[#C9A961]/20 rounded-full px-2.5 py-1">
            <Star size={10} className="text-[#C9A961] fill-[#C9A961]" />
            <span className="text-[#C9A961] font-serif text-[10px] tracking-wider uppercase">Featured</span>
          </div>
        </div>

        <h3 className="font-serif text-xl text-white mb-2 group-hover:text-[#C9A961] transition-colors">{listing.name}</h3>

        {listing.description && (
          <p className="font-serif text-sm text-[#8B7355] leading-relaxed mb-4 line-clamp-2">{listing.description}</p>
        )}

        <div className="space-y-2 mb-4">
          {listing.address && (
            <div className="flex items-start gap-2">
              <MapPin size={13} className="text-[#5A4A3A] mt-0.5 flex-shrink-0" />
              <p className="text-[#D4C5A9] font-serif text-xs">{listing.address}, {listing.city}, {listing.state} {listing.zip}</p>
            </div>
          )}
          {listing.phone && (
            <div className="flex items-center gap-2">
              <Phone size={13} className="text-[#5A4A3A] flex-shrink-0" />
              <a href={`tel:${listing.phone}`} onClick={(e) => e.stopPropagation()} className="text-[#D4C5A9] font-serif text-xs hover:text-[#C9A961] transition-colors">{listing.phone}</a>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 text-[#C9A961] font-serif text-xs tracking-wider uppercase group-hover:gap-3 transition-all">
          <span>View Details</span>
          <ChevronRight size={14} />
        </div>
      </div>
    </div>
  );
}

/* Regular Listing Card */
function ListingCard({ listing, onSelect }: { listing: DirectoryListing; onSelect: () => void }) {
  return (
    <div
      onClick={onSelect}
      className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6 cursor-pointer hover:border-[#C9A961]/30 hover:scale-[1.01] transition-all duration-300 group"
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-serif tracking-wider uppercase ${CATEGORY_BADGE_COLORS[listing.category]}`}>
          {listing.category === 'retail' && <Store size={10} />}
          {listing.category === 'distributor' && <Truck size={10} />}
          {listing.category === 'lounge' && <Wine size={10} />}
          {listing.category === 'restaurant' && <UtensilsCrossed size={10} />}
          {CATEGORY_LABELS[listing.category]}
        </div>
      </div>

      <h3 className="font-serif text-lg text-white mb-2 group-hover:text-[#C9A961] transition-colors">{listing.name}</h3>

      {listing.description && (
        <p className="font-serif text-xs text-[#8B7355] leading-relaxed mb-4 line-clamp-2">{listing.description}</p>
      )}

      <div className="space-y-2 mb-4">
        {listing.address && (
          <div className="flex items-start gap-2">
            <MapPin size={12} className="text-[#5A4A3A] mt-0.5 flex-shrink-0" />
            <p className="text-[#D4C5A9] font-serif text-xs">{listing.city}, {listing.state} {listing.zip}</p>
          </div>
        )}
        {listing.phone && (
          <div className="flex items-center gap-2">
            <Phone size={12} className="text-[#5A4A3A] flex-shrink-0" />
            <a href={`tel:${listing.phone}`} onClick={(e) => e.stopPropagation()} className="text-[#D4C5A9] font-serif text-xs hover:text-[#C9A961] transition-colors">{listing.phone}</a>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 text-[#C9A961] font-serif text-[11px] tracking-wider uppercase group-hover:gap-3 transition-all">
        <span>View Details</span>
        <ChevronRight size={12} />
      </div>
    </div>
  );
}

/* Detail Modal */
function ListingModal({ listing, onClose }: { listing: DirectoryListing; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.8)', backdropFilter: 'blur(8px)' }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg bg-gradient-to-br from-[#1A1A1A] via-[#141414] to-[#0D0D0D] border border-[#3E2723]/50 rounded-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top accent */}
        <div className="h-px bg-gradient-to-r from-transparent via-[#C9A961] to-transparent" />

        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 flex items-center justify-center rounded-full bg-[#1A1A1A]/80 border border-[#3E2723]/50 text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/40 transition-all"
        >
          <X size={16} />
        </button>

        <div className="p-8">
          {/* Category badge */}
          <div className="flex items-center gap-3 mb-4">
            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-serif tracking-wider uppercase ${CATEGORY_BADGE_COLORS[listing.category]}`}>
              {listing.category === 'retail' && <Store size={10} />}
              {listing.category === 'distributor' && <Truck size={10} />}
              {listing.category === 'lounge' && <Wine size={10} />}
              {listing.category === 'restaurant' && <UtensilsCrossed size={10} />}
              {CATEGORY_LABELS[listing.category]}
            </div>
            {listing.is_featured && (
              <div className="flex items-center gap-1.5 bg-[#C9A961]/10 border border-[#C9A961]/20 rounded-full px-2.5 py-1">
                <Star size={10} className="text-[#C9A961] fill-[#C9A961]" />
                <span className="text-[#C9A961] font-serif text-[10px] tracking-wider uppercase">Featured</span>
              </div>
            )}
          </div>

          {/* Name */}
          <h2 className="font-serif text-2xl text-white tracking-wide mb-3">{listing.name}</h2>

          {/* Description */}
          {listing.description && (
            <p className="font-serif text-sm text-[#8B7355] leading-relaxed mb-6">{listing.description}</p>
          )}

          {/* Divider */}
          <div className="h-px bg-gradient-to-r from-transparent via-[#3E2723] to-transparent mb-6" />

          {/* Details */}
          <div className="space-y-4">
            {listing.address && (
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <MapPin size={14} className="text-[#C9A961]" />
                </div>
                <div>
                  <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase mb-1">Address</p>
                  <p className="text-[#D4C5A9] font-serif text-sm">{listing.address}</p>
                  <p className="text-[#D4C5A9] font-serif text-sm">{listing.city}, {listing.state} {listing.zip}</p>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${listing.name} ${listing.address} ${listing.city} ${listing.state} ${listing.zip}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#C9A961] font-serif text-xs hover:underline mt-1 inline-block"
                  >
                    Get Directions
                  </a>
                </div>
              </div>
            )}

            {listing.phone && (
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center flex-shrink-0">
                  <Phone size={14} className="text-[#C9A961]" />
                </div>
                <div>
                  <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase mb-1">Phone</p>
                  <a href={`tel:${listing.phone}`} className="text-[#D4C5A9] font-serif text-sm hover:text-[#C9A961] transition-colors">{listing.phone}</a>
                </div>
              </div>
            )}

            {listing.email && (
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center flex-shrink-0">
                  <Mail size={14} className="text-[#C9A961]" />
                </div>
                <div>
                  <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase mb-1">Email</p>
                  <a href={`mailto:${listing.email}`} className="text-[#D4C5A9] font-serif text-sm hover:text-[#C9A961] transition-colors">{listing.email}</a>
                </div>
              </div>
            )}

            {listing.website && (
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center flex-shrink-0">
                  <Globe size={14} className="text-[#C9A961]" />
                </div>
                <div>
                  <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase mb-1">Website</p>
                  <a
                    href={listing.website.startsWith('http') ? listing.website : `https://${listing.website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#C9A961] font-serif text-sm hover:underline"
                  >
                    {listing.website.replace(/^https?:\/\//, '')}
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3 mt-8">
            {listing.phone && (
              <a
                href={`tel:${listing.phone}`}
                className="flex-1 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.15em] uppercase rounded-lg text-center hover:from-[#D4B872] hover:to-[#B8994D] transition-all flex items-center justify-center gap-2"
              >
                <Phone size={14} />
                Call Now
              </a>
            )}
            {listing.address && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${listing.name} ${listing.address} ${listing.city} ${listing.state} ${listing.zip}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-3 border border-[#3E2723] text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase rounded-lg text-center hover:border-[#C9A961]/50 transition-all flex items-center justify-center gap-2"
              >
                <MapPin size={14} />
                Directions
              </a>
            )}
          </div>
        </div>

        {/* Bottom accent */}
        <div className="h-px bg-gradient-to-r from-transparent via-[#C9A961]/30 to-transparent" />
      </div>
    </div>
  );
}
