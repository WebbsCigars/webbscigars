import React, { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/AdminLayout';
import ReviewAnalytics from '@/components/admin/ReviewAnalytics';
import ReviewImageLightbox from '@/components/ReviewImageLightbox';
import {
  Star, Check, X, Trash2, ChevronUp, ChevronDown,
  Eye, Clock, CheckCircle, XCircle, BarChart3,
  Search, Filter, MessageSquare, ShieldCheck, Send,
  ChevronLeft, User, ExternalLink, Loader2, CornerDownRight,
  TrendingUp, List, AlertCircle, RefreshCw, Sparkles,
  Wand2, Zap, Heart, Shield, AlertTriangle, Copy,
  CheckCheck, RotateCcw, Users, ChevronRight, Camera,
  Image as ImageIcon, Award, Gift, Trophy,
} from 'lucide-react';


type SortField = 'created_at' | 'customer_name' | 'cigar_name' | 'rating' | 'status';
type SortDir = 'asc' | 'desc';
type FilterStatus = 'all' | 'pending' | 'approved' | 'rejected';
type TabView = 'analytics' | 'reviews' | 'attention';
type AiTone = 'professional' | 'friendly' | 'empathetic' | 'grateful';

const toneOptions: { value: AiTone; label: string; icon: React.ReactNode; desc: string }[] = [
  { value: 'professional', label: 'Professional', icon: <Shield size={12} />, desc: 'Courteous & brand-appropriate' },
  { value: 'friendly', label: 'Friendly', icon: <Heart size={12} />, desc: 'Warm & conversational' },
  { value: 'empathetic', label: 'Empathetic', icon: <Users size={12} />, desc: 'Understanding & resolution-focused' },
  { value: 'grateful', label: 'Grateful', icon: <Sparkles size={12} />, desc: 'Appreciative & celebratory' },
];

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [filterPhotos, setFilterPhotos] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [expandedReview, setExpandedReview] = useState<any>(null);
  const [adminResponse, setAdminResponse] = useState('');
  const [responseSaving, setResponseSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<TabView>('analytics');
  const [analyticsDateRange, setAnalyticsDateRange] = useState<'7d' | '30d' | '90d' | '12m' | 'all'>('30d');

  // Quick reply state
  const [quickReplyId, setQuickReplyId] = useState<string | null>(null);
  const [quickReplyText, setQuickReplyText] = useState('');
  const [quickReplySaving, setQuickReplySaving] = useState(false);
  const quickReplyRef = useRef<HTMLTextAreaElement>(null);

  // AI generation state
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiTone, setAiTone] = useState<AiTone>('professional');
  const [aiError, setAiError] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  // AI generation for detail panel
  const [detailAiGenerating, setDetailAiGenerating] = useState(false);
  const [detailAiTone, setDetailAiTone] = useState<AiTone>('professional');
  const [detailAiError, setDetailAiError] = useState('');

  // Lightbox state
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [showLightbox, setShowLightbox] = useState(false);

  const replyTemplates = [
    { label: 'Thank You', text: 'Thank you for your wonderful review! We\'re delighted you enjoyed your experience with us.' },
    { label: 'Appreciate Feedback', text: 'We truly appreciate you taking the time to share your feedback. Your insights help us continue to improve.' },
    { label: 'Sorry to Hear', text: 'We\'re sorry to hear about your experience. We take all feedback seriously and would love the opportunity to make things right. Please reach out to us directly so we can assist you.' },
    { label: 'Come Back', text: 'Thank you for your kind words! We look forward to welcoming you back for another exceptional experience.' },
  ];

  const openLightbox = (images: string[], index: number) => {
    setLightboxImages(images);
    setLightboxIndex(index);
    setShowLightbox(true);
  };

  // Fetch all reviews
  const fetchReviews = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('ecom_reviews')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setReviews(data);
    if (error) console.error('Error fetching reviews:', error);
    setLoading(false);
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  // AI Response Generation (Quick Reply)
  const generateAiResponse = async (review: any) => {
    setAiGenerating(true);
    setAiError('');
    try {
      const { data, error } = await supabase.functions.invoke('generate-review-response', {
        body: {
          reviewText: review.review_text,
          reviewTitle: review.title,
          customerName: review.customer_name,
          rating: review.rating,
          productName: review.cigar_name,
          tone: aiTone,
        }
      });
      if (error) throw error;
      if (data?.success && data?.response) {
        setQuickReplyText(data.response);
      } else {
        throw new Error(data?.error || 'Failed to generate response');
      }
    } catch (err: any) {
      setAiError(err.message || 'Failed to generate AI response');
    }
    setAiGenerating(false);
  };

  // AI Response Generation (Detail Panel)
  const generateDetailAiResponse = async () => {
    if (!expandedReview) return;
    setDetailAiGenerating(true);
    setDetailAiError('');
    try {
      const { data, error } = await supabase.functions.invoke('generate-review-response', {
        body: {
          reviewText: expandedReview.review_text,
          reviewTitle: expandedReview.title,
          customerName: expandedReview.customer_name,
          rating: expandedReview.rating,
          productName: expandedReview.cigar_name,
          tone: detailAiTone,
        }
      });
      if (error) throw error;
      if (data?.success && data?.response) {
        setAdminResponse(data.response);
      } else {
        throw new Error(data?.error || 'Failed to generate response');
      }
    } catch (err: any) {
      setDetailAiError(err.message || 'Failed to generate AI response');
    }
    setDetailAiGenerating(false);
  };

  const handleApprove = async (id: string) => {
    setActionLoading(id);
    const { error } = await supabase
      .from('ecom_reviews')
      .update({ status: 'approved', approved: true, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (!error) {
      setReviews(prev => prev.map(r => r.id === id ? { ...r, status: 'approved', approved: true } : r));
      if (expandedReview?.id === id) setExpandedReview((prev: any) => ({ ...prev, status: 'approved', approved: true }));
    }
    setActionLoading(null);
  };

  const handleReject = async (id: string) => {
    setActionLoading(id);
    const { error } = await supabase
      .from('ecom_reviews')
      .update({ status: 'rejected', approved: false, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (!error) {
      setReviews(prev => prev.map(r => r.id === id ? { ...r, status: 'rejected', approved: false } : r));
      if (expandedReview?.id === id) setExpandedReview((prev: any) => ({ ...prev, status: 'rejected', approved: false }));
    }
    setActionLoading(null);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to permanently delete this review?')) return;
    setActionLoading(id);
    const { error } = await supabase
      .from('ecom_reviews')
      .delete()
      .eq('id', id);
    if (!error) {
      setReviews(prev => prev.filter(r => r.id !== id));
      if (expandedReview?.id === id) setExpandedReview(null);
    }
    setActionLoading(null);
  };

  const handleSaveResponse = async () => {
    if (!expandedReview) return;
    setResponseSaving(true);
    const now = new Date().toISOString();
    const { error } = await supabase
      .from('ecom_reviews')
      .update({
        admin_response: adminResponse.trim() || null,
        admin_response_at: adminResponse.trim() ? now : null,
        updated_at: now,
      })
      .eq('id', expandedReview.id);
    if (!error) {
      const updated = {
        ...expandedReview,
        admin_response: adminResponse.trim() || null,
        admin_response_at: adminResponse.trim() ? now : null,
      };
      setExpandedReview(updated);
      setReviews(prev => prev.map(r => r.id === expandedReview.id ? updated : r));
    }
    setResponseSaving(false);
  };

  const handleRemoveResponse = async () => {
    if (!expandedReview) return;
    setResponseSaving(true);
    const { error } = await supabase
      .from('ecom_reviews')
      .update({ admin_response: null, admin_response_at: null, updated_at: new Date().toISOString() })
      .eq('id', expandedReview.id);
    if (!error) {
      const updated = { ...expandedReview, admin_response: null, admin_response_at: null };
      setExpandedReview(updated);
      setReviews(prev => prev.map(r => r.id === expandedReview.id ? updated : r));
      setAdminResponse('');
    }
    setResponseSaving(false);
  };

  const openQuickReply = (reviewId: string, existingResponse?: string) => {
    setQuickReplyId(reviewId);
    setQuickReplyText(existingResponse || '');
    setAiError('');
    setTimeout(() => quickReplyRef.current?.focus(), 100);
  };

  const closeQuickReply = () => {
    setQuickReplyId(null);
    setQuickReplyText('');
    setAiError('');
    setShowPreview(false);
  };

  const handleQuickReplySave = async (reviewId: string) => {
    if (!quickReplyText.trim()) return;
    setQuickReplySaving(true);
    const now = new Date().toISOString();
    const { error } = await supabase
      .from('ecom_reviews')
      .update({
        admin_response: quickReplyText.trim(),
        admin_response_at: now,
        updated_at: now,
      })
      .eq('id', reviewId);
    if (!error) {
      setReviews(prev => prev.map(r =>
        r.id === reviewId
          ? { ...r, admin_response: quickReplyText.trim(), admin_response_at: now }
          : r
      ));
      closeQuickReply();
    }
    setQuickReplySaving(false);
  };

  const handleQuickReplyRemove = async (reviewId: string) => {
    setQuickReplySaving(true);
    const { error } = await supabase
      .from('ecom_reviews')
      .update({ admin_response: null, admin_response_at: null, updated_at: new Date().toISOString() })
      .eq('id', reviewId);
    if (!error) {
      setReviews(prev => prev.map(r =>
        r.id === reviewId
          ? { ...r, admin_response: null, admin_response_at: null }
          : r
      ));
      closeQuickReply();
    }
    setQuickReplySaving(false);
  };

  const openReview = (review: any) => {
    setExpandedReview(review);
    setAdminResponse(review.admin_response || '');
    setDetailAiError('');
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir(field === 'created_at' ? 'desc' : 'asc');
    }
  };

  // Filtered and sorted reviews
  const filteredReviews = useMemo(() => {
    let result = [...reviews];
    if (filterStatus !== 'all') {
      result = result.filter(r => r.status === filterStatus);
    }
    if (filterPhotos) {
      result = result.filter(r => r.images && r.images.length > 0);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(r =>
        r.customer_name?.toLowerCase().includes(q) ||
        r.cigar_name?.toLowerCase().includes(q) ||
        r.review_text?.toLowerCase().includes(q) ||
        r.title?.toLowerCase().includes(q) ||
        r.admin_response?.toLowerCase().includes(q)
      );
    }
    result.sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];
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
  }, [reviews, filterStatus, filterPhotos, searchQuery, sortField, sortDir]);

  // Stats
  const stats = useMemo(() => {
    const total = reviews.length;
    const approved = reviews.filter(r => r.status === 'approved').length;
    const pending = reviews.filter(r => r.status === 'pending' || (!r.status && !r.approved)).length;
    const rejected = reviews.filter(r => r.status === 'rejected').length;
    const avgRating = total > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / total) : 0;
    const withResponse = reviews.filter(r => r.admin_response).length;
    const withPhotos = reviews.filter(r => r.images && r.images.length > 0).length;
    const totalPhotos = reviews.reduce((s, r) => s + (r.images?.length || 0), 0);
    const distribution = [0, 0, 0, 0, 0];
    reviews.forEach(r => { if (r.rating >= 1 && r.rating <= 5) distribution[r.rating - 1]++; });
    return { total, approved, pending, rejected, avgRating, withResponse, withPhotos, totalPhotos, distribution };
  }, [reviews]);

  const unrepliedCount = useMemo(() => {
    return reviews.filter(r => !r.admin_response && r.status === 'approved').length;
  }, [reviews]);

  const needsAttentionReviews = useMemo(() => {
    return reviews
      .filter(r => r.rating <= 3 && !r.admin_response && (r.status === 'approved' || r.status === 'pending'))
      .sort((a, b) => a.rating - b.rating || new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }, [reviews]);

  const StatusBadge = ({ status }: { status: string }) => {
    if (status === 'approved') return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-900/20 border border-green-500/20">
        <CheckCircle size={12} className="text-green-500" />
        <span className="text-green-400 text-xs font-serif">Approved</span>
      </span>
    );
    if (status === 'rejected') return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-900/20 border border-red-500/20">
        <XCircle size={12} className="text-red-500" />
        <span className="text-red-400 text-xs font-serif">Rejected</span>
      </span>
    );
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-yellow-900/20 border border-yellow-500/20">
        <Clock size={12} className="text-yellow-500" />
        <span className="text-yellow-400 text-xs font-serif">Pending</span>
      </span>
    );
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ChevronUp size={12} className="text-[#3E2723] opacity-40" />;
    return sortDir === 'asc'
      ? <ChevronUp size={12} className="text-[#C9A961]" />
      : <ChevronDown size={12} className="text-[#C9A961]" />;
  };

  const ResponsePreview = ({ reviewData, responseText }: { reviewData: any; responseText: string }) => (
    <div className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-4">
      <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase mb-3 flex items-center gap-1.5">
        <Eye size={10} /> Product Page Preview
      </p>
      <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-7 h-7 rounded-full bg-[#0D0D0D] border border-[#3E2723] flex items-center justify-center">
            <User size={12} className="text-[#5A4A3A]" />
          </div>
          <span className="text-[#D4C5A9] font-serif text-xs">{reviewData.customer_name}</span>
          <div className="flex gap-0.5 ml-auto">
            {[1,2,3,4,5].map(n => (
              <Star key={n} size={9} className={n <= reviewData.rating ? 'text-[#C9A961] fill-[#C9A961]' : 'text-[#3E2723]'} />
            ))}
          </div>
        </div>
        {reviewData.title && <p className="text-white font-serif text-xs font-medium mb-1">{reviewData.title}</p>}
        <p className="text-[#8B7355] font-serif text-[11px] leading-relaxed line-clamp-2">{reviewData.review_text}</p>
        {responseText.trim() && (
          <div className="mt-3 ml-3 pl-3 border-l-2 border-[#C9A961]/30 bg-[#0D0D0D]/50 rounded-r-lg p-3">
            <div className="flex items-center gap-1.5 mb-1.5">
              <div className="w-4 h-4 rounded-full bg-gradient-to-br from-[#C9A961] to-[#A8893D] flex items-center justify-center">
                <MessageSquare size={7} className="text-[#1A1A1A]" />
              </div>
              <span className="text-[#C9A961] font-serif text-[9px] tracking-[0.2em] uppercase font-bold">
                Webb's Cigars Response
              </span>
            </div>
            <p className="text-[#8B7355] font-serif text-[11px] leading-relaxed">{responseText}</p>
          </div>
        )}
      </div>
    </div>
  );

  // Photo gallery for detail panel
  const ReviewPhotos = ({ images }: { images: string[] }) => {
    if (!images || images.length === 0) return null;
    return (
      <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
        <h3 className="text-amber-400 font-serif text-xs tracking-[0.3em] uppercase mb-4 flex items-center gap-2">
          <Camera size={14} /> Review Photos ({images.length})
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {images.map((img, idx) => (
            <button
              key={idx}
              onClick={() => openLightbox(images, idx)}
              className="relative group overflow-hidden rounded-lg border border-[#3E2723] hover:border-amber-500/50 transition-all aspect-square"
            >
              <img
                src={img}
                alt={`Review photo ${idx + 1}`}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center">
                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <ImageIcon size={18} className="text-white" />
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <AdminLayout title="Review Management" subtitle={`${reviews.length} total reviews · ${stats.pending} pending moderation`}>
      {/* Lightbox */}
      {showLightbox && (
        <ReviewImageLightbox
          images={lightboxImages}
          initialIndex={lightboxIndex}
          onClose={() => setShowLightbox(false)}
        />
      )}

      {/* Expanded Review Detail Panel */}
      {expandedReview && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/60" onClick={() => setExpandedReview(null)} />
          <div className="relative ml-auto w-full max-w-2xl bg-[#111111] border-l border-[#3E2723]/40 overflow-y-auto">
            <div className="sticky top-0 z-10 bg-[#111111] border-b border-[#3E2723]/40 px-6 py-4 flex items-center justify-between">
              <button onClick={() => setExpandedReview(null)} className="flex items-center gap-2 text-[#8B7355] hover:text-[#C9A961] font-serif text-sm transition-colors">
                <ChevronLeft size={16} /> Back to Reviews
              </button>
              <div className="flex items-center gap-2">
                {expandedReview.images && expandedReview.images.length > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-900/20 border border-amber-500/20">
                    <Camera size={11} className="text-amber-400" />
                    <span className="text-amber-400 text-[10px] font-serif">{expandedReview.images.length}</span>
                  </span>
                )}
                <StatusBadge status={expandedReview.status || 'pending'} />
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Review Info */}
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-[#0D0D0D] border border-[#3E2723] flex items-center justify-center">
                      <User size={20} className="text-[#5A4A3A]" />
                    </div>
                    <div>
                      <p className="text-[#D4C5A9] font-serif font-medium">{expandedReview.customer_name}</p>
                      <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">
                        {new Date(expandedReview.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                        {' at '}
                        {new Date(expandedReview.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1,2,3,4,5].map(n => (
                      <Star key={n} size={16} className={n <= expandedReview.rating ? 'text-[#C9A961] fill-[#C9A961]' : 'text-[#3E2723]'} />
                    ))}
                  </div>
                </div>

                {expandedReview.verified_purchase && (
                  <div className="flex items-center gap-2 bg-green-900/15 border border-green-500/20 rounded px-3 py-2 mb-4">
                    <ShieldCheck size={14} className="text-green-500" />
                    <span className="text-green-400 font-serif text-xs">Verified Purchase</span>
                  </div>
                )}

                <div className="mb-4">
                  <p className="text-[#5A4A3A] font-serif text-xs tracking-[0.2em] uppercase mb-1">Product</p>
                  <p className="text-[#D4C5A9] font-serif text-sm">{expandedReview.cigar_name || 'Unknown Product'}</p>
                </div>

                {expandedReview.title && (
                  <div className="mb-4">
                    <p className="text-[#5A4A3A] font-serif text-xs tracking-[0.2em] uppercase mb-1">Review Title</p>
                    <p className="text-white font-serif font-medium">{expandedReview.title}</p>
                  </div>
                )}

                <div>
                  <p className="text-[#5A4A3A] font-serif text-xs tracking-[0.2em] uppercase mb-1">Review</p>
                  <p className="text-[#8B7355] font-serif text-sm leading-relaxed">{expandedReview.review_text}</p>
                </div>
              </div>

              {/* Review Photos in Detail Panel */}
              <ReviewPhotos images={expandedReview.images || []} />

              {/* Loyalty Points Awarded */}
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
                <h3 className="text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-4 flex items-center gap-2">
                  <Trophy size={14} /> Review Incentive Points
                </h3>
                {expandedReview.loyalty_points_awarded > 0 ? (
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#C9A961]/20 to-amber-900/20 border-2 border-[#C9A961]/30 flex items-center justify-center">
                      <Award size={24} className="text-[#C9A961]" />
                    </div>
                    <div>
                      <div className="flex items-baseline gap-2">
                        <p className="text-[#C9A961] font-serif text-2xl font-bold">+{expandedReview.loyalty_points_awarded}</p>
                        <span className="text-[#5A4A3A] font-serif text-xs">points awarded</span>
                      </div>
                      <p className="text-[#8B7355] font-serif text-xs mt-1">
                        {expandedReview.images && expandedReview.images.length > 0 ? (
                          <span className="flex items-center gap-1.5">
                            <Camera size={11} className="text-amber-400" />
                            Photo review bonus ({expandedReview.images.length} photo{expandedReview.images.length > 1 ? 's' : ''}) — 50 base + 50 photo bonus
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5">
                            <MessageSquare size={11} />
                            Text review — 50 points
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#0D0D0D] border border-[#3E2723] flex items-center justify-center">
                      <Gift size={16} className="text-[#3E2723]" />
                    </div>
                    <div>
                      <p className="text-[#5A4A3A] font-serif text-sm">No loyalty points awarded</p>
                      <p className="text-[#3E2723] font-serif text-xs mt-0.5">Points are awarded automatically when customers submit reviews</p>
                    </div>
                  </div>
                )}
              </div>


              {/* Moderation Actions */}
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
                <h3 className="text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-4">Moderation</h3>
                <div className="flex gap-3">
                  {expandedReview.status !== 'approved' && (
                    <button onClick={() => handleApprove(expandedReview.id)} disabled={actionLoading === expandedReview.id}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-900/20 border border-green-500/30 text-green-400 rounded-lg font-serif text-sm hover:bg-green-900/40 transition-all disabled:opacity-50">
                      <CheckCircle size={16} /> Approve
                    </button>
                  )}
                  {expandedReview.status !== 'rejected' && (
                    <button onClick={() => handleReject(expandedReview.id)} disabled={actionLoading === expandedReview.id}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-900/20 border border-red-500/30 text-red-400 rounded-lg font-serif text-sm hover:bg-red-900/40 transition-all disabled:opacity-50">
                      <XCircle size={16} /> Reject
                    </button>
                  )}
                  {expandedReview.status !== 'pending' && (
                    <button
                      onClick={() => {
                        setActionLoading(expandedReview.id);
                        supabase.from('ecom_reviews').update({ status: 'pending', approved: false, updated_at: new Date().toISOString() }).eq('id', expandedReview.id).then(({ error }) => {
                          if (!error) {
                            setReviews(prev => prev.map(r => r.id === expandedReview.id ? { ...r, status: 'pending', approved: false } : r));
                            setExpandedReview((prev: any) => ({ ...prev, status: 'pending', approved: false }));
                          }
                          setActionLoading(null);
                        });
                      }}
                      disabled={actionLoading === expandedReview.id}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-yellow-900/20 border border-yellow-500/30 text-yellow-400 rounded-lg font-serif text-sm hover:bg-yellow-900/40 transition-all disabled:opacity-50">
                      <Clock size={16} /> Set Pending
                    </button>
                  )}
                </div>
              </div>

              {/* Admin Response Section with AI */}
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase flex items-center gap-2">
                    <MessageSquare size={14} /> Public Response
                  </h3>
                  {expandedReview.admin_response && (
                    <span className="text-[#5A4A3A] font-serif text-[10px]">
                      Responded {expandedReview.admin_response_at
                        ? new Date(expandedReview.admin_response_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                        : ''}
                    </span>
                  )}
                </div>
                <p className="text-[#5A4A3A] font-serif text-xs mb-3">
                  This response will be publicly visible on the product page below the customer's review.
                </p>

                {/* AI Generation */}
                <div className="bg-gradient-to-r from-purple-900/10 to-blue-900/10 border border-purple-500/20 rounded-lg p-4 mb-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles size={14} className="text-purple-400" />
                    <span className="text-purple-400 font-serif text-xs tracking-[0.15em] uppercase font-bold">AI Response Generator</span>
                  </div>
                  <div className="flex items-center gap-2 mb-3 flex-wrap">
                    {toneOptions.map(t => (
                      <button key={t.value} onClick={() => setDetailAiTone(t.value)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-serif text-xs transition-all ${
                          detailAiTone === t.value
                            ? 'bg-purple-500/20 border border-purple-500/40 text-purple-300'
                            : 'bg-[#0D0D0D] border border-[#3E2723] text-[#8B7355] hover:border-purple-500/30'
                        }`} title={t.desc}>
                        {t.icon} {t.label}
                      </button>
                    ))}
                  </div>
                  <button onClick={generateDetailAiResponse} disabled={detailAiGenerating}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-serif text-xs tracking-[0.1em] uppercase rounded-lg hover:from-purple-500 hover:to-blue-500 transition-all disabled:opacity-50">
                    {detailAiGenerating ? (<><Loader2 size={13} className="animate-spin" /> Generating...</>) : (<><Wand2 size={13} /> Generate {detailAiTone} Response</>)}
                  </button>
                  {detailAiError && <p className="text-red-400 font-serif text-xs mt-2">{detailAiError}</p>}
                </div>

                <div className="mb-3">
                  <p className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase mb-2">Quick Templates</p>
                  <div className="flex flex-wrap gap-1.5">
                    {replyTemplates.map(t => (
                      <button key={t.label} onClick={() => setAdminResponse(t.text)}
                        className="px-2.5 py-1 rounded bg-[#0D0D0D] border border-[#3E2723] text-[#8B7355] font-serif text-[10px] hover:border-[#C9A961]/30 hover:text-[#C9A961] transition-all">
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea value={adminResponse} onChange={(e) => setAdminResponse(e.target.value)}
                  placeholder="Write a public response to this review..." rows={4} maxLength={1000}
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder-[#3E2723] resize-none mb-3" />
                <div className="flex items-center justify-between">
                  <span className="text-[#3E2723] font-serif text-xs">{adminResponse.length}/1000</span>
                  <div className="flex gap-2">
                    {expandedReview.admin_response && (
                      <button onClick={handleRemoveResponse} disabled={responseSaving}
                        className="px-4 py-2 border border-red-500/30 text-red-400 rounded font-serif text-xs hover:bg-red-900/20 transition-all disabled:opacity-50">
                        Remove Response
                      </button>
                    )}
                    <button onClick={handleSaveResponse} disabled={responseSaving || !adminResponse.trim()}
                      className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.15em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50">
                      {responseSaving ? <div className="animate-spin w-3 h-3 border-2 border-[#1A1A1A] border-t-transparent rounded-full" /> : <Send size={12} />}
                      {expandedReview.admin_response ? 'Update Response' : 'Post Response'}
                    </button>
                  </div>
                </div>

                {adminResponse.trim() && (
                  <div className="mt-4">
                    <ResponsePreview reviewData={expandedReview} responseText={adminResponse} />
                  </div>
                )}
              </div>

              {/* Danger Zone */}
              <div className="bg-red-900/10 border border-red-500/20 rounded-lg p-6">
                <h3 className="text-red-400 font-serif text-xs tracking-[0.3em] uppercase mb-3">Danger Zone</h3>
                <p className="text-[#5A4A3A] font-serif text-xs mb-4">Permanently delete this review. This action cannot be undone.</p>
                <button onClick={() => handleDelete(expandedReview.id)} disabled={actionLoading === expandedReview.id}
                  className="flex items-center gap-2 px-4 py-2 bg-red-900/20 border border-red-500/30 text-red-400 rounded font-serif text-xs hover:bg-red-900/40 transition-all disabled:opacity-50">
                  <Trash2 size={13} /> Delete Review Permanently
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-1 bg-[#111111] border border-[#3E2723]/50 rounded-lg p-1">
          <button onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-md font-serif text-sm transition-all ${
              activeTab === 'analytics' ? 'bg-[#C9A961] text-[#1A1A1A] font-bold' : 'text-[#8B7355] hover:text-[#D4C5A9]'
            }`}>
            <TrendingUp size={15} /> Analytics
          </button>
          <button onClick={() => setActiveTab('reviews')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-md font-serif text-sm transition-all ${
              activeTab === 'reviews' ? 'bg-[#C9A961] text-[#1A1A1A] font-bold' : 'text-[#8B7355] hover:text-[#D4C5A9]'
            }`}>
            <List size={15} /> Reviews
            {stats.pending > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-yellow-500/20 text-yellow-400 text-[10px] font-bold">{stats.pending}</span>
            )}
          </button>
          <button onClick={() => setActiveTab('attention')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-md font-serif text-sm transition-all ${
              activeTab === 'attention' ? 'bg-[#C9A961] text-[#1A1A1A] font-bold' : 'text-[#8B7355] hover:text-[#D4C5A9]'
            }`}>
            <AlertTriangle size={15} /> Needs Attention
            {needsAttentionReviews.length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-red-500/20 text-red-400 text-[10px] font-bold">{needsAttentionReviews.length}</span>
            )}
          </button>
        </div>
        <button onClick={fetchReviews} disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#1A1A1A] border border-[#3E2723] rounded-lg text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 font-serif text-xs transition-all disabled:opacity-50">
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Analytics Tab */}
      {activeTab === 'analytics' && (
        <ReviewAnalytics reviews={reviews} dateRange={analyticsDateRange} onDateRangeChange={setAnalyticsDateRange} onViewReview={openReview} />
      )}

      {/* Needs Attention Tab */}
      {activeTab === 'attention' && (
        <div className="space-y-6">
          <div className="bg-red-900/10 border border-red-500/20 rounded-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <AlertTriangle size={20} className="text-red-400" />
              <h2 className="text-red-400 font-serif text-lg">Priority Review Queue</h2>
            </div>
            <p className="text-[#8B7355] font-serif text-sm">
              These are negative and neutral reviews (1-3 stars) that haven't received a response yet.
            </p>
          </div>

          {needsAttentionReviews.length === 0 ? (
            <div className="bg-[#1A1A1A] border border-green-500/20 rounded-lg p-12 text-center">
              <CheckCircle size={48} className="text-green-500 mx-auto mb-4" />
              <h3 className="text-white font-serif text-xl mb-2">All Caught Up!</h3>
              <p className="text-[#8B7355] font-serif text-sm">All negative and neutral reviews have been responded to.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {needsAttentionReviews.map((review) => {
                const isQuickReplyOpen = quickReplyId === review.id;
                const reviewImages: string[] = review.images || [];
                return (
                  <div key={review.id} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg overflow-hidden hover:border-red-500/30 transition-all">
                    <div className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            review.rating <= 2 ? 'bg-red-900/20 border border-red-500/30' : 'bg-yellow-900/20 border border-yellow-500/30'
                          }`}>
                            <span className={`font-serif text-sm font-bold ${review.rating <= 2 ? 'text-red-400' : 'text-yellow-400'}`}>{review.rating}</span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-[#D4C5A9] font-serif font-medium">{review.customer_name}</p>
                              {review.verified_purchase && <ShieldCheck size={12} className="text-green-500" />}
                              {reviewImages.length > 0 && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-900/20 border border-amber-500/20">
                                  <Camera size={10} className="text-amber-400" />
                                  <span className="text-amber-400 text-[10px] font-serif">{reviewImages.length}</span>
                                </span>
                              )}
                              <StatusBadge status={review.status || 'pending'} />
                            </div>
                            <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">
                              {review.cigar_name} · {new Date(review.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {[1,2,3,4,5].map(n => (<Star key={n} size={14} className={n <= review.rating ? 'text-[#C9A961] fill-[#C9A961]' : 'text-[#3E2723]'} />))}
                        </div>
                      </div>

                      {review.title && <h4 className="text-white font-serif font-medium mb-2">{review.title}</h4>}
                      <p className="text-[#8B7355] font-serif text-sm leading-relaxed mb-4">{review.review_text}</p>

                      {/* Inline photo thumbnails */}
                      {reviewImages.length > 0 && (
                        <div className="flex gap-2 mb-4">
                          {reviewImages.map((img, idx) => (
                            <button key={idx} onClick={() => openLightbox(reviewImages, idx)}
                              className="w-16 h-16 rounded-lg overflow-hidden border border-[#3E2723] hover:border-amber-500/50 transition-all">
                              <img src={img} alt="" className="w-full h-full object-cover" />
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => { if (isQuickReplyOpen) closeQuickReply(); else openQuickReply(review.id, ''); }}
                          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-serif text-xs transition-all ${
                            isQuickReplyOpen
                              ? 'bg-[#C9A961]/20 border border-[#C9A961]/40 text-[#C9A961]'
                              : 'bg-gradient-to-r from-purple-600/20 to-blue-600/20 border border-purple-500/30 text-purple-300 hover:from-purple-600/30 hover:to-blue-600/30'
                          }`}>
                          <Sparkles size={13} /> {isQuickReplyOpen ? 'Close Reply' : 'Respond with AI'}
                        </button>
                        {review.status !== 'approved' && (
                          <button onClick={() => handleApprove(review.id)} disabled={actionLoading === review.id}
                            className="flex items-center gap-1.5 px-3 py-2 bg-green-900/20 border border-green-500/30 text-green-400 rounded-lg font-serif text-xs hover:bg-green-900/40 transition-all disabled:opacity-50">
                            <Check size={13} /> Approve
                          </button>
                        )}
                        <button onClick={() => openReview(review)}
                          className="flex items-center gap-1.5 px-3 py-2 bg-[#0D0D0D] border border-[#3E2723] text-[#8B7355] rounded-lg font-serif text-xs hover:border-[#C9A961]/30 hover:text-[#C9A961] transition-all">
                          <Eye size={13} /> Details
                        </button>
                      </div>
                    </div>

                    {/* Quick Reply with AI */}
                    {isQuickReplyOpen && (
                      <div className="border-t border-[#3E2723]/30 bg-[#0D0D0D]/80 px-6 py-5">
                        <div className="flex items-center gap-2 mb-3 flex-wrap">
                          <Sparkles size={12} className="text-purple-400" />
                          <span className="text-purple-400 font-serif text-[10px] tracking-[0.15em] uppercase">AI Tone:</span>
                          {toneOptions.map(t => (
                            <button key={t.value} onClick={() => setAiTone(t.value)}
                              className={`flex items-center gap-1 px-2 py-1 rounded font-serif text-[10px] transition-all ${
                                aiTone === t.value ? 'bg-purple-500/20 border border-purple-500/40 text-purple-300' : 'bg-[#1A1A1A] border border-[#3E2723] text-[#8B7355] hover:border-purple-500/30'
                              }`}>
                              {t.icon} {t.label}
                            </button>
                          ))}
                          <button onClick={() => generateAiResponse(review)} disabled={aiGenerating}
                            className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-serif text-[10px] tracking-[0.1em] uppercase rounded hover:from-purple-500 hover:to-blue-500 transition-all disabled:opacity-50 ml-auto">
                            {aiGenerating ? (<><Loader2 size={11} className="animate-spin" /> Generating...</>) : (<><Wand2 size={11} /> Generate</>)}
                          </button>
                        </div>
                        {aiError && <p className="text-red-400 font-serif text-xs mb-2">{aiError}</p>}

                        <div className="flex items-center gap-2 flex-wrap mb-3">
                          <span className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Templates:</span>
                          {replyTemplates.map(t => (
                            <button key={t.label} onClick={() => setQuickReplyText(t.text)}
                              className="px-2 py-0.5 rounded bg-[#1A1A1A] border border-[#3E2723] text-[#8B7355] font-serif text-[10px] hover:border-[#C9A961]/30 hover:text-[#C9A961] transition-all">
                              {t.label}
                            </button>
                          ))}
                        </div>

                        <textarea ref={quickReplyRef} value={quickReplyText} onChange={(e) => setQuickReplyText(e.target.value)}
                          placeholder="Write a public response to this review..." rows={3} maxLength={1000}
                          className="w-full bg-[#111111] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder-[#3E2723] resize-none" />

                        <div className="flex items-center justify-between mt-3">
                          <span className="text-[#3E2723] font-serif text-xs">{quickReplyText.length}/1000</span>
                          <div className="flex items-center gap-2">
                            <button onClick={closeQuickReply} className="px-3 py-1.5 border border-[#3E2723] text-[#8B7355] rounded font-serif text-xs hover:border-[#5A4A3A] transition-all">Cancel</button>
                            <button onClick={() => handleQuickReplySave(review.id)} disabled={quickReplySaving || !quickReplyText.trim()}
                              className="flex items-center gap-1.5 px-4 py-1.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.1em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50">
                              {quickReplySaving ? <Loader2 size={12} className="animate-spin" /> : <Send size={11} />} Post Response
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Reviews Tab */}
      {activeTab === 'reviews' && (
        <>
          {/* Unreplied Alert */}
          {unrepliedCount > 0 && (
            <div className="bg-blue-900/10 border border-blue-500/20 rounded-lg p-4 mb-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-900/20 flex items-center justify-center">
                  <MessageSquare size={18} className="text-blue-400" />
                </div>
                <div>
                  <p className="text-blue-300 font-serif text-sm font-medium">
                    {unrepliedCount} approved review{unrepliedCount !== 1 ? 's' : ''} without a response
                  </p>
                  <p className="text-blue-400/60 font-serif text-xs mt-0.5">
                    Responding to reviews builds trust and encourages more customer feedback
                  </p>
                </div>
              </div>
              <button onClick={() => setActiveTab('attention')}
                className="px-4 py-2 bg-blue-900/20 border border-blue-500/30 text-blue-400 rounded-lg font-serif text-xs hover:bg-blue-900/40 transition-all flex-shrink-0 flex items-center gap-1.5">
                <AlertTriangle size={12} /> View Priority Queue
              </button>
            </div>
          )}

          {/* Quick Stats Row */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4 mb-8">
            <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-[#C9A961]/10 flex items-center justify-center">
                  <BarChart3 size={18} className="text-[#C9A961]" />
                </div>
              </div>
              <p className="text-white font-serif text-2xl">{stats.total}</p>
              <p className="text-[#5A4A3A] font-serif text-xs mt-1">Total Reviews</p>
            </div>
            <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-yellow-900/20 flex items-center justify-center">
                  <Clock size={18} className="text-yellow-500" />
                </div>
              </div>
              <p className="text-white font-serif text-2xl">{stats.pending}</p>
              <p className="text-[#5A4A3A] font-serif text-xs mt-1">Pending</p>
            </div>
            <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-green-900/20 flex items-center justify-center">
                  <CheckCircle size={18} className="text-green-500" />
                </div>
              </div>
              <p className="text-white font-serif text-2xl">{stats.approved}</p>
              <p className="text-[#5A4A3A] font-serif text-xs mt-1">Approved</p>
            </div>
            <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-[#C9A961]/10 flex items-center justify-center">
                  <Star size={18} className="text-[#C9A961]" />
                </div>
              </div>
              <div className="flex items-baseline gap-1.5">
                <p className="text-white font-serif text-2xl">{stats.avgRating.toFixed(1)}</p>
                <div className="flex gap-0.5">
                  {[1,2,3,4,5].map(n => (
                    <Star key={n} size={10} className={n <= Math.round(stats.avgRating) ? 'text-[#C9A961] fill-[#C9A961]' : 'text-[#3E2723]'} />
                  ))}
                </div>
              </div>
              <p className="text-[#5A4A3A] font-serif text-xs mt-1">Avg Rating</p>
            </div>
            <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-blue-900/20 flex items-center justify-center">
                  <MessageSquare size={18} className="text-blue-400" />
                </div>
              </div>
              <p className="text-white font-serif text-2xl">{stats.withResponse}</p>
              <p className="text-[#5A4A3A] font-serif text-xs mt-1">With Response</p>
            </div>
            {/* Photo Reviews Stat */}
            <div className="bg-[#1A1A1A] border border-amber-500/20 rounded-lg p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-amber-900/20 flex items-center justify-center">
                  <Camera size={18} className="text-amber-400" />
                </div>
              </div>
              <p className="text-white font-serif text-2xl">{stats.withPhotos}</p>
              <p className="text-amber-400/60 font-serif text-xs mt-1">Photo Reviews</p>
            </div>
            <div className="bg-[#1A1A1A] border border-amber-500/10 rounded-lg p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-amber-900/10 flex items-center justify-center">
                  <ImageIcon size={18} className="text-amber-400/60" />
                </div>
              </div>
              <p className="text-white font-serif text-2xl">{stats.totalPhotos}</p>
              <p className="text-amber-400/40 font-serif text-xs mt-1">Total Images</p>
            </div>
          </div>

          {/* Rating Distribution */}
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6 mb-8">
            <h3 className="text-[#C9A961] font-serif text-sm tracking-[0.2em] uppercase mb-4">Rating Distribution</h3>
            <div className="space-y-2">
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = stats.distribution[stars - 1];
                const pct = stats.total > 0 ? (count / stats.total) * 100 : 0;
                return (
                  <div key={stars} className="flex items-center gap-3">
                    <div className="flex items-center gap-1 w-20">
                      <span className="text-[#D4C5A9] font-serif text-sm">{stars}</span>
                      <Star size={12} className="text-[#C9A961] fill-[#C9A961]" />
                    </div>
                    <div className="flex-1 h-3 bg-[#0D0D0D] rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-[#C9A961] to-[#A8893D] rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-[#8B7355] font-serif text-sm w-8 text-right">{count}</span>
                    <span className="text-[#5A4A3A] font-serif text-xs w-12 text-right">{pct.toFixed(0)}%</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Filters & Search */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
              <input type="text" placeholder="Search by name, product, title, review text, or response..."
                value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]" />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Filter size={14} className="text-[#5A4A3A]" />
              {(['all', 'pending', 'approved', 'rejected'] as FilterStatus[]).map(status => {
                const counts: Record<FilterStatus, number> = {
                  all: stats.total, pending: stats.pending, approved: stats.approved, rejected: stats.rejected,
                };
                return (
                  <button key={status} onClick={() => setFilterStatus(status)}
                    className={`px-4 py-2.5 rounded-lg font-serif text-xs tracking-[0.15em] uppercase transition-all ${
                      filterStatus === status
                        ? 'bg-[#C9A961] text-[#1A1A1A] font-bold'
                        : 'bg-[#1A1A1A] border border-[#3E2723] text-[#8B7355] hover:border-[#C9A961]/30'
                    }`}>
                    {status} ({counts[status]})
                  </button>
                );
              })}
              {/* Photo Filter */}
              <button
                onClick={() => setFilterPhotos(!filterPhotos)}
                className={`flex items-center gap-1.5 px-4 py-2.5 rounded-lg font-serif text-xs tracking-[0.15em] uppercase transition-all ${
                  filterPhotos
                    ? 'bg-amber-500 text-[#1A1A1A] font-bold'
                    : 'bg-[#1A1A1A] border border-amber-500/30 text-amber-400 hover:border-amber-500/50'
                }`}
              >
                <Camera size={13} /> Photos ({stats.withPhotos})
              </button>
            </div>
          </div>

          {/* Reviews Table */}
          {loading ? (
            <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-12 text-center">
              <div className="animate-spin w-8 h-8 border-2 border-[#C9A961] border-t-transparent rounded-full mx-auto mb-4" />
              <p className="text-[#8B7355] font-serif">Loading reviews...</p>
            </div>
          ) : filteredReviews.length === 0 ? (
            <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-12 text-center">
              <Eye size={32} className="text-[#3E2723] mx-auto mb-4" />
              <p className="text-[#8B7355] font-serif">No reviews match your filters.</p>
            </div>
          ) : (
            <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[#3E2723]/50">
                      <th className="text-left p-4">
                        <button onClick={() => handleSort('status')} className="flex items-center gap-1 text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase hover:text-[#D4B872]">
                          Status <SortIcon field="status" />
                        </button>
                      </th>
                      <th className="text-left p-4">
                        <button onClick={() => handleSort('customer_name')} className="flex items-center gap-1 text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase hover:text-[#D4B872]">
                          Customer <SortIcon field="customer_name" />
                        </button>
                      </th>
                      <th className="text-left p-4">
                        <button onClick={() => handleSort('cigar_name')} className="flex items-center gap-1 text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase hover:text-[#D4B872]">
                          Product <SortIcon field="cigar_name" />
                        </button>
                      </th>
                      <th className="text-left p-4">
                        <button onClick={() => handleSort('rating')} className="flex items-center gap-1 text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase hover:text-[#D4B872]">
                          Rating <SortIcon field="rating" />
                        </button>
                      </th>
                      <th className="text-left p-4">
                        <span className="text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase">Review</span>
                      </th>
                      <th className="text-left p-4">
                        <span className="text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase">Media</span>
                      </th>
                      <th className="text-left p-4">
                        <button onClick={() => handleSort('created_at')} className="flex items-center gap-1 text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase hover:text-[#D4B872]">
                          Date <SortIcon field="created_at" />
                        </button>
                      </th>
                      <th className="text-right p-4">
                        <span className="text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReviews.map((review) => {
                      const reviewStatus = review.status || (review.approved ? 'approved' : 'pending');
                      const isQuickReplyOpen = quickReplyId === review.id;
                      const reviewImages: string[] = review.images || [];
                      return (
                        <React.Fragment key={review.id}>
                          <tr
                            className={`border-b border-[#3E2723]/30 hover:bg-[#0D0D0D]/50 transition-colors cursor-pointer ${
                              reviewStatus === 'pending' ? 'bg-yellow-900/5' : reviewStatus === 'rejected' ? 'bg-red-900/5' : ''
                            }`}
                            onClick={() => openReview(review)}
                          >
                            <td className="p-4">
                              <StatusBadge status={reviewStatus} />
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-2">
                                <p className="text-[#D4C5A9] font-serif text-sm">{review.customer_name}</p>
                                {review.verified_purchase && <ShieldCheck size={12} className="text-green-500" title="Verified Purchase" />}
                              </div>
                            </td>
                            <td className="p-4">
                              <p className="text-[#8B7355] font-serif text-sm">{review.cigar_name || 'Unknown'}</p>
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-1">
                                {[1,2,3,4,5].map(n => (<Star key={n} size={13} className={n <= review.rating ? 'text-[#C9A961] fill-[#C9A961]' : 'text-[#3E2723]'} />))}
                              </div>
                            </td>
                            <td className="p-4 max-w-xs">
                              {review.title && <p className="text-[#D4C5A9] font-serif text-xs font-medium mb-0.5 truncate">{review.title}</p>}
                              <p className="text-[#8B7355] font-serif text-sm line-clamp-2 leading-relaxed">{review.review_text}</p>
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-2">
                                {/* Camera badge for photo reviews */}
                                {reviewImages.length > 0 ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-900/20 border border-amber-500/20" title={`${reviewImages.length} photo${reviewImages.length > 1 ? 's' : ''}`}>
                                    <Camera size={11} className="text-amber-400" />
                                    <span className="text-amber-400 text-[10px] font-serif font-bold">{reviewImages.length}</span>
                                  </span>
                                ) : (
                                  <span className="text-[#3E2723] font-serif text-xs">—</span>
                                )}
                                {/* Response badge */}
                                {review.admin_response && (
                                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-blue-900/20 border border-blue-500/20">
                                    <MessageSquare size={10} className="text-blue-400" />
                                    <span className="text-blue-400 text-[10px] font-serif">Replied</span>
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-4 whitespace-nowrap">
                              <p className="text-[#5A4A3A] font-serif text-xs">
                                {new Date(review.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                              </p>
                            </td>
                            <td className="p-4" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-end gap-1.5">
                                {actionLoading === review.id ? (
                                  <div className="animate-spin w-5 h-5 border-2 border-[#C9A961] border-t-transparent rounded-full" />
                                ) : (
                                  <>
                                    <button
                                      onClick={(e) => { e.stopPropagation(); if (isQuickReplyOpen) closeQuickReply(); else openQuickReply(review.id, review.admin_response || ''); }}
                                      className={`flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-serif transition-all ${
                                        isQuickReplyOpen
                                          ? 'bg-[#C9A961]/20 border border-[#C9A961]/40 text-[#C9A961]'
                                          : review.admin_response
                                            ? 'bg-blue-900/10 border border-blue-500/20 text-blue-400 hover:bg-blue-900/30'
                                            : 'bg-[#0D0D0D] border border-[#3E2723] text-[#8B7355] hover:border-[#C9A961]/30 hover:text-[#C9A961]'
                                      }`}
                                      title={review.admin_response ? 'Edit response' : 'Quick reply'}>
                                      <CornerDownRight size={12} />
                                    </button>
                                    {reviewStatus !== 'approved' && (
                                      <button onClick={() => handleApprove(review.id)}
                                        className="flex items-center gap-1 px-2.5 py-1.5 bg-green-900/20 border border-green-500/30 text-green-400 rounded text-xs font-serif hover:bg-green-900/40 transition-all" title="Approve review">
                                        <Check size={13} />
                                      </button>
                                    )}
                                    {reviewStatus !== 'rejected' && (
                                      <button onClick={() => handleReject(review.id)}
                                        className="flex items-center gap-1 px-2.5 py-1.5 bg-red-900/10 border border-red-500/20 text-red-400 rounded text-xs font-serif hover:bg-red-900/30 transition-all" title="Reject review">
                                        <X size={13} />
                                      </button>
                                    )}
                                    <button onClick={() => openReview(review)}
                                      className="flex items-center gap-1 px-2.5 py-1.5 bg-[#0D0D0D] border border-[#3E2723] text-[#8B7355] rounded text-xs font-serif hover:border-[#C9A961]/30 hover:text-[#C9A961] transition-all" title="View details">
                                      <Eye size={13} />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>

                          {/* Quick Reply Inline Row */}
                          {isQuickReplyOpen && (
                            <tr className="bg-[#0D0D0D]/80">
                              <td colSpan={8} className="p-0">
                                <div className="px-6 py-4 border-b border-[#3E2723]/30">
                                  <div className="flex items-start gap-4">
                                    <div className="flex-shrink-0 pt-2">
                                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#C9A961] to-[#A8893D] flex items-center justify-center">
                                        <CornerDownRight size={14} className="text-[#1A1A1A]" />
                                      </div>
                                    </div>
                                    <div className="flex-1 space-y-3">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <Sparkles size={12} className="text-purple-400" />
                                        <span className="text-purple-400 font-serif text-[10px] tracking-[0.15em] uppercase">AI Tone:</span>
                                        {toneOptions.map(t => (
                                          <button key={t.value} onClick={() => setAiTone(t.value)}
                                            className={`flex items-center gap-1 px-2 py-0.5 rounded font-serif text-[10px] transition-all ${
                                              aiTone === t.value ? 'bg-purple-500/20 border border-purple-500/40 text-purple-300' : 'bg-[#1A1A1A] border border-[#3E2723] text-[#8B7355] hover:border-purple-500/30'
                                            }`}>
                                            {t.icon} {t.label}
                                          </button>
                                        ))}
                                        <button onClick={() => generateAiResponse(review)} disabled={aiGenerating}
                                          className="flex items-center gap-1 px-2.5 py-0.5 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-serif text-[10px] tracking-[0.1em] uppercase rounded hover:from-purple-500 hover:to-blue-500 transition-all disabled:opacity-50 ml-auto">
                                          {aiGenerating ? (<><Loader2 size={10} className="animate-spin" /> Generating...</>) : (<><Wand2 size={10} /> Generate</>)}
                                        </button>
                                      </div>
                                      {aiError && <p className="text-red-400 font-serif text-xs">{aiError}</p>}

                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.2em] uppercase">Templates:</span>
                                        {replyTemplates.map(t => (
                                          <button key={t.label} onClick={() => setQuickReplyText(t.text)}
                                            className="px-2 py-0.5 rounded bg-[#1A1A1A] border border-[#3E2723] text-[#8B7355] font-serif text-[10px] hover:border-[#C9A961]/30 hover:text-[#C9A961] transition-all">
                                            {t.label}
                                          </button>
                                        ))}
                                      </div>

                                      <textarea ref={quickReplyRef} value={quickReplyText} onChange={(e) => setQuickReplyText(e.target.value)}
                                        placeholder="Write a public response to this review..." rows={3} maxLength={1000}
                                        className="w-full bg-[#111111] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder-[#3E2723] resize-none"
                                        onClick={(e) => e.stopPropagation()} />

                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                          <span className="text-[#3E2723] font-serif text-xs">{quickReplyText.length}/1000</span>
                                          <button onClick={(e) => { e.stopPropagation(); setShowPreview(!showPreview); }}
                                            className={`flex items-center gap-1 text-xs font-serif transition-colors ${showPreview ? 'text-[#C9A961]' : 'text-[#5A4A3A] hover:text-[#8B7355]'}`}>
                                            <Eye size={11} /> Preview
                                          </button>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          {review.admin_response && (
                                            <button onClick={(e) => { e.stopPropagation(); handleQuickReplyRemove(review.id); }} disabled={quickReplySaving}
                                              className="px-3 py-1.5 border border-red-500/30 text-red-400 rounded font-serif text-xs hover:bg-red-900/20 transition-all disabled:opacity-50">
                                              Remove
                                            </button>
                                          )}
                                          <button onClick={(e) => { e.stopPropagation(); closeQuickReply(); }}
                                            className="px-3 py-1.5 border border-[#3E2723] text-[#8B7355] rounded font-serif text-xs hover:border-[#5A4A3A] transition-all">
                                            Cancel
                                          </button>
                                          <button onClick={(e) => { e.stopPropagation(); handleQuickReplySave(review.id); }} disabled={quickReplySaving || !quickReplyText.trim()}
                                            className="flex items-center gap-1.5 px-4 py-1.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.1em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50">
                                            {quickReplySaving ? <Loader2 size={12} className="animate-spin" /> : <Send size={11} />}
                                            {review.admin_response ? 'Update' : 'Post'}
                                          </button>
                                        </div>
                                      </div>

                                      {showPreview && quickReplyText.trim() && (
                                        <ResponsePreview reviewData={review} responseText={quickReplyText} />
                                      )}

                                      {review.admin_response && quickReplyText === review.admin_response && !showPreview && (
                                        <div className="bg-blue-900/10 border border-blue-500/15 rounded-lg px-4 py-3">
                                          <p className="text-blue-400/60 font-serif text-[10px] tracking-[0.2em] uppercase mb-1">Current Response</p>
                                          <p className="text-blue-300/80 font-serif text-xs leading-relaxed">{review.admin_response}</p>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-3 border-t border-[#3E2723]/30 flex items-center justify-between">
                <p className="text-[#5A4A3A] font-serif text-xs">
                  Showing {filteredReviews.length} of {reviews.length} reviews
                  {filterPhotos && ` · Filtered to photo reviews only`}
                </p>
                <p className="text-[#5A4A3A] font-serif text-xs">Click a row to view details · Click reply icon for quick response</p>
              </div>
            </div>
          )}
        </>
      )}
    </AdminLayout>
  );
}
