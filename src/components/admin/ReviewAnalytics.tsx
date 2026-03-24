import React, { useMemo, useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
  ComposedChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell, PieChart, Pie,
} from 'recharts';

import {
  Star, TrendingUp, Minus, MessageSquare,
  ThumbsUp, Meh, BarChart3, Calendar,
  Award, Percent, Clock, CheckCircle, ArrowUpRight, ArrowDownRight,
  ShieldCheck, AlertTriangle, Hash, Activity, Target,
  ThumbsDown, Eye, Camera, Image as ImageIcon,
  Trophy, Gift, Zap, Crown, Medal, Users,
} from 'lucide-react';


interface ReviewAnalyticsProps {
  reviews: any[];
  dateRange: '7d' | '30d' | '90d' | '12m' | 'all';
  onDateRangeChange: (range: '7d' | '30d' | '90d' | '12m' | 'all') => void;
  onViewReview?: (review: any) => void;
}

const dateRangeOptions = [
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
  { value: '90d', label: '90 Days' },
  { value: '12m', label: '12 Months' },
  { value: 'all', label: 'All Time' },
];

function getDateCutoff(range: string): Date | null {
  const now = new Date();
  switch (range) {
    case '7d': return new Date(now.getTime() - 7 * 86400000);
    case '30d': return new Date(now.getTime() - 30 * 86400000);
    case '90d': return new Date(now.getTime() - 90 * 86400000);
    case '12m': return new Date(now.getTime() - 365 * 86400000);
    default: return null;
  }
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#111111] border border-[#3E2723] rounded-lg px-4 py-3 shadow-xl">
      <p className="text-[#8B7355] font-serif text-xs mb-1">{label}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} className="font-serif text-sm" style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === 'number' && entry.name?.includes('Rating')
            ? entry.value.toFixed(2)
            : entry.value}
        </p>
      ))}
    </div>
  );
};

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
  'of', 'with', 'by', 'from', 'is', 'it', 'was', 'are', 'were', 'be',
  'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will',
  'would', 'could', 'should', 'may', 'might', 'shall', 'can', 'this',
  'that', 'these', 'those', 'i', 'me', 'my', 'we', 'our', 'you', 'your',
  'he', 'she', 'they', 'them', 'their', 'its', 'not', 'no', 'so', 'if',
  'as', 'very', 'just', 'about', 'also', 'more', 'some', 'than', 'then',
  'out', 'up', 'all', 'one', 'two', 'get', 'got', 'like', 'really',
  'much', 'well', 'back', 'even', 'only', 'over', 'such', 'into', 'when',
  'what', 'which', 'who', 'how', 'each', 'make', 'way', 'look', 'thing',
  'think', 'know', 'take', 'come', 'see', 'time', 'new', 'good', 'great',
  'first', 'last', 'long', 'little', 'own', 'other', 'old', 'right',
  'big', 'high', 'small', 'large', 'next', 'early', 'young', 'important',
  'few', 'same', 'able', 'every', 'after', 'before', 'between', 'both',
  'through', 'during', 'under', 'around', 'while', 'still', 'here',
  'there', 'where', 'why', 'again', 'off', 'most', 'many', 'too',
  'any', 'day', 'had', 'him', 'his', 'her', 'now', 'say', 'said',
  'use', 'used', 'try', 'tried', 'went', 'going', 'go', 'been',
]);

