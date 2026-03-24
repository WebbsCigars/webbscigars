import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
  X, Save, Loader2, Calendar, MapPin, Users, CreditCard,
  Crown, Sparkles, Trash2, Plus, AlertTriangle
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

interface EventEditorModalProps {
  event: VipEvent | null; // null = create new
  onClose: () => void;
  onSaved: () => void;
}

const EVENT_TYPES = [
  'tasting', 'pairing', 'masterclass', 'social', 'launch', 'private', 'charity', 'other'
];

const STATUS_OPTIONS = [
  { value: 'upcoming', label: 'Upcoming', color: 'text-emerald-400' },
  { value: 'sold-out', label: 'Sold Out', color: 'text-red-400' },
  { value: 'cancelled', label: 'Cancelled', color: 'text-[#5A4A3A]' },
  { value: 'completed', label: 'Completed', color: 'text-[#8B7355]' },
  { value: 'draft', label: 'Draft', color: 'text-[#5A4A3A]' },
];

function toLocalDatetime(isoStr: string | null | undefined): string {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    const offset = d.getTimezoneOffset();
    const local = new Date(d.getTime() - offset * 60000);
    return local.toISOString().slice(0, 16);
  } catch {
    return '';
  }
}

export default function EventEditorModal({ event, onClose, onSaved }: EventEditorModalProps) {
  const isNew = !event;

  const [form, setForm] = useState({
    title: '',
    slug: '',
    description: '',
    long_description: '',
    event_date: '',
    end_date: '',
    location: '',
    address: '',
    image_url: '',
    event_type: 'tasting',
    capacity: 50,
    price: 0,
    is_members_only: false,
    is_featured: false,
    status: 'upcoming',
  });

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (event) {
      setForm({
        title: event.title || '',
        slug: event.slug || '',
        description: event.description || '',
        long_description: event.long_description || '',
        event_date: toLocalDatetime(event.event_date),
        end_date: toLocalDatetime(event.end_date),
        location: event.location || '',
        address: event.address || '',
        image_url: event.image_url || '',
        event_type: event.event_type || 'tasting',
        capacity: event.capacity || 50,
        price: event.price || 0,
        is_members_only: event.is_members_only || false,
        is_featured: event.is_featured || false,
        status: event.status || 'upcoming',
      });
    }
  }, [event]);

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  };

  const handleTitleChange = (title: string) => {
    setForm(prev => ({
      ...prev,
      title,
      slug: isNew ? generateSlug(title) : prev.slug,
    }));
  };

  const handleSave = async () => {
    setError('');
    if (!form.title.trim()) { setError('Title is required'); return; }
    if (!form.event_date) { setError('Event date is required'); return; }
    if (!form.location.trim()) { setError('Location is required'); return; }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        slug: form.slug || generateSlug(form.title),
        description: form.description.trim() || null,
        long_description: form.long_description.trim() || null,
        event_date: new Date(form.event_date).toISOString(),
        end_date: form.end_date ? new Date(form.end_date).toISOString() : null,
        location: form.location.trim(),
        address: form.address.trim() || null,
        image_url: form.image_url.trim() || null,
        event_type: form.event_type,
        capacity: form.capacity,
        price: form.price,
        is_members_only: form.is_members_only,
        is_featured: form.is_featured,
        status: form.status,
        updated_at: new Date().toISOString(),
      };

      if (isNew) {
        const { error: insertErr } = await supabase
          .from('vip_events')
          .insert({ ...payload, rsvp_count: 0 });
        if (insertErr) throw insertErr;
      } else {
        const { error: updateErr } = await supabase
          .from('vip_events')
          .update(payload)
          .eq('id', event.id);
        if (updateErr) throw updateErr;
      }

      onSaved();
    } catch (err: any) {
      console.error('Save error:', err);
      setError(err.message || 'Failed to save event');
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!event) return;
    setDeleting(true);
    try {
      // Delete waitlist entries first
      await supabase.from('vip_event_waitlist').delete().eq('event_id', event.id);
      // Delete RSVPs
      await supabase.from('vip_event_rsvps').delete().eq('event_id', event.id);
      // Delete event
      const { error: delErr } = await supabase.from('vip_events').delete().eq('id', event.id);
      if (delErr) throw delErr;
      onSaved();
    } catch (err: any) {
      console.error('Delete error:', err);
      setError(err.message || 'Failed to delete event');
    }
    setDeleting(false);
  };

  const inputClass = "w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] px-3 py-2.5 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60 transition-all";
  const labelClass = "block text-[#8B7355] font-serif text-xs tracking-wider mb-1.5";

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-8 pb-8 px-4 overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative w-full max-w-2xl bg-[#1A1A1A] border border-[#3E2723] rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#3E2723]/50">
          <div>
            <h2 className="text-white font-serif text-xl tracking-wide">
              {isNew ? 'Create New Event' : 'Edit Event'}
            </h2>
            {!isNew && (
              <p className="text-[#5A4A3A] font-serif text-xs mt-1">
                ID: {event.id.slice(0, 8)}... &middot; {event.rsvp_count || 0} RSVPs
              </p>
            )}
          </div>
          <button onClick={onClose} className="text-[#5A4A3A] hover:text-[#D4C5A9] transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-red-900/20 border border-red-500/30 text-red-400 font-serif text-sm">
              <AlertTriangle size={16} />
              {error}
            </div>
          )}

          {/* Title & Slug */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Event Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={e => handleTitleChange(e.target.value)}
                placeholder="e.g., Rare Cigar Tasting Night"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>URL Slug</label>
              <input
                type="text"
                value={form.slug}
                onChange={e => setForm(prev => ({ ...prev, slug: e.target.value }))}
                placeholder="rare-cigar-tasting-night"
                className={inputClass}
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className={labelClass}>Short Description</label>
            <textarea
              value={form.description}
              onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Brief event description..."
              rows={2}
              className={inputClass + ' resize-none'}
            />
          </div>

          <div>
            <label className={labelClass}>Full Description</label>
            <textarea
              value={form.long_description}
              onChange={e => setForm(prev => ({ ...prev, long_description: e.target.value }))}
              placeholder="Detailed event description..."
              rows={4}
              className={inputClass + ' resize-none'}
            />
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>
                <Calendar size={12} className="inline mr-1.5" />
                Start Date & Time *
              </label>
              <input
                type="datetime-local"
                value={form.event_date}
                onChange={e => setForm(prev => ({ ...prev, event_date: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>
                <Calendar size={12} className="inline mr-1.5" />
                End Date & Time
              </label>
              <input
                type="datetime-local"
                value={form.end_date}
                onChange={e => setForm(prev => ({ ...prev, end_date: e.target.value }))}
                className={inputClass}
              />
            </div>
          </div>

          {/* Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>
                <MapPin size={12} className="inline mr-1.5" />
                Location Name *
              </label>
              <input
                type="text"
                value={form.location}
                onChange={e => setForm(prev => ({ ...prev, location: e.target.value }))}
                placeholder="e.g., Webb's Cigar Lounge"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Full Address</label>
              <input
                type="text"
                value={form.address}
                onChange={e => setForm(prev => ({ ...prev, address: e.target.value }))}
                placeholder="123 Main St, City, State"
                className={inputClass}
              />
            </div>
          </div>

          {/* Capacity, Price, Type */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>
                <Users size={12} className="inline mr-1.5" />
                Capacity
              </label>
              <input
                type="number"
                min={1}
                value={form.capacity}
                onChange={e => setForm(prev => ({ ...prev, capacity: parseInt(e.target.value) || 1 }))}
                className={inputClass}
              />
              {!isNew && event && (event.rsvp_count || 0) > 0 && (
                <p className="text-[#5A4A3A] font-serif text-[10px] mt-1">
                  {event.rsvp_count} confirmed RSVPs &middot; {Math.max(0, form.capacity - (event.rsvp_count || 0))} spots left
                </p>
              )}
            </div>
            <div>
              <label className={labelClass}>
                <CreditCard size={12} className="inline mr-1.5" />
                Price (cents)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={form.price}
                  onChange={e => setForm(prev => ({ ...prev, price: parseInt(e.target.value) || 0 }))}
                  className={inputClass}
                />
                {form.price > 0 && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5A4A3A] font-serif text-xs">
                    ${(form.price / 100).toFixed(2)}
                  </span>
                )}
              </div>
            </div>
            <div>
              <label className={labelClass}>Event Type</label>
              <select
                value={form.event_type}
                onChange={e => setForm(prev => ({ ...prev, event_type: e.target.value }))}
                className={inputClass}
              >
                {EVENT_TYPES.map(t => (
                  <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Status */}
          <div>
            <label className={labelClass}>Status</label>
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm(prev => ({ ...prev, status: opt.value }))}
                  className={`px-4 py-2 rounded-lg font-serif text-xs tracking-wider border transition-all ${
                    form.status === opt.value
                      ? 'bg-[#C9A961]/10 border-[#C9A961]/50 text-[#C9A961]'
                      : 'border-[#3E2723] text-[#5A4A3A] hover:text-[#8B7355] hover:border-[#3E2723]/80'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Image URL */}
          <div>
            <label className={labelClass}>Image URL</label>
            <input
              type="url"
              value={form.image_url}
              onChange={e => setForm(prev => ({ ...prev, image_url: e.target.value }))}
              placeholder="https://..."
              className={inputClass}
            />
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-3 cursor-pointer group">
              <div
                className={`w-10 h-5 rounded-full relative transition-colors ${
                  form.is_featured ? 'bg-[#C9A961]' : 'bg-[#3E2723]'
                }`}
                onClick={() => setForm(prev => ({ ...prev, is_featured: !prev.is_featured }))}
              >
                <div
                  className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    form.is_featured ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </div>
              <span className="text-[#8B7355] font-serif text-xs flex items-center gap-1.5">
                <Sparkles size={12} /> Featured Event
              </span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer group">
              <div
                className={`w-10 h-5 rounded-full relative transition-colors ${
                  form.is_members_only ? 'bg-purple-500' : 'bg-[#3E2723]'
                }`}
                onClick={() => setForm(prev => ({ ...prev, is_members_only: !prev.is_members_only }))}
              >
                <div
                  className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    form.is_members_only ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </div>
              <span className="text-[#8B7355] font-serif text-xs flex items-center gap-1.5">
                <Crown size={12} /> Members Only
              </span>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-[#3E2723]/50">
          <div>
            {!isNew && (
              showDeleteConfirm ? (
                <div className="flex items-center gap-2">
                  <span className="text-red-400 font-serif text-xs">Delete this event?</span>
                  <button
                    onClick={handleDelete}
                    disabled={deleting}
                    className="px-3 py-1.5 rounded-lg bg-red-900/30 border border-red-500/40 text-red-400 hover:bg-red-900/50 font-serif text-xs tracking-wider transition-all disabled:opacity-50"
                  >
                    {deleting ? <Loader2 size={12} className="animate-spin" /> : 'Yes, Delete'}
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="px-3 py-1.5 rounded-lg border border-[#3E2723] text-[#5A4A3A] hover:text-[#8B7355] font-serif text-xs tracking-wider transition-all"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#3E2723] text-[#5A4A3A] hover:text-red-400 hover:border-red-500/30 font-serif text-xs tracking-wider transition-all"
                >
                  <Trash2 size={12} />
                  Delete Event
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-lg border border-[#3E2723] text-[#8B7355] hover:text-[#D4C5A9] hover:border-[#3E2723]/80 font-serif text-xs tracking-wider transition-all"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-gradient-to-r from-[#C9A961] to-[#B8943F] text-[#1A1A1A] font-serif text-xs tracking-wider font-bold hover:from-[#D4B86A] hover:to-[#C9A961] transition-all disabled:opacity-50"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              {isNew ? 'Create Event' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
