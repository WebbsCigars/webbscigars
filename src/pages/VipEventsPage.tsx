import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useCart } from '@/contexts/CartContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import SEOHead from '@/components/SEOHead';
import { toast } from 'sonner';
import {
  Calendar, MapPin, Clock, Users, Crown, Sparkles, ArrowRight,
  Lock, Star, ChevronRight, X, Loader2, CheckCircle, Wine, Music,
  CreditCard, ArrowLeft, Shield, Mail, Copy, ListOrdered, AlertCircle,
  ShoppingCart, Minus, Plus
} from 'lucide-react';

interface VipEvent {
  id: string;
  title: string;
  slug: string;
  description: string;
  long_description: string;
  event_date: string;
  end_date: string;
  location: string;
  address: string;
  image_url: string;
  event_type: string;
  capacity: number;
  rsvp_count: number;
  is_members_only: boolean;
  is_featured: boolean;
  status: string;
  price: number;
  tags: string[];
}

function EventTypeBadge({ type }: { type: string }) {
  const config: Record<string, { label: string; bg: string; text: string; border: string }> = {
    'in-person': { label: 'In Person', bg: 'bg-emerald-900/20', text: 'text-emerald-400', border: 'border-emerald-500/20' },
    'private': { label: 'Private', bg: 'bg-purple-900/20', text: 'text-purple-400', border: 'border-purple-500/20' },
    'virtual': { label: 'Virtual', bg: 'bg-blue-900/20', text: 'text-blue-400', border: 'border-blue-500/20' },
  };
  const c = config[type] || config['in-person'];
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-serif font-semibold tracking-wider uppercase ${c.bg} border ${c.border} ${c.text}`}>
      {type === 'private' && <Lock size={10} />}
      {c.label}
    </span>
  );
}

/* ─── Add to Cart Widget for Paid Events ─── */
function EventAddToCart({ event }: { event: VipEvent }) {
  const { addToCart, cart } = useCart();
  const navigate = useNavigate();
  const [guests, setGuests] = useState(1);

  const existingInCart = cart.find(i => i.product_id === `event-${event.id}` && i.item_type === 'event');
  const spotsLeft = event.capacity ? event.capacity - (event.rsvp_count || 0) : null;
  const maxGuests = spotsLeft !== null ? Math.min(4, spotsLeft) : 4;

  const handleAddToCart = () => {
    addToCart({
      product_id: `event-${event.id}`,
      name: event.title,
      price: event.price,
      item_type: 'event',
      sku: `EVENT-${event.id.slice(0, 8).toUpperCase()}`,
      image: event.image_url || undefined,
      metadata: {
        event_id: event.id,
        event_title: event.title,
        event_date: event.event_date,
        end_date: event.end_date,
        location: event.location,
        address: event.address,
        event_type: event.event_type,
        is_members_only: event.is_members_only,
        image_url: event.image_url,
      },
    }, guests);

    toast.success(`${event.title} added to cart`, {
      description: `${guests} ${guests === 1 ? 'guest' : 'guests'} · $${((event.price * guests) / 100).toFixed(2)}`,
      action: {
        label: 'Checkout',
        onClick: () => navigate('/checkout'),
      },
    });
  };

  if (existingInCart) {
    return (
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate('/cart')}
          className="px-5 py-2.5 font-serif font-bold text-xs tracking-[0.15em] uppercase rounded-lg transition-all flex items-center gap-2 bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-600/30"
        >
          <CheckCircle size={14} /> In Cart ({existingInCart.quantity} {existingInCart.quantity === 1 ? 'guest' : 'guests'})
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {/* Guest selector */}
      <div className="flex items-center gap-1 border border-[#3E2723] rounded-lg bg-[#0D0D0D] px-1">
        <button
          onClick={() => setGuests(Math.max(1, guests - 1))}
          className="p-1.5 text-[#8B7355] hover:text-[#C9A961] transition-colors"
        >
          <Minus size={12} />
        </button>
        <span className="text-[#D4C5A9] font-serif text-sm w-5 text-center">{guests}</span>
        <button
          onClick={() => setGuests(Math.min(maxGuests, guests + 1))}
          className="p-1.5 text-[#8B7355] hover:text-[#C9A961] transition-colors"
        >
          <Plus size={12} />
        </button>
      </div>

      <button
        onClick={handleAddToCart}
        className="px-5 py-2.5 font-serif font-bold text-xs tracking-[0.15em] uppercase rounded-lg transition-all flex items-center gap-2 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] hover:from-[#D4B872] hover:to-[#B8994D]"
      >
        <ShoppingCart size={14} /> Add · ${((event.price * guests) / 100).toFixed(0)}
      </button>
    </div>
  );
}

/* ─── Waitlist Modal ─── */
function WaitlistModal({ event, onClose }: { event: VipEvent; onClose: () => void }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', guests: 1 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [position, setPosition] = useState<number | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim()) { setError('Name and email are required.'); return; }
    setLoading(true);

    try {
      const { data: existing } = await supabase
        .from('vip_event_waitlist')
        .select('id, position')
        .eq('event_id', event.id)
        .eq('email', form.email.toLowerCase().trim())
        .eq('status', 'waiting')
        .maybeSingle();

      if (existing) { setPosition(existing.position); setSuccess(true); setLoading(false); return; }

      const { data: lastEntry } = await supabase
        .from('vip_event_waitlist')
        .select('position')
        .eq('event_id', event.id)
        .order('position', { ascending: false })
        .limit(1)
        .maybeSingle();

      const nextPosition = (lastEntry?.position || 0) + 1;

      const { error: insertError } = await supabase
        .from('vip_event_waitlist')
        .insert({
          event_id: event.id,
          name: form.name.trim(),
          email: form.email.toLowerCase().trim(),
          phone: form.phone.trim() || null,
          guests: form.guests,
          position: nextPosition,
          status: 'waiting',
        });

      if (insertError) { setError('Something went wrong. Please try again.'); }
      else { setPosition(nextPosition); setSuccess(true); }
    } catch { setError('Something went wrong. Please try again.'); }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#1A1A1A] border border-[#3E2723] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-4 text-[#5A4A3A] hover:text-[#D4C5A9] z-10"><X size={20} /></button>

        {success && position !== null ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/30 flex items-center justify-center mx-auto mb-6">
              <ListOrdered size={32} className="text-[#C9A961]" />
            </div>
            <h3 className="font-serif text-2xl text-white mb-3">You're on the Waitlist</h3>
            <p className="text-[#8B7355] font-serif text-sm mb-6">
              Position <span className="text-[#C9A961] font-bold text-2xl">#{position}</span> for {event.title}
            </p>
            <button onClick={onClose} className="px-8 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg">Done</button>
          </div>
        ) : (
          <>
            <div className="p-6 border-b border-[#3E2723]/50">
              <div className="flex items-center gap-2 mb-2">
                <ListOrdered size={14} className="text-[#C9A961]" />
                <p className="text-[#C9A961] font-serif text-[10px] tracking-[0.4em] uppercase">Waitlist</p>
              </div>
              <h3 className="font-serif text-xl text-white mb-2">{event.title}</h3>
              <p className="text-[#8B7355] font-serif text-sm">This event is sold out. Join the waitlist to be notified.</p>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Full Name *" required
                className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] px-4 py-3 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60" />
              <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="Email *" required
                className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] px-4 py-3 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60" />
              <div className="grid grid-cols-2 gap-4">
                <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="Phone (optional)"
                  className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] px-4 py-3 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60" />
                <select value={form.guests} onChange={e => setForm({ ...form, guests: parseInt(e.target.value) })}
                  className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] px-4 py-3 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60">
                  {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n} {n === 1 ? 'Guest' : 'Guests'}</option>)}
                </select>
              </div>
              {error && <p className="text-red-400 font-serif text-xs">{error}</p>}
              <button type="submit" disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg disabled:opacity-50 flex items-center justify-center gap-2">
                {loading ? <><Loader2 size={16} className="animate-spin" /> Joining...</> : <><ListOrdered size={16} /> Join Waitlist</>}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

/* ─── Free Event RSVP Modal ─── */
function FreeRSVPModal({ event, onClose }: { event: VipEvent; onClose: () => void }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', guests: 1, notes: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [confirmationNumber, setConfirmationNumber] = useState('');

  const spotsLeft = event.capacity ? event.capacity - (event.rsvp_count || 0) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim()) { setError('Name and email are required.'); return; }
    if (spotsLeft !== null && form.guests > spotsLeft) { setError(`Only ${spotsLeft} spot${spotsLeft !== 1 ? 's' : ''} remaining.`); return; }
    setLoading(true);

    try {
      const { data: rsvpData, error: rsvpError } = await supabase
        .from('vip_event_rsvps')
        .insert({
          event_id: event.id,
          name: form.name.trim(),
          email: form.email.toLowerCase().trim(),
          phone: form.phone.trim() || null,
          guests: form.guests,
          notes: form.notes.trim() || null,
          status: 'confirmed',
          amount_paid: 0,
        })
        .select('id')
        .single();

      if (rsvpError) { setError('Something went wrong. Please try again.'); }
      else {
        await supabase.from('vip_events').update({ rsvp_count: (event.rsvp_count || 0) + form.guests }).eq('id', event.id);
        if (rsvpData?.id) setConfirmationNumber(`WC-${rsvpData.id.slice(0, 8).toUpperCase()}`);
        setSuccess(true);

        // Send confirmation email
        if (rsvpData?.id) {
          supabase.functions.invoke('send-rsvp-confirmation', {
            body: {
              rsvpId: rsvpData.id,
              guestName: form.name.trim(),
              guestEmail: form.email.toLowerCase().trim(),
              guests: form.guests,
              amountPaid: 0,
              eventTitle: event.title,
              eventDate: event.event_date,
              endDate: event.end_date || null,
              location: event.location,
              address: event.address,
              eventType: event.event_type,
              isMembersOnly: event.is_members_only,
              eventImageUrl: event.image_url,
            },
          }).catch(() => {});
        }
      }
    } catch { setError('Something went wrong. Please try again.'); }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#1A1A1A] border border-[#3E2723] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-4 text-[#5A4A3A] hover:text-[#D4C5A9] z-10"><X size={20} /></button>

        {success ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto mb-6">
              <CheckCircle size={32} className="text-emerald-400" />
            </div>
            <h3 className="font-serif text-2xl text-white mb-3">You're on the List</h3>
            <p className="text-[#8B7355] font-serif text-sm mb-4">
              RSVP confirmed for <span className="text-[#C9A961]">{event.title}</span>
            </p>
            {confirmationNumber && (
              <div className="bg-[#0D0D0D] border border-[#3E2723] rounded-xl p-5 mb-5">
                <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.3em] uppercase mb-1.5">Confirmation</p>
                <p className="text-[#C9A961] font-serif text-2xl font-bold tracking-[0.15em]">{confirmationNumber}</p>
              </div>
            )}
            <div className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-4 mb-5 text-left space-y-2.5">
              <div className="flex items-center gap-2.5 text-xs font-serif">
                <Calendar size={13} className="text-[#C9A961]" />
                <span className="text-[#D4C5A9]">{new Date(event.event_date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs font-serif">
                <MapPin size={13} className="text-[#C9A961]" />
                <span className="text-[#D4C5A9]">{event.location}{event.address ? ` — ${event.address}` : ''}</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs font-serif">
                <Users size={13} className="text-[#C9A961]" />
                <span className="text-[#D4C5A9]">{form.guests} {form.guests === 1 ? 'Guest' : 'Guests'}</span>
              </div>
            </div>
            <button onClick={onClose} className="px-8 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg">Done</button>
          </div>
        ) : (
          <>
            <div className="p-6 border-b border-[#3E2723]/50">
              <p className="text-[#C9A961] font-serif text-[10px] tracking-[0.4em] uppercase mb-2">RSVP</p>
              <h3 className="font-serif text-xl text-white mb-2">{event.title}</h3>
              <div className="flex flex-wrap items-center gap-4 text-[#8B7355] font-serif text-xs">
                <span className="flex items-center gap-1.5"><Calendar size={12} className="text-[#C9A961]" />{new Date(event.event_date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
                <span className="flex items-center gap-1.5"><MapPin size={12} className="text-[#C9A961]" />{event.location}</span>
              </div>
              <p className="text-emerald-400 font-serif text-lg font-bold mt-2">FREE</p>
              {spotsLeft !== null && spotsLeft <= 10 && spotsLeft > 0 && (
                <p className="text-amber-400 font-serif text-xs mt-1">Only {spotsLeft} spot{spotsLeft !== 1 ? 's' : ''} remaining</p>
              )}
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Full Name *" required
                className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] px-4 py-3 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60" />
              <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="Email *" required
                className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] px-4 py-3 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60" />
              <div className="grid grid-cols-2 gap-4">
                <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="Phone (optional)"
                  className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] px-4 py-3 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60" />
                <select value={form.guests} onChange={e => setForm({ ...form, guests: parseInt(e.target.value) })}
                  className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] px-4 py-3 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60">
                  {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n} {n === 1 ? 'Guest' : 'Guests'}</option>)}
                </select>
              </div>
              <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Special requests (optional)" rows={2}
                className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] px-4 py-3 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60 resize-none" />
              {error && <p className="text-red-400 font-serif text-xs">{error}</p>}
              <button type="submit" disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg disabled:opacity-50 flex items-center justify-center gap-2">
                {loading ? <><Loader2 size={16} className="animate-spin" /> Submitting...</> : <><CheckCircle size={16} /> Confirm RSVP</>}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}


/* ─── Main VIP Events Page ─── */
export default function VipEventsPage() {
  const [events, setEvents] = useState<VipEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [freeRsvpEvent, setFreeRsvpEvent] = useState<VipEvent | null>(null);
  const [waitlistEvent, setWaitlistEvent] = useState<VipEvent | null>(null);
  const [expandedEvent, setExpandedEvent] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [waitlistCounts, setWaitlistCounts] = useState<Record<string, number>>({});

  const fetchEvents = async () => {
    const { data, error } = await supabase
      .from('vip_events')
      .select('*')
      .in('status', ['upcoming', 'sold-out'])
      .order('event_date', { ascending: true });

    if (data) {
      setEvents(data);
      const soldOutIds = data.filter(e => e.status === 'sold-out' || (e.capacity && e.capacity - (e.rsvp_count || 0) <= 0)).map(e => e.id);
      if (soldOutIds.length > 0) {
        const { data: waitlistData } = await supabase
          .from('vip_event_waitlist')
          .select('event_id')
          .in('event_id', soldOutIds)
          .eq('status', 'waiting');
        if (waitlistData) {
          const counts: Record<string, number> = {};
          waitlistData.forEach(w => { counts[w.event_id] = (counts[w.event_id] || 0) + 1; });
          setWaitlistCounts(counts);
        }
      }
    }
    if (error) console.error('Events fetch error:', error);
    setLoading(false);
  };

  useEffect(() => { fetchEvents(); }, []);

  const featuredEvent = events.find(e => e.is_featured);
  const filteredEvents = events.filter(e => {
    if (filter === 'all') return true;
    if (filter === 'free') return e.price === 0;
    if (filter === 'members') return e.is_members_only;
    return e.event_type === filter;
  });

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return {
      month: d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
      day: d.getDate().toString(),
      weekday: d.toLocaleDateString('en-US', { weekday: 'long' }),
      time: d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
      full: d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    };
  };

  const formatTimeRange = (start: string, end: string) => {
    const s = new Date(start);
    const e = new Date(end);
    return `${s.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} – ${e.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
  };

  const handleModalClose = () => {
    setFreeRsvpEvent(null);
    setWaitlistEvent(null);
    fetchEvents();
  };

  const handleEventAction = (event: VipEvent) => {
    if (event.price === 0) {
      setFreeRsvpEvent(event);
    }
    // Paid events use the inline Add to Cart widget — no modal needed
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <SEOHead
        title="VIP Events | Webb's Cigars"
        description="Exclusive in-person and private cigar events in Houston. Join us for tastings, pairing dinners, and members-only experiences."
      />
      <Header />
      <CartDrawer />

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-28 overflow-hidden">
        <div className="absolute inset-0">
          <img src="https://d64gsuwffb70l.cloudfront.net/69af94019892aa601e15a269_1773204404605_051c90ae.png" alt="VIP Events" className="w-full h-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0D0D0D] via-[#0D0D0D]/70 to-[#0D0D0D]" />
        </div>
        <div className="relative max-w-7xl mx-auto px-6 text-center">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="h-px w-12 bg-gradient-to-r from-transparent to-[#C9A961]" />
            <p className="text-[#C9A961] font-serif text-[10px] tracking-[0.5em] uppercase">Exclusive Experiences</p>
            <div className="h-px w-12 bg-gradient-to-l from-transparent to-[#C9A961]" />
          </div>
          <h1 className="font-serif text-4xl lg:text-6xl text-white tracking-wide mb-6">VIP <span className="text-[#C9A961]">Events</span></h1>
          <p className="font-serif text-lg text-[#8B7355] max-w-2xl mx-auto leading-relaxed mb-8">
            Intimate gatherings, private tastings, and unforgettable evenings. Add event tickets to your cart alongside cigars and subscriptions.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-6 text-[#8B7355] font-serif text-sm">
            <span className="flex items-center gap-2"><Wine size={16} className="text-[#C9A961]" />Curated Pairings</span>
            <span className="flex items-center gap-2"><Music size={16} className="text-[#C9A961]" />Live Entertainment</span>
            <span className="flex items-center gap-2"><Crown size={16} className="text-[#C9A961]" />Members-Only Access</span>
            <span className="flex items-center gap-2"><ShoppingCart size={16} className="text-[#C9A961]" />One Unified Cart</span>
          </div>
        </div>
      </section>

      {/* Featured Event */}
      {featuredEvent && (() => {
        const featuredSpotsLeft = featuredEvent.capacity ? featuredEvent.capacity - (featuredEvent.rsvp_count || 0) : null;
        const featuredIsSoldOut = featuredEvent.status === 'sold-out' || (featuredSpotsLeft !== null && featuredSpotsLeft <= 0);

        return (
          <section className="max-w-7xl mx-auto px-6 -mt-8 mb-16 relative z-10">
            <div className="bg-gradient-to-br from-[#1A1A1A] to-[#141414] border border-[#C9A961]/20 rounded-2xl overflow-hidden shadow-2xl">
              <div className="grid lg:grid-cols-2">
                <div className="relative aspect-[4/3] lg:aspect-auto">
                  <img src={featuredEvent.image_url} alt={featuredEvent.title} className="w-full h-full object-cover" />
                  <div className="absolute top-4 left-4 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[10px] font-serif font-bold tracking-wider uppercase bg-[#C9A961] text-[#1A1A1A]">
                      <Sparkles size={10} /> Featured
                    </span>
                    <EventTypeBadge type={featuredEvent.event_type} />
                  </div>
                  {featuredIsSoldOut && (
                    <div className="absolute top-4 right-4">
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[10px] font-serif font-bold tracking-wider uppercase bg-red-500/20 border border-red-500/30 text-red-400">Sold Out</span>
                    </div>
                  )}
                </div>
                <div className="p-8 lg:p-12 flex flex-col justify-center">
                  {featuredEvent.is_members_only && (
                    <div className="flex items-center gap-2 mb-4">
                      <Lock size={12} className="text-[#C9A961]" />
                      <span className="text-[#C9A961] font-serif text-[10px] tracking-[0.3em] uppercase">Inner Circle Members Only</span>
                    </div>
                  )}
                  <h2 className="font-serif text-3xl lg:text-4xl text-white tracking-wide mb-4">{featuredEvent.title}</h2>
                  <p className="text-[#8B7355] font-serif text-sm leading-relaxed mb-6">{featuredEvent.description}</p>
                  <div className="grid grid-cols-2 gap-4 mb-8">
                    <div className="flex items-start gap-3">
                      <Calendar size={16} className="text-[#C9A961] mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-[#D4C5A9] font-serif text-sm">{formatDate(featuredEvent.event_date).full}</p>
                        <p className="text-[#5A4A3A] font-serif text-xs">{formatDate(featuredEvent.event_date).weekday}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Clock size={16} className="text-[#C9A961] mt-0.5 flex-shrink-0" />
                      <p className="text-[#D4C5A9] font-serif text-sm">
                        {featuredEvent.end_date ? formatTimeRange(featuredEvent.event_date, featuredEvent.end_date) : formatDate(featuredEvent.event_date).time}
                      </p>
                    </div>
                    <div className="flex items-start gap-3">
                      <MapPin size={16} className="text-[#C9A961] mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-[#D4C5A9] font-serif text-sm">{featuredEvent.location}</p>
                        <p className="text-[#5A4A3A] font-serif text-xs">{featuredEvent.address}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Users size={16} className="text-[#C9A961] mt-0.5 flex-shrink-0" />
                      <p className={`font-serif text-sm ${featuredIsSoldOut ? 'text-red-400' : 'text-[#D4C5A9]'}`}>
                        {featuredIsSoldOut ? 'Sold Out' : featuredEvent.capacity ? `${featuredSpotsLeft} spots left` : 'Open seating'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {featuredIsSoldOut ? (
                      <button onClick={() => setWaitlistEvent(featuredEvent)}
                        className="flex-1 py-3.5 border-2 border-[#C9A961]/40 text-[#C9A961] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:bg-[#C9A961]/10 flex items-center justify-center gap-2">
                        <ListOrdered size={16} /> Join Waitlist
                      </button>
                    ) : featuredEvent.price > 0 ? (
                      <EventAddToCart event={featuredEvent} />
                    ) : (
                      <button onClick={() => setFreeRsvpEvent(featuredEvent)}
                        className="flex-1 py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg flex items-center justify-center gap-2">
                        RSVP Now <ArrowRight size={16} />
                      </button>
                    )}
                    <div className="text-right">
                      {featuredEvent.price > 0 ? (
                        <>
                          <p className="text-[#C9A961] font-serif text-2xl font-bold">${(featuredEvent.price / 100).toFixed(0)}</p>
                          <p className="text-[#5A4A3A] font-serif text-[10px]">per person</p>
                        </>
                      ) : (
                        <>
                          <p className="text-emerald-400 font-serif text-lg font-bold">FREE</p>
                          <p className="text-[#5A4A3A] font-serif text-[10px]">for members</p>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Filters */}
      <section className="max-w-7xl mx-auto px-6 mb-10">
        <div className="flex items-center gap-3 overflow-x-auto pb-2">
          {[
            { key: 'all', label: 'All Events' },
            { key: 'in-person', label: 'In Person' },
            { key: 'private', label: 'Private' },
            { key: 'members', label: 'Members Only' },
            { key: 'free', label: 'Free' },
          ].map(f => (
            <button key={f.key} onClick={() => setFilter(f.key)}
              className={`px-5 py-2.5 rounded-full font-serif text-xs tracking-wider whitespace-nowrap transition-all border ${
                filter === f.key
                  ? 'bg-[#C9A961]/10 border-[#C9A961]/30 text-[#C9A961]'
                  : 'bg-transparent border-[#3E2723] text-[#8B7355] hover:text-[#D4C5A9] hover:border-[#5A4A3A]'
              }`}>
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {/* Events Grid */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <div className="flex items-center justify-between mb-8">
          <h2 className="font-serif text-2xl text-white tracking-wide">Upcoming Events</h2>
          <p className="text-[#5A4A3A] font-serif text-sm">{filteredEvents.length} event{filteredEvents.length !== 1 ? 's' : ''}</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={32} className="text-[#C9A961] animate-spin" />
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="text-center py-20">
            <Calendar size={48} className="text-[#3E2723] mx-auto mb-4" />
            <p className="text-[#5A4A3A] font-serif text-lg mb-2">No events found</p>
            <p className="text-[#3E2723] font-serif text-sm">Check back soon for new events.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredEvents.map(event => {
              const date = formatDate(event.event_date);
              const isExpanded = expandedEvent === event.id;
              const spotsLeft = event.capacity ? event.capacity - (event.rsvp_count || 0) : null;
              const isSoldOut = event.status === 'sold-out' || (spotsLeft !== null && spotsLeft <= 0);
              const eventWaitlistCount = waitlistCounts[event.id] || 0;

              return (
                <div key={event.id}
                  className={`bg-[#1A1A1A] border rounded-xl overflow-hidden transition-all hover:border-[#3E2723] ${
                    event.is_featured ? 'border-[#C9A961]/20' : 'border-[#3E2723]/50'
                  }`}>
                  <div className="grid md:grid-cols-[200px_1fr] lg:grid-cols-[280px_1fr]">
                    <div className="relative aspect-[16/9] md:aspect-auto">
                      <img src={event.image_url} alt={event.title} className="w-full h-full object-cover" />
                      <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                        <EventTypeBadge type={event.event_type} />
                        {event.is_members_only && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-serif font-semibold tracking-wider uppercase bg-[#C9A961]/20 border border-[#C9A961]/30 text-[#C9A961]">
                            <Crown size={10} /> Members
                          </span>
                        )}
                      </div>
                      <div className="absolute bottom-3 left-3 bg-[#0D0D0D]/90 backdrop-blur-sm border border-[#3E2723] rounded-lg px-3 py-2 text-center">
                        <p className="text-[#C9A961] font-serif text-[10px] tracking-wider font-bold">{date.month}</p>
                        <p className="text-white font-serif text-2xl font-bold leading-none">{date.day}</p>
                      </div>
                      {isSoldOut && (
                        <div className="absolute top-3 right-3">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-serif font-bold tracking-wider uppercase bg-red-500/20 border border-red-500/30 text-red-400">Sold Out</span>
                        </div>
                      )}
                    </div>

                    <div className="p-6">
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div>
                          <h3 className="font-serif text-xl text-white tracking-wide mb-1">{event.title}</h3>
                          <p className="text-[#8B7355] font-serif text-sm leading-relaxed">{event.description}</p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          {event.price > 0 ? (
                            <>
                              <p className="text-[#C9A961] font-serif text-xl font-bold">${(event.price / 100).toFixed(0)}</p>
                              <p className="text-[#5A4A3A] font-serif text-[10px]">per person</p>
                            </>
                          ) : (
                            <p className="text-emerald-400 font-serif text-lg font-bold">FREE</p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 mb-4 text-[#8B7355] font-serif text-xs">
                        <span className="flex items-center gap-1.5"><Calendar size={12} className="text-[#C9A961]" />{date.weekday}, {date.full}</span>
                        <span className="flex items-center gap-1.5"><Clock size={12} className="text-[#C9A961]" />{event.end_date ? formatTimeRange(event.event_date, event.end_date) : date.time}</span>
                        <span className="flex items-center gap-1.5"><MapPin size={12} className="text-[#C9A961]" />{event.location}</span>
                        {spotsLeft !== null && (
                          <span className={`flex items-center gap-1.5 ${isSoldOut ? 'text-red-400' : spotsLeft <= 5 ? 'text-amber-400' : ''}`}>
                            <Users size={12} className={isSoldOut ? 'text-red-400' : spotsLeft <= 5 ? 'text-amber-400' : 'text-[#C9A961]'} />
                            {isSoldOut ? <>Sold Out{eventWaitlistCount > 0 && <span className="text-[#5A4A3A] ml-1">({eventWaitlistCount} on waitlist)</span>}</> : `${spotsLeft} spots left`}
                          </span>
                        )}
                      </div>

                      {isExpanded && event.long_description && (
                        <div className="mb-4 p-4 bg-[#0D0D0D] rounded-lg border border-[#3E2723]/30">
                          <p className="text-[#D4C5A9] font-serif text-sm leading-relaxed">{event.long_description}</p>
                          {event.tags && event.tags.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-3">
                              {event.tags.map(tag => (
                                <span key={tag} className="px-2 py-0.5 rounded-full bg-[#3E2723]/30 text-[#8B7355] font-serif text-[10px] tracking-wider">{tag}</span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex items-center gap-3">
                        {isSoldOut ? (
                          <button onClick={() => setWaitlistEvent(event)}
                            className="px-6 py-2.5 font-serif font-bold text-xs tracking-[0.15em] uppercase rounded-lg transition-all flex items-center gap-2 border-2 border-[#C9A961]/40 text-[#C9A961] hover:bg-[#C9A961]/10">
                            <ListOrdered size={14} /> Join Waitlist
                          </button>
                        ) : event.price > 0 ? (
                          <EventAddToCart event={event} />
                        ) : (
                          <button onClick={() => setFreeRsvpEvent(event)}
                            className="px-6 py-2.5 font-serif font-bold text-xs tracking-[0.15em] uppercase rounded-lg transition-all flex items-center gap-2 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] hover:from-[#D4B872] hover:to-[#B8994D]">
                            RSVP Now <ArrowRight size={14} />
                          </button>
                        )}
                        <button onClick={() => setExpandedEvent(isExpanded ? null : event.id)}
                          className="px-4 py-2.5 border border-[#3E2723] text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-xs tracking-wider rounded-lg transition-all flex items-center gap-1.5">
                          {isExpanded ? 'Less Info' : 'More Details'}
                          <ChevronRight size={14} className={`transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* CTA Section */}
      <section className="border-t border-[#3E2723]/30">
        <div className="max-w-7xl mx-auto px-6 py-20 text-center">
          <div className="max-w-2xl mx-auto">
            <div className="w-16 h-16 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center mx-auto mb-6">
              <Crown size={28} className="text-[#C9A961]" />
            </div>
            <h2 className="font-serif text-3xl text-white tracking-wide mb-4">Want <span className="text-[#C9A961]">Priority Access</span>?</h2>
            <p className="text-[#8B7355] font-serif text-sm leading-relaxed mb-8">
              Inner Circle members get early access to all events, exclusive members-only tastings, and priority booking.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/rewards" className="px-8 py-3.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg flex items-center gap-2 group">
                Join the Inner Circle <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link to="/contact" className="px-8 py-3.5 border border-[#3E2723] text-[#D4C5A9] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-xs tracking-[0.2em] uppercase rounded-lg transition-all">
                Host a Private Event
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Modals */}
      {freeRsvpEvent && <FreeRSVPModal event={freeRsvpEvent} onClose={handleModalClose} />}
      {waitlistEvent && <WaitlistModal event={waitlistEvent} onClose={handleModalClose} />}

      <Footer />
    </div>
  );
}
