import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import SEOHead from '@/components/SEOHead';
import { cigarProducts } from '@/data/products';
import { Star, Send, Check, Camera, Quote } from 'lucide-react';

// Static fallback reviews
const staticReviews = [
  { id: 's1', customer_name: 'Marcus T.', cigar_name: "Webb's 72 Maduro", rating: 5, review_text: 'The best large ring cigar I\'ve ever smoked. The entubado technique really makes a difference — the draw is effortless and the burn is incredibly even. Dark chocolate and espresso notes throughout. This is my go-to cigar.', created_at: '2025-11-15' },
  { id: 's2', customer_name: 'James W.', cigar_name: "Webb's 72 Biker's Cut", rating: 5, review_text: 'As a rider, this cigar was made for me. Full-bodied, bold, and it holds up on the road. The Corojo wrapper delivers serious pepper and leather. No apologies needed.', created_at: '2025-10-22' },
  { id: 's3', customer_name: 'David R.', cigar_name: "Webb's 72 Barrel Reserve", rating: 5, review_text: 'The bourbon barrel aging adds an incredible dimension. You can taste the vanilla and caramel from the barrel. Paired it with Blanton\'s and it was a perfect evening.', created_at: '2025-09-18' },
  { id: 's4', customer_name: 'Robert L.', cigar_name: "Webb's 72 Connecticut", rating: 4, review_text: 'Smooth and creamy — perfect for a Sunday morning smoke. The Connecticut wrapper is silky and the draw is effortless. Great introduction to the Webb\'s line.', created_at: '2025-08-30' },
  { id: 's5', customer_name: 'Carlos M.', cigar_name: "Webb's 72 Habano", rating: 5, review_text: 'This reminds me of the cigars my grandfather used to smoke in Cuba. The Habano wrapper has real character — spicy, earthy, and complex. Webb\'s nailed the Cuban character.', created_at: '2025-08-12' },
  { id: 's6', customer_name: 'Anthony K.', cigar_name: "Webb's 72 Midnight Ride", rating: 5, review_text: 'Dark, intense, and absolutely addictive. The double-fermented Broadleaf wrapper is something special. Smoked it with Diplomatico rum and it was transcendent.', created_at: '2025-07-25' },
];

