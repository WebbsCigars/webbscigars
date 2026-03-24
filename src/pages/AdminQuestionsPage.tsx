import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import AdminLayout from '@/components/AdminLayout';
import {
  HelpCircle, MessageCircle, Check, X, Trash2, ChevronUp, ChevronDown,
  Eye, Clock, CheckCircle, XCircle, BarChart3,
  Search, Filter, Send, ChevronLeft, User, ExternalLink,
  Globe, EyeOff, Loader2, AlertCircle, MessageSquare
} from 'lucide-react';

type SortField = 'created_at' | 'customer_name' | 'is_published';
type SortDir = 'asc' | 'desc';
type FilterStatus = 'all' | 'pending' | 'answered' | 'published';

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<any[]>([]);
  const [products, setProducts] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Detail panel
  const [expandedQuestion, setExpandedQuestion] = useState<any>(null);
  const [answerText, setAnswerText] = useState('');
  const [answerSaving, setAnswerSaving] = useState(false);

  // Fetch all questions
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);

      const { data: questionsData } = await supabase
        .from('ecom_product_questions')
        .select('*')
        .order('created_at', { ascending: false });

      if (questionsData && questionsData.length > 0) {
        setQuestions(questionsData);

        // Fetch related product names
        const productIds = [...new Set(questionsData.map((q: any) => q.product_id))];
        const { data: productsData } = await supabase
          .from('ecom_products')
          .select('id, name, handle, images')
          .in('id', productIds);

        if (productsData) {
          const map: Record<string, any> = {};
          productsData.forEach((p: any) => { map[p.id] = p; });
          setProducts(map);
        }
      } else {
        setQuestions([]);
      }

      setLoading(false);
    };
    fetchData();
  }, []);

  // Save answer
  const handleSaveAnswer = async () => {
    if (!expandedQuestion || !answerText.trim()) return;
    setAnswerSaving(true);
    const now = new Date().toISOString();
    const { error } = await supabase
      .from('ecom_product_questions')
      .update({
        answer_text: answerText.trim(),
        answered_at: now,
        is_published: true,
        updated_at: now,
      })
      .eq('id', expandedQuestion.id);

    if (!error) {
      const updated = {
        ...expandedQuestion,
        answer_text: answerText.trim(),
        answered_at: now,
        is_published: true,
      };
      setExpandedQuestion(updated);
      setQuestions((prev) => prev.map((q) => (q.id === expandedQuestion.id ? updated : q)));
    }
    setAnswerSaving(false);
  };

  // Update answer (without changing publish status)
  const handleUpdateAnswer = async () => {
    if (!expandedQuestion) return;
    setAnswerSaving(true);
    const now = new Date().toISOString();
    const updateData: any = {
      answer_text: answerText.trim() || null,
      updated_at: now,
    };
    if (answerText.trim()) {
      updateData.answered_at = now;
    } else {
      updateData.answered_at = null;
      updateData.is_published = false;
    }
    const { error } = await supabase
      .from('ecom_product_questions')
      .update(updateData)
      .eq('id', expandedQuestion.id);

    if (!error) {
      const updated = { ...expandedQuestion, ...updateData };
      setExpandedQuestion(updated);
      setQuestions((prev) => prev.map((q) => (q.id === expandedQuestion.id ? updated : q)));
    }
    setAnswerSaving(false);
  };

  // Toggle publish
  const handleTogglePublish = async (id: string, currentPublished: boolean) => {
    setActionLoading(id);
    const { error } = await supabase
      .from('ecom_product_questions')
      .update({ is_published: !currentPublished, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (!error) {
      setQuestions((prev) =>
        prev.map((q) => (q.id === id ? { ...q, is_published: !currentPublished } : q))
      );
      if (expandedQuestion?.id === id) {
        setExpandedQuestion((prev: any) => ({ ...prev, is_published: !currentPublished }));
      }
    }
    setActionLoading(null);
  };

  // Delete question
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to permanently delete this question?')) return;
    setActionLoading(id);
    const { error } = await supabase
      .from('ecom_product_questions')
      .delete()
      .eq('id', id);

    if (!error) {
      setQuestions((prev) => prev.filter((q) => q.id !== id));
      if (expandedQuestion?.id === id) setExpandedQuestion(null);
    }
    setActionLoading(null);
  };

  // Open detail panel
  const openQuestion = (question: any) => {
    setExpandedQuestion(question);
    setAnswerText(question.answer_text || '');
  };

  // Sort handler
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'created_at' ? 'desc' : 'asc');
    }
  };

  // Filtered and sorted questions
  const filteredQuestions = useMemo(() => {
    let result = [...questions];
    if (filterStatus === 'pending') {
      result = result.filter((q) => !q.answer_text);
    } else if (filterStatus === 'answered') {
      result = result.filter((q) => q.answer_text);
    } else if (filterStatus === 'published') {
      result = result.filter((q) => q.is_published && q.answer_text);
    }
    if (searchQuery.trim()) {
      const s = searchQuery.toLowerCase();
      result = result.filter(
        (q) =>
          q.customer_name?.toLowerCase().includes(s) ||
          q.question_text?.toLowerCase().includes(s) ||
          q.answer_text?.toLowerCase().includes(s) ||
          products[q.product_id]?.name?.toLowerCase().includes(s)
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
  }, [questions, filterStatus, searchQuery, sortField, sortDir, products]);

  // Stats
  const stats = useMemo(() => {
    const total = questions.length;
    const pending = questions.filter((q) => !q.answer_text).length;
    const answered = questions.filter((q) => q.answer_text).length;
    const published = questions.filter((q) => q.is_published && q.answer_text).length;
    const unpublished = answered - published;
    const uniqueProducts = new Set(questions.map((q) => q.product_id)).size;
    return { total, pending, answered, published, unpublished, uniqueProducts };
  }, [questions]);

  const StatusBadge = ({ question }: { question: any }) => {
    if (!question.answer_text) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-yellow-900/20 border border-yellow-500/20">
          <Clock size={12} className="text-yellow-500" />
          <span className="text-yellow-400 text-xs font-serif">Pending</span>
        </span>
      );
    }
    if (question.is_published) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-900/20 border border-green-500/20">
          <Globe size={12} className="text-green-500" />
          <span className="text-green-400 text-xs font-serif">Published</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-900/20 border border-blue-500/20">
        <EyeOff size={12} className="text-blue-400" />
        <span className="text-blue-400 text-xs font-serif">Answered (Hidden)</span>
      </span>
    );
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ChevronUp size={12} className="text-[#3E2723] opacity-40" />;
    return sortDir === 'asc' ? (
      <ChevronUp size={12} className="text-[#C9A961]" />
    ) : (
      <ChevronDown size={12} className="text-[#C9A961]" />
    );
  };

  return (
    <AdminLayout
      title="Questions & Answers"
      subtitle={`${questions.length} total questions · ${stats.pending} pending answers`}
    >
      {/* Detail Panel */}
      {expandedQuestion && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/60" onClick={() => setExpandedQuestion(null)} />
          <div className="relative ml-auto w-full max-w-2xl bg-[#111111] border-l border-[#3E2723]/40 overflow-y-auto">
            {/* Panel Header */}
            <div className="sticky top-0 z-10 bg-[#111111] border-b border-[#3E2723]/40 px-6 py-4 flex items-center justify-between">
              <button
                onClick={() => setExpandedQuestion(null)}
                className="flex items-center gap-2 text-[#8B7355] hover:text-[#C9A961] font-serif text-sm transition-colors"
              >
                <ChevronLeft size={16} /> Back to Questions
              </button>
              <StatusBadge question={expandedQuestion} />
            </div>

            <div className="p-6 space-y-6">
              {/* Question Info */}
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
                {/* Product link */}
                {products[expandedQuestion.product_id] && (
                  <div className="flex items-center gap-3 mb-5 pb-4 border-b border-[#3E2723]/30">
                    {products[expandedQuestion.product_id].images?.[0] && (
                      <img
                        src={products[expandedQuestion.product_id].images[0]}
                        alt=""
                        className="w-12 h-12 rounded-lg object-cover border border-[#3E2723]"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-[#D4C5A9] font-serif text-sm font-medium truncate">
                        {products[expandedQuestion.product_id].name}
                      </p>
                      <a
                        href={`/product/${products[expandedQuestion.product_id].handle}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#C9A961] font-serif text-xs hover:underline underline-offset-2 flex items-center gap-1"
                      >
                        View product page <ExternalLink size={10} />
                      </a>
                    </div>
                  </div>
                )}

                {/* Customer info */}
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-12 h-12 rounded-full bg-[#0D0D0D] border border-[#3E2723] flex items-center justify-center">
                    <User size={20} className="text-[#5A4A3A]" />
                  </div>
                  <div>
                    <p className="text-[#D4C5A9] font-serif font-medium">{expandedQuestion.customer_name}</p>
                    {expandedQuestion.customer_email && (
                      <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">{expandedQuestion.customer_email}</p>
                    )}
                    <p className="text-[#5A4A3A] font-serif text-xs mt-0.5">
                      Asked on{' '}
                      {new Date(expandedQuestion.created_at).toLocaleDateString('en-US', {
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                      {' at '}
                      {new Date(expandedQuestion.created_at).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>

                {/* Question text */}
                <div className="bg-[#0D0D0D] border border-[#3E2723]/50 rounded-lg p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center">
                      <span className="text-[#C9A961] font-serif font-bold text-xs">Q</span>
                    </div>
                    <span className="text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase">Question</span>
                  </div>
                  <p className="text-[#D4C5A9] font-serif text-sm leading-relaxed">
                    {expandedQuestion.question_text}
                  </p>
                </div>
              </div>

              {/* Answer Section */}
              <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase flex items-center gap-2">
                    <MessageCircle size={14} /> Your Answer
                  </h3>
                  {expandedQuestion.answered_at && (
                    <span className="text-[#5A4A3A] font-serif text-[10px]">
                      Last answered{' '}
                      {new Date(expandedQuestion.answered_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  )}
                </div>
                <p className="text-[#5A4A3A] font-serif text-xs mb-3">
                  Write a helpful answer. Once saved, it will be published on the product page automatically.
                </p>
                <textarea
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Write your answer here... Be helpful and informative. This will be publicly visible on the product page."
                  rows={5}
                  maxLength={2000}
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder-[#3E2723] resize-none mb-3"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[#3E2723] font-serif text-xs">{answerText.length}/2000</span>
                  <div className="flex gap-2">
                    {expandedQuestion.answer_text && expandedQuestion.answer_text !== answerText.trim() && (
                      <button
                        onClick={handleUpdateAnswer}
                        disabled={answerSaving}
                        className="px-4 py-2 border border-[#3E2723] text-[#8B7355] rounded font-serif text-xs hover:border-[#C9A961]/30 hover:text-[#C9A961] transition-all disabled:opacity-50"
                      >
                        Update Answer
                      </button>
                    )}
                    <button
                      onClick={expandedQuestion.answer_text ? handleUpdateAnswer : handleSaveAnswer}
                      disabled={answerSaving || !answerText.trim()}
                      className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.15em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50"
                    >
                      {answerSaving ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <Send size={12} />
                      )}
                      {expandedQuestion.answer_text ? 'Save & Publish' : 'Answer & Publish'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Visibility Controls */}
              {expandedQuestion.answer_text && (
                <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-6">
                  <h3 className="text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-4">Visibility</h3>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[#D4C5A9] font-serif text-sm">
                        {expandedQuestion.is_published ? 'This Q&A is visible on the product page' : 'This Q&A is hidden from the product page'}
                      </p>
                      <p className="text-[#5A4A3A] font-serif text-xs mt-1">
                        {expandedQuestion.is_published
                          ? 'Customers can see this question and your answer.'
                          : 'Only you can see this. Toggle to make it public.'}
                      </p>
                    </div>
                    <button
                      onClick={() => handleTogglePublish(expandedQuestion.id, expandedQuestion.is_published)}
                      disabled={actionLoading === expandedQuestion.id}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-serif text-xs transition-all disabled:opacity-50 ${
                        expandedQuestion.is_published
                          ? 'bg-green-900/20 border border-green-500/30 text-green-400 hover:bg-green-900/40'
                          : 'bg-[#0D0D0D] border border-[#3E2723] text-[#8B7355] hover:border-[#C9A961]/30 hover:text-[#C9A961]'
                      }`}
                    >
                      {expandedQuestion.is_published ? (
                        <><Globe size={14} /> Published</>
                      ) : (
                        <><EyeOff size={14} /> Hidden</>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Danger Zone */}
              <div className="bg-red-900/10 border border-red-500/20 rounded-lg p-6">
                <h3 className="text-red-400 font-serif text-xs tracking-[0.3em] uppercase mb-3">Danger Zone</h3>
                <p className="text-[#5A4A3A] font-serif text-xs mb-4">
                  Permanently delete this question and its answer. This action cannot be undone.
                </p>
                <button
                  onClick={() => handleDelete(expandedQuestion.id)}
                  disabled={actionLoading === expandedQuestion.id}
                  className="flex items-center gap-2 px-4 py-2 bg-red-900/20 border border-red-500/30 text-red-400 rounded font-serif text-xs hover:bg-red-900/40 transition-all disabled:opacity-50"
                >
                  <Trash2 size={13} /> Delete Question Permanently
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
              <BarChart3 size={18} className="text-[#C9A961]" />
            </div>
          </div>
          <p className="text-white font-serif text-2xl">{stats.total}</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">Total Questions</p>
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
            <div className="w-10 h-10 rounded-lg bg-blue-900/20 flex items-center justify-center">
              <MessageCircle size={18} className="text-blue-400" />
            </div>
          </div>
          <p className="text-white font-serif text-2xl">{stats.answered}</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">Answered</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-green-900/20 flex items-center justify-center">
              <Globe size={18} className="text-green-500" />
            </div>
          </div>
          <p className="text-white font-serif text-2xl">{stats.published}</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">Published</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-orange-900/20 flex items-center justify-center">
              <EyeOff size={18} className="text-orange-400" />
            </div>
          </div>
          <p className="text-white font-serif text-2xl">{stats.unpublished}</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">Hidden</p>
        </div>
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-purple-900/20 flex items-center justify-center">
              <HelpCircle size={18} className="text-purple-400" />
            </div>
          </div>
          <p className="text-white font-serif text-2xl">{stats.uniqueProducts}</p>
          <p className="text-[#5A4A3A] font-serif text-xs mt-1">Products</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
          <input
            type="text"
            placeholder="Search by customer, product, or question text..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961]"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Filter size={14} className="text-[#5A4A3A]" />
          {(['all', 'pending', 'answered', 'published'] as FilterStatus[]).map((status) => {
            const counts: Record<FilterStatus, number> = {
              all: stats.total,
              pending: stats.pending,
              answered: stats.answered,
              published: stats.published,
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

      {/* Questions Table */}
      {loading ? (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-12 text-center">
          <div className="animate-spin w-8 h-8 border-2 border-[#C9A961] border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-[#8B7355] font-serif">Loading questions...</p>
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-12 text-center">
          <HelpCircle size={32} className="text-[#3E2723] mx-auto mb-4" />
          <p className="text-[#8B7355] font-serif">
            {questions.length === 0
              ? 'No questions have been submitted yet.'
              : 'No questions match your filters.'}
          </p>
        </div>
      ) : (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#3E2723]/50">
                  <th className="text-left p-4">
                    <button
                      onClick={() => handleSort('is_published')}
                      className="flex items-center gap-1 text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase hover:text-[#D4B872]"
                    >
                      Status <SortIcon field="is_published" />
                    </button>
                  </th>
                  <th className="text-left p-4">
                    <button
                      onClick={() => handleSort('customer_name')}
                      className="flex items-center gap-1 text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase hover:text-[#D4B872]"
                    >
                      Customer <SortIcon field="customer_name" />
                    </button>
                  </th>
                  <th className="text-left p-4">
                    <span className="text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase">Product</span>
                  </th>
                  <th className="text-left p-4">
                    <span className="text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase">Question</span>
                  </th>
                  <th className="text-left p-4">
                    <span className="text-[#C9A961] font-serif text-xs tracking-[0.15em] uppercase">Answer</span>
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
                {filteredQuestions.map((question) => {
                  const product = products[question.product_id];
                  const isPending = !question.answer_text;
                  return (
                    <tr
                      key={question.id}
                      className={`border-b border-[#3E2723]/30 hover:bg-[#0D0D0D]/50 transition-colors cursor-pointer ${
                        isPending ? 'bg-yellow-900/5' : ''
                      }`}
                      onClick={() => openQuestion(question)}
                    >
                      <td className="p-4">
                        <StatusBadge question={question} />
                      </td>
                      <td className="p-4">
                        <p className="text-[#D4C5A9] font-serif text-sm">{question.customer_name}</p>
                        {question.customer_email && (
                          <p className="text-[#5A4A3A] font-serif text-[10px] mt-0.5 truncate max-w-[140px]">
                            {question.customer_email}
                          </p>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          {product?.images?.[0] && (
                            <img
                              src={product.images[0]}
                              alt=""
                              className="w-8 h-8 rounded object-cover border border-[#3E2723] flex-shrink-0"
                            />
                          )}
                          <p className="text-[#8B7355] font-serif text-sm truncate max-w-[150px]">
                            {product?.name || 'Unknown'}
                          </p>
                        </div>
                      </td>
                      <td className="p-4 max-w-xs">
                        <p className="text-[#D4C5A9] font-serif text-sm line-clamp-2 leading-relaxed">
                          {question.question_text}
                        </p>
                      </td>
                      <td className="p-4 max-w-[200px]">
                        {question.answer_text ? (
                          <p className="text-[#8B7355] font-serif text-sm line-clamp-2 leading-relaxed">
                            {question.answer_text}
                          </p>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-yellow-900/20 border border-yellow-500/20">
                            <AlertCircle size={10} className="text-yellow-400" />
                            <span className="text-yellow-400 text-[10px] font-serif">Needs Answer</span>
                          </span>
                        )}
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <p className="text-[#5A4A3A] font-serif text-xs">
                          {new Date(question.created_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </p>
                      </td>
                      <td className="p-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          {actionLoading === question.id ? (
                            <div className="animate-spin w-5 h-5 border-2 border-[#C9A961] border-t-transparent rounded-full" />
                          ) : (
                            <>
                              {question.answer_text && (
                                <button
                                  onClick={() => handleTogglePublish(question.id, question.is_published)}
                                  className={`flex items-center gap-1 px-3 py-1.5 rounded text-xs font-serif transition-all ${
                                    question.is_published
                                      ? 'bg-green-900/20 border border-green-500/30 text-green-400 hover:bg-green-900/40'
                                      : 'bg-[#0D0D0D] border border-[#3E2723] text-[#8B7355] hover:border-[#C9A961]/30'
                                  }`}
                                  title={question.is_published ? 'Unpublish' : 'Publish'}
                                >
                                  {question.is_published ? <Globe size={13} /> : <EyeOff size={13} />}
                                </button>
                              )}
                              <button
                                onClick={() => openQuestion(question)}
                                className="flex items-center gap-1 px-3 py-1.5 bg-[#0D0D0D] border border-[#3E2723] text-[#8B7355] rounded text-xs font-serif hover:border-[#C9A961]/30 hover:text-[#C9A961] transition-all"
                                title={isPending ? 'Answer question' : 'View & edit'}
                              >
                                {isPending ? <Send size={13} /> : <Eye size={13} />}
                              </button>
                              <button
                                onClick={() => handleDelete(question.id)}
                                className="flex items-center gap-1 px-3 py-1.5 bg-red-900/10 border border-red-500/20 text-red-400 rounded text-xs font-serif hover:bg-red-900/30 transition-all"
                                title="Delete question"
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
          <div className="px-4 py-3 border-t border-[#3E2723]/30 flex items-center justify-between">
            <p className="text-[#5A4A3A] font-serif text-xs">
              Showing {filteredQuestions.length} of {questions.length} questions
            </p>
            <p className="text-[#5A4A3A] font-serif text-xs">Click a row to view details & answer</p>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
