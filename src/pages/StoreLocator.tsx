import React, { useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import SEOHead from '@/components/SEOHead';
import { MapPin, Phone, Globe, Search, Navigation, ExternalLink } from 'lucide-react';

const stores = [
  {
    name: "Webb's Cigar Lounge - Houston",
    address: '1234 Westheimer Rd',
    city: 'Houston',
    state: 'TX',
    zip: '77016',
    phone: '(281) 804-0963',
    website: 'webbscigars.com',
    lat: 29.7419,
    lng: -95.3937,
    image: 'https://d64gsuwffb70l.cloudfront.net/69af94019892aa601e15a269_1773114555878_8ad2a167.png',
    flagship: true,
  },
  {
    name: "Stogies Fine Cigars",
    address: '5678 Richmond Ave',
    city: 'Houston',
    state: 'TX',
    zip: '77057',
    phone: '(281) 555-0198',
    website: 'stogiesfinecigars.com',
    lat: 29.7285,
    lng: -95.4783,
    image: 'https://d64gsuwffb70l.cloudfront.net/69af94019892aa601e15a269_1773114556228_71c95366.png',
  },
  {
    name: "The Cigar Vault",
    address: '910 Main St',
    city: 'Dallas',
    state: 'TX',
    zip: '75201',
    phone: '(214) 555-0234',
    website: 'thecigarvault.com',
    lat: 32.7825,
    lng: -96.7970,
    image: 'https://d64gsuwffb70l.cloudfront.net/69af94019892aa601e15a269_1773114555878_8ad2a167.png',
  },
  {
    name: "Lone Star Tobacco",
    address: '2345 Congress Ave',
    city: 'Austin',
    state: 'TX',
    zip: '78701',
    phone: '(512) 555-0156',
    website: 'lonestartobacco.com',
    lat: 30.2672,
    lng: -97.7431,
    image: 'https://d64gsuwffb70l.cloudfront.net/69af94019892aa601e15a269_1773114556228_71c95366.png',
  },
  {
    name: "River Walk Cigars",
    address: '6789 River Walk',
    city: 'San Antonio',
    state: 'TX',
    zip: '78205',
    phone: '(210) 555-0189',
    website: 'riverwalkcigars.com',
    lat: 29.4241,
    lng: -98.4936,
    image: 'https://d64gsuwffb70l.cloudfront.net/69af94019892aa601e15a269_1773114555878_8ad2a167.png',
  },
  {
    name: "Bayou City Smoke Shop",
    address: '3456 Montrose Blvd',
    city: 'Houston',
    state: 'TX',
    zip: '77006',
    phone: '(713) 555-0245',
    website: 'bayoucitysmoke.com',
    lat: 29.7452,
    lng: -95.3909,
    image: 'https://d64gsuwffb70l.cloudfront.net/69af94019892aa601e15a269_1773114556228_71c95366.png',
  },
  {
    name: "Fort Worth Cigar Co.",
    address: '789 Sundance Square',
    city: 'Fort Worth',
    state: 'TX',
    zip: '76102',
    phone: '(817) 555-0312',
    website: 'fwcigarco.com',
    lat: 32.7555,
    lng: -97.3308,
    image: 'https://d64gsuwffb70l.cloudfront.net/69af94019892aa601e15a269_1773114555878_8ad2a167.png',
  },
  {
    name: "Gulf Coast Tobacconist",
    address: '456 Seawall Blvd',
    city: 'Galveston',
    state: 'TX',
    zip: '77550',
    phone: '(409) 555-0178',
    website: 'gulfcoasttobacco.com',
    lat: 29.2870,
    lng: -94.7977,
    image: 'https://d64gsuwffb70l.cloudfront.net/69af94019892aa601e15a269_1773114556228_71c95366.png',
  },
];

export default function StoreLocator() {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredStores = stores.filter(s =>
    !searchQuery ||
    s.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.state.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.zip.includes(searchQuery) ||
    s.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <SEOHead
        title="Find Webb's Cigars | Store Locator"
        description="Find an authorized Webb's Cigars retailer near you. Locate premium cigar shops across Texas carrying our hand-rolled 72 ring gauge cigars."
        canonicalPath="/store-locator"
      />
      <Header />
      <CartDrawer />

      {/* Hero */}
      <section className="relative pt-28 lg:pt-36 pb-16">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-3">AUTHORIZED RETAILERS</p>
          <h1 className="font-serif text-3xl lg:text-5xl text-white tracking-wide mb-4">Find Webb's Cigars</h1>
          <p className="font-serif text-lg text-[#8B7355] max-w-2xl mb-8">
            Locate an authorized Webb's Cigars retailer near you. Experience the 72 Ring in person.
          </p>

          {/* Search */}
          <div className="relative max-w-md mb-4">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8B7355]" />
            <input
              type="text"
              placeholder="Search by city, state, zip, or store name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm pl-11 pr-4 py-3.5 rounded-lg focus:outline-none focus:border-[#C9A961] transition-colors"
            />
          </div>
          <p className="text-[#8B7355] font-serif text-sm mb-8">{filteredStores.length} locations found</p>
        </div>
      </section>

      {/* Store Grid */}
      <section className="pb-20 max-w-7xl mx-auto px-6">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredStores.map((store, i) => (
            <div key={i} className={`bg-[#1A1A1A] border rounded-lg overflow-hidden hover:border-[#C9A961]/30 transition-all luxury-card ${store.flagship ? 'border-[#C9A961]/50' : 'border-[#3E2723]/50'}`}>
              <div className="relative">
                <img src={store.image} alt={store.name} className="w-full h-48 object-cover" />
                {store.flagship && (
                  <div className="absolute top-3 left-3 bg-[#C9A961] text-[#1A1A1A] text-[10px] font-serif font-bold tracking-wider px-3 py-1 rounded uppercase">
                    Flagship
                  </div>
                )}
              </div>
              <div className="p-6">
                <h3 className="text-[#C9A961] font-serif text-lg mb-3">{store.name}</h3>
                <div className="space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <MapPin size={14} className="text-[#8B7355] mt-1 flex-shrink-0" />
                    <p className="text-[#D4C5A9] font-serif text-sm">{store.address}<br />{store.city}, {store.state} {store.zip}</p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Phone size={14} className="text-[#8B7355] flex-shrink-0" />
                    <a href={`tel:${store.phone.replace(/\D/g, '')}`} className="text-[#D4C5A9] font-serif text-sm hover:text-[#C9A961] transition-colors">{store.phone}</a>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Globe size={14} className="text-[#8B7355] flex-shrink-0" />
                    <a href={`https://${store.website}`} target="_blank" rel="noopener noreferrer" className="text-[#C9A961] font-serif text-sm hover:underline">{store.website}</a>
                  </div>
                </div>
                <div className="flex gap-3 mt-5">
                  <a
                    href={`https://www.google.com/maps?q=${store.lat},${store.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 border border-[#3E2723] text-[#C9A961] font-serif text-xs tracking-wider uppercase rounded hover:border-[#C9A961]/50 hover:bg-[#C9A961]/5 transition-all"
                  >
                    <Navigation size={12} /> Directions
                  </a>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.name + ' ' + store.city + ' ' + store.state)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 px-4 py-2.5 border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-wider uppercase rounded hover:border-[#C9A961]/50 hover:text-[#C9A961] transition-all"
                  >
                    <ExternalLink size={12} /> Map
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>

        {filteredStores.length === 0 && (
          <div className="text-center py-16">
            <MapPin size={48} className="text-[#3E2723] mx-auto mb-4" />
            <p className="text-[#8B7355] font-serif text-lg mb-2">No locations found</p>
            <p className="text-[#5A4A3A] font-serif text-sm">Try a different search term.</p>
            <button onClick={() => setSearchQuery('')} className="mt-4 text-[#C9A961] font-serif text-sm hover:underline">Clear search</button>
          </div>
        )}
      </section>

      {/* Become a Retailer CTA */}
      <section className="py-16 bg-[#1A1A1A] border-t border-[#3E2723]/30 text-center">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="font-serif text-2xl text-white mb-4">Want to Carry <span className="text-[#C9A961]">Webb's Cigars?</span></h2>
          <p className="text-[#8B7355] font-serif mb-6">Interested in becoming an authorized Webb's Cigars retailer? Contact our wholesale team.</p>
          <a href="/wholesale" className="inline-flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all">
            WHOLESALE INQUIRIES
          </a>
        </div>
      </section>

      <Footer />
    </div>
  );
}