export default function ExperiencePage() {
  const [dbReviews, setDbReviews] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: '', product_id: '', rating: 5, review: '' });

  useEffect(() => {
    const fetchData = async () => {
      const [{ data: reviewData }, { data: productData }] = await Promise.all([
        supabase.from('ecom_reviews').select('*').eq('status', 'approved').order('created_at', { ascending: false }),
        supabase.from('ecom_products').select('id, name').eq('status', 'active').eq('product_type', 'Cigars').order('name'),
      ]);
      if (reviewData) setDbReviews(reviewData);
      if (productData && productData.length > 0) setProducts(productData);
      setLoading(false);
    };
    fetchData();
  }, []);

  const reviews = dbReviews.length > 0 ? dbReviews : staticReviews;
  const productOptions = products.length > 0 ? products : cigarProducts.map(p => ({ id: p.id, name: p.name }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.product_id || !form.review) return;
    setSubmitting(true);

    const selectedProduct = productOptions.find(p => p.id === form.product_id);
    try {
      await supabase.from('ecom_reviews').insert({
        product_id: form.product_id,
        customer_name: form.name,
        rating: form.rating,
        review_text: form.review,
        cigar_name: selectedProduct?.name || '',
        approved: false,
        status: 'pending',
      });
    } catch (err) {
      console.error('Review submit error:', err);
    }

    setSubmitting(false);
    setSubmitted(true);
  };

  const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '0';

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <SEOHead
        title="Customer Experience | Reviews & Tasting Notes"
        description="Read reviews and tasting notes from Webb's Cigars customers. Share your own cigar experience with our community of aficionados."
        canonicalPath="/experience"
      />
      <Header />
      <CartDrawer />

      {/* Hero */}
      <section className="pt-28 lg:pt-36 pb-12 max-w-7xl mx-auto px-6">
        <p className="text-[#C9A961] font-serif text-xs tracking-[0.5em] uppercase mb-3">FROM OUR COMMUNITY</p>
        <h1 className="font-serif text-3xl lg:text-5xl text-white tracking-wide mb-4">
          The Webb's <span className="text-[#C9A961]">Experience</span>
        </h1>
        <p className="font-serif text-lg text-[#8B7355] max-w-2xl mb-4">
          Hear from fellow aficionados and share your own Webb's cigar experience. Reviews, tasting notes, and photos from our community.
        </p>
        <div className="w-16 h-[1px] bg-[#C9A961] mt-4" />
      </section>

      {/* Stats */}
      {reviews.length > 0 && (
        <div className="max-w-7xl mx-auto px-6 mb-12">
          <div className="flex items-center gap-6 pb-8 border-b border-[#3E2723]/50">
            <div className="flex items-center gap-3">
              <span className="text-[#C9A961] font-serif text-4xl font-bold">{avgRating}</span>
              <div>
                <div className="flex gap-0.5">
                  {[1,2,3,4,5].map(n => (
                    <Star key={n} size={16} className={n <= Math.round(Number(avgRating)) ? 'text-[#C9A961] fill-[#C9A961]' : 'text-[#3E2723]'} />
                  ))}
                </div>
                <p className="text-[#8B7355] text-xs font-serif mt-0.5">{reviews.length} reviews</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reviews Grid */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-20">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6 animate-pulse">
                <div className="h-4 bg-[#3E2723]/30 rounded w-1/3 mb-3" />
                <div className="h-3 bg-[#3E2723]/30 rounded w-1/2 mb-4" />
                <div className="space-y-2">
                  <div className="h-3 bg-[#3E2723]/30 rounded" />
                  <div className="h-3 bg-[#3E2723]/30 rounded w-4/5" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-20">
            {reviews.map((review) => (
              <div key={review.id} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6 hover:border-[#C9A961]/30 transition-all luxury-card">
                <Quote size={20} className="text-[#C9A961]/20 mb-3" />
                <div className="flex items-center gap-1 mb-3">
                  {[1,2,3,4,5].map(n => (
                    <Star key={n} size={14} className={n <= review.rating ? 'text-[#C9A961] fill-[#C9A961]' : 'text-[#3E2723]'} />
                  ))}
                </div>
                <h3 className="text-[#C9A961] font-serif text-sm mb-2">{review.cigar_name}</h3>
                <p className="text-[#8B7355] font-serif text-sm leading-relaxed mb-4">"{review.review_text}"</p>
                <div className="flex justify-between items-center pt-3 border-t border-[#3E2723]/50">
                  <span className="text-[#D4C5A9] font-serif text-sm">{review.customer_name}</span>
                  <span className="text-[#5A4A3A] text-xs font-serif">
                    {new Date(review.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Submit Review */}
        <div className="max-w-lg mx-auto">
          <div className="text-center mb-8">
            <h2 className="font-serif text-2xl text-white mb-2">Share Your <span className="text-[#C9A961]">Experience</span></h2>
            <p className="text-[#5A4A3A] font-serif text-sm">Submit your review, tasting notes, and photos. Reviews are published after approval.</p>
          </div>

          {submitted ? (
            <div className="bg-[#1A1A1A] border border-[#C9A961]/30 rounded-lg p-8 text-center">
              <div className="w-16 h-16 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/30 flex items-center justify-center mx-auto mb-4">
                <Check size={32} className="text-[#C9A961]" />
              </div>
              <h3 className="text-[#C9A961] font-serif text-xl mb-2">Thank You</h3>
              <p className="text-[#8B7355] font-serif">Your review has been submitted and will appear after approval.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-8 space-y-4">
              <div>
                <label className="text-[#8B7355] font-serif text-xs tracking-wider uppercase block mb-2">Your Name</label>
                <input placeholder="Your Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] transition-colors" />
              </div>
              <div>
                <label className="text-[#8B7355] font-serif text-xs tracking-wider uppercase block mb-2">Cigar</label>
                <select value={form.product_id} onChange={e => setForm({ ...form, product_id: e.target.value })} required
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961]">
                  <option value="">Select a cigar</option>
                  {productOptions.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[#8B7355] font-serif text-xs tracking-wider uppercase block mb-2">Rating</label>
                <div className="flex gap-2">
                  {[1,2,3,4,5].map(n => (
                    <button key={n} type="button" onClick={() => setForm({ ...form, rating: n })}>
                      <Star size={28} className={`transition-colors ${n <= form.rating ? 'text-[#C9A961] fill-[#C9A961]' : 'text-[#3E2723] hover:text-[#C9A961]/50'}`} />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[#8B7355] font-serif text-xs tracking-wider uppercase block mb-2">Your Experience & Tasting Notes</label>
                <textarea placeholder="Share your tasting notes, pairing experience, and what you loved about this cigar..." value={form.review} onChange={e => setForm({ ...form, review: e.target.value })} required rows={5}
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded focus:outline-none focus:border-[#C9A961] resize-none transition-colors" />
              </div>
              <button type="submit" disabled={submitting}
                className="w-full py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                <Send size={16} /> {submitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
