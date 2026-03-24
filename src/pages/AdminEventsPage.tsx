import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/AdminLayout';
import EventEditorModal from '@/components/admin/EventEditorModal';
import {
  Calendar, Users, Loader2, Search, RefreshCw, ChevronDown, ChevronUp,
  Mail, Phone, Clock, MapPin, ListOrdered, Bell, CheckCircle, XCircle,
  AlertCircle, Sparkles, Crown, CreditCard, Download, ArrowUpRight,
  UserX, UserCheck, Send, Eye, EyeOff, Hash, Plus, Pencil, Settings
} from 'lucide-react';

interface VipEvent {
  id: string;
  title: string;
  slug: string;
  description: string;
  long_description?: string;
  event_date: string;
  end_date: string;
  location: string;
  address: string;
  image_url?: string;
  event_type: string;
  capacity: number;
  rsvp_count: number;
  is_members_only: boolean;
  is_featured: boolean;
  status: string;
  price: number;
  tags?: string[];
}

interface WaitlistEntry {
  id: string;
  event_id: string;
  name: string;
  email: string;
  phone: string | null;
  guests: number;
  position: number;
  status: string;
  created_at: string;
  notified_at: string | null;
  expires_at: string | null;
}

interface RSVPEntry {
  id: string;
  event_id: string;
  name: string;
  email: string;
  phone: string | null;
  guests: number;
  status: string;
  notes: string | null;
  stripe_payment_intent_id: string | null;
  amount_paid: number;
  created_at: string;
}

