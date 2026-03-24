import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Clock, CheckCircle2, XCircle, Search, ChevronDown, ChevronUp,
  Building2, Mail, Phone, MapPin, Globe, Calendar, Users, Package,
  Loader2, AlertCircle, UserPlus, Eye, Filter, Send
} from 'lucide-react';
import { toast } from 'sonner';


interface Application {
  id: string;
  business_name: string;
  contact_name: string;
  email: string;
  phone: string;
  business_type: string;
  website: string;
  address_line1: string;
  address_city: string;
  address_state: string;
  address_zip: string;
  tax_id: string;
  years_in_business: string;
  current_brands: string;
  estimated_monthly_volume: string;
  num_locations: string;
  how_heard: string;
  notes: string;
  status: string;
  reviewed_at: string;
  rejection_reason: string;
  created_at: string;
}

const statusConfig: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
  pending: { icon: <Clock size={12} />, color: 'bg-[#C9A961]/10 text-[#C9A961] border-[#C9A961]/20', label: 'Pending' },
  approved: { icon: <CheckCircle2 size={12} />, color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', label: 'Approved' },
  rejected: { icon: <XCircle size={12} />, color: 'bg-red-500/10 text-red-400 border-red-500/20', label: 'Rejected' },
};

const businessTypeLabels: Record<string, string> = {
  retailer: 'Retail Store',
  distributor: 'Distributor',
  lounge: 'Cigar Lounge / Bar',
  restaurant: 'Restaurant / Hospitality',
  online: 'Online Retailer',
  other: 'Other',
};

const tierOptions = [
  { value: 'standard', label: 'Standard (30% off)', discount: 30 },
  { value: 'premium', label: 'Premium (40% off)', discount: 40 },
  { value: 'elite', label: 'Elite (50% off)', discount: 50 },
];

