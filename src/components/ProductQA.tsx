import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import {
  HelpCircle, MessageCircle, Send, ChevronDown, ChevronUp,
  User, Loader2, CheckCircle, AlertCircle, Search, Store
} from 'lucide-react';

interface ProductQAProps {
  productId: string;
  productName: string;
}

export default function ProductQA({ productId, productName }: ProductQAProps) {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [showAskForm, setShowAskForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Form state
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formQuestion, setFormQuestion] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Fetch published Q&A
  useEffect(() => {
    const fetchQuestions = async () => {
      setLoading(true);
      const { data } = await supabase
        .from('ecom_product_questions')
        .select('*')
        .eq('product_id', productId)
        .eq('is_published', true)
        .not('answer_text', 'is', null)
        .order('created_at', { ascending: false });
      setQuestions(data || []);
      setLoading(false);
    };
    fetchQuestions();
  }, [productId]);

  // Filter questions by search
  const filteredQuestions = useMemo(() => {
    if (!searchQuery.trim()) return questions;
    const q = searchQuery.toLowerCase();
    return questions.filter(
      (qa) =>
        qa.question_text?.toLowerCase().includes(q) ||
        qa.answer_text?.toLowerCase().includes(q) ||
        qa.customer_name?.toLowerCase().includes(q)
    );
  }, [questions, searchQuery]);

  const visibleQuestions = showAll ? filteredQuestions : filteredQuestions.slice(0, 5);

  // Submit question
  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formQuestion.trim()) return;
    setSubmitting(true);
    setSubmitError('');

    const { error } = await supabase.from('ecom_product_questions').insert({
      product_id: productId,
      customer_name: formName.trim(),
      customer_email: formEmail.trim() || null,
      question_text: formQuestion.trim(),
      is_published: false,
    });

    if (error) {
      setSubmitError('Failed to submit your question. Please try again.');
      setSubmitting(false);
      return;
    }

    setSubmitSuccess(true);
    setSubmitting(false);
    setFormName('');
    setFormEmail('');
    setFormQuestion('');
  };

  const resetForm = () => {
    setShowAskForm(false);
    setSubmitSuccess(false);
    setSubmitError('');
    setFormName('');
    setFormEmail('');
    setFormQuestion('');
  };

  if (loading) {
    return (
      <div className="mt-16 pt-16 border-t border-[#3E2723]/50">
        <div className="flex items-center justify-center py-12">
          <Loader2 size={24} className="text-[#C9A961] animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="mt-16 pt-16 border-t border-[#3E2723]/50" id="questions">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-10">
        <div>
          <h2 className="font-serif text-2xl lg:text-3xl text-white">
            Questions <span className="text-[#C9A961]">& Answers</span>
          </h2>
          <p className="text-[#5A4A3A] font-serif text-sm mt-1">
            {questions.length} answered {questions.length === 1 ? 'question' : 'questions'} about {productName}
          </p>
        </div>
        {!showAskForm && (
          <button
            onClick={() => { setShowAskForm(true); setSubmitSuccess(false); }}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all"
          >
            <HelpCircle size={14} /> Ask a Question
          </button>
        )}
      </div>

      {/* Ask a Question Form */}
      {showAskForm && (
        <div className="bg-[#1A1A1A] border border-[#C9A961]/30 rounded-lg p-8 mb-10">
          {submitSuccess ? (
            <div className="text-center py-6">
              <CheckCircle size={48} className="text-green-500 mx-auto mb-4" />
              <h3 className="text-white font-serif text-xl mb-2">Question Submitted!</h3>
              <p className="text-[#8B7355] font-serif text-sm mb-6">
                Thank you for your question. Our team will review and answer it shortly. Once answered, it will appear on this page.
              </p>
              <button
                onClick={resetForm}
                className="px-6 py-2.5 border border-[#3E2723] text-[#C9A961] font-serif text-xs tracking-[0.2em] uppercase rounded hover:border-[#C9A961]/50 transition-all"
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitQuestion}>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-white font-serif text-lg flex items-center gap-2">
                  <HelpCircle size={20} className="text-[#C9A961]" />
                  Ask About This Product
                </h3>
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-[#5A4A3A] hover:text-[#8B7355] font-serif text-sm"
                >
                  Cancel
                </button>
              </div>

              <p className="text-[#5A4A3A] font-serif text-sm mb-6">
                Have a question about {productName}? Ask us anything — no purchase required.
              </p>

              <div className="grid sm:grid-cols-2 gap-4 mb-6">
                {/* Name */}
                <div>
                  <label className="block text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-2">
                    Your Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="John D."
                    required
                    maxLength={100}
                    className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder-[#3E2723]"
                  />
                </div>

                {/* Email (optional) */}
                <div>
                  <label className="block text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-2">
                    Email <span className="text-[#5A4A3A] text-[10px] normal-case tracking-normal">(optional — for notification)</span>
                  </label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="john@example.com"
                    maxLength={200}
                    className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder-[#3E2723]"
                  />
                </div>
              </div>

              {/* Question */}
              <div className="mb-6">
                <label className="block text-[#C9A961] font-serif text-xs tracking-[0.3em] uppercase mb-2">
                  Your Question <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={formQuestion}
                  onChange={(e) => setFormQuestion(e.target.value)}
                  placeholder="What would you like to know about this product? Ask about flavor profiles, pairings, storage, or anything else..."
                  rows={4}
                  required
                  maxLength={1000}
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm px-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder-[#3E2723] resize-none"
                />
                <p className="text-[#3E2723] font-serif text-xs mt-1 text-right">
                  {formQuestion.length}/1000
                </p>
              </div>

              {submitError && (
                <div className="flex items-center gap-2 bg-red-900/15 border border-red-500/20 rounded-lg px-4 py-2.5 mb-4">
                  <AlertCircle size={16} className="text-red-400" />
                  <span className="text-red-400 font-serif text-sm">{submitError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !formName.trim() || !formQuestion.trim()}
                className="px-8 py-3 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {submitting ? (
                  <><Loader2 size={14} className="animate-spin" /> Submitting...</>
                ) : (
                  <><Send size={14} /> Submit Question</>
                )}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Search Q&A */}
      {questions.length > 3 && (
        <div className="relative mb-8">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
          <input
            type="text"
            placeholder="Search questions & answers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#1A1A1A] border border-[#3E2723] text-[#D4C5A9] font-serif text-sm pl-11 pr-4 py-3 rounded-lg focus:outline-none focus:border-[#C9A961] placeholder-[#5A4A3A]"
          />
        </div>
      )}

      {/* Q&A List */}
      {questions.length === 0 ? (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-12 text-center">
          <HelpCircle size={40} className="text-[#3E2723] mx-auto mb-4" />
          <h3 className="text-white font-serif text-lg mb-2">No Questions Yet</h3>
          <p className="text-[#5A4A3A] font-serif text-sm mb-4">
            Be the first to ask a question about this product.
          </p>
          {!showAskForm && (
            <button
              onClick={() => setShowAskForm(true)}
              className="px-6 py-2.5 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded hover:from-[#D4B872] hover:to-[#B8994D] transition-all"
            >
              Ask the First Question
            </button>
          )}
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg p-8 text-center">
          <p className="text-[#5A4A3A] font-serif text-sm">
            No questions match "{searchQuery}"
          </p>
          <button
            onClick={() => setSearchQuery('')}
            className="mt-3 text-[#C9A961] font-serif text-xs hover:underline underline-offset-4"
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleQuestions.map((qa) => (
            <div
              key={qa.id}
              className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-lg overflow-hidden hover:border-[#3E2723] transition-colors"
            >
              {/* Question */}
              <div className="p-6">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center mt-0.5">
                    <span className="text-[#C9A961] font-serif font-bold text-sm">Q</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[#D4C5A9] font-serif text-sm leading-relaxed">
                      {qa.question_text}
                    </p>
                    <div className="flex items-center gap-3 mt-3">
                      <div className="flex items-center gap-1.5">
                        <User size={12} className="text-[#5A4A3A]" />
                        <span className="text-[#5A4A3A] font-serif text-xs">{qa.customer_name}</span>
                      </div>
                      <span className="text-[#3E2723]">·</span>
                      <span className="text-[#5A4A3A] font-serif text-xs">
                        {new Date(qa.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Answer */}
              {qa.answer_text && (
                <div className="px-6 pb-6">
                  <div className="flex items-start gap-4 ml-0 pl-0 pt-4 border-t border-[#3E2723]/30">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-[#C9A961] to-[#A8893D] flex items-center justify-center mt-0.5">
                      <span className="text-[#1A1A1A] font-serif font-bold text-sm">A</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[#8B7355] font-serif text-sm leading-relaxed">
                        {qa.answer_text}
                      </p>
                      <div className="flex items-center gap-3 mt-3">
                        <div className="flex items-center gap-1.5">
                          <Store size={12} className="text-[#C9A961]" />
                          <span className="text-[#C9A961] font-serif text-xs font-medium">Webb's Cigars</span>
                        </div>
                        {qa.answered_at && (
                          <>
                            <span className="text-[#3E2723]">·</span>
                            <span className="text-[#5A4A3A] font-serif text-xs">
                              {new Date(qa.answered_at).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Show More / Less */}
      {filteredQuestions.length > 5 && (
        <div className="text-center mt-8">
          <button
            onClick={() => setShowAll(!showAll)}
            className="inline-flex items-center gap-2 px-6 py-3 border border-[#3E2723] text-[#C9A961] font-serif text-sm rounded-lg hover:border-[#C9A961]/50 transition-all"
          >
            {showAll ? (
              <><ChevronUp size={16} /> Show Less</>
            ) : (
              <><ChevronDown size={16} /> View All {filteredQuestions.length} Questions</>
            )}
          </button>
        </div>
      )}

      {/* Prompt to ask */}
      {questions.length > 0 && !showAskForm && (
        <div className="mt-8 text-center">
          <p className="text-[#5A4A3A] font-serif text-sm">
            Don't see your question?{' '}
            <button
              onClick={() => { setShowAskForm(true); setSubmitSuccess(false); }}
              className="text-[#C9A961] hover:underline underline-offset-4 font-medium"
            >
              Ask us anything
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
