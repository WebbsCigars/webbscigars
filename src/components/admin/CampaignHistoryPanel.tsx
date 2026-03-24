import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
  X, Mail, Clock, CheckCircle, XCircle, AlertCircle,
  Loader2, Send, Users, ChevronDown, ChevronUp,
  Calendar, BarChart3, Eye, RefreshCw
} from 'lucide-react';

interface Campaign {
  id: string;
  name: string;
  subject: string;
  recipient_filter: any;
  total_recipients: number;
  sent_count: number;
  failed_count: number;
  status: string;
  sent_at: string | null;
  created_at: string;
}

interface CampaignRecipient {
  id: string;
  email: string;
  name: string | null;
  status: string;
  error_message: string | null;
  sent_at: string | null;
}

interface CampaignHistoryPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

const STATUS_CONFIG: Record<string, { icon: React.ReactNode; color: string; bg: string; border: string; label: string }> = {
  draft: { icon: <Clock size={12} />, color: 'text-yellow-400', bg: 'bg-yellow-900/20', border: 'border-yellow-500/20', label: 'Draft' },
  sending: { icon: <Loader2 size={12} className="animate-spin" />, color: 'text-blue-400', bg: 'bg-blue-900/20', border: 'border-blue-500/20', label: 'Sending' },
  sent: { icon: <CheckCircle size={12} />, color: 'text-emerald-400', bg: 'bg-emerald-900/20', border: 'border-emerald-500/20', label: 'Sent' },
  partial: { icon: <AlertCircle size={12} />, color: 'text-orange-400', bg: 'bg-orange-900/20', border: 'border-orange-500/20', label: 'Partial' },
  failed: { icon: <XCircle size={12} />, color: 'text-red-400', bg: 'bg-red-900/20', border: 'border-red-500/20', label: 'Failed' },
};

