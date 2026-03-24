import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/AdminLayout';
import {
  Sparkles, Mail, Search, Download, RefreshCw, Loader2,
  CheckCircle, XCircle, Calendar, Users, TrendingUp,
  ArrowUpRight, ChevronLeft, ChevronRight, Filter, Send
} from 'lucide-react';

interface Subscriber {
  id: string;
  email: string;
  name: string | null;
  source: string;
  subscribed: boolean;
  created_at: string;
  updated_at: string;
}

export default function AdminInnerCirclePage() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filterSource, setFilterSource] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const PAGE_SIZE = 25;

  const fetchSubscribers = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      let query = supabase
        .from('newsletter_subscribers')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false });

      if (filterSource !== 'all') {
        query = query.eq('source', filterSource);
      }
      if (filterStatus === 'active') {
        query = query.eq('subscribed', true);
      } else if (filterStatus === 'unsubscribed') {
        query = query.eq('subscribed', false);
      }
      if (search.trim()) {
        query = query.ilike('email', `%${search.trim()}%`);
      }

      query = query.range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

      const { data, count, error } = await query;

      if (error) {
        console.error('Error fetching subscribers:', error);
      } else {
        setSubscribers(data || []);
        setTotalCount(count || 0);
      }
    } catch (err) {
      console.error('Fetch error:', err);
    }

    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    fetchSubscribers();
  }, [page, filterSource, filterStatus]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(0);
      fetchSubscribers();
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleResendWelcome = async (email: string, id: string, name?: string | null) => {
    setResendingId(id);
    try {
      const { data, error } = await supabase.functions.invoke('send-welcome-email', {
        body: { email, ...(name ? { name } : {}) }
      });

      if (error || !data?.success) {
        alert('Failed to resend welcome email. Please try again.');
      } else {
        alert(`Welcome email resent to ${email}`);
      }
    } catch (err) {
      alert('Failed to resend welcome email.');
    }
    setResendingId(null);
  };

  const handleToggleSubscription = async (id: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from('newsletter_subscribers')
      .update({ subscribed: !currentStatus, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (!error) {
      setSubscribers(prev =>
        prev.map(s => s.id === id ? { ...s, subscribed: !currentStatus } : s)
      );
    }
  };

  const handleExportCSV = () => {
    const csv = [
      'Email,Source,Status,Joined',
      ...subscribers.map(s =>
        `${s.email},${s.source},${s.subscribed ? 'Active' : 'Unsubscribed'},${new Date(s.created_at).toLocaleDateString()}`
      )
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inner-circle-subscribers-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);
  const activeCount = subscribers.filter(s => s.subscribed).length;

  // Stats
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const thisWeekStart = new Date();
  thisWeekStart.setDate(thisWeekStart.getDate() - 7);

  const todaySignups = subscribers.filter(s => new Date(s.created_at) >= todayStart).length;
  const weekSignups = subscribers.filter(s => new Date(s.created_at) >= thisWeekStart).length;

  if (loading) {
    return (
      <AdminLayout title="Inner Circle" subtitle="Newsletter subscribers">
        <div className="flex items-center justify-center py-32">
          <div className="text-center">
            <Loader2 size={32} className="text-[#C9A961] animate-spin mx-auto mb-4" />
            <p className="text-[#8B7355] font-serif">Loading subscribers...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Inner Circle" subtitle="Newsletter subscribers & community members">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-lg bg-[#C9A961]/10 flex items-center justify-center">
              <Users size={20} className="text-[#C9A961]" />
            </div>
            <Sparkles size={16} className="text-[#C9A961]/40" />
          </div>
          <p className="text-[#C9A961] font-serif text-3xl font-bold">{totalCount}</p>
          <p className="text-[#5A4A3A] font-serif text-xs tracking-wider mt-1">Total Subscribers</p>
        </div>

        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-900/20 flex items-center justify-center">
              <CheckCircle size={20} className="text-emerald-400" />
            </div>
          </div>
          <p className="text-emerald-400 font-serif text-3xl font-bold">{activeCount}</p>
          <p className="text-[#5A4A3A] font-serif text-xs tracking-wider mt-1">Active Members</p>
        </div>

        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-lg bg-blue-900/20 flex items-center justify-center">
              <TrendingUp size={20} className="text-blue-400" />
            </div>
          </div>
          <p className="text-blue-400 font-serif text-3xl font-bold">{todaySignups}</p>
          <p className="text-[#5A4A3A] font-serif text-xs tracking-wider mt-1">Today's Signups</p>
        </div>

        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-lg bg-purple-900/20 flex items-center justify-center">
              <Calendar size={20} className="text-purple-400" />
            </div>
          </div>
          <p className="text-purple-400 font-serif text-3xl font-bold">{weekSignups}</p>
          <p className="text-[#5A4A3A] font-serif text-xs tracking-wider mt-1">This Week</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl p-4 mb-6">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" size={16} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by email..."
              className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] pl-10 pr-4 py-2.5 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60 transition-all"
            />
          </div>

          {/* Filters */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter size={14} className="text-[#5A4A3A]" />
              <select
                value={filterSource}
                onChange={e => { setFilterSource(e.target.value); setPage(0); }}
                className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] px-3 py-2 rounded-lg font-serif text-xs focus:outline-none focus:border-[#C9A961]/60"
              >
                <option value="all">All Sources</option>
                <option value="footer">Footer</option>
                <option value="popup">Popup</option>
                <option value="checkout">Checkout</option>
              </select>
            </div>

            <select
              value={filterStatus}
              onChange={e => { setFilterStatus(e.target.value); setPage(0); }}
              className="bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] px-3 py-2 rounded-lg font-serif text-xs focus:outline-none focus:border-[#C9A961]/60"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="unsubscribed">Unsubscribed</option>
            </select>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[#3E2723] text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-xs tracking-wider transition-all"
            >
              <Download size={14} />
              Export CSV
            </button>
            <button
              onClick={() => fetchSubscribers(true)}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[#3E2723] text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-xs tracking-wider transition-all disabled:opacity-50"
            >
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Subscribers Table */}
      <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-[#3E2723]/40">
          <div className="flex items-center gap-3">
            <Sparkles size={18} className="text-[#C9A961]" />
            <h3 className="text-white font-serif text-lg tracking-wide">Subscribers</h3>
            <span className="text-[#5A4A3A] font-serif text-xs">({totalCount} total)</span>
          </div>
        </div>

        {subscribers.length === 0 ? (
          <div className="p-12 text-center">
            <Mail size={40} className="text-[#3E2723] mx-auto mb-4" />
            <p className="text-[#5A4A3A] font-serif text-sm mb-2">No subscribers found</p>
            <p className="text-[#3E2723] font-serif text-xs">
              {search ? 'Try adjusting your search or filters.' : 'Subscribers will appear here when people join the Inner Circle.'}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#3E2723]/30">
                    <th className="text-left p-3 px-5 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Email</th>
                    <th className="text-left p-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Source</th>
                    <th className="text-left p-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Status</th>
                    <th className="text-left p-3 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Joined</th>
                    <th className="text-right p-3 px-5 text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {subscribers.map(sub => (
                    <tr key={sub.id} className="border-b border-[#3E2723]/20 hover:bg-[#0D0D0D]/30 transition-colors">
                      <td className="p-3 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center flex-shrink-0">
                            <Mail size={14} className="text-[#C9A961]" />
                          </div>
                          <div>
                            <p className="text-[#D4C5A9] font-serif text-sm">{sub.email}</p>
                            {sub.name && <p className="text-[#5A4A3A] font-serif text-[10px]">{sub.name}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-serif font-semibold tracking-wider uppercase ${
                          sub.source === 'footer'
                            ? 'bg-blue-900/20 border border-blue-500/20 text-blue-400'
                            : sub.source === 'popup'
                            ? 'bg-purple-900/20 border border-purple-500/20 text-purple-400'
                            : 'bg-[#C9A961]/10 border border-[#C9A961]/20 text-[#C9A961]'
                        }`}>
                          {sub.source || 'unknown'}
                        </span>
                      </td>
                      <td className="p-3">
                        <button
                          onClick={() => handleToggleSubscription(sub.id, sub.subscribed)}
                          className="group"
                        >
                          {sub.subscribed ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-serif font-semibold tracking-wider uppercase bg-emerald-900/20 border border-emerald-500/20 text-emerald-400 group-hover:bg-red-900/20 group-hover:border-red-500/20 group-hover:text-red-400 transition-all">
                              <CheckCircle size={10} />
                              <span className="group-hover:hidden">Active</span>
                              <span className="hidden group-hover:inline">Unsubscribe</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-serif font-semibold tracking-wider uppercase bg-red-900/20 border border-red-500/20 text-red-400 group-hover:bg-emerald-900/20 group-hover:border-emerald-500/20 group-hover:text-emerald-400 transition-all">
                              <XCircle size={10} />
                              <span className="group-hover:hidden">Unsubscribed</span>
                              <span className="hidden group-hover:inline">Resubscribe</span>
                            </span>
                          )}
                        </button>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <p className="text-[#8B7355] font-serif text-xs">
                          {new Date(sub.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </p>
                        <p className="text-[#3E2723] font-serif text-[10px]">
                          {new Date(sub.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </td>
                      <td className="p-3 px-5 text-right">
                        <button
                          onClick={() => handleResendWelcome(sub.email, sub.id, sub.name)}

                          disabled={resendingId === sub.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#3E2723] text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-[10px] tracking-wider transition-all disabled:opacity-50"
                          title="Resend welcome email"
                        >
                          {resendingId === sub.id ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : (
                            <Send size={12} />
                          )}
                          Resend
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between p-4 border-t border-[#3E2723]/30">
                <p className="text-[#5A4A3A] font-serif text-xs">
                  Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, totalCount)} of {totalCount}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage(Math.max(0, page - 1))}
                    disabled={page === 0}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#3E2723] text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-xs transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={14} /> Prev
                  </button>
                  <span className="text-[#5A4A3A] font-serif text-xs px-2">
                    Page {page + 1} of {totalPages}
                  </span>
                  <button
                    onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                    disabled={page >= totalPages - 1}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#3E2723] text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-xs transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    Next <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AdminLayout>
  );
}
