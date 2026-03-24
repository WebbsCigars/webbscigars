import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/AdminLayout';
import {
  Mail, MailOpen, Search, Filter, Trash2, Eye,
  ChevronUp, ChevronDown, ChevronLeft,
  MessageCircle, User, Loader2, Inbox,
  ExternalLink, Reply,
  Calendar, Globe, MessageSquare, Check, X
} from 'lucide-react';


// ─── Types ──────────────────────────────────────────────────────────────────────

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  source: string;
  is_read: boolean;
  created_at: string;
}

type SortField = 'created_at' | 'name' | 'email' | 'source';
type SortDir = 'asc' | 'desc';
type FilterStatus = 'all' | 'unread' | 'read';

// ─── Component ──────────────────────────────────────────────────────────────────

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);

  // Detail panel
  const [expandedMessage, setExpandedMessage] = useState<ContactMessage | null>(null);

  // ─── Fetch Messages ─────────────────────────────────────────────────────────

  const fetchMessages = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });

    if (data && !error) {
      setMessages(data);
    } else {
      setMessages([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  // ─── Actions ────────────────────────────────────────────────────────────────

  const handleToggleRead = async (id: string, currentIsRead: boolean) => {
    setActionLoading(id);
    const { error } = await supabase
      .from('contact_messages')
      .update({ is_read: !currentIsRead })
      .eq('id', id);

    if (!error) {
      setMessages(prev =>
        prev.map(m => (m.id === id ? { ...m, is_read: !currentIsRead } : m))
      );
      if (expandedMessage?.id === id) {
        setExpandedMessage(prev => prev ? { ...prev, is_read: !currentIsRead } : null);
      }
    }
    setActionLoading(null);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to permanently delete this message?')) return;
    setActionLoading(id);
    const { error } = await supabase
      .from('contact_messages')
      .delete()
      .eq('id', id);

    if (!error) {
      setMessages(prev => prev.filter(m => m.id !== id));
      if (expandedMessage?.id === id) setExpandedMessage(null);
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
    setActionLoading(null);
  };

  const handleMarkAsRead = async (id: string) => {
    setActionLoading(id);
    const { error } = await supabase
      .from('contact_messages')
      .update({ is_read: true })
      .eq('id', id);

    if (!error) {
      setMessages(prev =>
        prev.map(m => (m.id === id ? { ...m, is_read: true } : m))
      );
      if (expandedMessage?.id === id) {
        setExpandedMessage(prev => prev ? { ...prev, is_read: true } : null);
      }
    }
    setActionLoading(null);
  };

  // Open detail panel and auto-mark as read
  const openMessage = async (msg: ContactMessage) => {
    setExpandedMessage(msg);
    if (!msg.is_read) {
      await handleMarkAsRead(msg.id);
    }
  };

  // ─── Bulk Actions ───────────────────────────────────────────────────────────

  const handleSelectAll = () => {
    if (selectedIds.size === filteredMessages.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredMessages.map(m => m.id)));
    }
  };

  const handleSelectOne = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleBulkMarkRead = async () => {
    if (selectedIds.size === 0) return;
    setBulkLoading(true);
    const ids = Array.from(selectedIds);
    const { error } = await supabase
      .from('contact_messages')
      .update({ is_read: true })
      .in('id', ids);

    if (!error) {
      setMessages(prev =>
        prev.map(m => (ids.includes(m.id) ? { ...m, is_read: true } : m))
      );
      setSelectedIds(new Set());
    }
    setBulkLoading(false);
  };

  const handleBulkMarkUnread = async () => {
    if (selectedIds.size === 0) return;
    setBulkLoading(true);
    const ids = Array.from(selectedIds);
    const { error } = await supabase
      .from('contact_messages')
      .update({ is_read: false })
      .in('id', ids);

    if (!error) {
      setMessages(prev =>
        prev.map(m => (ids.includes(m.id) ? { ...m, is_read: false } : m))
      );
      setSelectedIds(new Set());
    }
    setBulkLoading(false);
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!window.confirm(`Are you sure you want to delete ${selectedIds.size} message(s)?`)) return;
    setBulkLoading(true);
    const ids = Array.from(selectedIds);
    const { error } = await supabase
      .from('contact_messages')
      .delete()
      .in('id', ids);

    if (!error) {
      setMessages(prev => prev.filter(m => !ids.includes(m.id)));
      setSelectedIds(new Set());
      if (expandedMessage && ids.includes(expandedMessage.id)) {
        setExpandedMessage(null);
      }
    }
    setBulkLoading(false);
  };

  // ─── Sort ───────────────────────────────────────────────────────────────────

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'created_at' ? 'desc' : 'asc');
    }
  };

  // ─── Filtered & Sorted ─────────────────────────────────────────────────────

  const filteredMessages = useMemo(() => {
    let result = [...messages];

    // Filter by read/unread
    if (filterStatus === 'unread') {
      result = result.filter(m => !m.is_read);
    } else if (filterStatus === 'read') {
      result = result.filter(m => m.is_read);
    }

    // Search
    if (searchQuery.trim()) {
      const s = searchQuery.toLowerCase();
      result = result.filter(
        m =>
          m.name?.toLowerCase().includes(s) ||
          m.email?.toLowerCase().includes(s) ||
          m.message?.toLowerCase().includes(s) ||
          m.source?.toLowerCase().includes(s)
      );
    }

    // Sort
    result.sort((a, b) => {
      let aVal: any = a[sortField];
      let bVal: any = b[sortField];
      if (sortField === 'created_at') {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      }
      if (typeof aVal === 'string') aVal = aVal.toLowerCase();
      if (typeof bVal === 'string') bVal = bVal.toLowerCase();
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [messages, filterStatus, searchQuery, sortField, sortDir]);

  // ─── Stats ──────────────────────────────────────────────────────────────────

  const stats = useMemo(() => {
    const total = messages.length;
    const unread = messages.filter(m => !m.is_read).length;
    const read = messages.filter(m => m.is_read).length;
    const chatWidget = messages.filter(m => m.source === 'chat_widget').length;
    const website = messages.filter(m => m.source === 'website' || m.source === 'contact_form').length;
    const other = total - chatWidget - website;

    // Today's messages
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayCount = messages.filter(m => new Date(m.created_at) >= today).length;

    return { total, unread, read, chatWidget, website, other, todayCount };
  }, [messages]);

  // ─── Helpers ────────────────────────────────────────────────────────────────

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }) + ' at ' + date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatRelativeTime = (dateStr: string) => {
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHr = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);

    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    if (diffDay < 7) return `${diffDay}d ago`;
    return formatDate(dateStr);
  };

  const getSourceLabel = (source: string) => {
    switch (source) {
      case 'chat_widget': return 'Chat Widget';
      case 'contact_form': return 'Contact Form';
      case 'website': return 'Website';
      default: return source || 'Unknown';
    }
  };

  const getSourceIcon = (source: string) => {
    switch (source) {
      case 'chat_widget': return <MessageCircle size={12} className="text-blue-400" />;
      case 'contact_form': return <Mail size={12} className="text-purple-400" />;
      case 'website': return <Globe size={12} className="text-green-400" />;
      default: return <MessageSquare size={12} className="text-[#8B7355]" />;
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ChevronUp size={12} className="text-[#3E2723] opacity-40" />;
    return sortDir === 'asc' ? (
      <ChevronUp size={12} className="text-[#C9A961]" />
    ) : (
      <ChevronDown size={12} className="text-[#C9A961]" />
    );
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <AdminLayout
      title="Messages"
      subtitle={`${messages.length} total messages · ${stats.unread} unread`}
    >
      {/* Detail Panel (Slide-over) */}
      {expandedMessage && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/60" onClick={() => setExpandedMessage(null)} />
          <div className="relative ml-auto w-full max-w-2xl bg-[#111111] border-l border-[#3E2723]/40 overflow-y-auto">
            {/* Panel Header */}
            <div className="sticky top-0 z-10 bg-[#111111] border-b border-[#3E2723]/40 px-6 py-4 flex items-center justify-between">
              <button
                onClick={() => setExpandedMessage(null)}
                className="flex items-center gap-2 text-[#8B7355] hover:text-[#C9A961] font-serif text-sm transition-colors"
              >
                <ChevronLeft size={16} /> Back to Messages
              </button>
              <div className="flex items-center gap-2">
                {expandedMessage.is_read ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1A1A1A] border border-[#3E2723]/50">
                    <MailOpen size={12} className="text-[#5A4A3A]" />
                    <span className="text-[#5A4A3A] text-xs font-serif">Read</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20">
                    <Mail size={12} className="text-[#C9A961]" />
                    <span className="text-[#C9A961] text-xs font-serif">Unread</span>
                  </span>
                )}
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Sender Info */}
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#C9A961]/20 to-[#A8893D]/10 border border-[#C9A961]/20 flex items-center justify-center flex-shrink-0">
                    <User size={24} className="text-[#C9A961]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-white font-serif text-lg font-semibold tracking-wide">{expandedMessage.name}</h3>
                    <a
                      href={`mailto:${expandedMessage.email}`}
                      className="text-[#C9A961] font-serif text-sm hover:underline underline-offset-2 flex items-center gap-1.5 mt-1"
                    >
                      <Mail size={13} />
                      {expandedMessage.email}
                      <ExternalLink size={10} className="opacity-50" />
                    </a>
                    <div className="flex items-center gap-4 mt-3">
                      <div className="flex items-center gap-1.5">
                        {getSourceIcon(expandedMessage.source)}
                        <span className="text-[#8B7355] font-serif text-xs">{getSourceLabel(expandedMessage.source)}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar size={12} className="text-[#5A4A3A]" />
                        <span className="text-[#5A4A3A] font-serif text-xs">
                          {formatDateTime(expandedMessage.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Message Content */}
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-6 h-6 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center">
                    <MessageSquare size={12} className="text-[#C9A961]" />
                  </div>
                  <span className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase">Message</span>
                </div>
                <div className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-5">
                  <p className="text-[#D4C5A9] font-serif text-sm leading-relaxed whitespace-pre-wrap">
                    {expandedMessage.message}
                  </p>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
                <h3 className="text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-4">Quick Actions</h3>
                <div className="flex flex-wrap gap-3">
                  <a
                    href={`mailto:${expandedMessage.email}?subject=Re: Your message to Webb's Cigars&body=%0A%0A---%0AOriginal message from ${expandedMessage.name}:%0A${encodeURIComponent(expandedMessage.message)}`}
                    className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] rounded-lg font-serif font-bold text-xs tracking-[0.15em] uppercase hover:from-[#D4B872] hover:to-[#B8994D] transition-all"
                  >
                    <Reply size={14} /> Reply via Email
                  </a>
                  <button
                    onClick={() => handleToggleRead(expandedMessage.id, expandedMessage.is_read)}
                    disabled={actionLoading === expandedMessage.id}
                    className="flex items-center gap-2 px-4 py-2.5 bg-[#0D0D0D] border border-[#3E2723] text-[#8B7355] rounded-lg font-serif text-xs tracking-[0.15em] uppercase hover:border-[#C9A961]/30 hover:text-[#C9A961] transition-all disabled:opacity-50"
                  >
                    {expandedMessage.is_read ? (
                      <><Mail size={14} /> Mark Unread</>
                    ) : (
                      <><MailOpen size={14} /> Mark Read</>
                    )}
                  </button>
                </div>
              </div>

              {/* Danger Zone */}
              <div className="bg-red-900/10 border border-red-500/20 rounded-lg p-6">
                <h3 className="text-red-400 font-serif text-xs tracking-[0.3em] uppercase mb-3">Danger Zone</h3>
                <p className="text-[#5A4A3A] font-serif text-xs mb-4">
                  Permanently delete this message. This action cannot be undone.
                </p>
                <button
                  onClick={() => handleDelete(expandedMessage.id)}
                  disabled={actionLoading === expandedMessage.id}
                  className="flex items-center gap-2 px-4 py-2 bg-red-900/20 border border-red-500/30 text-red-400 rounded font-serif text-xs hover:bg-red-900/40 transition-all disabled:opacity-50"
                >
                  <Trash2 size={13} /> Delete Message Permanently
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-[#C9A961]/10 flex items-center justify-center">
              <Inbox size={18} className="text-[#C9A961]" />
            </div>
          </div>
          <p className="text-white font-serif text-2xl">{stats.total}</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">Total Messages</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-amber-900/20 flex items-center justify-center">
              <Mail size={18} className="text-amber-400" />
            </div>
          </div>
          <p className="text-white font-serif text-2xl">{stats.unread}</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">Unread</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-green-900/20 flex items-center justify-center">
              <MailOpen size={18} className="text-green-500" />
            </div>
          </div>
          <p className="text-white font-serif text-2xl">{stats.read}</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">Read</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-blue-900/20 flex items-center justify-center">
              <MessageCircle size={18} className="text-blue-400" />
            </div>
          </div>
          <p className="text-white font-serif text-2xl">{stats.chatWidget}</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">From Chat</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-purple-900/20 flex items-center justify-center">
              <Globe size={18} className="text-purple-400" />
            </div>
          </div>
          <p className="text-white font-serif text-2xl">{stats.website}</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">From Website</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-cyan-900/20 flex items-center justify-center">
              <Calendar size={18} className="text-cyan-400" />
            </div>
          </div>
          <p className="text-white font-serif text-2xl">{stats.todayCount}</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">Today</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
          <input
            type="text"
            placeholder="Search by name, email, or message content..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5A4A3A] hover:text-[#C9A961] transition-colors"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Filter size={14} className="text-[#5A4A3A]" />
          {(['all', 'unread', 'read'] as FilterStatus[]).map(status => {
            const counts: Record<FilterStatus, number> = {
              all: stats.total,
              unread: stats.unread,
              read: stats.read,
            };
            return (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-4 py-2.5 rounded-lg font-serif text-xs tracking-[0.15em] uppercase transition-all ${
                  filterStatus === status
                    ? 'bg-[#C9A961] text-[#1A1A1A] font-bold'
                    : 'bg-[#1A1A1A] border border-[#3E2723] text-[#8B7355] hover:border-[#C9A961]/30'
                }`}
              >
                {status} ({counts[status]})
              </button>
            );
          })}
        </div>
      </div>

      {/* Bulk Actions Bar */}
      {selectedIds.size > 0 && (
        <div className="bg-[#1A1A1A] border border-[#C9A961]/20 rounded-lg px-5 py-3 mb-4 flex items-center justify-between animate-in slide-in-from-top-2 fade-in duration-200">
          <div className="flex items-center gap-3">
            <span className="text-[#C9A961] font-serif text-sm font-semibold">
              {selectedIds.size} selected
            </span>
            <button
              onClick={() => setSelectedIds(new Set())}
              className="text-[#5A4A3A] hover:text-[#D4C5A9] font-serif text-xs transition-colors"
            >
              Clear
            </button>
          </div>
          <div className="flex items-center gap-2">
            {bulkLoading ? (
              <Loader2 size={16} className="text-[#C9A961] animate-spin" />
            ) : (
              <>
                <button
                  onClick={handleBulkMarkRead}
                  className="flex items-center gap-1.5 px-3 py-2 bg-[#0D0D0D] border border-[#3E2723] text-[#8B7355] rounded-lg font-serif text-xs hover:border-[#C9A961]/30 hover:text-[#C9A961] transition-all"
                >
                  <MailOpen size={13} /> Mark Read
                </button>
                <button
                  onClick={handleBulkMarkUnread}
                  className="flex items-center gap-1.5 px-3 py-2 bg-[#0D0D0D] border border-[#3E2723] text-[#8B7355] rounded-lg font-serif text-xs hover:border-[#C9A961]/30 hover:text-[#C9A961] transition-all"
                >
                  <Mail size={13} /> Mark Unread
                </button>
                <button
                  onClick={handleBulkDelete}
                  className="flex items-center gap-1.5 px-3 py-2 bg-red-900/10 border border-red-500/20 text-red-400 rounded-lg font-serif text-xs hover:bg-red-900/30 transition-all"
                >
                  <Trash2 size={13} /> Delete
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Messages Table */}
      {loading ? (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-12 text-center">
          <div className="animate-spin w-8 h-8 border-2 border-[#C9A961] border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-[#8B7355] font-serif">Loading messages...</p>
        </div>
      ) : filteredMessages.length === 0 ? (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-12 text-center">
          <Inbox size={40} className="text-[#3E2723] mx-auto mb-4" />
          <p className="text-[#8B7355] font-serif text-lg mb-2">
            {messages.length === 0 ? 'No messages yet' : 'No messages match your filters'}
          </p>
          <p className="text-[#5A4A3A] font-serif text-sm">
            {messages.length === 0
              ? 'Messages from the chat widget and contact forms will appear here.'
              : 'Try adjusting your search or filter criteria.'}
          </p>
        </div>
      ) : (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#3E2723]/50">
                  <th className="p-4 w-10">
                    <button
                      onClick={handleSelectAll}
                      className={`w-5 h-5 rounded border flex items-center justify-center transition-all ${
                        selectedIds.size === filteredMessages.length && filteredMessages.length > 0
                          ? 'bg-[#C9A961] border-[#C9A961]'
                          : selectedIds.size > 0
                          ? 'bg-[#C9A961]/30 border-[#C9A961]/50'
                          : 'border-[#3E2723] hover:border-[#5A4A3A]'
                      }`}
                    >
                      {selectedIds.size === filteredMessages.length && filteredMessages.length > 0 ? (
                        <Check size={12} className="text-[#1A1A1A]" />
                      ) : selectedIds.size > 0 ? (
                        <div className="w-2 h-0.5 bg-[#1A1A1A] rounded" />
                      ) : null}
                    </button>
                  </th>
                  <th className="p-4 w-10">
                    <span className="text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase">Status</span>
                  </th>
                  <th className="text-left p-4">
                    <button
                      onClick={() => handleSort('name')}
                      className="flex items-center gap-1 text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase hover:text-[#D4B872]"
                    >
                      Name <SortIcon field="name" />
                    </button>
                  </th>
                  <th className="text-left p-4">
                    <button
                      onClick={() => handleSort('email')}
                      className="flex items-center gap-1 text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase hover:text-[#D4B872]"
                    >
                      Email <SortIcon field="email" />
                    </button>
                  </th>
                  <th className="text-left p-4">
                    <span className="text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase">Message</span>
                  </th>
                  <th className="text-left p-4">
                    <button
                      onClick={() => handleSort('source')}
                      className="flex items-center gap-1 text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase hover:text-[#D4B872]"
                    >
                      Source <SortIcon field="source" />
                    </button>
                  </th>
                  <th className="text-left p-4">
                    <button
                      onClick={() => handleSort('created_at')}
                      className="flex items-center gap-1 text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase hover:text-[#D4B872]"
                    >
                      Date <SortIcon field="created_at" />
                    </button>
                  </th>
                  <th className="text-right p-4">
                    <span className="text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredMessages.map(msg => {
                  const isSelected = selectedIds.has(msg.id);
                  return (
                    <tr
                      key={msg.id}
                      className={`border-b border-[#3E2723]/30 hover:bg-[#0D0D0D]/50 transition-colors cursor-pointer ${
                        !msg.is_read ? 'bg-[#C9A961]/[0.03]' : ''
                      } ${isSelected ? 'bg-[#C9A961]/[0.06]' : ''}`}
                      onClick={() => openMessage(msg)}
                    >
                      {/* Checkbox */}
                      <td className="p-4" onClick={e => e.stopPropagation()}>
                        <button
                          onClick={() => handleSelectOne(msg.id)}
                          className={`w-5 h-5 rounded border flex items-center justify-center transition-all ${
                            isSelected
                              ? 'bg-[#C9A961] border-[#C9A961]'
                              : 'border-[#3E2723] hover:border-[#5A4A3A]'
                          }`}
                        >
                          {isSelected && <Check size={12} className="text-[#1A1A1A]" />}
                        </button>
                      </td>

                      {/* Read/Unread indicator */}
                      <td className="p-4">
                        {msg.is_read ? (
                          <div className="w-7 h-7 rounded-full bg-[#1A1A1A] border border-[#3E2723]/50 flex items-center justify-center" title="Read">
                            <MailOpen size={13} className="text-[#3E2723]" />
                          </div>
                        ) : (
                          <div className="relative w-7 h-7 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/30 flex items-center justify-center" title="Unread">
                            <Mail size={13} className="text-[#C9A961]" />
                            <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-[#C9A961] rounded-full border border-[#1A1A1A]" />
                          </div>
                        )}
                      </td>

                      {/* Name */}
                      <td className="p-4">
                        <p className={`font-serif text-sm ${!msg.is_read ? 'text-white font-semibold' : 'text-[#D4C5A9]'}`}>
                          {msg.name}
                        </p>
                      </td>

                      {/* Email */}
                      <td className="p-4">
                        <p className="text-[#8B7355] font-serif text-sm truncate max-w-[180px]">
                          {msg.email}
                        </p>
                      </td>

                      {/* Message preview */}
                      <td className="p-4 max-w-xs">
                        <p className={`font-serif text-sm line-clamp-2 leading-relaxed ${!msg.is_read ? 'text-[#D4C5A9]' : 'text-[#8B7355]'}`}>
                          {msg.message}
                        </p>
                      </td>

                      {/* Source */}
                      <td className="p-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0D0D0D] border border-[#3E2723]/50">
                          {getSourceIcon(msg.source)}
                          <span className="text-[#8B7355] text-[11px] font-serif whitespace-nowrap">
                            {getSourceLabel(msg.source)}
                          </span>
                        </span>
                      </td>

                      {/* Date */}
                      <td className="p-4 whitespace-nowrap">
                        <p className="text-[#8B7355] font-serif text-xs">{formatRelativeTime(msg.created_at)}</p>
                        <p className="text-[#3E2723] font-serif text-[10px] mt-0.5">{formatDate(msg.created_at)}</p>
                      </td>

                      {/* Actions */}
                      <td className="p-4" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          {actionLoading === msg.id ? (
                            <div className="animate-spin w-5 h-5 border-2 border-[#C9A961] border-t-transparent rounded-full" />
                          ) : (
                            <>
                              <button
                                onClick={() => handleToggleRead(msg.id, msg.is_read)}
                                className="flex items-center gap-1 px-3 py-1.5 bg-[#0D0D0D] border border-[#3E2723] text-[#8B7355] rounded text-xs font-serif hover:border-[#C9A961]/30 hover:text-[#C9A961] transition-all"
                                title={msg.is_read ? 'Mark unread' : 'Mark read'}
                              >
                                {msg.is_read ? <Mail size={13} /> : <MailOpen size={13} />}
                              </button>
                              <button
                                onClick={() => openMessage(msg)}
                                className="flex items-center gap-1 px-3 py-1.5 bg-[#0D0D0D] border border-[#3E2723] text-[#8B7355] rounded text-xs font-serif hover:border-[#C9A961]/30 hover:text-[#C9A961] transition-all"
                                title="View message"
                              >
                                <Eye size={13} />
                              </button>
                              <button
                                onClick={() => handleDelete(msg.id)}
                                className="flex items-center gap-1 px-3 py-1.5 bg-red-900/10 border border-red-500/20 text-red-400 rounded text-xs font-serif hover:bg-red-900/30 transition-all"
                                title="Delete message"
                              >
                                <Trash2 size={13} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="px-4 py-3 border-t border-[#3E2723]/30 flex items-center justify-between">
            <p className="text-[#5A4A3A] font-serif text-xs">
              Showing {filteredMessages.length} of {messages.length} messages
              {searchQuery && ` matching "${searchQuery}"`}
            </p>
            <p className="text-[#5A4A3A] font-serif text-xs">Click a row to view full message</p>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
