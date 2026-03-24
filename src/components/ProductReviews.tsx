import React, { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import StarRating from '@/components/StarRating';
import ReviewImageLightbox from '@/components/ReviewImageLightbox';
import {
  Star, ChevronDown, ChevronUp, ShieldCheck, MessageSquare,
  ThumbsUp, User, Loader2, CheckCircle, AlertCircle, Send,
  Camera, X, Image as ImageIcon, Upload, Award, Gift, Sparkles, Trophy, Zap,
} from 'lucide-react';

interface ProductReviewsProps {
  productId: string;
  productName: string;
}

// UUID v4 pattern for validating product IDs before DB queries
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;


const MAX_IMAGES = 4;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const TEXT_REVIEW_POINTS = 50;
const PHOTO_REVIEW_POINTS = 100;

export default function ProductReviews({ productId, productName }: ProductReviewsProps) {
  const { customer, isAuthenticated } = useAuth();
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [showWriteForm, setShowWriteForm] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [checkingEligibility, setCheckingEligibility] = useState(false);
  const [helpfulIds, setHelpfulIds] = useState<Set<string>>(new Set());

  // Review form state
  const [formRating, setFormRating] = useState(0);
  const [formTitle, setFormTitle] = useState('');
  const [formBody, setFormBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [pointsAwarded, setPointsAwarded] = useState<{ total: number; base: number; bonus: number; isPhoto: boolean } | null>(null);

  // Photo upload state
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Lightbox state
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [showLightbox, setShowLightbox] = useState(false);

  // Sort/filter
  const [sortBy, setSortBy] = useState<'newest' | 'highest' | 'lowest'>('newest');
  const [filterRating, setFilterRating] = useState<number | null>(null);
  const [filterPhotos, setFilterPhotos] = useState(false);

  // Top contributors
  const [topContributorIds, setTopContributorIds] = useState<string[]>([]);

  // Fetch reviews — only if productId is a valid UUID (skip for hardcoded slug IDs)
  useEffect(() => {
    if (!UUID_REGEX.test(productId)) {
      setLoading(false);
      return;
    }
    const fetchReviews = async () => {
      setLoading(true);
      try {
        const { data } = await supabase
          .from('ecom_reviews')
          .select('*')
          .eq('product_id', productId)
          .eq('status', 'approved')
          .order('created_at', { ascending: false });
        setReviews(data || []);
      } catch {
        // Silently fail — reviews are non-critical
      }
      setLoading(false);
    };
    fetchReviews();
  }, [productId]);


  // Fetch top contributors
  useEffect(() => {
    const fetchTopContributors = async () => {
      try {
        const { data, error } = await supabase.functions.invoke('award-loyalty-points', {
          body: { action: 'get-top-contributors' }
        });
        if (data?.success && data?.topContributorCustomerIds) {
          setTopContributorIds(data.topContributorCustomerIds);
        }
      } catch (err) {
        // Silently fail - badge is optional
      }
    };
    fetchTopContributors();
  }, []);

  // Check if customer can review — only for valid UUID product IDs
  useEffect(() => {
    const checkEligibility = async () => {
      if (!customer?.id || !UUID_REGEX.test(productId)) {
        setCanReview(false);
        return;
      }
      setCheckingEligibility(true);

      try {
        const { data: existingReview } = await supabase
          .from('ecom_reviews')
          .select('id')
          .eq('product_id', productId)
          .eq('customer_id', customer.id)
          .maybeSingle();

        if (existingReview) {
          setHasReviewed(true);
          setCanReview(false);
          setCheckingEligibility(false);
          return;
        }

        const { data: orders } = await supabase
          .from('ecom_orders')
          .select('id')
          .eq('customer_id', customer.id)
          .eq('status', 'delivered');

        if (orders && orders.length > 0) {
          const orderIds = orders.map((o: any) => o.id);
          const { data: orderItems } = await supabase
            .from('ecom_order_items')
            .select('id')
            .in('order_id', orderIds)
            .eq('product_id', productId)
            .limit(1);

          setCanReview(!!orderItems && orderItems.length > 0);
        } else {
          setCanReview(false);
        }
      } catch {
        setCanReview(false);
      }
      setCheckingEligibility(false);
    };
    checkEligibility();
  }, [customer?.id, productId]);


  // Load helpful from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('webbs_helpful_reviews');
    if (stored) setHelpfulIds(new Set(JSON.parse(stored)));
  }, []);

  const toggleHelpful = (reviewId: string) => {
    setHelpfulIds(prev => {
      const next = new Set(prev);
      if (next.has(reviewId)) next.delete(reviewId);
      else next.add(reviewId);
      localStorage.setItem('webbs_helpful_reviews', JSON.stringify([...next]));
      return next;
    });
  };

  // Stats
  const stats = useMemo(() => {
    const total = reviews.length;
    const avgRating = total > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / total : 0;
    const distribution = [0, 0, 0, 0, 0];
    reviews.forEach(r => { if (r.rating >= 1 && r.rating <= 5) distribution[r.rating - 1]++; });
    const withPhotos = reviews.filter(r => r.images && r.images.length > 0).length;
    return { total, avgRating, distribution, withPhotos };
  }, [reviews]);

  // Filtered & sorted
  const displayReviews = useMemo(() => {
    let result = [...reviews];
    if (filterRating !== null) {
      result = result.filter(r => r.rating === filterRating);
    }
    if (filterPhotos) {
      result = result.filter(r => r.images && r.images.length > 0);
    }
    if (sortBy === 'highest') result.sort((a, b) => b.rating - a.rating);
    else if (sortBy === 'lowest') result.sort((a, b) => a.rating - b.rating);
    else result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return result;
  }, [reviews, sortBy, filterRating, filterPhotos]);

  const visibleReviews = showAllReviews ? displayReviews : displayReviews.slice(0, 4);

  // ===== PHOTO UPLOAD HANDLERS =====
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const remaining = MAX_IMAGES - selectedFiles.length;
    const validFiles: File[] = [];
    const errors: string[] = [];

    files.slice(0, remaining).forEach(file => {
      if (!ALLOWED_TYPES.includes(file.type)) {
        errors.push(`${file.name}: Only JPEG, PNG, WebP, and GIF are allowed`);
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        errors.push(`${file.name}: File must be under 5MB`);
        return;
      }
      validFiles.push(file);
    });

    if (errors.length > 0) {
      setSubmitError(errors.join('. '));
      setTimeout(() => setSubmitError(''), 5000);
    }

    if (validFiles.length > 0) {
      const newFiles = [...selectedFiles, ...validFiles].slice(0, MAX_IMAGES);
      setSelectedFiles(newFiles);

      // Generate preview URLs
      const newPreviews = newFiles.map(f => URL.createObjectURL(f));
      // Revoke old previews
      previewUrls.forEach(url => URL.revokeObjectURL(url));
      setPreviewUrls(newPreviews);
    }

    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeFile = (index: number) => {
    URL.revokeObjectURL(previewUrls[index]);
    const newFiles = selectedFiles.filter((_, i) => i !== index);
    const newPreviews = newFiles.map(f => URL.createObjectURL(f));
    previewUrls.forEach(url => URL.revokeObjectURL(url));
    setSelectedFiles(newFiles);
    setPreviewUrls(newPreviews);
  };

  const uploadImages = async (): Promise<string[]> => {
    if (selectedFiles.length === 0) return [];
    setUploadProgress(true);
    const uploadedUrls: string[] = [];

    for (const file of selectedFiles) {
      const ext = file.name.split('.').pop() || 'jpg';
      const fileName = `${productId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { data, error } = await supabase.storage
        .from('review-images')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (error) {
        console.error('Upload error:', error);
        continue;
      }

      const { data: urlData } = supabase.storage
        .from('review-images')
        .getPublicUrl(data.path);

      if (urlData?.publicUrl) {
        uploadedUrls.push(urlData.publicUrl);
      }
    }

    setUploadProgress(false);
    return uploadedUrls;
  };

  // Open lightbox
  const openLightbox = (images: string[], index: number) => {
    setLightboxImages(images);
    setLightboxIndex(index);
    setShowLightbox(true);
  };

  // Award loyalty points for review
  const awardReviewPoints = async (reviewId: string, hasPhotos: boolean, photoCount: number) => {
    if (!customer?.email) return;
    try {
      const { data, error } = await supabase.functions.invoke('award-loyalty-points', {
        body: {
          action: 'award-review',
          email: customer.email,
          reviewId,
          hasPhotos,
          photoCount,
        }
      });
      if (data?.success && data?.pointsEarned > 0) {
        setPointsAwarded({
          total: data.pointsEarned,
          base: data.basePoints,
          bonus: data.photoBonus,
          isPhoto: data.isPhoto,
        });
        // Dispatch event to update points display elsewhere
        window.dispatchEvent(new Event('webbs-points-updated'));
      }
    } catch (err) {
      console.error('Failed to award review points:', err);
    }
  };

  // Submit review
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer || formRating === 0) return;
    setSubmitting(true);
    setSubmitError('');

    try {
      // Upload images first
      const imageUrls = await uploadImages();
      const hasPhotos = imageUrls.length > 0;

      const { data: insertedReview, error } = await supabase.from('ecom_reviews').insert({
        product_id: productId,
        customer_id: customer.id,
        customer_name: customer.name || customer.email.split('@')[0],
        cigar_name: productName,
        rating: formRating,
        title: formTitle.trim() || null,
        review_text: formBody.trim(),
        status: 'pending',
        approved: false,
        verified_purchase: true,
        images: hasPhotos ? imageUrls : null,
      }).select('id').single();

      if (error) {
        setSubmitError('Failed to submit review. Please try again.');
        setSubmitting(false);
        return;
      }

      // Award loyalty points
      if (insertedReview?.id) {
        await awardReviewPoints(insertedReview.id, hasPhotos, imageUrls.length);
      }

      setSubmitSuccess(true);
      setSubmitting(false);
      setHasReviewed(true);
      setCanReview(false);
      setFormRating(0);
      setFormTitle('');
      setFormBody('');
      setSelectedFiles([]);
      previewUrls.forEach(url => URL.revokeObjectURL(url));
      setPreviewUrls([]);
    } catch (err) {
      setSubmitError('An error occurred. Please try again.');
      setSubmitting(false);
    }
  };

  // Check if reviewer is a top contributor
  const isTopContributor = (customerId: string | null) => {
    if (!customerId) return false;
    return topContributorIds.includes(customerId);
  };

  // Dynamic points display based on photo state
  const currentPointsValue = selectedFiles.length > 0 ? PHOTO_REVIEW_POINTS : TEXT_REVIEW_POINTS;
  const currentPhotoBonus = selectedFiles.length > 0 ? PHOTO_REVIEW_POINTS - TEXT_REVIEW_POINTS : 0;

  if (loading) {
    return (
      <div className="mt-20 pt-16 border-t border-[#3E2723]/50">
        <div className="flex items-center justify-center py-12">
          <Loader2 size={24} className="text-[#C9A961] animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="mt-20 pt-16 border-t border-[#3E2723]/50" id="reviews">
      {/* Lightbox */}
      {showLightbox && (
        <ReviewImageLightbox
          images={lightboxImages}
          initialIndex={lightboxIndex}
          onClose={() => setShowLightbox(false)}
        />
      )}

      {/* Section Header */}
      <div className="flex items-center justify-between mb-10">
        <div>
          <h2 className="font-serif text-2xl lg:text-3xl text-white">
            Customer <span className="text-[#C9A961]">Reviews</span>
          </h2>
          <p className="text-[#5A4A3A] font-serif text-sm mt-1">
            {stats.total} {stats.total === 1 ? 'review' : 'reviews'} for {productName}
            {stats.withPhotos > 0 && (
              <span className="ml-2 text-[#8B7355]">
                · {stats.withPhotos} with photos
              </span>
            )}
          </p>
        </div>
        {canReview && !showWriteForm && (
          <button
            onClick={() => setShowWriteForm(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all"
          >
            <Send size={14} /> Write a Review
          </button>
        )}
      </div>

      {/* Rating Summary + Distribution */}
      {stats.total > 0 && (
        <div className="grid md:grid-cols-[280px_1fr] gap-8 mb-12">
          {/* Overall Rating */}
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-8 text-center">
            <p className="text-[#C9A961] font-serif text-6xl font-bold mb-2">
              {stats.avgRating.toFixed(1)}
            </p>
            <StarRating rating={Math.round(stats.avgRating)} size={20} />
            <p className="text-[#5A4A3A] font-serif text-sm mt-3">
              Based on {stats.total} {stats.total === 1 ? 'review' : 'reviews'}
            </p>
            {stats.withPhotos > 0 && (
              <div className="mt-3 flex items-center justify-center gap-1.5 text-[#8B7355]">
                <Camera size={14} />
                <span className="font-serif text-xs">{stats.withPhotos} photo review{stats.withPhotos !== 1 ? 's' : ''}</span>
              </div>
            )}
          </div>

          {/* Rating Distribution Bars */}
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
            <h3 className="text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-5">
              Rating Distribution
            </h3>
            <div className="space-y-3">
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = stats.distribution[stars - 1];
                const pct = stats.total > 0 ? (count / stats.total) * 100 : 0;
                const isActive = filterRating === stars;
                return (
                  <button
                    key={stars}
                    onClick={() => setFilterRating(isActive ? null : stars)}
                    className={`w-full flex items-center gap-3 group transition-all rounded-md px-2 py-1 -mx-2 ${
                      isActive ? 'bg-[#C9A961]/10' : 'hover:bg-[#0D0D0D]/50'
                    }`}
                  >
                    <div className="flex items-center gap-1 w-16 flex-shrink-0">
                      <span className="text-[#D4C5A9] font-serif text-sm">{stars}</span>
                      <Star size={12} className="text-[#C9A961] fill-[#C9A961]" />
                    </div>
                    <div className="flex-1 h-3 bg-[#0D0D0D] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          isActive
                            ? 'bg-[#C9A961]'
                            : 'bg-gradient-to-r from-[#C9A961] to-[#A8893D]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[#8B7355] font-serif text-sm w-10 text-right">
                      {count}
                    </span>
                    <span className="text-[#5A4A3A] font-serif text-xs w-12 text-right">
                      {pct.toFixed(0)}%
                    </span>
                  </button>
                );
              })}
            </div>
            {filterRating !== null && (
              <button
                onClick={() => setFilterRating(null)}
                className="mt-4 text-[#C9A961] font-serif text-xs hover:underline underline-offset-4"
              >
                Clear filter — show all reviews
              </button>
            )}
          </div>
        </div>
      )}

      {/* Write a Review Form */}
      {showWriteForm && canReview && (
        <div className="bg-[#1A1A1A] border border-[#C9A961]/30 rounded-lg p-8 mb-10">
          {submitSuccess ? (
            <div className="text-center py-6">
              <CheckCircle size={48} className="text-green-500 mx-auto mb-4" />
              <h3 className="text-white font-serif text-xl mb-2">Thank You for Your Review!</h3>
              <p className="text-[#8B7355] font-serif text-sm mb-4">
                Your review has been submitted and is pending approval. It will appear on the product page once approved.
              </p>
              {/* Points Awarded Celebration */}
              {pointsAwarded && pointsAwarded.total > 0 && (
                <div className="mt-6 inline-block">
                  <div className="bg-gradient-to-r from-amber-900/30 via-yellow-900/20 to-amber-900/30 border border-[#C9A961]/40 rounded-xl px-8 py-5 relative overflow-hidden">
                    <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMTAiIGN5PSIxMCIgcj0iMSIgZmlsbD0icmdiYSgyMDEsMTY5LDk3LDAuMDUpIi8+PC9zdmc+')] opacity-50" />
                    <div className="relative">
                      <div className="flex items-center justify-center gap-2 mb-3">
                        <Sparkles size={18} className="text-[#C9A961]" />
                        <span className="text-[#C9A961] font-serif text-sm tracking-[0.2em] uppercase font-bold">Points Earned</span>
                        <Sparkles size={18} className="text-[#C9A961]" />
                      </div>
                      <div className="flex items-center justify-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#C9A961] to-[#A8893D] flex items-center justify-center shadow-lg shadow-[#C9A961]/20">
                          <Trophy size={22} className="text-[#1A1A1A]" />
                        </div>
                        <div className="text-left">
                          <p className="text-[#C9A961] font-serif text-3xl font-bold leading-none">+{pointsAwarded.total}</p>
                          <p className="text-[#8B7355] font-serif text-xs mt-0.5">loyalty points</p>
                        </div>
                      </div>
                      {pointsAwarded.isPhoto && (
                        <div className="mt-3 flex items-center justify-center gap-4 text-xs font-serif">
                          <span className="text-[#8B7355]">{pointsAwarded.base} pts review</span>
                          <span className="text-[#C9A961] font-bold flex items-center gap-1">
                            <Camera size={11} /> +{pointsAwarded.bonus} pts photo bonus
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmitReview}>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-white font-serif text-lg">Write Your Review</h3>
                <button
                  type="button"
                  onClick={() => setShowWriteForm(false)}
                  className="text-[#5A4A3A] hover:text-[#8B7355] font-serif text-sm"
                >
                  Cancel
                </button>
              </div>

              {/* Verified Purchase Badge */}
              <div className="flex items-center gap-2 bg-green-900/15 border border-green-500/20 rounded-lg px-4 py-2.5 mb-4">
                <ShieldCheck size={16} className="text-green-500" />
                <span className="text-green-400 font-serif text-sm">Verified Purchase — Your review will be marked as verified</span>
              </div>

              {/* ===== EARN POINTS CALLOUT ===== */}
              <div className="bg-gradient-to-r from-amber-900/20 via-yellow-900/15 to-amber-900/20 border border-[#C9A961]/30 rounded-lg px-5 py-4 mb-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#C9A961]/5 rounded-full -translate-y-1/2 translate-x-1/2" />
                <div className="relative flex items-start gap-4">
                  <div className="flex-shrink-0 w-11 h-11 rounded-full bg-gradient-to-br from-[#C9A961] to-[#A8893D] flex items-center justify-center shadow-lg shadow-[#C9A961]/15">
                    <Gift size={20} className="text-[#1A1A1A]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <h4 className="text-[#C9A961] font-serif text-sm font-bold tracking-wide">Earn Loyalty Points</h4>
                      <span className="px-2 py-0.5 rounded-full bg-[#C9A961]/15 border border-[#C9A961]/25 text-[#C9A961] font-serif text-[10px] font-bold tracking-wider uppercase">
                        Rewards
                      </span>
                    </div>
                    <div className="flex items-center gap-4 flex-wrap">
                      <div className={`flex items-center gap-2 transition-all ${selectedFiles.length === 0 ? 'opacity-100' : 'opacity-50'}`}>
                        <div className="w-7 h-7 rounded-lg bg-[#0D0D0D] border border-[#3E2723] flex items-center justify-center">
                          <MessageSquare size={13} className="text-[#8B7355]" />
                        </div>
                        <div>
                          <p className="text-[#D4C5A9] font-serif text-xs font-medium">Text Review</p>
                          <p className="text-[#C9A961] font-serif text-sm font-bold">+{TEXT_REVIEW_POINTS} pts</p>
                        </div>
                      </div>
                      <div className="text-[#3E2723] font-serif text-lg">|</div>
                      <div className={`flex items-center gap-2 transition-all ${selectedFiles.length > 0 ? 'opacity-100 scale-105' : 'opacity-70'}`}>
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
                          selectedFiles.length > 0
                            ? 'bg-[#C9A961]/20 border border-[#C9A961]/40'
                            : 'bg-[#0D0D0D] border border-[#3E2723]'
                        }`}>
                          <Camera size={13} className={selectedFiles.length > 0 ? 'text-[#C9A961]' : 'text-[#8B7355]'} />
                        </div>
                        <div>
                          <p className="text-[#D4C5A9] font-serif text-xs font-medium">Photo Review</p>
                          <p className="text-[#C9A961] font-serif text-sm font-bold">+{PHOTO_REVIEW_POINTS} pts</p>
                        </div>
                        {selectedFiles.length > 0 && (
                          <span className="ml-1 px-2 py-0.5 rounded-full bg-green-900/20 border border-green-500/20 text-green-400 font-serif text-[10px] font-bold animate-pulse">
                            Active
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-[#5A4A3A] font-serif text-[11px] mt-2 leading-relaxed">
                      {selectedFiles.length > 0
                        ? `You'll earn ${PHOTO_REVIEW_POINTS} points for this photo review — that's a ${PHOTO_REVIEW_POINTS - TEXT_REVIEW_POINTS} point bonus for adding photos!`
                        : `Add photos to double your points! Photo reviews earn ${PHOTO_REVIEW_POINTS} points vs ${TEXT_REVIEW_POINTS} for text-only.`
                      }
                    </p>
                  </div>
                  {/* Dynamic points counter */}
                  <div className="flex-shrink-0 text-right">
                    <div className={`transition-all duration-300 ${selectedFiles.length > 0 ? 'scale-110' : 'scale-100'}`}>
                      <p className="text-[#C9A961] font-serif text-2xl font-bold leading-none">+{currentPointsValue}</p>
                      <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5">points</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Star Rating */}
              <div className="mb-6">
                <label className="block text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-3">
                  Your Rating <span className="text-red-400">*</span>
                </label>
                <StarRating
                  rating={formRating}
                  onRate={setFormRating}
                  size={28}
                  interactive
                />
                {formRating === 0 && (
                  <p className="text-[#5A4A3A] font-serif text-xs mt-2">Click a star to rate</p>
                )}
              </div>

              {/* Title */}
              <div className="mb-6">
                <label className="block text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-3">
                  Review Title
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Summarize your experience..."
                  maxLength={120}
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder-[#3E2723]"
                />
              </div>

              {/* Body */}
              <div className="mb-6">
                <label className="block text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-3">
                  Your Review <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={formBody}
                  onChange={(e) => setFormBody(e.target.value)}
                  placeholder="Share your experience with this product. What did you like? How was the flavor profile? Would you recommend it?"
                  rows={5}
                  required
                  maxLength={2000}
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder-[#3E2723] resize-none"
                />
                <p className="text-[#3E2723] font-serif text-xs mt-1 text-right">
                  {formBody.length}/2000
                </p>
              </div>

              {/* Photo Upload Section */}
              <div className="mb-6">
                <label className="block text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-3">
                  Add Photos{' '}
                  <span className="text-[#5A4A3A] normal-case tracking-normal">(optional, up to {MAX_IMAGES})</span>
                  {selectedFiles.length === 0 && (
                    <span className="ml-2 text-amber-400 normal-case tracking-normal font-bold animate-pulse">
                      +{PHOTO_REVIEW_POINTS - TEXT_REVIEW_POINTS} bonus points
                    </span>
                  )}
                </label>

                {/* Preview Grid */}
                {previewUrls.length > 0 && (
                  <div className="flex flex-wrap gap-3 mb-4">
                    {previewUrls.map((url, i) => (
                      <div key={i} className="relative group">
                        <img
                          src={url}
                          alt={`Preview ${i + 1}`}
                          className="w-24 h-24 object-cover rounded-lg border border-[#3E2723] group-hover:border-[#C9A961]/50 transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => removeFile(i)}
                          className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                        >
                          <X size={12} />
                        </button>
                        <div className="absolute bottom-1 right-1 bg-black/60 rounded px-1.5 py-0.5">
                          <span className="text-white text-[9px] font-serif">{(selectedFiles[i]?.size / 1024 / 1024).toFixed(1)}MB</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Upload Button */}
                {selectedFiles.length < MAX_IMAGES && (
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={ALLOWED_TYPES.join(',')}
                      multiple
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={`flex items-center gap-3 px-5 py-4 border-2 border-dashed rounded-lg transition-all w-full justify-center group ${
                        selectedFiles.length === 0
                          ? 'border-[#C9A961]/30 text-[#C9A961] hover:border-[#C9A961]/50 hover:bg-[#C9A961]/5'
                          : 'border-[#3E2723] text-[#8B7355] hover:border-[#C9A961]/40 hover:text-[#C9A961]'
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all ${
                        selectedFiles.length === 0
                          ? 'bg-[#C9A961]/10 border-[#C9A961]/30'
                          : 'bg-[#0D0D0D] border-[#3E2723] group-hover:border-[#C9A961]/30'
                      }`}>
                        <Camera size={18} className="group-hover:text-[#C9A961] transition-colors" />
                      </div>
                      <div className="text-left">
                        <p className="font-serif text-sm font-medium">
                          {selectedFiles.length === 0 ? 'Add Photos for Bonus Points' : `Add More (${selectedFiles.length}/${MAX_IMAGES})`}
                        </p>
                        <p className="font-serif text-xs text-[#5A4A3A]">
                          {selectedFiles.length === 0
                            ? `JPEG, PNG, WebP, or GIF · Earn ${PHOTO_REVIEW_POINTS} pts instead of ${TEXT_REVIEW_POINTS}`
                            : 'JPEG, PNG, WebP, or GIF · Max 5MB each'
                          }
                        </p>
                      </div>
                    </button>
                  </div>
                )}
              </div>

              {submitError && (
                <div className="flex items-center gap-2 bg-red-900/15 border border-red-500/20 rounded-lg px-4 py-2.5 mb-4">
                  <AlertCircle size={16} className="text-red-400 flex-shrink-0" />
                  <span className="text-red-400 font-serif text-sm">{submitError}</span>
                </div>
              )}

              <div className="flex items-center justify-between">
                <button
                  type="submit"
                  disabled={submitting || formRating === 0 || !formBody.trim()}
                  className="px-8 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      {uploadProgress ? 'Uploading Photos...' : 'Submitting...'}
                    </>
                  ) : (
                    <>
                      <Send size={14} />
                      Submit Review
                      {selectedFiles.length > 0 && (
                        <span className="ml-1 flex items-center gap-1 bg-[#1A1A1A]/20 px-2 py-0.5 rounded text-[10px]">
                          <Camera size={10} /> {selectedFiles.length}
                        </span>
                      )}
                    </>
                  )}
                </button>
                {/* Points preview */}
                <div className="flex items-center gap-2 text-[#8B7355] font-serif text-xs">
                  <Zap size={13} className="text-[#C9A961]" />
                  <span>You'll earn <span className="text-[#C9A961] font-bold">+{currentPointsValue} pts</span></span>
                </div>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Already reviewed notice */}
      {hasReviewed && !submitSuccess && (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6 mb-10 flex items-center gap-3">
          <CheckCircle size={18} className="text-[#C9A961]" />
          <p className="text-[#8B7355] font-serif text-sm">
            You've already submitted a review for this product. Thank you!
          </p>
        </div>
      )}

      {/* Not eligible notice */}
      {isAuthenticated && !canReview && !hasReviewed && !checkingEligibility && (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6 mb-10 flex items-center gap-3">
          <ShieldCheck size={18} className="text-[#5A4A3A]" />
          <p className="text-[#5A4A3A] font-serif text-sm">
            Only customers who have purchased and received this product can write a review.
          </p>
        </div>
      )}

      {/* Sort & Filter Controls */}
      {stats.total > 0 && (
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <p className="text-[#8B7355] font-serif text-sm">
              Showing {displayReviews.length} of {stats.total} reviews
              {filterRating !== null && ` (${filterRating} star${filterRating !== 1 ? 's' : ''})`}
              {filterPhotos && ' with photos'}
            </p>
            {/* Photo Filter Button */}
            {stats.withPhotos > 0 && (
              <button
                onClick={() => setFilterPhotos(!filterPhotos)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-serif text-xs transition-all ${
                  filterPhotos
                    ? 'bg-[#C9A961]/20 border border-[#C9A961]/40 text-[#C9A961]'
                    : 'bg-[#1A1A1A] border border-[#3E2723] text-[#8B7355] hover:border-[#C9A961]/30 hover:text-[#C9A961]'
                }`}
              >
                <Camera size={12} />
                With Photos ({stats.withPhotos})
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[#5A4A3A] font-serif text-xs">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] font-serif text-xs px-3 py-2 rounded focus:outline-none focus:border-[#C9A961]"
            >
              <option value="newest">Most Recent</option>
              <option value="highest">Highest Rated</option>
              <option value="lowest">Lowest Rated</option>
            </select>
          </div>
        </div>
      )}

      {/* Reviews List */}
      {stats.total === 0 ? (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-12 text-center">
          <MessageSquare size={40} className="text-[#3E2723] mx-auto mb-4" />
          <h3 className="text-white font-serif text-lg mb-2">No Reviews Yet</h3>
          <p className="text-[#5A4A3A] font-serif text-sm mb-4">
            Be the first to share your experience with this product.
          </p>
          {canReview && (
            <button
              onClick={() => setShowWriteForm(true)}
              className="px-6 py-2.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all"
            >
              Write the First Review
            </button>
          )}
        </div>
      ) : displayReviews.length === 0 ? (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-8 text-center">
          <p className="text-[#5A4A3A] font-serif text-sm">
            {filterPhotos ? 'No photo reviews yet.' : `No ${filterRating}-star reviews yet.`}
          </p>
          <button
            onClick={() => { setFilterRating(null); setFilterPhotos(false); }}
            className="mt-3 text-[#C9A961] font-serif text-xs hover:underline underline-offset-4"
          >
            Show all reviews
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {visibleReviews.map((review) => {
            const reviewImages: string[] = review.images || [];
            const isReviewerTopContributor = isTopContributor(review.customer_id);
            return (
              <div
                key={review.id}
                className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6 hover:border-[#3E2723] transition-colors"
              >
                {/* Review Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      isReviewerTopContributor
                        ? 'bg-gradient-to-br from-[#C9A961]/20 to-amber-900/20 border-2 border-[#C9A961]/40'
                        : 'bg-[#0D0D0D] border border-[#3E2723]'
                    }`}>
                      {isReviewerTopContributor
                        ? <Trophy size={18} className="text-[#C9A961]" />
                        : <User size={18} className="text-[#5A4A3A]" />
                      }
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[#D4C5A9] font-serif text-sm font-medium">
                          {review.customer_name}
                        </span>
                        {/* Top Contributor Badge */}
                        {isReviewerTopContributor && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-900/25 to-yellow-900/25 border border-[#C9A961]/30">
                            <Award size={10} className="text-[#C9A961]" />
                            <span className="text-[#C9A961] text-[10px] font-serif tracking-wide font-bold">Top Contributor</span>
                          </span>
                        )}
                        {review.verified_purchase && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-900/20 border border-green-500/20">
                            <ShieldCheck size={10} className="text-green-500" />
                            <span className="text-green-400 text-[10px] font-serif tracking-wide">Verified Purchase</span>
                          </span>
                        )}
                        {reviewImages.length > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20">
                            <Camera size={10} className="text-[#C9A961]" />
                            <span className="text-[#C9A961] text-[10px] font-serif">{reviewImages.length}</span>
                          </span>
                        )}
                      </div>
                      <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">
                        {new Date(review.created_at).toLocaleDateString('en-US', {
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                  <StarRating rating={review.rating} size={14} />
                </div>

                {/* Review Title */}
                {review.title && (
                  <h4 className="text-white font-serif text-base font-medium mb-2">
                    {review.title}
                  </h4>
                )}

                {/* Review Body */}
                <p className="text-[#8B7355] font-serif text-sm leading-relaxed">
                  {review.review_text}
                </p>

                {/* Review Image Gallery */}
                {reviewImages.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-3">
                    {reviewImages.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => openLightbox(reviewImages, idx)}
                        className="relative group overflow-hidden rounded-lg border border-[#3E2723] hover:border-[#C9A961]/50 transition-all"
                      >
                        <img
                          src={img}
                          alt={`Review photo ${idx + 1}`}
                          className="w-28 h-28 object-cover transition-transform duration-300 group-hover:scale-110"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center">
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                              <ImageIcon size={14} className="text-white" />
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Admin Response */}
                {review.admin_response && (
                  <div className="mt-5 ml-4 pl-4 border-l-2 border-[#C9A961]/40 bg-gradient-to-r from-[#0D0D0D]/80 to-transparent rounded-r-lg p-4">
                    <div className="flex items-center gap-2.5 mb-2.5">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#C9A961] to-[#A8893D] flex items-center justify-center shadow-lg shadow-[#C9A961]/10">
                        <MessageSquare size={11} className="text-[#1A1A1A]" />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase font-bold">
                          Webb's Cigars
                        </span>
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#C9A961]/10 border border-[#C9A961]/20">
                          <ShieldCheck size={9} className="text-[#C9A961]" />
                          <span className="text-[#C9A961] text-[8px] font-serif tracking-[0.15em] uppercase font-bold">Store Owner</span>
                        </span>
                      </div>
                      {review.admin_response_at && (
                        <span className="text-[#3E2723] font-serif text-[10px] ml-auto">
                          {new Date(review.admin_response_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      )}
                    </div>
                    <p className="text-[#8B7355] font-serif text-sm leading-relaxed pl-9">
                      {review.admin_response}
                    </p>
                  </div>
                )}

                {/* Helpful Button */}
                <div className="mt-4 pt-4 border-t border-[#3E2723]/30 flex items-center gap-4">
                  <button
                    onClick={() => toggleHelpful(review.id)}
                    className={`flex items-center gap-1.5 text-xs font-serif transition-colors ${
                      helpfulIds.has(review.id)
                        ? 'text-[#C9A961]'
                        : 'text-[#5A4A3A] hover:text-[#8B7355]'
                    }`}
                  >
                    <ThumbsUp size={13} className={helpfulIds.has(review.id) ? 'fill-current' : ''} />
                    {helpfulIds.has(review.id) ? 'Helpful' : 'Mark as helpful'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Show More / Less */}
      {displayReviews.length > 4 && (
        <div className="text-center mt-8">
          <button
            onClick={() => setShowAllReviews(!showAllReviews)}
            className="inline-flex items-center gap-2 px-6 py-3 border border-[#3E2723] text-[#C9A961] font-serif text-sm rounded-lg hover:border-[#C9A961]/50 transition-all"
          >
            {showAllReviews ? (
              <><ChevronUp size={16} /> Show Less</>
            ) : (
              <><ChevronDown size={16} /> View All {displayReviews.length} Reviews</>
            )}
          </button>
        </div>
      )}

      {/* Login prompt for non-authenticated users */}
      {!isAuthenticated && stats.total === 0 && (
        <div className="mt-6 text-center">
          <p className="text-[#5A4A3A] font-serif text-sm">
            <a href="/login" className="text-[#C9A961] hover:underline underline-offset-4">Sign in</a> to write a review after your purchase is delivered.
          </p>
        </div>
      )}
    </div>
  );
}