export default function AdminEventsPage() {
  const [events, setEvents] = useState<VipEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedEvent, setExpandedEvent] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Record<string, 'rsvps' | 'waitlist' | 'settings'>>({});
  const [rsvps, setRsvps] = useState<Record<string, RSVPEntry[]>>({});
  const [waitlists, setWaitlists] = useState<Record<string, WaitlistEntry[]>>({});
  const [loadingDetails, setLoadingDetails] = useState<Record<string, boolean>>({});
  const [notifyingId, setNotifyingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [editorEvent, setEditorEvent] = useState<VipEvent | null | 'new'>(null);

  // Inline capacity editing
  const [editingCapacity, setEditingCapacity] = useState<string | null>(null);
  const [capacityValue, setCapacityValue] = useState<number>(0);
  const [savingCapacity, setSavingCapacity] = useState(false);

  const fetchEvents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('vip_events')
      .select('*')
      .order('event_date', { ascending: false });

    if (data) setEvents(data);
    if (error) console.error('Events fetch error:', error);
    setLoading(false);
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEventDetails = async (eventId: string) => {
    setLoadingDetails(prev => ({ ...prev, [eventId]: true }));

    const [rsvpResult, waitlistResult] = await Promise.all([
      supabase
        .from('vip_event_rsvps')
        .select('*')
        .eq('event_id', eventId)
        .order('created_at', { ascending: false }),
      supabase
        .from('vip_event_waitlist')
        .select('*')
        .eq('event_id', eventId)
        .order('position', { ascending: true }),
    ]);

    if (rsvpResult.data) setRsvps(prev => ({ ...prev, [eventId]: rsvpResult.data }));
    if (waitlistResult.data) setWaitlists(prev => ({ ...prev, [eventId]: waitlistResult.data }));
    setLoadingDetails(prev => ({ ...prev, [eventId]: false }));
  };

  const toggleEvent = (eventId: string) => {
    if (expandedEvent === eventId) {
      setExpandedEvent(null);
    } else {
      setExpandedEvent(eventId);
      fetchEventDetails(eventId);
      if (!activeTab[eventId]) {
        setActiveTab(prev => ({ ...prev, [eventId]: 'rsvps' }));
      }
    }
  };

  const handleNotifyWaitlistGuest = async (entry: WaitlistEntry, event: VipEvent) => {
    setNotifyingId(entry.id);
    try {
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 48);

      await supabase
        .from('vip_event_waitlist')
        .update({
          status: 'offered',
          notified_at: new Date().toISOString(),
          expires_at: expiresAt.toISOString(),
        })
        .eq('id', entry.id);

      await supabase.functions.invoke('send-waitlist-notification', {
        body: {
          guestName: entry.name,
          guestEmail: entry.email,
          guests: entry.guests,
          position: entry.position,
          eventTitle: event.title,
          eventDate: event.event_date,
          endDate: event.end_date,
          location: event.location,
          address: event.address,
          eventType: event.event_type,
          spotsAvailable: 1,
          expiresInHours: 48,
        },
      });

      fetchEventDetails(event.id);
    } catch (err) {
      console.error('Notify error:', err);
      alert('Failed to notify guest. Please try again.');
    }
    setNotifyingId(null);
  };

  const handleRemoveFromWaitlist = async (entryId: string, eventId: string) => {
    if (!confirm('Remove this guest from the waitlist?')) return;
    await supabase
      .from('vip_event_waitlist')
      .update({ status: 'declined' })
      .eq('id', entryId);
    fetchEventDetails(eventId);
  };

  const handleCancelRSVP = async (rsvp: RSVPEntry, event: VipEvent) => {
    if (!confirm(`Cancel RSVP for ${rsvp.name}? This will free up ${rsvp.guests} spot(s).`)) return;

    const { error: rsvpErr } = await supabase
      .from('vip_event_rsvps')
      .update({ status: 'cancelled' })
      .eq('id', rsvp.id);

    if (rsvpErr) {
      console.error('RSVP cancel error:', rsvpErr);
      alert('Failed to cancel RSVP: ' + rsvpErr.message);
      return;
    }

    const newCount = Math.max(0, (event.rsvp_count || 0) - rsvp.guests);
    const newStatus = event.status === 'sold-out' && newCount < (event.capacity || Infinity) ? 'upcoming' : event.status;

    await supabase
      .from('vip_events')
      .update({ rsvp_count: newCount, status: newStatus })
      .eq('id', event.id);

    setEvents(prev => prev.map(e => e.id === event.id ? { ...e, rsvp_count: newCount, status: newStatus } : e));
    fetchEventDetails(event.id);
  };

  const handleSaveCapacity = async (event: VipEvent) => {
    if (capacityValue < 1) return;
    setSavingCapacity(true);

    const newStatus = (event.rsvp_count || 0) >= capacityValue ? 'sold-out' : 
                      event.status === 'sold-out' ? 'upcoming' : event.status;

    const { error } = await supabase
      .from('vip_events')
      .update({ capacity: capacityValue, status: newStatus })
      .eq('id', event.id);

    if (error) {
      console.error('Capacity update error:', error);
      alert('Failed to update capacity: ' + error.message);
    } else {
      setEvents(prev => prev.map(e => e.id === event.id ? { ...e, capacity: capacityValue, status: newStatus } : e));
      setEditingCapacity(null);
    }
    setSavingCapacity(false);
  };

  const handleQuickStatusChange = async (event: VipEvent, newStatus: string) => {
    const { error } = await supabase
      .from('vip_events')
      .update({ status: newStatus })
      .eq('id', event.id);

    if (error) {
      alert('Failed to update status: ' + error.message);
    } else {
      setEvents(prev => prev.map(e => e.id === event.id ? { ...e, status: newStatus } : e));
    }
  };

  const handleExportWaitlist = (eventId: string, eventTitle: string) => {
    const entries = waitlists[eventId] || [];
    if (entries.length === 0) return;

    const csv = [
      'Position,Name,Email,Phone,Guests,Status,Joined,Notified',
      ...entries.map(e =>
        `${e.position},"${e.name}",${e.email},${e.phone || ''},${e.guests},${e.status},${new Date(e.created_at).toLocaleDateString()},${e.notified_at ? new Date(e.notified_at).toLocaleDateString() : ''}`
      )
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `waitlist-${eventTitle.replace(/\s+/g, '-').toLowerCase()}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    });
  };

  const formatTime = (dateStr: string) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleTimeString('en-US', {
      hour: 'numeric', minute: '2-digit'
    });
  };

  // Stats
  const upcomingEvents = events.filter(e => e.status === 'upcoming').length;
  const soldOutEvents = events.filter(e => e.status === 'sold-out').length;
  const totalRsvps = events.reduce((sum, e) => sum + (e.rsvp_count || 0), 0);
  const totalWaitlistEntries = Object.values(waitlists).reduce((sum, list) => sum + list.filter(e => e.status === 'waiting').length, 0);

  const filteredEvents = events.filter(e =>
    !searchTerm || e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (e.location && e.location.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  if (loading) {
    return (
      <AdminLayout title="VIP Events" subtitle="Event management & waitlists">
        <div className="flex items-center justify-center py-32">
          <div className="text-center">
            <Loader2 size={32} className="text-[#C9A961] animate-spin mx-auto mb-4" />
            <p className="text-[#8B7355] font-serif">Loading events...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="VIP Events" subtitle="Create, edit & manage events, RSVPs & waitlists">
      {/* Event Editor Modal */}
      {editorEvent !== null && (
        <EventEditorModal
          event={editorEvent === 'new' ? null : editorEvent}
          onClose={() => setEditorEvent(null)}
          onSaved={() => {
            setEditorEvent(null);
            fetchEvents();
          }}
        />
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-lg bg-[#C9A961]/10 flex items-center justify-center">
              <Calendar size={20} className="text-[#C9A961]" />
            </div>
          </div>
          <p className="text-[#C9A961] font-serif text-3xl font-bold">{upcomingEvents}</p>
          <p className="text-[#5A4A3A] font-serif text-xs tracking-wider mt-1">Upcoming Events</p>
        </div>

        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-lg bg-red-900/20 flex items-center justify-center">
              <AlertCircle size={20} className="text-red-400" />
            </div>
          </div>
          <p className="text-red-400 font-serif text-3xl font-bold">{soldOutEvents}</p>
          <p className="text-[#5A4A3A] font-serif text-xs tracking-wider mt-1">Sold Out</p>
        </div>

        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-900/20 flex items-center justify-center">
              <Users size={20} className="text-emerald-400" />
            </div>
          </div>
          <p className="text-emerald-400 font-serif text-3xl font-bold">{totalRsvps}</p>
          <p className="text-[#5A4A3A] font-serif text-xs tracking-wider mt-1">Total RSVPs</p>
        </div>

        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-lg bg-purple-900/20 flex items-center justify-center">
              <ListOrdered size={20} className="text-purple-400" />
            </div>
          </div>
          <p className="text-purple-400 font-serif text-3xl font-bold">{totalWaitlistEntries}</p>
          <p className="text-[#5A4A3A] font-serif text-xs tracking-wider mt-1">On Waitlists</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-4 mb-6">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" size={16} />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search events..."
              className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] pl-10 pr-4 py-2.5 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60 transition-all"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => fetchEvents()}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#3E2723] text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-xs tracking-wider transition-all"
            >
              <RefreshCw size={14} />
              Refresh
            </button>
            <button
              onClick={() => setEditorEvent('new')}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#C9A961] to-[#B8943F] text-[#1A1A1A] font-serif text-xs tracking-wider font-bold hover:from-[#D4B86A] hover:to-[#C9A961] transition-all"
            >
              <Plus size={14} />
              New Event
            </button>
          </div>
        </div>
      </div>

      {/* Events List */}
      <div className="space-y-4">
        {filteredEvents.length === 0 ? (
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-12 text-center">
            <Calendar size={40} className="text-[#3E2723] mx-auto mb-4" />
            <p className="text-[#5A4A3A] font-serif text-sm mb-4">No events found</p>
            <button
              onClick={() => setEditorEvent('new')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C9A961]/10 border border-[#C9A961]/30 text-[#C9A961] hover:bg-[#C9A961]/20 font-serif text-xs tracking-wider transition-all"
            >
              <Plus size={14} />
              Create Your First Event
            </button>
          </div>
        ) : (
          filteredEvents.map(event => {
            const isExpanded = expandedEvent === event.id;
            const spotsLeft = event.capacity ? event.capacity - (event.rsvp_count || 0) : null;
            const isSoldOut = event.status === 'sold-out' || (spotsLeft !== null && spotsLeft <= 0);
            const eventRsvps = rsvps[event.id] || [];
            const eventWaitlist = waitlists[event.id] || [];
            const waitingCount = eventWaitlist.filter(w => w.status === 'waiting').length;
            const offeredCount = eventWaitlist.filter(w => w.status === 'offered').length;
            const tab = activeTab[event.id] || 'rsvps';
            const isLoadingDetails = loadingDetails[event.id];
            const confirmedRsvps = eventRsvps.filter(r => r.status === 'confirmed');
            const cancelledRsvps = eventRsvps.filter(r => r.status === 'cancelled');

            return (
              <div key={event.id} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
                {/* Event Header Row */}
                <div className="flex items-center gap-2 p-5 hover:bg-[#0D0D0D]/30 transition-colors">
                  <button
                    onClick={() => toggleEvent(event.id)}
                    className="flex-1 flex items-center gap-4 text-left"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1.5 flex-wrap">
                        <h3 className="text-white font-serif text-lg tracking-wide truncate">{event.title}</h3>
                        {event.is_featured && (
                          <span className="flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-serif font-bold tracking-wider uppercase bg-[#C9A961]/20 border border-[#C9A961]/30 text-[#C9A961]">
                            <Sparkles size={8} /> Featured
                          </span>
                        )}
                        {event.is_members_only && (
                          <span className="flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-serif font-bold tracking-wider uppercase bg-purple-900/20 border border-purple-500/20 text-purple-400">
                            <Crown size={8} /> Members
                          </span>
                        )}
                        <span className={`flex-shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-serif font-bold tracking-wider uppercase ${
                          event.status === 'upcoming'
                            ? 'bg-emerald-900/20 border border-emerald-500/20 text-emerald-400'
                            : event.status === 'sold-out'
                            ? 'bg-red-900/20 border border-red-500/20 text-red-400'
                            : event.status === 'cancelled'
                            ? 'bg-orange-900/20 border border-orange-500/20 text-orange-400'
                            : 'bg-[#3E2723]/30 border border-[#3E2723] text-[#5A4A3A]'
                        }`}>
                          {event.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-[#8B7355] font-serif text-xs">
                        <span className="flex items-center gap-1.5">
                          <Calendar size={12} className="text-[#5A4A3A]" />
                          {formatDate(event.event_date)}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Clock size={12} className="text-[#5A4A3A]" />
                          {formatTime(event.event_date)}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <MapPin size={12} className="text-[#5A4A3A]" />
                          {event.location}
                        </span>

                        {/* Inline capacity display / editor */}
                        {editingCapacity === event.id ? (
                          <span
                            className="flex items-center gap-1.5"
                            onClick={e => e.stopPropagation()}
                          >
                            <Users size={12} className="text-[#C9A961]" />
                            <span className="text-[#D4C5A9]">{event.rsvp_count || 0}/</span>
                            <input
                              type="number"
                              min={1}
                              value={capacityValue}
                              onChange={e => setCapacityValue(parseInt(e.target.value) || 1)}
                              className="w-16 bg-[#0D0D0D] border border-[#C9A961]/50 text-[#C9A961] px-1.5 py-0.5 rounded text-xs font-serif focus:outline-none"
                              autoFocus
                              onKeyDown={e => {
                                if (e.key === 'Enter') handleSaveCapacity(event);
                                if (e.key === 'Escape') setEditingCapacity(null);
                              }}
                            />
                            <button
                              onClick={(e) => { e.stopPropagation(); handleSaveCapacity(event); }}
                              disabled={savingCapacity}
                              className="text-emerald-400 hover:text-emerald-300 transition-colors"
                            >
                              {savingCapacity ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); setEditingCapacity(null); }}
                              className="text-[#5A4A3A] hover:text-red-400 transition-colors"
                            >
                              <XCircle size={12} />
                            </button>
                          </span>
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingCapacity(event.id);
                              setCapacityValue(event.capacity || 50);
                            }}
                            className="flex items-center gap-1.5 hover:text-[#C9A961] transition-colors group"
                            title="Click to edit capacity"
                          >
                            <Users size={12} className="text-[#5A4A3A] group-hover:text-[#C9A961]" />
                            {event.rsvp_count || 0}/{event.capacity || '∞'}
                            <Pencil size={9} className="opacity-0 group-hover:opacity-100 text-[#C9A961] transition-opacity" />
                          </button>
                        )}

                        {event.price > 0 && (
                          <span className="flex items-center gap-1.5">
                            <CreditCard size={12} className="text-[#5A4A3A]" />
                            ${(event.price / 100).toFixed(0)}/person
                          </span>
                        )}
                        {waitingCount > 0 && (
                          <span className="flex items-center gap-1.5 text-purple-400">
                            <ListOrdered size={12} />
                            {waitingCount} waitlisted
                          </span>
                        )}
                      </div>
                    </div>
                    {isExpanded ? <ChevronUp size={20} className="text-[#5A4A3A]" /> : <ChevronDown size={20} className="text-[#5A4A3A]" />}
                  </button>

                  {/* Edit button */}
                  <button
                    onClick={(e) => { e.stopPropagation(); setEditorEvent(event); }}
                    className="flex-shrink-0 p-2 rounded-lg border border-[#3E2723] text-[#5A4A3A] hover:text-[#C9A961] hover:border-[#C9A961]/30 transition-all"
                    title="Edit event"
                  >
                    <Pencil size={14} />
                  </button>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="border-t border-[#3E2723]/40">
                    {/* Quick Actions Bar */}
                    <div className="flex items-center gap-3 px-5 py-3 bg-[#0D0D0D]/40 border-b border-[#3E2723]/30">
                      <span className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase mr-2">Quick Status:</span>
                      {['upcoming', 'sold-out', 'cancelled', 'completed'].map(s => (
                        <button
                          key={s}
                          onClick={() => handleQuickStatusChange(event, s)}
                          className={`px-3 py-1 rounded-full font-serif text-[10px] tracking-wider border transition-all ${
                            event.status === s
                              ? s === 'upcoming' ? 'bg-emerald-900/30 border-emerald-500/40 text-emerald-400'
                              : s === 'sold-out' ? 'bg-red-900/30 border-red-500/40 text-red-400'
                              : s === 'cancelled' ? 'bg-orange-900/30 border-orange-500/40 text-orange-400'
                              : 'bg-[#3E2723]/40 border-[#3E2723] text-[#8B7355]'
                              : 'border-[#3E2723]/40 text-[#5A4A3A] hover:text-[#8B7355] hover:border-[#3E2723]'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                      <div className="flex-1" />
                      <button
                        onClick={() => setEditorEvent(event)}
                        className="flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#3E2723] text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-[10px] tracking-wider transition-all"
                      >
                        <Settings size={11} />
                        Full Editor
                      </button>
                    </div>

                    {/* Tabs */}
                    <div className="flex items-center border-b border-[#3E2723]/30">
                      <button
                        onClick={() => setActiveTab(prev => ({ ...prev, [event.id]: 'rsvps' }))}
                        className={`flex items-center gap-2 px-6 py-3.5 font-serif text-xs tracking-wider transition-all border-b-2 ${
                          tab === 'rsvps'
                            ? 'border-[#C9A961] text-[#C9A961]'
                            : 'border-transparent text-[#5A4A3A] hover:text-[#8B7355]'
                        }`}
                      >
                        <Users size={14} />
                        RSVPs
                        <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                          tab === 'rsvps' ? 'bg-[#C9A961]/20 text-[#C9A961]' : 'bg-[#3E2723]/30 text-[#5A4A3A]'
                        }`}>
                          {confirmedRsvps.length}
                        </span>
                      </button>
                      <button
                        onClick={() => setActiveTab(prev => ({ ...prev, [event.id]: 'waitlist' }))}
                        className={`flex items-center gap-2 px-6 py-3.5 font-serif text-xs tracking-wider transition-all border-b-2 ${
                          tab === 'waitlist'
                            ? 'border-purple-400 text-purple-400'
                            : 'border-transparent text-[#5A4A3A] hover:text-[#8B7355]'
                        }`}
                      >
                        <ListOrdered size={14} />
                        Waitlist
                        {waitingCount > 0 && (
                          <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                            tab === 'waitlist' ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-500/10 text-purple-400'
                          }`}>
                            {waitingCount}
                          </span>
                        )}
                        {offeredCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400">
                            {offeredCount} offered
                          </span>
                        )}
                      </button>
                    </div>

                    {isLoadingDetails ? (
                      <div className="flex items-center justify-center py-12">
                        <Loader2 size={24} className="text-[#C9A961] animate-spin" />
                        <span className="ml-3 text-[#8B7355] font-serif text-sm">Loading...</span>
                      </div>
                    ) : tab === 'rsvps' ? (
                      /* ─── RSVPs Tab ─── */
                      <div>
                        {confirmedRsvps.length === 0 && cancelledRsvps.length === 0 ? (
                          <div className="p-10 text-center">
                            <Users size={32} className="text-[#3E2723] mx-auto mb-3" />
                            <p className="text-[#5A4A3A] font-serif text-sm">No RSVPs yet</p>
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full">
                              <thead>
                                <tr className="border-b border-[#3E2723]/30">
                                  <th className="text-left p-3 px-5 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Guest</th>
                                  <th className="text-left p-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Contact</th>
                                  <th className="text-center p-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Guests</th>
                                  <th className="text-left p-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Status</th>
                                  {event.price > 0 && (
                                    <th className="text-right p-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Paid</th>
                                  )}
                                  <th className="text-left p-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Date</th>
                                  <th className="text-right p-3 px-5 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Actions</th>
                                </tr>
                              </thead>
                              <tbody>
                                {[...confirmedRsvps, ...cancelledRsvps].map(rsvp => (
                                  <tr key={rsvp.id} className="border-b border-[#3E2723]/20 hover:bg-[#0D0D0D]/30 transition-colors">
                                    <td className="p-3 px-5">
                                      <p className="text-[#D4C5A9] font-serif text-sm">{rsvp.name}</p>
                                      {rsvp.notes && (
                                        <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5 truncate max-w-[200px]" title={rsvp.notes}>
                                          {rsvp.notes}
                                        </p>
                                      )}
                                    </td>
                                    <td className="p-3">
                                      <p className="text-[#8B7355] font-serif text-xs">{rsvp.email}</p>
                                      {rsvp.phone && <p className="text-[#5A4A3A] font-serif text-[10px]">{rsvp.phone}</p>}
                                    </td>
                                    <td className="p-3 text-center">
                                      <span className="text-[#D4C5A9] font-serif text-sm">{rsvp.guests}</span>
                                    </td>
                                    <td className="p-3">
                                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-serif font-semibold tracking-wider uppercase ${
                                        rsvp.status === 'confirmed'
                                          ? 'bg-emerald-900/20 border border-emerald-500/20 text-emerald-400'
                                          : 'bg-red-900/20 border border-red-500/20 text-red-400'
                                      }`}>
                                        {rsvp.status === 'confirmed' ? <CheckCircle size={10} /> : <XCircle size={10} />}
                                        {rsvp.status}
                                      </span>
                                    </td>
                                    {event.price > 0 && (
                                      <td className="p-3 text-right">
                                        {rsvp.amount_paid > 0 ? (
                                          <span className="text-emerald-400 font-serif text-xs font-semibold">
                                            ${(rsvp.amount_paid / 100).toFixed(2)}
                                          </span>
                                        ) : (
                                          <span className="text-[#5A4A3A] font-serif text-xs">—</span>
                                        )}
                                      </td>
                                    )}
                                    <td className="p-3">
                                      <p className="text-[#8B7355] font-serif text-xs whitespace-nowrap">
                                        {formatDate(rsvp.created_at)}
                                      </p>
                                    </td>
                                    <td className="p-3 px-5 text-right">
                                      {rsvp.status === 'confirmed' && (
                                        <button
                                          onClick={() => handleCancelRSVP(rsvp, event)}
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#3E2723] text-[#5A4A3A] hover:text-red-400 hover:border-red-500/30 font-serif text-[10px] tracking-wider transition-all"
                                          title="Cancel RSVP"
                                        >
                                          <UserX size={12} />
                                          Cancel
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* ─── Waitlist Tab ─── */
                      <div>
                        {/* Waitlist toolbar */}
                        {eventWaitlist.length > 0 && (
                          <div className="flex items-center justify-between p-4 border-b border-[#3E2723]/30">
                            <div className="flex items-center gap-4 text-[#8B7355] font-serif text-xs">
                              <span>{waitingCount} waiting</span>
                              {offeredCount > 0 && <span className="text-amber-400">{offeredCount} offered</span>}
                              <span className="text-[#5A4A3A]">{eventWaitlist.filter(w => w.status === 'declined' || w.status === 'expired').length} removed</span>
                            </div>
                            <button
                              onClick={() => handleExportWaitlist(event.id, event.title)}
                              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#3E2723] text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-[10px] tracking-wider transition-all"
                            >
                              <Download size={12} />
                              Export CSV
                            </button>
                          </div>
                        )}

                        {eventWaitlist.length === 0 ? (
                          <div className="p-10 text-center">
                            <ListOrdered size={32} className="text-[#3E2723] mx-auto mb-3" />
                            <p className="text-[#5A4A3A] font-serif text-sm">No one on the waitlist</p>
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full">
                              <thead>
                                <tr className="border-b border-[#3E2723]/30">
                                  <th className="text-center p-3 pl-5 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase w-16">Pos</th>
                                  <th className="text-left p-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Guest</th>
                                  <th className="text-left p-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Contact</th>
                                  <th className="text-center p-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Guests</th>
                                  <th className="text-left p-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Status</th>
                                  <th className="text-left p-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Joined</th>
                                  <th className="text-right p-3 px-5 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Actions</th>
                                </tr>
                              </thead>
                              <tbody>
                                {eventWaitlist.map(entry => (
                                  <tr
                                    key={entry.id}
                                    className={`border-b border-[#3E2723]/20 hover:bg-[#0D0D0D]/30 transition-colors ${
                                      entry.status === 'declined' || entry.status === 'expired' ? 'opacity-40' : ''
                                    }`}
                                  >
                                    <td className="p-3 pl-5 text-center">
                                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#0D0D0D] border border-[#3E2723] text-[#C9A961] font-serif text-sm font-bold">
                                        {entry.position}
                                      </span>
                                    </td>
                                    <td className="p-3">
                                      <p className="text-[#D4C5A9] font-serif text-sm">{entry.name}</p>
                                    </td>
                                    <td className="p-3">
                                      <p className="text-[#8B7355] font-serif text-xs">{entry.email}</p>
                                      {entry.phone && <p className="text-[#5A4A3A] font-serif text-[10px]">{entry.phone}</p>}
                                    </td>
                                    <td className="p-3 text-center">
                                      <span className="text-[#D4C5A9] font-serif text-sm">{entry.guests}</span>
                                    </td>
                                    <td className="p-3">
                                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-serif font-semibold tracking-wider uppercase ${
                                        entry.status === 'waiting'
                                          ? 'bg-purple-900/20 border border-purple-500/20 text-purple-400'
                                          : entry.status === 'offered'
                                          ? 'bg-amber-900/20 border border-amber-500/20 text-amber-400'
                                          : entry.status === 'accepted'
                                          ? 'bg-emerald-900/20 border border-emerald-500/20 text-emerald-400'
                                          : 'bg-[#3E2723]/30 border border-[#3E2723] text-[#5A4A3A]'
                                      }`}>
                                        {entry.status === 'waiting' && <Clock size={10} />}
                                        {entry.status === 'offered' && <Bell size={10} />}
                                        {entry.status === 'accepted' && <CheckCircle size={10} />}
                                        {entry.status === 'declined' && <XCircle size={10} />}
                                        {entry.status === 'expired' && <AlertCircle size={10} />}
                                        {entry.status}
                                      </span>
                                      {entry.notified_at && (
                                        <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5">
                                          Notified {formatDate(entry.notified_at)}
                                        </p>
                                      )}
                                    </td>
                                    <td className="p-3">
                                      <p className="text-[#8B7355] font-serif text-xs whitespace-nowrap">
                                        {formatDate(entry.created_at)}
                                      </p>
                                    </td>
                                    <td className="p-3 px-5 text-right">
                                      <div className="flex items-center justify-end gap-2">
                                        {entry.status === 'waiting' && (
                                          <>
                                            <button
                                              onClick={() => handleNotifyWaitlistGuest(entry, event)}
                                              disabled={notifyingId === entry.id}
                                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C9A961]/10 border border-[#C9A961]/30 text-[#C9A961] hover:bg-[#C9A961]/20 font-serif text-[10px] tracking-wider transition-all disabled:opacity-50"
                                              title="Notify guest that a spot is available"
                                            >
                                              {notifyingId === entry.id ? (
                                                <Loader2 size={12} className="animate-spin" />
                                              ) : (
                                                <Send size={12} />
                                              )}
                                              Notify
                                            </button>
                                            <button
                                              onClick={() => handleRemoveFromWaitlist(entry.id, event.id)}
                                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#3E2723] text-[#5A4A3A] hover:text-red-400 hover:border-red-500/30 font-serif text-[10px] tracking-wider transition-all"
                                              title="Remove from waitlist"
                                            >
                                              <UserX size={12} />
                                            </button>
                                          </>
                                        )}
                                        {entry.status === 'offered' && (
                                          <span className="text-amber-400 font-serif text-[10px] flex items-center gap-1">
                                            <Bell size={10} /> Awaiting response
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </AdminLayout>
  );
}