export default function CampaignHistoryPanel({ isOpen, onClose }: CampaignHistoryPanelProps) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [recipients, setRecipients] = useState<CampaignRecipient[]>([]);
  const [loadingRecipients, setLoadingRecipients] = useState(false);

  useEffect(() => {
    if (isOpen) fetchCampaigns();
  }, [isOpen]);

  const fetchCampaigns = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('email_campaigns')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    setCampaigns(data || []);
    setLoading(false);
  };

  const fetchRecipients = async (campaignId: string) => {
    if (expandedId === campaignId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(campaignId);
    setLoadingRecipients(true);
    const { data } = await supabase
      .from('email_campaign_recipients')
      .select('*')
      .eq('campaign_id', campaignId)
      .order('sent_at', { ascending: false })
      .limit(100);
    setRecipients(data || []);
    setLoadingRecipients(false);
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const getFilterDescription = (filter: any): string => {
    if (!filter) return 'All customers';
    const parts: string[] = [];
    if (filter.vipOnly) parts.push('VIP only');
    if (filter.tags?.length) parts.push(`Tags: ${filter.tags.join(', ')}`);
    if (filter.minSpent) parts.push(`Min spent: $${(filter.minSpent / 100).toFixed(0)}`);
    if (filter.minOrders) parts.push(`Min orders: ${filter.minOrders}`);
    if (filter.selectedIds?.length) parts.push(`${filter.selectedIds.length} selected`);
    return parts.length > 0 ? parts.join(' · ') : 'All customers';
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-3xl mx-4 bg-[#1A1A1A] border border-[#3E2723]/60 rounded-xl shadow-2xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#3E2723]/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-500/30 flex items-center justify-center">
              <BarChart3 size={20} className="text-blue-400" />
            </div>
            <div>
              <h2 className="text-white font-serif text-lg tracking-wide">Campaign History</h2>
              <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">
                {campaigns.length} campaign{campaigns.length !== 1 ? 's' : ''} sent
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={fetchCampaigns} className="p-2 rounded-lg text-[#5A4A3A] hover:text-[#C9A961] hover:bg-[#C9A961]/5 transition-all" title="Refresh">
              <RefreshCw size={16} />
            </button>
            <button onClick={onClose} className="p-2 rounded-lg text-[#5A4A3A] hover:text-[#D4C5A9] hover:bg-[#0D0D0D] transition-all">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 size={28} className="text-[#C9A961] animate-spin" />
            </div>
          ) : campaigns.length === 0 ? (
            <div className="text-center py-16">
              <Mail size={40} className="text-[#3E2723] mx-auto mb-4" />
              <p className="text-[#8B7355] font-serif text-lg">No campaigns yet</p>
              <p className="text-[#5A4A3A] font-serif text-sm mt-1">Your sent campaigns will appear here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {campaigns.map(campaign => {
                const statusCfg = STATUS_CONFIG[campaign.status] || STATUS_CONFIG.draft;
                const isExpanded = expandedId === campaign.id;
                const successRate = campaign.total_recipients > 0
                  ? Math.round((campaign.sent_count / campaign.total_recipients) * 100)
                  : 0;

                return (
                  <div key={campaign.id} className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg overflow-hidden">
                    {/* Campaign Row */}
                    <div
                      className="px-5 py-4 cursor-pointer hover:bg-[#111111] transition-colors"
                      onClick={() => fetchRecipients(campaign.id)}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <h3 className="text-[#D4C5A9] font-serif text-sm font-semibold truncate">{campaign.name}</h3>
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-serif font-semibold tracking-wider uppercase ${statusCfg.bg} border ${statusCfg.border} ${statusCfg.color}`}>
                              {statusCfg.icon} {statusCfg.label}
                            </span>
                          </div>
                          <p className="text-[#8B7355] font-serif text-xs truncate mb-2">
                            Subject: {campaign.subject}
                          </p>
                          <div className="flex items-center gap-4 flex-wrap text-[10px] font-serif text-[#5A4A3A]">
                            <span className="flex items-center gap-1">
                              <Users size={10} /> {campaign.total_recipients} recipients
                            </span>
                            <span className="flex items-center gap-1">
                              <Send size={10} /> {campaign.sent_count} sent
                            </span>
                            {campaign.failed_count > 0 && (
                              <span className="flex items-center gap-1 text-red-400">
                                <XCircle size={10} /> {campaign.failed_count} failed
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Calendar size={10} /> {formatDate(campaign.sent_at || campaign.created_at)}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 flex-shrink-0">
                          {/* Success Rate */}
                          {campaign.status !== 'draft' && (
                            <div className="text-center">
                              <p className={`font-serif text-lg font-bold ${successRate >= 90 ? 'text-emerald-400' : successRate >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>
                                {successRate}%
                              </p>
                              <p className="text-[#5A4A3A] font-serif text-[8px] tracking-wider uppercase">Delivered</p>
                            </div>
                          )}
                          <button className="p-1 text-[#5A4A3A] hover:text-[#C9A961] transition-colors">
                            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                          </button>
                        </div>
                      </div>

                      {/* Filter description */}
                      <div className="mt-2 pt-2 border-t border-[#3E2723]/20">
                        <p className="text-[#3E2723] font-serif text-[10px] tracking-wider">
                          Audience: <span className="text-[#5A4A3A]">{getFilterDescription(campaign.recipient_filter)}</span>
                        </p>
                      </div>
                    </div>

                    {/* Expanded Recipients */}
                    {isExpanded && (
                      <div className="border-t border-[#3E2723]/20 px-5 py-4 bg-[#0A0A0A]">
                        {loadingRecipients ? (
                          <div className="flex items-center justify-center py-6">
                            <Loader2 size={20} className="text-[#C9A961] animate-spin" />
                          </div>
                        ) : recipients.length === 0 ? (
                          <p className="text-[#5A4A3A] font-serif text-xs text-center py-4">No recipient data available</p>
                        ) : (
                          <div>
                            <div className="grid grid-cols-[2fr_1fr_1fr] gap-3 px-3 py-2 text-[#5A4A3A] font-serif text-[9px] tracking-[0.2em] uppercase border-b border-[#3E2723]/20">
                              <span>Recipient</span>
                              <span className="text-center">Status</span>
                              <span className="text-center">Sent At</span>
                            </div>
                            <div className="max-h-[250px] overflow-y-auto divide-y divide-[#3E2723]/10">
                              {recipients.map(r => {
                                const rStatus = r.status === 'sent'
                                  ? { icon: <CheckCircle size={10} />, color: 'text-emerald-400', label: 'Sent' }
                                  : r.status === 'failed'
                                  ? { icon: <XCircle size={10} />, color: 'text-red-400', label: 'Failed' }
                                  : { icon: <Clock size={10} />, color: 'text-yellow-400', label: 'Pending' };
                                return (
                                  <div key={r.id} className="grid grid-cols-[2fr_1fr_1fr] gap-3 px-3 py-2.5 items-center">
                                    <div className="min-w-0">
                                      <p className="text-[#D4C5A9] font-serif text-xs truncate">{r.name || r.email}</p>
                                      <p className="text-[#5A4A3A] font-serif text-[10px] truncate">{r.email}</p>
                                    </div>
                                    <div className="flex items-center justify-center">
                                      <span className={`inline-flex items-center gap-1 ${rStatus.color} font-serif text-[10px]`}>
                                        {rStatus.icon} {rStatus.label}
                                      </span>
                                    </div>
                                    <div className="text-center">
                                      <span className="text-[#5A4A3A] font-serif text-[10px]">
                                        {r.sent_at ? new Date(r.sent_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '—'}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
