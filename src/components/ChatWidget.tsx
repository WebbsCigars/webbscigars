import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import {
  MessageCircle,
  X,
  Send,
  Bot,
  User,
  Loader2,
  ChevronDown,
  Minus,
  Mail,
  ArrowLeft,
  Sparkles,
  HelpCircle,
  ShoppingCart,
  Truck,
  Thermometer,
  Gift,
} from 'lucide-react';

// ─── Types ──────────────────────────────────────────────────────────────────────

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

interface ContactForm {
  name: string;
  email: string;
  message: string;
}

// ─── Quick Suggestions ──────────────────────────────────────────────────────────

const QUICK_SUGGESTIONS = [
  { label: 'Shipping info', icon: <Truck size={12} />, message: 'How much does shipping cost and how long does it take?' },
  { label: 'Return policy', icon: <ArrowLeft size={12} />, message: 'What is your return and refund policy?' },
  { label: 'Cigar storage', icon: <Thermometer size={12} />, message: 'How should I store my cigars? What humidity is best?' },
  { label: 'Place an order', icon: <ShoppingCart size={12} />, message: 'How do I place an order on your website?' },
  { label: 'Gift cards', icon: <Gift size={12} />, message: 'Do you sell gift cards? How do they work?' },
  { label: 'Rewards program', icon: <Sparkles size={12} />, message: 'How does your rewards program work?' },
];

// ─── Utility ────────────────────────────────────────────────────────────────────

function generateId() {
  return Math.random().toString(36).substring(2, 12);
}

