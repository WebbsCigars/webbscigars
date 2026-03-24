import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import AccountLayout from '@/components/AccountLayout';
import { MapPin, Plus, Edit2, Trash2, Check, Star, Loader2, Home, Building } from 'lucide-react';

interface Address {
  id: string;
  label: string;
  name: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  is_default: boolean;
}

const emptyAddress: Omit<Address, 'id' | 'is_default'> = {
  label: 'Home', name: '', phone: '', address_line1: '', address_line2: '',
  city: '', state: '', zip: '', country: 'US',
};

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
  'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
  'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','DC'
];

export default function AccountAddresses() {
  const { customer } = useAuth();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyAddress);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [customerId, setCustomerId] = useState<string | null>(null);

  useEffect(() => {
    if (!customer) return;
    fetchAddresses();
  }, [customer]);

  const fetchAddresses = async () => {
    if (!customer) return;
    setLoading(true);

    const { data: cust } = await supabase
      .from('ecom_customers')
      .select('id')
      .eq('email', customer.email)
      .single();

    if (!cust) { setLoading(false); return; }
    setCustomerId(cust.id);

    const { data } = await supabase
      .from('customer_addresses')
      .select('*')
      .eq('customer_id', cust.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });

    setAddresses(data || []);
    setLoading(false);
  };

  const handleSave = async () => {
    if (!customerId) return;
    if (!form.name || !form.address_line1 || !form.city || !form.state || !form.zip) {
      setError('Please fill in all required fields.');
      return;
    }
    setSaving(true);
    setError('');

    if (editingId) {
      await supabase
        .from('customer_addresses')
        .update({ ...form, updated_at: new Date().toISOString() })
        .eq('id', editingId);
    } else {
      // If first address, make it default
      const isDefault = addresses.length === 0;
      await supabase
        .from('customer_addresses')
        .insert({ ...form, customer_id: customerId, is_default: isDefault });
    }

    setSaving(false);
    setShowForm(false);
    setEditingId(null);
    setForm(emptyAddress);
    fetchAddresses();
  };

  const handleEdit = (addr: Address) => {
    setForm({
      label: addr.label, name: addr.name, phone: addr.phone || '',
      address_line1: addr.address_line1, address_line2: addr.address_line2 || '',
      city: addr.city, state: addr.state, zip: addr.zip, country: addr.country || 'US',
    });
    setEditingId(addr.id);
    setShowForm(true);
    setError('');
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this address?')) return;
    await supabase.from('customer_addresses').delete().eq('id', id);
    fetchAddresses();
  };

  const handleSetDefault = async (id: string) => {
    if (!customerId) return;
    // Remove default from all
    await supabase
      .from('customer_addresses')
      .update({ is_default: false })
      .eq('customer_id', customerId);
    // Set new default
    await supabase
      .from('customer_addresses')
      .update({ is_default: true })
      .eq('id', id);
    fetchAddresses();
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyAddress);
    setError('');
  };

  if (!customer) {
    navigate('/login?redirect=/account/addresses');
    return null;
  }

  return (
    <AccountLayout title="Shipping Addresses" subtitle="Manage your saved shipping addresses">
      {/* Add button */}
      {!showForm && (
        <button
          onClick={() => { setShowForm(true); setEditingId(null); setForm(emptyAddress); }}
          className="mb-6 inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all"
        >
          <Plus size={16} /> Add New Address
        </button>
      )}

      {/* Address Form */}
      {showForm && (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-6 mb-6">
          <h3 className="text-[#C9A961] font-serif text-sm tracking-wider uppercase mb-5">
            {editingId ? 'Edit Address' : 'New Address'}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Label */}
            <div className="col-span-2 md:col-span-1">
              <label className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider mb-1.5 block">Label</label>
              <div className="flex gap-2">
                {['Home', 'Work', 'Other'].map(label => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setForm({ ...form, label })}
                    className={`flex items-center gap-1.5 px-4 py-2.5 rounded-lg font-serif text-xs border transition-all ${
                      form.label === label
                        ? 'bg-[#C9A961]/10 border-[#C9A961]/30 text-[#C9A961]'
                        : 'bg-[#0D0D0D] border-[#3E2723] text-[#5A4A3A] hover:border-[#5A4A3A]'
                    }`}
                  >
                    {label === 'Home' ? <Home size={12} /> : label === 'Work' ? <Building size={12} /> : <MapPin size={12} />}
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="col-span-2 md:col-span-1">
              <label className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider mb-1.5 block">Full Name *</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60" />
            </div>

            <div>
              <label className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider mb-1.5 block">Phone</label>
              <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
                className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60" />
            </div>

            <div className="col-span-2">
              <label className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider mb-1.5 block">Address Line 1 *</label>
              <input value={form.address_line1} onChange={e => setForm({ ...form, address_line1: e.target.value })}
                placeholder="Street address"
                className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#3E2723] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60" />
            </div>

            <div className="col-span-2">
              <label className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider mb-1.5 block">Address Line 2</label>
              <input value={form.address_line2} onChange={e => setForm({ ...form, address_line2: e.target.value })}
                placeholder="Apt, suite, unit (optional)"
                className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#3E2723] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60" />
            </div>

            <div>
              <label className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider mb-1.5 block">City *</label>
              <input value={form.city} onChange={e => setForm({ ...form, city: e.target.value })}
                className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider mb-1.5 block">State *</label>
                <select value={form.state} onChange={e => setForm({ ...form, state: e.target.value })}
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60 appearance-none">
                  <option value="">Select</option>
                  {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[#5A4A3A] font-serif text-xs uppercase tracking-wider mb-1.5 block">ZIP *</label>
                <input value={form.zip} onChange={e => setForm({ ...form, zip: e.target.value })}
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60" />
              </div>
            </div>
          </div>

          {error && <p className="text-red-400 font-serif text-xs mt-3">{error}</p>}

          <div className="flex gap-3 mt-6">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-8 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              {saving ? 'Saving...' : editingId ? 'Update Address' : 'Save Address'}
            </button>
            <button onClick={handleCancel} className="px-6 py-3 text-[#5A4A3A] font-serif text-xs hover:text-[#8B7355] transition-colors">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Address List */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={28} className="animate-spin text-[#C9A961]" />
        </div>
      ) : addresses.length === 0 && !showForm ? (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-12 text-center">
          <MapPin size={40} className="text-[#3E2723] mx-auto mb-4" />
          <h3 className="text-white font-serif text-lg mb-2">No Saved Addresses</h3>
          <p className="text-[#5A4A3A] font-serif text-sm">
            Add a shipping address to speed up your checkout.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {addresses.map(addr => (
            <div
              key={addr.id}
              className={`bg-[#1A1A1A] border rounded-xl p-5 relative transition-all ${
                addr.is_default ? 'border-[#C9A961]/30' : 'border-[#3E2723]/50'
              }`}
            >
              {addr.is_default && (
                <div className="absolute top-4 right-4 flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20">
                  <Star size={10} className="text-[#C9A961] fill-[#C9A961]" />
                  <span className="text-[#C9A961] font-serif text-[10px] tracking-wider uppercase font-bold">Default</span>
                </div>
              )}

              <div className="flex items-center gap-2 mb-3">
                {addr.label === 'Home' ? <Home size={14} className="text-[#C9A961]" /> :
                 addr.label === 'Work' ? <Building size={14} className="text-[#C9A961]" /> :
                 <MapPin size={14} className="text-[#C9A961]" />}
                <span className="text-[#C9A961] font-serif text-xs tracking-wider uppercase font-bold">{addr.label}</span>
              </div>

              <div className="text-[#D4C5A9] font-serif text-sm leading-relaxed mb-4">
                <p className="font-bold">{addr.name}</p>
                <p>{addr.address_line1}</p>
                {addr.address_line2 && <p>{addr.address_line2}</p>}
                <p>{addr.city}, {addr.state} {addr.zip}</p>
                {addr.phone && <p className="text-[#5A4A3A] mt-1">{addr.phone}</p>}
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-[#3E2723]/30">
                <button
                  onClick={() => handleEdit(addr)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-[#8B7355] hover:text-[#C9A961] font-serif text-xs transition-colors"
                >
                  <Edit2 size={12} /> Edit
                </button>
                {!addr.is_default && (
                  <button
                    onClick={() => handleSetDefault(addr.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-[#8B7355] hover:text-[#C9A961] font-serif text-xs transition-colors"
                  >
                    <Star size={12} /> Set Default
                  </button>
                )}
                <button
                  onClick={() => handleDelete(addr.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-[#5A4A3A] hover:text-red-400 font-serif text-xs transition-colors ml-auto"
                >
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AccountLayout>
  );
}