export default function WholesaleApplicationsPanel() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState<Application | null>(null);
  const [createForm, setCreateForm] = useState({ password: '', pricing_tier: 'standard', discount_percent: 30 });

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('wholesale_applications')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setApplications(data);
    setLoading(false);
  };

  const handleApprove = (app: Application) => {
    setCreateForm({
      password: Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-4).toUpperCase(),
      pricing_tier: 'standard',
      discount_percent: 30,
    });
    setShowCreateModal(app);
  };

  const handleCreateAccount = async () => {
    if (!showCreateModal) return;
    const app = showCreateModal;
    setActionLoading(app.id);

    try {
      // Create account via edge function
      const { data, error } = await supabase.functions.invoke('wholesale-auth', {
        body: {
          action: 'create-account',
          email: app.email,
          password: createForm.password,
          business_name: app.business_name,
          contact_name: app.contact_name,
          phone: app.phone || null,
          business_type: app.business_type,
          pricing_tier: createForm.pricing_tier,
          discount_percent: createForm.discount_percent,
          tax_id: app.tax_id || null,
          address: app.address_line1 ? {
            line1: app.address_line1,
            city: app.address_city,
            state: app.address_state,
            zip: app.address_zip,
          } : null,
        }
      });

      if (error || !data?.success) {
        toast.error(data?.error || 'Failed to create account');
        setActionLoading(null);
        return;
      }

      // Update application status
      await supabase
        .from('wholesale_applications')
        .update({ status: 'approved', reviewed_at: new Date().toISOString() })
        .eq('id', app.id);

      // Send welcome email with login credentials
      const { error: emailError } = await supabase.functions.invoke('send-wholesale-notification', {
        body: {
          type: 'application-approved',
          email: app.email,
          contactName: app.contact_name,
          businessName: app.business_name,
          password: createForm.password,
          pricingTier: createForm.pricing_tier,
          discountPercent: createForm.discount_percent,
          portalUrl: `${window.location.origin}/wholesale/login`,
        }
      });

      if (emailError) {
        console.error('Failed to send welcome email:', emailError);
        toast.success(`Account created for ${app.business_name}! (Welcome email failed to send)`);
      } else {
        toast.success(`Account created for ${app.business_name}! Welcome email sent to ${app.email}`);
      }

      setShowCreateModal(null);
      fetchApplications();
    } catch (err) {
      toast.error('Failed to create account');
    }
    setActionLoading(null);
  };

  const handleReject = async () => {
    if (!showRejectModal) return;
    setActionLoading(showRejectModal);

    // Find the application to get contact info for the email
    const app = applications.find(a => a.id === showRejectModal);

    await supabase
      .from('wholesale_applications')
      .update({
        status: 'rejected',
        reviewed_at: new Date().toISOString(),
        rejection_reason: rejectReason.trim() || null,
      })
      .eq('id', showRejectModal);

    // Send rejection notification email
    if (app) {
      const { error: emailError } = await supabase.functions.invoke('send-wholesale-notification', {
        body: {
          type: 'application-rejected',
          email: app.email,
          contactName: app.contact_name,
          businessName: app.business_name,
          rejectionReason: rejectReason.trim() || null,
        }
      });

      if (emailError) {
        console.error('Failed to send rejection email:', emailError);
        toast.success('Application rejected (notification email failed to send)');
      } else {
        toast.success(`Application rejected. Notification sent to ${app.email}`);
      }
    } else {
      toast.success('Application rejected');
    }

    setShowRejectModal(null);
    setRejectReason('');
    fetchApplications();
    setActionLoading(null);
  };


  const filtered = applications.filter(a => {
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return a.business_name.toLowerCase().includes(q) ||
        a.contact_name.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q);
    }
    return true;
  });

  const pendingCount = applications.filter(a => a.status === 'pending').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={28} className="text-[#C9A961] animate-spin" />
      </div>
    );
  }

  return (
    <div>
      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by business name, contact, or email..."
            className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm pl-10 pr-4 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-[#5A4A3A]" />
          {['all', 'pending', 'approved', 'rejected'].map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-2 rounded-lg font-serif text-xs tracking-wider transition-all ${
                statusFilter === s
                  ? 'bg-[#C9A961]/10 text-[#C9A961] border border-[#C9A961]/30'
                  : 'text-[#5A4A3A] hover:text-[#8B7355] border border-transparent'
              }`}
            >
              {s === 'all' ? `All (${applications.length})` : `${s.charAt(0).toUpperCase() + s.slice(1)} (${applications.filter(a => a.status === s).length})`}
            </button>
          ))}
        </div>
      </div>

      {/* Applications list */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl">
          <Building2 size={36} className="text-[#3E2723] mx-auto mb-3" />
          <p className="text-[#5A4A3A] font-serif text-sm">No applications found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(app => {
            const isExpanded = expanded === app.id;
            const config = statusConfig[app.status] || statusConfig.pending;

            return (
              <div key={app.id} className={`bg-[#1A1A1A] border rounded-xl overflow-hidden transition-all ${isExpanded ? 'border-[#C9A961]/30' : 'border-[#3E2723]/50'}`}>
                {/* Header */}
                <button
                  onClick={() => setExpanded(isExpanded ? null : app.id)}
                  className="w-full p-4 flex items-center justify-between text-left hover:bg-[#1A1A1A]/80 transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-[#0D0D0D] border border-[#3E2723] flex items-center justify-center flex-shrink-0">
                      <Building2 size={18} className="text-[#8B7355]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[#D4C5A9] font-serif text-sm font-semibold truncate">{app.business_name}</p>
                      <p className="text-[#5A4A3A] font-serif text-xs truncate">{app.contact_name} &middot; {app.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                    <span className="hidden md:inline text-[#5A4A3A] font-serif text-xs">
                      {businessTypeLabels[app.business_type] || app.business_type}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border font-serif text-[10px] tracking-[0.1em] uppercase ${config.color}`}>
                      {config.icon} {config.label}
                    </span>
                    <span className="text-[#5A4A3A] font-serif text-xs hidden sm:inline">
                      {new Date(app.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                    {isExpanded ? <ChevronUp size={16} className="text-[#5A4A3A]" /> : <ChevronDown size={16} className="text-[#5A4A3A]" />}
                  </div>
                </button>

                {/* Expanded details */}
                {isExpanded && (
                  <div className="border-t border-[#3E2723]/30 p-5">
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                      <div className="flex items-start gap-2">
                        <Mail size={14} className="text-[#5A4A3A] mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Email</p>
                          <p className="text-[#D4C5A9] font-serif text-sm">{app.email}</p>
                        </div>
                      </div>
                      {app.phone && (
                        <div className="flex items-start gap-2">
                          <Phone size={14} className="text-[#5A4A3A] mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Phone</p>
                            <p className="text-[#D4C5A9] font-serif text-sm">{app.phone}</p>
                          </div>
                        </div>
                      )}
                      {app.website && (
                        <div className="flex items-start gap-2">
                          <Globe size={14} className="text-[#5A4A3A] mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Website</p>
                            <a href={app.website} target="_blank" rel="noopener noreferrer" className="text-[#C9A961] font-serif text-sm hover:underline">{app.website}</a>
                          </div>
                        </div>
                      )}
                      {app.address_city && (
                        <div className="flex items-start gap-2">
                          <MapPin size={14} className="text-[#5A4A3A] mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Location</p>
                            <p className="text-[#D4C5A9] font-serif text-sm">
                              {[app.address_line1, app.address_city, app.address_state, app.address_zip].filter(Boolean).join(', ')}
                            </p>
                          </div>
                        </div>
                      )}
                      {app.years_in_business && (
                        <div className="flex items-start gap-2">
                          <Calendar size={14} className="text-[#5A4A3A] mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Years in Business</p>
                            <p className="text-[#D4C5A9] font-serif text-sm">{app.years_in_business}</p>
                          </div>
                        </div>
                      )}
                      {app.num_locations && (
                        <div className="flex items-start gap-2">
                          <Building2 size={14} className="text-[#5A4A3A] mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Locations</p>
                            <p className="text-[#D4C5A9] font-serif text-sm">{app.num_locations}</p>
                          </div>
                        </div>
                      )}
                      {app.estimated_monthly_volume && (
                        <div className="flex items-start gap-2">
                          <Package size={14} className="text-[#5A4A3A] mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Est. Monthly Volume</p>
                            <p className="text-[#D4C5A9] font-serif text-sm">{app.estimated_monthly_volume}</p>
                          </div>
                        </div>
                      )}
                      {app.tax_id && (
                        <div className="flex items-start gap-2">
                          <Users size={14} className="text-[#5A4A3A] mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Tax ID</p>
                            <p className="text-[#D4C5A9] font-serif text-sm">{app.tax_id}</p>
                          </div>
                        </div>
                      )}
                      {app.how_heard && (
                        <div className="flex items-start gap-2">
                          <AlertCircle size={14} className="text-[#5A4A3A] mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">How Heard</p>
                            <p className="text-[#D4C5A9] font-serif text-sm">{app.how_heard}</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {app.current_brands && (
                      <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-3 mb-4">
                        <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mb-1">Current Brands Carried</p>
                        <p className="text-[#8B7355] font-serif text-sm">{app.current_brands}</p>
                      </div>
                    )}

                    {app.notes && (
                      <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-3 mb-4">
                        <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mb-1">Additional Notes</p>
                        <p className="text-[#8B7355] font-serif text-sm">{app.notes}</p>
                      </div>
                    )}

                    {app.rejection_reason && (
                      <div className="bg-red-500/5 border border-red-500/20 rounded-lg p-3 mb-4">
                        <p className="text-red-400/70 font-serif text-[10px] tracking-[0.15em] uppercase mb-1">Rejection Reason</p>
                        <p className="text-red-400 font-serif text-sm">{app.rejection_reason}</p>
                      </div>
                    )}

                    {/* Actions */}
                    {app.status === 'pending' && (
                      <div className="flex items-center gap-3 pt-4 border-t border-[#3E2723]/30">
                        <button
                          onClick={() => handleApprove(app)}
                          disabled={actionLoading === app.id}
                          className="flex items-center gap-2 px-5 py-2.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-serif text-xs tracking-[0.15em] uppercase rounded-lg hover:bg-emerald-500/15 transition-all disabled:opacity-50"
                        >
                          <UserPlus size={14} /> Approve & Create Account
                        </button>
                        <button
                          onClick={() => setShowRejectModal(app.id)}
                          disabled={actionLoading === app.id}
                          className="flex items-center gap-2 px-5 py-2.5 bg-red-500/10 border border-red-500/30 text-red-400 font-serif text-xs tracking-[0.15em] uppercase rounded-lg hover:bg-red-500/15 transition-all disabled:opacity-50"
                        >
                          <XCircle size={14} /> Reject
                        </button>
                      </div>
                    )}

                    {app.reviewed_at && (
                      <p className="text-[#3E2723] font-serif text-xs mt-3">
                        Reviewed on {new Date(app.reviewed_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setShowRejectModal(null)} />
          <div className="relative bg-[#1A1A1A] border border-[#3E2723] rounded-xl p-6 w-full max-w-md">
            <h3 className="text-white font-serif text-lg mb-4">Reject Application</h3>
            <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">Reason (Optional)</label>
            <textarea
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              placeholder="Provide a reason for rejection..."
              rows={3}
              className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all resize-none mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={() => { setShowRejectModal(null); setRejectReason(''); }}
                className="flex-1 py-2.5 border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase rounded-lg hover:text-[#D4C5A9] transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={!!actionLoading}
                className="flex-1 py-2.5 bg-red-500/10 border border-red-500/30 text-red-400 font-serif text-xs tracking-[0.15em] uppercase rounded-lg hover:bg-red-500/15 transition-all disabled:opacity-50"
              >
                {actionLoading ? 'Rejecting...' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Account Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setShowCreateModal(null)} />
          <div className="relative bg-[#1A1A1A] border border-[#3E2723] rounded-xl p-6 w-full max-w-lg">
            <h3 className="text-white font-serif text-lg mb-2">Create Wholesale Account</h3>
            <p className="text-[#5A4A3A] font-serif text-xs mb-6">
              Creating account for <span className="text-[#C9A961]">{showCreateModal.business_name}</span> ({showCreateModal.email})
            </p>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">Temporary Password</label>
                <div className="flex gap-2">
                  <input
                    value={createForm.password}
                    onChange={e => setCreateForm(p => ({ ...p, password: e.target.value }))}
                    className="flex-1 bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-mono text-sm px-4 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
                  />
                  <button
                    onClick={() => {
                      const pw = Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-4).toUpperCase();
                      setCreateForm(p => ({ ...p, password: pw }));
                    }}
                    className="px-3 py-2.5 bg-[#0D0D0D] border border-[#3E2723] text-[#8B7355] font-serif text-xs rounded-lg hover:text-[#C9A961] transition-all"
                  >
                    Generate
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">Pricing Tier</label>
                <div className="grid grid-cols-3 gap-2">
                  {tierOptions.map(tier => (
                    <button
                      key={tier.value}
                      onClick={() => setCreateForm(p => ({ ...p, pricing_tier: tier.value, discount_percent: tier.discount }))}
                      className={`p-3 rounded-lg border font-serif text-center transition-all ${
                        createForm.pricing_tier === tier.value
                          ? 'bg-[#C9A961]/10 border-[#C9A961]/40 text-[#C9A961]'
                          : 'bg-[#0D0D0D] border-[#3E2723] text-[#8B7355] hover:border-[#5A4A3A]'
                      }`}
                    >
                      <p className="text-xs font-bold uppercase tracking-wider">{tier.value}</p>
                      <p className="text-[10px] mt-1">{tier.discount}% off</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">Custom Discount %</label>
                <input
                  type="number"
                  value={createForm.discount_percent}
                  onChange={e => setCreateForm(p => ({ ...p, discount_percent: parseInt(e.target.value) || 0 }))}
                  min={0}
                  max={80}
                  className="w-32 bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-2.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 transition-all"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowCreateModal(null)}
                className="flex-1 py-3 border border-[#3E2723] text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase rounded-lg hover:text-[#D4C5A9] transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateAccount}
                disabled={!createForm.password || !!actionLoading}
                className="flex-1 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.15em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {actionLoading ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
                {actionLoading ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