export default function ReviewAnalytics({ reviews, dateRange, onDateRangeChange, onViewReview }: ReviewAnalyticsProps) {
  const cutoff = getDateCutoff(dateRange);
  const filteredReviews = useMemo(() => {
    if (!cutoff) return reviews;
    return reviews.filter(r => new Date(r.created_at) >= cutoff);
  }, [reviews, cutoff]);

  const prevPeriodReviews = useMemo(() => {
    if (!cutoff) return [];
    const periodMs = new Date().getTime() - cutoff.getTime();
    const prevCutoff = new Date(cutoff.getTime() - periodMs);
    return reviews.filter(r => {
      const d = new Date(r.created_at);
      return d >= prevCutoff && d < cutoff;
    });
  }, [reviews, cutoff]);

  // ===== LEADERBOARD STATE =====
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [leaderboardStats, setLeaderboardStats] = useState<any>({});
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLeaderboardLoading(true);
      try {
        const { data, error } = await supabase.functions.invoke('award-loyalty-points', {
          body: { action: 'get-review-leaderboard' }
        });
        if (data?.success) {
          setLeaderboard(data.leaderboard || []);
          setLeaderboardStats({
            totalReviewers: data.totalReviewers || 0,
            totalReviewPoints: data.totalReviewPoints || 0,
          });
        }
      } catch (err) {
        console.error('Failed to fetch leaderboard:', err);
      }
      setLeaderboardLoading(false);
    };
    fetchLeaderboard();
  }, []);

  // ===== KPI METRICS =====
  const metrics = useMemo(() => {
    const total = filteredReviews.length;
    const prevTotal = prevPeriodReviews.length;
    const avgRating = total > 0 ? filteredReviews.reduce((s, r) => s + r.rating, 0) / total : 0;
    const prevAvgRating = prevTotal > 0 ? prevPeriodReviews.reduce((s, r) => s + r.rating, 0) / prevTotal : 0;
    const withResponse = filteredReviews.filter(r => r.admin_response).length;
    const prevWithResponse = prevPeriodReviews.filter(r => r.admin_response).length;
    const responseRate = total > 0 ? (withResponse / total) * 100 : 0;
    const prevResponseRate = prevTotal > 0 ? (prevWithResponse / prevTotal) * 100 : 0;
    const positive = filteredReviews.filter(r => r.rating >= 4).length;
    const neutral = filteredReviews.filter(r => r.rating === 3).length;
    const negative = filteredReviews.filter(r => r.rating <= 2).length;
    const positivePct = total > 0 ? (positive / total) * 100 : 0;
    const pending = filteredReviews.filter(r => r.status === 'pending' || (!r.status && !r.approved)).length;
    const verified = filteredReviews.filter(r => r.verified_purchase).length;
    const verifiedPct = total > 0 ? (verified / total) * 100 : 0;

    const responseTimes = filteredReviews
      .filter(r => r.admin_response && r.admin_response_at)
      .map(r => (new Date(r.admin_response_at).getTime() - new Date(r.created_at).getTime()) / 86400000);
    const avgResponseTime = responseTimes.length > 0
      ? responseTimes.reduce((s, t) => s + t, 0) / responseTimes.length
      : 0;

    const promoters = filteredReviews.filter(r => r.rating === 5).length;
    const passives = filteredReviews.filter(r => r.rating === 4).length;
    const detractors = filteredReviews.filter(r => r.rating <= 3).length;
    const nps = total > 0 ? Math.round(((promoters - detractors) / total) * 100) : 0;

    // Photo metrics
    const withPhotos = filteredReviews.filter(r => r.images && r.images.length > 0).length;
    const prevWithPhotos = prevPeriodReviews.filter(r => r.images && r.images.length > 0).length;
    const photoRate = total > 0 ? (withPhotos / total) * 100 : 0;
    const prevPhotoRate = prevTotal > 0 ? (prevWithPhotos / prevTotal) * 100 : 0;
    const totalPhotos = filteredReviews.reduce((s, r) => s + (r.images?.length || 0), 0);
    const photoAvgRating = withPhotos > 0
      ? filteredReviews.filter(r => r.images && r.images.length > 0).reduce((s, r) => s + r.rating, 0) / withPhotos
      : 0;
    const nonPhotoAvgRating = (total - withPhotos) > 0
      ? filteredReviews.filter(r => !r.images || r.images.length === 0).reduce((s, r) => s + r.rating, 0) / (total - withPhotos)
      : 0;

    // Loyalty points metrics
    const totalPointsAwarded = filteredReviews.reduce((s, r) => s + (r.loyalty_points_awarded || 0), 0);
    const reviewsWithPoints = filteredReviews.filter(r => r.loyalty_points_awarded > 0).length;
    const avgPointsPerReview = reviewsWithPoints > 0 ? totalPointsAwarded / reviewsWithPoints : 0;

    return {
      total, prevTotal, avgRating, prevAvgRating,
      withResponse, responseRate, prevResponseRate,
      positive, neutral, negative, positivePct,
      pending, avgResponseTime, verified, verifiedPct,
      nps, promoters, passives, detractors,
      withPhotos, prevWithPhotos, photoRate, prevPhotoRate,
      totalPhotos, photoAvgRating, nonPhotoAvgRating,
      totalPointsAwarded, reviewsWithPoints, avgPointsPerReview,
    };
  }, [filteredReviews, prevPeriodReviews]);

  // ===== RATING OVER TIME =====
  const ratingOverTime = useMemo(() => {
    if (filteredReviews.length === 0) return [];
    const sorted = [...filteredReviews].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    const isLong = dateRange === '12m' || dateRange === 'all';
    const buckets: Record<string, { ratings: number[]; count: number }> = {};

    sorted.forEach(r => {
      const d = new Date(r.created_at);
      const key = isLong
        ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (!buckets[key]) buckets[key] = { ratings: [], count: 0 };
      buckets[key].ratings.push(r.rating);
      buckets[key].count++;
    });

    return Object.entries(buckets).map(([key, val]) => {
      const avg = val.ratings.reduce((s, r) => s + r, 0) / val.ratings.length;
      const parts = key.split('-');
      const label = isLong
        ? new Date(+parts[0], +parts[1] - 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
        : new Date(+parts[0], +parts[1] - 1, +parts[2]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return { date: label, 'Avg Rating': +avg.toFixed(2), Reviews: val.count };
    });
  }, [filteredReviews, dateRange]);

  // ===== RATING DISTRIBUTION =====
  const ratingDistribution = useMemo(() => {
    const dist = [0, 0, 0, 0, 0];
    filteredReviews.forEach(r => { if (r.rating >= 1 && r.rating <= 5) dist[r.rating - 1]++; });
    return [5, 4, 3, 2, 1].map(stars => ({
      stars: `${stars} Star`,
      count: dist[stars - 1],
      pct: filteredReviews.length > 0 ? +((dist[stars - 1] / filteredReviews.length) * 100).toFixed(1) : 0,
    }));
  }, [filteredReviews]);

  // ===== SENTIMENT PIE =====
  const sentimentData = useMemo(() => [
    { name: 'Positive (4-5)', value: metrics.positive, color: '#22c55e' },
    { name: 'Neutral (3)', value: metrics.neutral, color: '#eab308' },
    { name: 'Negative (1-2)', value: metrics.negative, color: '#ef4444' },
  ].filter(s => s.value > 0), [metrics]);

  // ===== MOST REVIEWED PRODUCTS =====
  const topProducts = useMemo(() => {
    const productMap: Record<string, { name: string; count: number; totalRating: number; productId: string }> = {};
    filteredReviews.forEach(r => {
      const name = r.cigar_name || 'Unknown';
      const pid = r.product_id || name;
      if (!productMap[pid]) productMap[pid] = { name, count: 0, totalRating: 0, productId: pid };
      productMap[pid].count++;
      productMap[pid].totalRating += r.rating;
    });
    return Object.values(productMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
      .map(p => ({ ...p, avgRating: +(p.totalRating / p.count).toFixed(1) }));
  }, [filteredReviews]);

  // ===== REVIEW VOLUME OVER TIME =====
  const volumeOverTime = useMemo(() => {
    if (filteredReviews.length === 0) return [];
    const sorted = [...filteredReviews].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    const isLong = dateRange === '12m' || dateRange === 'all';
    const buckets: Record<string, { positive: number; neutral: number; negative: number }> = {};

    sorted.forEach(r => {
      const d = new Date(r.created_at);
      const key = isLong
        ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (!buckets[key]) buckets[key] = { positive: 0, neutral: 0, negative: 0 };
      if (r.rating >= 4) buckets[key].positive++;
      else if (r.rating === 3) buckets[key].neutral++;
      else buckets[key].negative++;
    });

    return Object.entries(buckets).map(([key, val]) => {
      const parts = key.split('-');
      const label = isLong
        ? new Date(+parts[0], +parts[1] - 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
        : new Date(+parts[0], +parts[1] - 1, +parts[2]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return { date: label, Positive: val.positive, Neutral: val.neutral, Negative: val.negative };
    });
  }, [filteredReviews, dateRange]);

  // ===== RESPONSE RATE OVER TIME =====
  const responseRateOverTime = useMemo(() => {
    if (filteredReviews.length === 0) return [];
    const sorted = [...filteredReviews].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    const isLong = dateRange === '12m' || dateRange === 'all';
    const buckets: Record<string, { total: number; responded: number }> = {};

    sorted.forEach(r => {
      const d = new Date(r.created_at);
      const key = isLong
        ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (!buckets[key]) buckets[key] = { total: 0, responded: 0 };
      buckets[key].total++;
      if (r.admin_response) buckets[key].responded++;
    });

    return Object.entries(buckets).map(([key, val]) => {
      const parts = key.split('-');
      const label = isLong
        ? new Date(+parts[0], +parts[1] - 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
        : new Date(+parts[0], +parts[1] - 1, +parts[2]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return {
        date: label,
        'Response Rate': val.total > 0 ? +((val.responded / val.total) * 100).toFixed(0) : 0,
        Responded: val.responded,
        Total: val.total,
      };
    });
  }, [filteredReviews, dateRange]);

  // ===== PHOTO REVIEWS OVER TIME =====
  const photoReviewsOverTime = useMemo(() => {
    if (filteredReviews.length === 0) return [];
    const sorted = [...filteredReviews].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    const isLong = dateRange === '12m' || dateRange === 'all';
    const buckets: Record<string, { withPhotos: number; withoutPhotos: number; totalImages: number }> = {};

    sorted.forEach(r => {
      const d = new Date(r.created_at);
      const key = isLong
        ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (!buckets[key]) buckets[key] = { withPhotos: 0, withoutPhotos: 0, totalImages: 0 };
      if (r.images && r.images.length > 0) {
        buckets[key].withPhotos++;
        buckets[key].totalImages += r.images.length;
      } else {
        buckets[key].withoutPhotos++;
      }
    });

    return Object.entries(buckets).map(([key, val]) => {
      const parts = key.split('-');
      const label = isLong
        ? new Date(+parts[0], +parts[1] - 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
        : new Date(+parts[0], +parts[1] - 1, +parts[2]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const total = val.withPhotos + val.withoutPhotos;
      return {
        date: label,
        'With Photos': val.withPhotos,
        'Without Photos': val.withoutPhotos,
        'Photo Rate': total > 0 ? +((val.withPhotos / total) * 100).toFixed(0) : 0,
        'Total Images': val.totalImages,
      };
    });
  }, [filteredReviews, dateRange]);

  // ===== KEYWORD ANALYSIS =====
  const keywordAnalysis = useMemo(() => {
    const wordFreq: Record<string, { count: number; avgRating: number; totalRating: number }> = {};
    filteredReviews.forEach(r => {
      const text = `${r.title || ''} ${r.review_text || ''}`.toLowerCase();
      const words = text.match(/\b[a-z]{3,}\b/g) || [];
      const uniqueWords = [...new Set(words)];
      uniqueWords.forEach(word => {
        if (STOP_WORDS.has(word)) return;
        if (!wordFreq[word]) wordFreq[word] = { count: 0, avgRating: 0, totalRating: 0 };
        wordFreq[word].count++;
        wordFreq[word].totalRating += r.rating;
      });
    });

    Object.values(wordFreq).forEach(w => {
      w.avgRating = +(w.totalRating / w.count).toFixed(1);
    });

    const sorted = Object.entries(wordFreq)
      .filter(([, v]) => v.count >= 2)
      .sort((a, b) => b[1].count - a[1].count);

    const topPositive = sorted.filter(([, v]) => v.avgRating >= 4).slice(0, 12);
    const topNegative = sorted.filter(([, v]) => v.avgRating < 3).slice(0, 12);
    const topOverall = sorted.slice(0, 20);

    return { topPositive, topNegative, topOverall };
  }, [filteredReviews]);

  // ===== ACTIVITY HEATMAP =====
  const activityByDay = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const counts = [0, 0, 0, 0, 0, 0, 0];
    filteredReviews.forEach(r => {
      const d = new Date(r.created_at).getDay();
      counts[d]++;
    });
    const max = Math.max(...counts, 1);
    return days.map((day, i) => ({
      day,
      count: counts[i],
      pct: (counts[i] / max) * 100,
    }));
  }, [filteredReviews]);

  // ===== NEEDS ATTENTION =====
  const needsAttention = useMemo(() => {
    return filteredReviews
      .filter(r => r.rating <= 3 && !r.admin_response && (r.status === 'approved' || r.status === 'pending'))
      .sort((a, b) => a.rating - b.rating || new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .slice(0, 5);
  }, [filteredReviews]);

  // ===== PHOTO DISTRIBUTION (images per review) =====
  const photoDistribution = useMemo(() => {
    const dist = [0, 0, 0, 0]; // 1, 2, 3, 4 images
    filteredReviews.forEach(r => {
      const count = r.images?.length || 0;
      if (count >= 1 && count <= 4) dist[count - 1]++;
    });
    return dist;
  }, [filteredReviews]);


  const TrendBadge = ({ current, previous, invert = false }: { current: number; previous: number; invert?: boolean }) => {
    if (previous === 0 && current === 0) return <span className="text-[#5A4A3A] font-serif text-[10px]">No change</span>;
    const diff = previous > 0 ? ((current - previous) / previous) * 100 : current > 0 ? 100 : 0;
    const isPositive = invert ? diff < 0 : diff > 0;
    const isNeutral = diff === 0;
    return (
      <span className={`inline-flex items-center gap-0.5 font-serif text-[10px] ${isNeutral ? 'text-[#5A4A3A]' : isPositive ? 'text-green-400' : 'text-red-400'}`}>
        {isNeutral ? <Minus size={10} /> : isPositive ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
        {Math.abs(diff).toFixed(0)}%
      </span>
    );
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown size={16} className="text-yellow-400" />;
    if (rank === 2) return <Medal size={16} className="text-gray-300" />;
    if (rank === 3) return <Medal size={16} className="text-amber-600" />;
    return <span className="text-[#5A4A3A] font-serif text-xs w-4 text-center">{rank}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Date Range Selector */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar size={14} className="text-[#5A4A3A]" />
          <span className="text-[#5A4A3A] font-serif text-xs tracking-[0.15em] uppercase">Period</span>
        </div>
        <div className="flex gap-1.5">
          {dateRangeOptions.map(opt => (
            <button
              key={opt.value}
              onClick={() => onDateRangeChange(opt.value as any)}
              className={`px-3 py-1.5 rounded font-serif text-xs transition-all ${
                dateRange === opt.value
                  ? 'bg-[#C9A961] text-[#1A1A1A] font-bold'
                  : 'bg-[#1A1A1A] border border-[#3E2723]/50 text-[#8B7355] hover:border-[#C9A961]/30'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-lg bg-[#C9A961]/10 flex items-center justify-center">
              <BarChart3 size={14} className="text-[#C9A961]" />
            </div>
            <TrendBadge current={metrics.total} previous={metrics.prevTotal} />
          </div>
          <p className="text-white font-serif text-xl font-bold">{metrics.total}</p>
          <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5">Total Reviews</p>
        </div>

        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-lg bg-[#C9A961]/10 flex items-center justify-center">
              <Star size={14} className="text-[#C9A961]" />
            </div>
            <TrendBadge current={metrics.avgRating} previous={metrics.prevAvgRating} />
          </div>
          <div className="flex items-baseline gap-1">
            <p className="text-white font-serif text-xl font-bold">{metrics.avgRating.toFixed(1)}</p>
            <div className="flex gap-0.5">
              {[1,2,3,4,5].map(n => (
                <Star key={n} size={8} className={n <= Math.round(metrics.avgRating) ? 'text-[#C9A961] fill-[#C9A961]' : 'text-[#3E2723]'} />
              ))}
            </div>
          </div>
          <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5">Avg Rating</p>
        </div>

        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-lg bg-green-900/20 flex items-center justify-center">
              <ThumbsUp size={14} className="text-green-500" />
            </div>
          </div>
          <p className="text-white font-serif text-xl font-bold">{metrics.positivePct.toFixed(0)}%</p>
          <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5">Positive Sentiment</p>
        </div>

        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-lg bg-blue-900/20 flex items-center justify-center">
              <MessageSquare size={14} className="text-blue-400" />
            </div>
            <TrendBadge current={metrics.responseRate} previous={metrics.prevResponseRate} />
          </div>
          <p className="text-white font-serif text-xl font-bold">{metrics.responseRate.toFixed(0)}%</p>
          <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5">Response Rate</p>
        </div>

        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-lg bg-purple-900/20 flex items-center justify-center">
              <Clock size={14} className="text-purple-400" />
            </div>
          </div>
          <p className="text-white font-serif text-xl font-bold">
            {metrics.avgResponseTime < 1
              ? `${Math.max(Math.round(metrics.avgResponseTime * 24), 0)}h`
              : `${metrics.avgResponseTime.toFixed(1)}d`}
          </p>
          <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5">Avg Response Time</p>
        </div>

        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-lg bg-yellow-900/20 flex items-center justify-center">
              <Clock size={14} className="text-yellow-500" />
            </div>
          </div>
          <p className="text-white font-serif text-xl font-bold">{metrics.pending}</p>
          <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5">Pending Review</p>
        </div>

        {/* Photo Reviews KPI */}
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-lg bg-amber-900/20 flex items-center justify-center">
              <Camera size={14} className="text-amber-400" />
            </div>
            <TrendBadge current={metrics.photoRate} previous={metrics.prevPhotoRate} />
          </div>
          <p className="text-white font-serif text-xl font-bold">{metrics.photoRate.toFixed(0)}%</p>
          <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5">Photo Attach Rate</p>
        </div>

        <div className={`bg-[#1A1A1A] border rounded-lg p-4 ${
          metrics.nps >= 50 ? 'border-green-500/30' : metrics.nps >= 0 ? 'border-yellow-500/30' : 'border-red-500/30'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
              metrics.nps >= 50 ? 'bg-green-900/20' : metrics.nps >= 0 ? 'bg-yellow-900/20' : 'bg-red-900/20'
            }`}>
              <Target size={14} className={
                metrics.nps >= 50 ? 'text-green-400' : metrics.nps >= 0 ? 'text-yellow-400' : 'text-red-400'
              } />
            </div>
          </div>
          <p className={`font-serif text-xl font-bold ${
            metrics.nps >= 50 ? 'text-green-400' : metrics.nps >= 0 ? 'text-yellow-400' : 'text-red-400'
          }`}>{metrics.nps > 0 ? '+' : ''}{metrics.nps}</p>
          <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5">NPS Score</p>
        </div>
      </div>

      {/* NPS Breakdown Bar */}
      <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[#C9A961] font-serif text-sm tracking-[0.2em] uppercase flex items-center gap-2">
            <Target size={14} /> Net Promoter Score Breakdown
          </h3>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span className="text-[#8B7355] font-serif text-xs">Promoters (5) — {metrics.promoters}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <span className="text-[#8B7355] font-serif text-xs">Passives (4) — {metrics.passives}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <span className="text-[#8B7355] font-serif text-xs">Detractors (1-3) — {metrics.detractors}</span>
            </div>
          </div>
        </div>
        {metrics.total > 0 ? (
          <div className="h-6 bg-[#0D0D0D] rounded-full overflow-hidden flex">
            {metrics.promoters > 0 && (
              <div className="h-full bg-gradient-to-r from-green-600 to-green-500 transition-all duration-700 flex items-center justify-center" style={{ width: `${(metrics.promoters / metrics.total) * 100}%` }}>
                {(metrics.promoters / metrics.total) * 100 > 8 && <span className="text-white font-serif text-[10px] font-bold">{((metrics.promoters / metrics.total) * 100).toFixed(0)}%</span>}
              </div>
            )}
            {metrics.passives > 0 && (
              <div className="h-full bg-gradient-to-r from-yellow-600 to-yellow-500 transition-all duration-700 flex items-center justify-center" style={{ width: `${(metrics.passives / metrics.total) * 100}%` }}>
                {(metrics.passives / metrics.total) * 100 > 8 && <span className="text-white font-serif text-[10px] font-bold">{((metrics.passives / metrics.total) * 100).toFixed(0)}%</span>}
              </div>
            )}
            {metrics.detractors > 0 && (
              <div className="h-full bg-gradient-to-r from-red-600 to-red-500 transition-all duration-700 flex items-center justify-center" style={{ width: `${(metrics.detractors / metrics.total) * 100}%` }}>
                {(metrics.detractors / metrics.total) * 100 > 8 && <span className="text-white font-serif text-[10px] font-bold">{((metrics.detractors / metrics.total) * 100).toFixed(0)}%</span>}
              </div>
            )}
          </div>
        ) : (
          <div className="h-6 bg-[#0D0D0D] rounded-full" />
        )}
        <p className="text-[#5A4A3A] font-serif text-xs mt-3">
          NPS ranges from -100 to +100. Scores above 0 are good, above 50 are excellent, above 70 are world-class.
        </p>
      </div>

      {/* ===== TOP REVIEWERS LEADERBOARD ===== */}
      <div className="bg-[#1A1A1A] border border-[#C9A961]/30 rounded-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-[#C9A961] font-serif text-sm tracking-[0.2em] uppercase flex items-center gap-2">
              <Trophy size={14} /> Top Reviewers Leaderboard
            </h3>
            <p className="text-[#5A4A3A] font-serif text-xs mt-1">
              Customers ranked by loyalty points earned from reviews
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-[#0D0D0D] border border-[#3E2723] rounded-lg px-4 py-2">
              <Users size={12} className="text-[#C9A961]" />
              <span className="text-[#C9A961] font-serif text-xs font-bold">{leaderboardStats.totalReviewers || 0}</span>
              <span className="text-[#5A4A3A] font-serif text-xs">reviewers</span>
            </div>
            <div className="flex items-center gap-2 bg-[#0D0D0D] border border-[#3E2723] rounded-lg px-4 py-2">
              <Zap size={12} className="text-[#C9A961]" />
              <span className="text-[#C9A961] font-serif text-xs font-bold">{(leaderboardStats.totalReviewPoints || 0).toLocaleString()}</span>
              <span className="text-[#5A4A3A] font-serif text-xs">pts awarded</span>
            </div>
          </div>
        </div>

        {/* Incentive Program Summary */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-4 text-center">
            <Gift size={18} className="text-[#C9A961] mx-auto mb-2" />
            <p className="text-white font-serif text-lg font-bold">{metrics.totalPointsAwarded.toLocaleString()}</p>
            <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5">Points Awarded (Period)</p>
          </div>
          <div className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-4 text-center">
            <Award size={18} className="text-[#C9A961] mx-auto mb-2" />
            <p className="text-white font-serif text-lg font-bold">{metrics.reviewsWithPoints}</p>
            <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5">Incentivized Reviews</p>
          </div>
          <div className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-4 text-center">
            <Zap size={18} className="text-[#C9A961] mx-auto mb-2" />
            <p className="text-white font-serif text-lg font-bold">{metrics.avgPointsPerReview.toFixed(0)}</p>
            <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5">Avg Points / Review</p>
          </div>
        </div>

        {/* Leaderboard Table */}
        {leaderboardLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin w-6 h-6 border-2 border-[#C9A961] border-t-transparent rounded-full" />
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="text-center py-8">
            <Trophy size={32} className="text-[#3E2723] mx-auto mb-3" />
            <p className="text-[#5A4A3A] font-serif text-sm">No review points awarded yet</p>
            <p className="text-[#3E2723] font-serif text-xs mt-1">Points are awarded when customers submit reviews</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-[#3E2723]/30">
            <table className="w-full">
              <thead>
                <tr className="bg-[#0D0D0D]">
                  <th className="text-left p-3 w-12">
                    <span className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Rank</span>
                  </th>
                  <th className="text-left p-3">
                    <span className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Reviewer</span>
                  </th>
                  <th className="text-center p-3">
                    <span className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Reviews</span>
                  </th>
                  <th className="text-center p-3">
                    <span className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase flex items-center justify-center gap-1">
                      <Camera size={10} /> Photo
                    </span>
                  </th>
                  <th className="text-right p-3">
                    <span className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Points</span>
                  </th>
                  <th className="text-right p-3">
                    <span className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase">Status</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((entry) => {
                  const maxPoints = leaderboard[0]?.totalPoints || 1;
                  const barPct = (entry.totalPoints / maxPoints) * 100;
                  return (
                    <tr key={entry.email} className={`border-t border-[#3E2723]/20 hover:bg-[#0D0D0D]/50 transition-colors ${
                      entry.rank <= 3 ? 'bg-[#C9A961]/[0.03]' : ''
                    }`}>
                      <td className="p-3 w-12">
                        <div className="flex items-center justify-center">
                          {getRankIcon(entry.rank)}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                            entry.isTopContributor
                              ? 'bg-gradient-to-br from-[#C9A961]/20 to-amber-900/20 border border-[#C9A961]/40'
                              : 'bg-[#0D0D0D] border border-[#3E2723]'
                          }`}>
                            {entry.isTopContributor
                              ? <Trophy size={13} className="text-[#C9A961]" />
                              : <span className="text-[#5A4A3A] font-serif text-xs font-bold">{entry.name.charAt(0).toUpperCase()}</span>
                            }
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-[#D4C5A9] font-serif text-sm truncate">{entry.name}</p>
                              {entry.isTopContributor && (
                                <span className="flex-shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20">
                                  <Award size={8} className="text-[#C9A961]" />
                                  <span className="text-[#C9A961] text-[8px] font-serif font-bold tracking-wide">TOP</span>
                                </span>
                              )}
                            </div>
                            <p className="text-[#3E2723] font-serif text-[10px] truncate">{entry.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <span className="text-[#D4C5A9] font-serif text-sm font-bold">{entry.reviewCount}</span>
                      </td>
                      <td className="p-3 text-center">
                        {entry.photoReviewCount > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-900/20 border border-amber-500/20">
                            <Camera size={10} className="text-amber-400" />
                            <span className="text-amber-400 text-[10px] font-serif font-bold">{entry.photoReviewCount}</span>
                          </span>
                        ) : (
                          <span className="text-[#3E2723] font-serif text-xs">—</span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <div>
                          <p className="text-[#C9A961] font-serif text-sm font-bold">{entry.totalPoints.toLocaleString()}</p>
                          <div className="mt-1 h-1.5 bg-[#0D0D0D] rounded-full overflow-hidden w-20 ml-auto">
                            <div className="h-full rounded-full bg-gradient-to-r from-[#C9A961] to-[#A8893D] transition-all duration-700" style={{ width: `${barPct}%` }} />
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-right">
                        {entry.isTopContributor ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gradient-to-r from-amber-900/20 to-yellow-900/20 border border-[#C9A961]/30">
                            <Trophy size={10} className="text-[#C9A961]" />
                            <span className="text-[#C9A961] text-[10px] font-serif font-bold">Top Contributor</span>
                          </span>
                        ) : (
                          <span className="text-[#5A4A3A] font-serif text-[10px]">Reviewer</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Incentive Program Info */}
        <div className="mt-4 bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <Gift size={13} className="text-[#C9A961]" />
            <span className="text-[#C9A961] font-serif text-[10px] tracking-[0.15em] uppercase font-bold">Review Incentive Program</span>
          </div>
          <div className="flex items-center gap-6 text-[#8B7355] font-serif text-xs">
            <div className="flex items-center gap-2">
              <MessageSquare size={12} />
              <span>Text Review: <span className="text-[#C9A961] font-bold">+50 pts</span></span>
            </div>
            <div className="flex items-center gap-2">
              <Camera size={12} />
              <span>Photo Review: <span className="text-[#C9A961] font-bold">+100 pts</span></span>
            </div>
            <div className="flex items-center gap-2">
              <Award size={12} />
              <span>Top Contributor: <span className="text-[#C9A961] font-bold">2+ reviews, top 10%</span></span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row 1: Rating Over Time + Rating Distribution */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-[#C9A961] font-serif text-sm tracking-[0.2em] uppercase flex items-center gap-2">
                <TrendingUp size={14} /> Average Rating Over Time
              </h3>
              <p className="text-[#5A4A3A] font-serif text-xs mt-1">Rating trend with review volume</p>
            </div>
          </div>
          {ratingOverTime.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart data={ratingOverTime}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3E2723" opacity={0.3} />
                <XAxis dataKey="date" tick={{ fill: '#5A4A3A', fontSize: 11, fontFamily: 'serif' }} axisLine={{ stroke: '#3E2723' }} tickLine={false} />
                <YAxis yAxisId="left" domain={[0, 5]} tick={{ fill: '#5A4A3A', fontSize: 11, fontFamily: 'serif' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fill: '#5A4A3A', fontSize: 11, fontFamily: 'serif' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar yAxisId="right" dataKey="Reviews" fill="#C9A961" opacity={0.15} radius={[4, 4, 0, 0]} />
                <Line yAxisId="left" type="monotone" dataKey="Avg Rating" stroke="#C9A961" strokeWidth={2.5} dot={{ fill: '#C9A961', r: 4 }} activeDot={{ r: 6, fill: '#C9A961' }} />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[280px] text-[#3E2723] font-serif text-sm">No review data for this period</div>
          )}
        </div>

        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
          <h3 className="text-[#C9A961] font-serif text-sm tracking-[0.2em] uppercase flex items-center gap-2 mb-6">
            <BarChart3 size={14} /> Rating Distribution
          </h3>
          <div className="space-y-4">
            {ratingDistribution.map((item) => {
              const barColors: Record<string, string> = {
                '5 Star': '#22c55e', '4 Star': '#84cc16', '3 Star': '#eab308',
                '2 Star': '#f97316', '1 Star': '#ef4444',
              };
              return (
                <div key={item.stars}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[#D4C5A9] font-serif text-sm w-12">{item.stars}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[#8B7355] font-serif text-sm">{item.count}</span>
                      <span className="text-[#5A4A3A] font-serif text-xs w-12 text-right">{item.pct}%</span>
                    </div>
                  </div>
                  <div className="h-3 bg-[#0D0D0D] rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${item.pct}%`, backgroundColor: barColors[item.stars] || '#C9A961' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Charts Row 2: Sentiment Breakdown + Review Volume */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
          <h3 className="text-[#C9A961] font-serif text-sm tracking-[0.2em] uppercase flex items-center gap-2 mb-6">
            <Meh size={14} /> Sentiment Breakdown
          </h3>
          {sentimentData.length > 0 ? (
            <div className="flex flex-col items-center">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={sentimentData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value" stroke="none">
                    {sentimentData.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.color} />))}
                  </Pie>
                  <Tooltip content={({ active, payload }: any) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-[#111111] border border-[#3E2723] rounded-lg px-4 py-3 shadow-xl">
                        <p className="font-serif text-sm" style={{ color: d.color }}>{d.name}</p>
                        <p className="text-[#D4C5A9] font-serif text-sm font-bold">{d.value} reviews</p>
                      </div>
                    );
                  }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap justify-center gap-4 mt-2">
                {sentimentData.map(s => (
                  <div key={s.name} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }} />
                    <span className="text-[#8B7355] font-serif text-xs">{s.name}</span>
                    <span className="text-white font-serif text-xs font-bold">{s.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-[200px] text-[#3E2723] font-serif text-sm">No data</div>
          )}
        </div>

        <div className="lg:col-span-2 bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-[#C9A961] font-serif text-sm tracking-[0.2em] uppercase flex items-center gap-2">
                <BarChart3 size={14} /> Review Volume by Sentiment
              </h3>
              <p className="text-[#5A4A3A] font-serif text-xs mt-1">Stacked volume showing positive, neutral, and negative reviews</p>
            </div>
          </div>
          {volumeOverTime.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={volumeOverTime}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3E2723" opacity={0.3} />
                <XAxis dataKey="date" tick={{ fill: '#5A4A3A', fontSize: 11, fontFamily: 'serif' }} axisLine={{ stroke: '#3E2723' }} tickLine={false} />
                <YAxis tick={{ fill: '#5A4A3A', fontSize: 11, fontFamily: 'serif' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="Positive" stackId="a" fill="#22c55e" />
                <Bar dataKey="Neutral" stackId="a" fill="#eab308" />
                <Bar dataKey="Negative" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[260px] text-[#3E2723] font-serif text-sm">No review data for this period</div>
          )}
        </div>
      </div>

      {/* ===== PHOTO REVIEWS ANALYTICS SECTION ===== */}
      <div className="bg-[#1A1A1A] border border-amber-500/20 rounded-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-amber-400 font-serif text-sm tracking-[0.2em] uppercase flex items-center gap-2">
              <Camera size={14} /> Photo Reviews Analytics
            </h3>
            <p className="text-[#5A4A3A] font-serif text-xs mt-1">
              Photo attachment rates, image counts, and rating comparison
            </p>
          </div>
          <div className="flex items-center gap-3 bg-[#0D0D0D] border border-[#3E2723] rounded-lg px-4 py-2">
            <div className="flex items-center gap-1.5">
              <Camera size={12} className="text-amber-400" />
              <span className="text-amber-400 font-serif text-xs font-bold">{metrics.withPhotos}</span>
            </div>
            <span className="text-[#3E2723]">|</span>
            <div className="flex items-center gap-1.5">
              <ImageIcon size={12} className="text-amber-400/60" />
              <span className="text-amber-400/60 font-serif text-xs">{metrics.totalPhotos} images</span>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <Camera size={16} className="text-amber-400" />
              <TrendBadge current={metrics.photoRate} previous={metrics.prevPhotoRate} />
            </div>
            <p className="text-white font-serif text-2xl font-bold">{metrics.photoRate.toFixed(1)}%</p>
            <p className="text-[#5A4A3A] font-serif text-xs mt-1">Photo Attachment Rate</p>
            <div className="mt-2 h-2 bg-[#1A1A1A] rounded-full overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-amber-600 to-amber-400 transition-all duration-700" style={{ width: `${Math.min(metrics.photoRate, 100)}%` }} />
            </div>
          </div>

          <div className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-4">
            <ImageIcon size={16} className="text-amber-400 mb-2" />
            <p className="text-white font-serif text-2xl font-bold">{metrics.totalPhotos}</p>
            <p className="text-[#5A4A3A] font-serif text-xs mt-1">Total Images Uploaded</p>
            <p className="text-[#8B7355] font-serif text-[10px] mt-1">
              Avg {metrics.withPhotos > 0 ? (metrics.totalPhotos / metrics.withPhotos).toFixed(1) : '0'} per photo review
            </p>
          </div>

          <div className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-4">
            <Star size={16} className="text-amber-400 mb-2" />
            <div className="flex items-baseline gap-1.5">
              <p className="text-white font-serif text-2xl font-bold">{metrics.photoAvgRating.toFixed(1)}</p>
              <div className="flex gap-0.5">
                {[1,2,3,4,5].map(n => (
                  <Star key={n} size={8} className={n <= Math.round(metrics.photoAvgRating) ? 'text-amber-400 fill-amber-400' : 'text-[#3E2723]'} />
                ))}
              </div>
            </div>
            <p className="text-[#5A4A3A] font-serif text-xs mt-1">Photo Review Avg Rating</p>
          </div>

          <div className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-4">
            <MessageSquare size={16} className="text-[#8B7355] mb-2" />
            <div className="flex items-baseline gap-1.5">
              <p className="text-white font-serif text-2xl font-bold">{metrics.nonPhotoAvgRating.toFixed(1)}</p>
              <div className="flex gap-0.5">
                {[1,2,3,4,5].map(n => (
                  <Star key={n} size={8} className={n <= Math.round(metrics.nonPhotoAvgRating) ? 'text-[#C9A961] fill-[#C9A961]' : 'text-[#3E2723]'} />
                ))}
              </div>
            </div>
            <p className="text-[#5A4A3A] font-serif text-xs mt-1">Text-Only Avg Rating</p>
            {metrics.photoAvgRating > 0 && metrics.nonPhotoAvgRating > 0 && (
              <p className={`font-serif text-[10px] mt-1 ${
                metrics.photoAvgRating > metrics.nonPhotoAvgRating ? 'text-green-400' : metrics.photoAvgRating < metrics.nonPhotoAvgRating ? 'text-red-400' : 'text-[#5A4A3A]'
              }`}>
                Photo reviews are {Math.abs(metrics.photoAvgRating - metrics.nonPhotoAvgRating).toFixed(1)} {metrics.photoAvgRating >= metrics.nonPhotoAvgRating ? 'higher' : 'lower'}
              </p>
            )}
          </div>
        </div>

        {/* Photo Reviews Over Time Chart */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase mb-4 flex items-center gap-2">
              <TrendingUp size={12} /> Photo Review Trend
            </h4>
            {photoReviewsOverTime.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={photoReviewsOverTime}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#3E2723" opacity={0.3} />
                  <XAxis dataKey="date" tick={{ fill: '#5A4A3A', fontSize: 10, fontFamily: 'serif' }} axisLine={{ stroke: '#3E2723' }} tickLine={false} />
                  <YAxis tick={{ fill: '#5A4A3A', fontSize: 10, fontFamily: 'serif' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={({ active, payload, label }: any) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0]?.payload;
                    return (
                      <div className="bg-[#111111] border border-[#3E2723] rounded-lg px-4 py-3 shadow-xl">
                        <p className="text-[#8B7355] font-serif text-xs mb-1">{label}</p>
                        <p className="text-amber-400 font-serif text-sm">With Photos: {d?.['With Photos']}</p>
                        <p className="text-[#8B7355] font-serif text-sm">Without Photos: {d?.['Without Photos']}</p>
                        <p className="text-amber-400/60 font-serif text-xs mt-1">Total Images: {d?.['Total Images']}</p>
                        <p className="text-[#D4C5A9] font-serif text-xs">Photo Rate: {d?.['Photo Rate']}%</p>
                      </div>
                    );
                  }} />
                  <Bar dataKey="With Photos" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Without Photos" stackId="a" fill="#3E2723" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[220px] text-[#3E2723] font-serif text-sm">No data for this period</div>
            )}
          </div>

          {/* Images Per Review Distribution */}
          <div>
            <h4 className="text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase mb-4 flex items-center gap-2">
              <ImageIcon size={12} /> Images Per Review
            </h4>
            <div className="space-y-3">
              {[1, 2, 3, 4].map((count, i) => {
                const reviewCount = photoDistribution[i];
                const maxCount = Math.max(...photoDistribution, 1);
                const pct = (reviewCount / maxCount) * 100;
                return (
                  <div key={count}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5">
                        {Array.from({ length: count }).map((_, j) => (
                          <ImageIcon key={j} size={10} className="text-amber-400" />
                        ))}
                        <span className="text-[#8B7355] font-serif text-xs ml-1">{count} image{count > 1 ? 's' : ''}</span>
                      </div>
                      <span className="text-white font-serif text-sm font-bold">{reviewCount}</span>
                    </div>
                    <div className="h-2.5 bg-[#0D0D0D] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: count === 1 ? '#d97706' : count === 2 ? '#f59e0b' : count === 3 ? '#fbbf24' : '#fcd34d',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Photo vs Text Rating Comparison Bar */}
            {metrics.withPhotos > 0 && (metrics.total - metrics.withPhotos) > 0 && (
              <div className="mt-6 pt-4 border-t border-[#3E2723]/30">
                <h4 className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.15em] uppercase mb-3">Rating Comparison</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Camera size={10} className="text-amber-400 flex-shrink-0" />
                    <div className="flex-1 h-3 bg-[#0D0D0D] rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-amber-500 transition-all duration-700" style={{ width: `${(metrics.photoAvgRating / 5) * 100}%` }} />
                    </div>
                    <span className="text-amber-400 font-serif text-xs font-bold w-8 text-right">{metrics.photoAvgRating.toFixed(1)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MessageSquare size={10} className="text-[#8B7355] flex-shrink-0" />
                    <div className="flex-1 h-3 bg-[#0D0D0D] rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-[#C9A961] transition-all duration-700" style={{ width: `${(metrics.nonPhotoAvgRating / 5) * 100}%` }} />
                    </div>
                    <span className="text-[#C9A961] font-serif text-xs font-bold w-8 text-right">{metrics.nonPhotoAvgRating.toFixed(1)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 3: Keyword Analysis + Activity Heatmap */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
          <h3 className="text-[#C9A961] font-serif text-sm tracking-[0.2em] uppercase flex items-center gap-2 mb-6">
            <Hash size={14} /> Keyword Analysis
          </h3>
          {keywordAnalysis.topOverall.length > 0 ? (
            <div className="space-y-5">
              {keywordAnalysis.topPositive.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <ThumbsUp size={12} className="text-green-400" />
                    <span className="text-green-400 font-serif text-xs tracking-[0.15em] uppercase">Positive Keywords</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {keywordAnalysis.topPositive.map(([word, data]) => (
                      <span key={word} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-900/15 border border-green-500/20 text-green-400 font-serif text-xs" title={`Avg rating: ${data.avgRating} | Mentioned ${data.count} times`}>
                        {word}
                        <span className="text-green-500/60 text-[10px]">{data.count}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {keywordAnalysis.topNegative.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <ThumbsDown size={12} className="text-red-400" />
                    <span className="text-red-400 font-serif text-xs tracking-[0.15em] uppercase">Negative Keywords</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {keywordAnalysis.topNegative.map(([word, data]) => (
                      <span key={word} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-900/15 border border-red-500/20 text-red-400 font-serif text-xs" title={`Avg rating: ${data.avgRating} | Mentioned ${data.count} times`}>
                        {word}
                        <span className="text-red-500/60 text-[10px]">{data.count}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Activity size={12} className="text-[#C9A961]" />
                  <span className="text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase">Most Mentioned</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {keywordAnalysis.topOverall.slice(0, 15).map(([word, data]) => {
                    const color = data.avgRating >= 4 ? 'text-green-400 border-green-500/15 bg-green-900/10'
                      : data.avgRating >= 3 ? 'text-yellow-400 border-yellow-500/15 bg-yellow-900/10'
                      : 'text-red-400 border-red-500/15 bg-red-900/10';
                    return (
                      <span key={word} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-serif text-xs ${color}`} title={`Avg rating: ${data.avgRating} | Mentioned ${data.count} times`}>
                        {word}
                        <span className="opacity-60 text-[10px]">{data.count}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-[200px] text-[#3E2723] font-serif text-sm">Not enough review data for keyword analysis</div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
            <h3 className="text-[#C9A961] font-serif text-sm tracking-[0.2em] uppercase flex items-center gap-2 mb-5">
              <Activity size={14} /> Review Activity by Day
            </h3>
            <div className="grid grid-cols-7 gap-2">
              {activityByDay.map(d => (
                <div key={d.day} className="text-center">
                  <span className="text-[#5A4A3A] font-serif text-[10px] tracking-[0.1em] uppercase block mb-2">{d.day}</span>
                  <div className="mx-auto w-full aspect-square rounded-lg flex items-center justify-center transition-all" style={{
                    backgroundColor: d.count === 0 ? '#0D0D0D' : `rgba(201, 169, 97, ${0.1 + (d.pct / 100) * 0.6})`,
                    border: `1px solid ${d.count === 0 ? '#3E2723' : `rgba(201, 169, 97, ${0.15 + (d.pct / 100) * 0.4})`}`,
                  }}>
                    <span className={`font-serif text-sm font-bold ${d.count > 0 ? 'text-[#C9A961]' : 'text-[#3E2723]'}`}>{d.count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#1A1A1A] border border-red-500/20 rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-red-400 font-serif text-sm tracking-[0.2em] uppercase flex items-center gap-2">
                <AlertTriangle size={14} /> Needs Attention
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-red-900/20 border border-red-500/20 text-red-400 font-serif text-[10px] font-bold">{needsAttention.length}</span>
            </div>
            {needsAttention.length > 0 ? (
              <div className="space-y-3">
                {needsAttention.map(review => (
                  <button key={review.id} onClick={() => onViewReview?.(review)} className="w-full text-left bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-3 hover:border-red-500/30 transition-all group">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <div className="flex gap-0.5">
                          {[1,2,3,4,5].map(n => (<Star key={n} size={10} className={n <= review.rating ? 'text-[#C9A961] fill-[#C9A961]' : 'text-[#3E2723]'} />))}
                        </div>
                        <span className="text-[#D4C5A9] font-serif text-xs">{review.customer_name}</span>
                        {review.images && review.images.length > 0 && (
                          <Camera size={10} className="text-amber-400" />
                        )}
                      </div>
                      <Eye size={12} className="text-[#3E2723] group-hover:text-red-400 transition-colors" />
                    </div>
                    <p className="text-[#8B7355] font-serif text-xs line-clamp-2 leading-relaxed">{review.review_text}</p>
                    <p className="text-[#3E2723] font-serif text-[10px] mt-1.5">{review.cigar_name} · {new Date(review.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <CheckCircle size={24} className="text-green-500 mx-auto mb-2" />
                <p className="text-green-400 font-serif text-xs">All reviews have been addressed!</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 4: Most Reviewed Products + Response Rate */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
          <h3 className="text-[#C9A961] font-serif text-sm tracking-[0.2em] uppercase flex items-center gap-2 mb-6">
            <Award size={14} /> Most Reviewed Products
          </h3>
          {topProducts.length > 0 ? (
            <div className="space-y-3">
              {topProducts.map((product, i) => {
                const maxCount = topProducts[0]?.count || 1;
                const pct = (product.count / maxCount) * 100;
                return (
                  <div key={product.productId}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="text-[#5A4A3A] font-serif text-xs w-5 flex-shrink-0">{i + 1}.</span>
                        <span className="text-[#D4C5A9] font-serif text-sm truncate">{product.name}</span>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0 ml-3">
                        <div className="flex items-center gap-1">
                          <Star size={11} className="text-[#C9A961] fill-[#C9A961]" />
                          <span className="text-[#8B7355] font-serif text-xs">{product.avgRating}</span>
                        </div>
                        <span className="text-white font-serif text-sm font-bold w-8 text-right">{product.count}</span>
                      </div>
                    </div>
                    <div className="ml-7 h-2 bg-[#0D0D0D] rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-[#C9A961] to-[#A8893D] transition-all duration-700" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-center h-[200px] text-[#3E2723] font-serif text-sm">No product data</div>
          )}
        </div>

        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-[#C9A961] font-serif text-sm tracking-[0.2em] uppercase flex items-center gap-2">
                <Percent size={14} /> Response Rate Over Time
              </h3>
              <p className="text-[#5A4A3A] font-serif text-xs mt-1">Percentage of reviews with admin responses</p>
            </div>
            <div className="flex items-center gap-2 bg-[#0D0D0D] border border-[#3E2723] rounded-lg px-3 py-1.5">
              <CheckCircle size={12} className="text-blue-400" />
              <span className="text-blue-400 font-serif text-xs font-bold">{metrics.withResponse}</span>
              <span className="text-[#5A4A3A] font-serif text-xs">/ {metrics.total}</span>
            </div>
          </div>
          {responseRateOverTime.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={responseRateOverTime}>
                <defs>
                  <linearGradient id="reviewResponseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#3E2723" opacity={0.3} />
                <XAxis dataKey="date" tick={{ fill: '#5A4A3A', fontSize: 11, fontFamily: 'serif' }} axisLine={{ stroke: '#3E2723' }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#5A4A3A', fontSize: 11, fontFamily: 'serif' }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `${v}%`} />
                <Tooltip content={({ active, payload, label }: any) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0]?.payload;
                  return (
                    <div className="bg-[#111111] border border-[#3E2723] rounded-lg px-4 py-3 shadow-xl">
                      <p className="text-[#8B7355] font-serif text-xs mb-1">{label}</p>
                      <p className="text-blue-400 font-serif text-sm">Response Rate: {d?.['Response Rate']}%</p>
                      <p className="text-[#D4C5A9] font-serif text-xs">{d?.Responded} of {d?.Total} reviews</p>
                    </div>
                  );
                }} />
                <Area type="monotone" dataKey="Response Rate" stroke="#3b82f6" strokeWidth={2} fill="url(#reviewResponseGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[260px] text-[#3E2723] font-serif text-sm">No data for this period</div>
          )}
        </div>
      </div>
    </div>
  );
}