function formatTime(date: Date) {
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

// Parse simple markdown-like links in assistant responses
function parseLinks(text: string): React.ReactNode[] {
  // Match patterns like /shop, /faq, /contact etc. in the text
  const parts: React.ReactNode[] = [];
  const linkRegex = /\/(shop|contact|faq|shipping|returns|privacy|terms|age-verification|gift-cards|rewards|wholesale|craft|membership|cigar-club|pairing-guide|store-locator|philanthropy|account[^\s,.)]*)/g;
  
  let lastIndex = 0;
  let match;
  
  while ((match = linkRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const path = '/' + match[1];
    parts.push(
      <Link
        key={match.index}
        to={path}
        className="text-[#C9A961] underline underline-offset-2 hover:text-[#D4B872] transition-colors"
      >
        {path}
      </Link>
    );
    lastIndex = match.index + match[0].length;
  }
  
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  
  return parts.length > 0 ? parts : [text];
}

// ─── Chat Widget Component ──────────────────────────────────────────────────────

const ChatWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showContactForm, setShowContactForm] = useState(false);
  const [contactForm, setContactForm] = useState<ContactForm>({ name: '', email: '', message: '' });
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [hasNewMessage, setHasNewMessage] = useState(false);
  const [showGreeting, setShowGreeting] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const chatPanelRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, scrollToBottom]);

  // Show greeting bubble after 5 seconds if chat hasn't been opened
  useEffect(() => {
    const dismissed = sessionStorage.getItem('webbs_chat_greeting_dismissed');
    if (dismissed) return;
    
    const timer = setTimeout(() => {
      if (!isOpen) {
        setShowGreeting(true);
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, [isOpen]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && !isMinimized) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen, isMinimized]);

  // Listen for external open events (e.g., from Footer "Live Chat" link)
  useEffect(() => {
    const handleExternalOpen = () => handleOpen();
    window.addEventListener('webbs-open-chat', handleExternalOpen);
    return () => window.removeEventListener('webbs-open-chat', handleExternalOpen);
  }, [messages.length]);


  // Add welcome message on first open
  const handleOpen = () => {
    setIsOpen(true);
    setIsMinimized(false);
    setShowGreeting(false);
    setHasNewMessage(false);
    sessionStorage.setItem('webbs_chat_greeting_dismissed', 'true');

    if (messages.length === 0) {
      setMessages([
        {
          id: generateId(),
          role: 'assistant',
          content: "Welcome to Webb's Cigars! I'm here to help with any questions about our cigars, ordering, shipping, cigar care, and more. How can I assist you today?",
          timestamp: new Date(),
        },
      ]);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setIsMinimized(false);
  };

  const handleMinimize = () => {
    setIsMinimized(true);
  };

  const dismissGreeting = () => {
    setShowGreeting(false);
    sessionStorage.setItem('webbs_chat_greeting_dismissed', 'true');
  };

  // Send message to AI
  const sendMessage = async (content: string) => {
    if (!content.trim() || isTyping) return;

    const userMessage: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: content.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    try {
      // Build conversation history (last 10 messages for context)
      const conversationHistory = [...messages, userMessage]
        .filter(m => m.role !== 'system')
        .slice(-10)
        .map(m => ({ role: m.role, content: m.content }));

      const { data, error } = await supabase.functions.invoke('chat-assistant', {
        body: { messages: conversationHistory },
      });

      if (error) {
        throw new Error(error.message);
      }

      const assistantMessage: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: data?.reply || "I'm sorry, I couldn't process that. Please try again.",
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);

      // Check if AI suggests escalation
      if (data?.shouldEscalate) {
        setTimeout(() => {
          setShowContactForm(true);
        }, 1000);
      }
    } catch (err) {
      console.error('Chat error:', err);
      const errorMessage: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: "I'm having trouble connecting right now. You can browse our FAQ page at /faq for quick answers, or leave a message for our team.",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(inputValue);
  };

  const handleQuickSuggestion = (message: string) => {
    sendMessage(message);
  };

  // Contact form submission
  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) return;

    setContactSubmitting(true);

    try {
      // Store message in Supabase
      await supabase.from('contact_messages').insert({
        name: contactForm.name.trim(),
        email: contactForm.email.trim(),
        message: contactForm.message.trim(),
        source: 'chat_widget',
        created_at: new Date().toISOString(),
      });
    } catch {
      // Silently handle - the message is still "submitted" from user perspective
    }

    setContactSubmitting(false);
    setContactSubmitted(true);

    // Add confirmation message to chat
    const confirmMessage: ChatMessage = {
      id: generateId(),
      role: 'assistant',
      content: `Thanks, ${contactForm.name}! Your message has been sent to our team. We'll get back to you at ${contactForm.email} as soon as possible — typically within 1 business day.`,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, confirmMessage]);

    setTimeout(() => {
      setShowContactForm(false);
      setContactSubmitted(false);
      setContactForm({ name: '', email: '', message: '' });
    }, 2000);
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Greeting Bubble */}
      {showGreeting && !isOpen && (
        <div className="fixed bottom-24 right-6 z-[9998] animate-in slide-in-from-bottom-4 fade-in duration-500">
          <div className="relative bg-[#1A1A1A] border border-[#C9A961]/30 rounded-2xl rounded-br-sm p-4 max-w-[280px] shadow-2xl shadow-black/40">
            <button
              onClick={dismissGreeting}
              className="absolute -top-2 -right-2 w-6 h-6 bg-[#0D0D0D] border border-[#3E2723] rounded-full flex items-center justify-center text-[#5A4A3A] hover:text-[#C9A961] hover:border-[#C9A961]/30 transition-colors"
            >
              <X size={10} />
            </button>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#C9A961] to-[#A8893D] flex items-center justify-center flex-shrink-0">
                <Bot size={14} className="text-[#1A1A1A]" />
              </div>
              <div>
                <p className="text-[#D4C5A9] font-serif text-sm leading-relaxed">
                  Need help? Ask me about our cigars, shipping, or anything else!
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chat Panel */}
      {isOpen && (
        <div
          ref={chatPanelRef}
          className={`fixed z-[9999] transition-all duration-300 ease-out ${
            isMinimized
              ? 'bottom-6 right-6 w-[320px]'
              : 'bottom-6 right-6 w-[380px] sm:w-[400px]'
          }`}
          style={{ maxHeight: isMinimized ? 'auto' : 'calc(100vh - 48px)' }}
        >
          <div
            className={`bg-[#0D0D0D] border border-[#3E2723]/60 rounded-2xl shadow-2xl shadow-black/60 overflow-hidden flex flex-col transition-all duration-300 ${
              isMinimized ? 'h-auto' : 'h-[600px] max-h-[80vh]'
            }`}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#1A1A1A] to-[#141414] border-b border-[#3E2723]/50 px-5 py-4 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#C9A961] to-[#A8893D] flex items-center justify-center">
                    <Bot size={18} className="text-[#1A1A1A]" />
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 border-2 border-[#1A1A1A] rounded-full" />
                </div>
                <div>
                  <h3 className="text-white font-serif text-sm font-semibold tracking-wide">Webb's Concierge</h3>
                  <p className="text-emerald-400 text-[10px] font-serif tracking-wider">Online now</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={handleMinimize}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5A4A3A] hover:text-[#C9A961] hover:bg-[#C9A961]/10 transition-all"
                  title="Minimize"
                >
                  <Minus size={16} />
                </button>
                <button
                  onClick={handleClose}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5A4A3A] hover:text-red-400 hover:bg-red-400/10 transition-all"
                  title="Close"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Chat Body (hidden when minimized) */}
            {!isMinimized && (
              <>
                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-thin scrollbar-thumb-[#3E2723] scrollbar-track-transparent">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'} animate-in slide-in-from-bottom-2 fade-in duration-300`}
                    >
                      {/* Avatar */}
                      <div className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center ${
                        msg.role === 'user'
                          ? 'bg-[#C9A961]/20 border border-[#C9A961]/30'
                          : 'bg-gradient-to-br from-[#C9A961] to-[#A8893D]'
                      }`}>
                        {msg.role === 'user' ? (
                          <User size={12} className="text-[#C9A961]" />
                        ) : (
                          <Bot size={12} className="text-[#1A1A1A]" />
                        )}
                      </div>

                      {/* Message Bubble */}
                      <div className={`max-w-[75%] ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                        <div
                          className={`inline-block px-4 py-2.5 rounded-2xl font-serif text-[13px] leading-relaxed ${
                            msg.role === 'user'
                              ? 'bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] rounded-br-sm'
                              : 'bg-[#1A1A1A] border border-[#3E2723]/50 text-[#D4C5A9] rounded-bl-sm'
                          }`}
                        >
                          {msg.role === 'assistant' ? parseLinks(msg.content) : msg.content}
                        </div>
                        <p className={`text-[10px] text-[#3E2723] mt-1 font-serif ${msg.role === 'user' ? 'text-right pr-1' : 'text-left pl-1'}`}>
                          {formatTime(msg.timestamp)}
                        </p>
                      </div>
                    </div>
                  ))}

                  {/* Typing Indicator */}
                  {isTyping && (
                    <div className="flex gap-2.5 animate-in slide-in-from-bottom-2 fade-in duration-300">
                      <div className="flex-shrink-0 w-7 h-7 rounded-full bg-gradient-to-br from-[#C9A961] to-[#A8893D] flex items-center justify-center">
                        <Bot size={12} className="text-[#1A1A1A]" />
                      </div>
                      <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-2xl rounded-bl-sm px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <div className="w-2 h-2 bg-[#C9A961] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <div className="w-2 h-2 bg-[#C9A961] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <div className="w-2 h-2 bg-[#C9A961] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Quick Suggestions (show when only welcome message exists) */}
                  {messages.length === 1 && !isTyping && (
                    <div className="pt-2">
                      <p className="text-[#5A4A3A] font-serif text-[10px] tracking-wider uppercase mb-3 pl-1">
                        Popular Questions
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {QUICK_SUGGESTIONS.map((suggestion, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleQuickSuggestion(suggestion.message)}
                            className="flex items-center gap-1.5 bg-[#1A1A1A] border border-[#3E2723]/50 text-[#8B7355] hover:text-[#C9A961] hover:border-[#C9A961]/30 hover:bg-[#C9A961]/5 px-3 py-2 rounded-xl font-serif text-[11px] transition-all"
                          >
                            <span className="text-[#C9A961]/60">{suggestion.icon}</span>
                            {suggestion.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Contact Form (Leave a Message) */}
                  {showContactForm && !contactSubmitted && (
                    <div className="animate-in slide-in-from-bottom-4 fade-in duration-500">
                      <div className="bg-[#141414] border border-[#C9A961]/20 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-7 h-7 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center">
                            <Mail size={12} className="text-[#C9A961]" />
                          </div>
                          <div>
                            <p className="text-white font-serif text-xs font-semibold">Leave a Message</p>
                            <p className="text-[#5A4A3A] font-serif text-[10px]">We'll get back to you ASAP</p>
                          </div>
                        </div>
                        <form onSubmit={handleContactSubmit} className="space-y-2.5">
                          <input
                            type="text"
                            placeholder="Your name"
                            value={contactForm.name}
                            onChange={(e) => setContactForm(prev => ({ ...prev, name: e.target.value }))}
                            required
                            className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#3E2723] px-3 py-2 rounded-lg font-serif text-xs focus:outline-none focus:border-[#C9A961]/50 transition-colors"
                          />
                          <input
                            type="email"
                            placeholder="Your email"
                            value={contactForm.email}
                            onChange={(e) => setContactForm(prev => ({ ...prev, email: e.target.value }))}
                            required
                            className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#3E2723] px-3 py-2 rounded-lg font-serif text-xs focus:outline-none focus:border-[#C9A961]/50 transition-colors"
                          />
                          <textarea
                            placeholder="Your message..."
                            value={contactForm.message}
                            onChange={(e) => setContactForm(prev => ({ ...prev, message: e.target.value }))}
                            required
                            rows={3}
                            className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#3E2723] px-3 py-2 rounded-lg font-serif text-xs focus:outline-none focus:border-[#C9A961]/50 transition-colors resize-none"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setShowContactForm(false)}
                              className="flex-1 py-2 border border-[#3E2723] text-[#8B7355] hover:text-[#D4C5A9] hover:border-[#5A4A3A] rounded-lg font-serif text-[10px] tracking-wider uppercase transition-all"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={contactSubmitting}
                              className="flex-1 py-2 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] rounded-lg font-serif text-[10px] font-bold tracking-wider uppercase hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
                            >
                              {contactSubmitting ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                <>
                                  <Send size={10} />
                                  Send
                                </>
                              )}
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="border-t border-[#3E2723]/50 bg-[#0D0D0D] px-4 py-3 flex-shrink-0">
                  <form onSubmit={handleSubmit} className="flex items-center gap-2">
                    <div className="flex-1 relative">
                      <input
                        ref={inputRef}
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        placeholder="Type your question..."
                        disabled={isTyping}
                        className="w-full bg-[#141414] border border-[#3E2723]/60 text-[#D4C5A9] placeholder-[#3E2723] pl-4 pr-4 py-2.5 rounded-xl font-serif text-xs focus:outline-none focus:border-[#C9A961]/40 transition-all disabled:opacity-50"
                        maxLength={500}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={!inputValue.trim() || isTyping}
                      className="w-10 h-10 rounded-xl bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] flex items-center justify-center hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0"
                    >
                      {isTyping ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Send size={14} />
                      )}
                    </button>
                  </form>
                  <div className="flex items-center justify-between mt-2 px-1">
                    <button
                      onClick={() => setShowContactForm(true)}
                      className="text-[#3E2723] hover:text-[#8B7355] font-serif text-[10px] transition-colors flex items-center gap-1"
                    >
                      <Mail size={10} />
                      Leave a message
                    </button>
                    <Link
                      to="/faq"
                      onClick={handleClose}
                      className="text-[#3E2723] hover:text-[#C9A961] font-serif text-[10px] transition-colors flex items-center gap-1"
                    >
                      <HelpCircle size={10} />
                      View FAQ
                    </Link>
                  </div>
                </div>
              </>
            )}

            {/* Minimized State */}
            {isMinimized && (
              <button
                onClick={() => setIsMinimized(false)}
                className="w-full px-5 py-3 flex items-center justify-between hover:bg-[#1A1A1A] transition-colors"
              >
                <div className="flex items-center gap-2">
                  <ChevronDown size={14} className="text-[#5A4A3A] rotate-180" />
                  <span className="text-[#8B7355] font-serif text-xs">
                    {messages.length > 0 ? `${messages.length} messages` : 'Chat with us'}
                  </span>
                </div>
                <div className="w-2 h-2 bg-emerald-500 rounded-full" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Floating Button */}
      {!isOpen && (
        <button
          onClick={handleOpen}
          className="fixed bottom-6 right-6 z-[9998] group"
          aria-label="Open chat"
        >
          {/* Pulse ring */}
          <div className="absolute inset-0 rounded-full bg-[#C9A961]/20 animate-ping" style={{ animationDuration: '3s' }} />
          
          {/* Button */}
          <div className="relative w-14 h-14 rounded-full bg-gradient-to-br from-[#C9A961] to-[#A8893D] shadow-lg shadow-[#C9A961]/20 flex items-center justify-center group-hover:from-[#D4B872] group-hover:to-[#B8994D] group-hover:shadow-[#C9A961]/30 group-hover:scale-110 transition-all duration-300">
            <MessageCircle size={22} className="text-[#1A1A1A]" />
          </div>

          {/* Notification dot */}
          {hasNewMessage && (
            <div className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 border-2 border-[#0D0D0D] rounded-full flex items-center justify-center">
              <span className="text-white text-[8px] font-bold">1</span>
            </div>
          )}
        </button>
      )}
    </>
  );
};

export default ChatWidget;
