import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useWholesaleAuth } from '@/contexts/WholesaleAuthContext';
import { Building2, Lock, Mail, ArrowRight, Eye, EyeOff, Handshake } from 'lucide-react';

export default function WholesaleLoginPage() {
  const { login, isAuthenticated, loading } = useWholesaleAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate('/wholesale/portal');
    }
  }, [loading, isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setSubmitting(true);
    const result = await login(email.trim(), password);
    if (!result.success) {
      setError(result.error || 'Login failed.');
    } else {
      navigate('/wholesale/portal');
    }
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-[#C9A961] border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0D0D0D] flex flex-col">
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-0 right-0 h-[600px] opacity-[0.02]"
          style={{ backgroundImage: 'repeating-linear-gradient(45deg, #C9A961 0, #C9A961 1px, transparent 0, transparent 50%)', backgroundSize: '40px 40px' }} />
      </div>

      {/* Header */}
      <div className="relative z-10 p-6">
        <Link to="/" className="inline-flex items-center gap-2 text-[#8B7355] hover:text-[#C9A961] font-serif text-sm transition-colors">
          <ArrowRight size={14} className="rotate-180" /> Back to Store
        </Link>
      </div>

      {/* Login Form */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-4 pb-20">
        <div className="w-full max-w-md">
          {/* Logo / Brand */}
          <div className="text-center mb-10">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#C9A961]/20 to-[#C9A961]/5 border border-[#C9A961]/30 flex items-center justify-center mx-auto mb-6">
              <Building2 className="text-[#C9A961]" size={28} />
            </div>
            <Link to="/">
              <img
                src="https://d64gsuwffb70l.cloudfront.net/68805874dfbe753c68dde7b4_1773114209637_f612f17e.png"
                alt="Webb's Cigars"
                className="h-14 w-auto mx-auto mb-4"
              />
            </Link>
            <h1 className="font-serif text-2xl text-white tracking-wide mb-2">Wholesale Portal</h1>
            <p className="font-serif text-sm text-[#8B7355]">
              Sign in to access your B2B account, place orders, and manage your partnership.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-2xl p-8">
            <div className="space-y-5">
              {/* Email */}
              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">
                  Business Email
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
                  <input
                    type="email"
                    value={email}
                    onChange={e => { setEmail(e.target.value); setError(''); }}
                    placeholder="you@business.com"
                    className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm pl-11 pr-4 py-3.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 focus:ring-1 focus:ring-[#C9A961]/20 transition-all"
                    autoComplete="email"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-[#8B7355] font-serif text-xs tracking-[0.15em] uppercase mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => { setPassword(e.target.value); setError(''); }}
                    placeholder="Enter your password"
                    className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] font-serif text-sm pl-11 pr-12 py-3.5 rounded-lg focus:outline-none focus:border-[#C9A961]/60 focus:ring-1 focus:ring-[#C9A961]/20 transition-all"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5A4A3A] hover:text-[#8B7355] transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                  <p className="text-red-400 font-serif text-sm">{error}</p>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.3em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Signing In...
                  </>
                ) : (
                  <>Sign In to Portal</>
                )}
              </button>
            </div>
          </form>

          {/* Help links */}
          <div className="mt-6 text-center space-y-3">
            <p className="text-[#5A4A3A] font-serif text-xs">
              Forgot your password? Contact{' '}
              <a href="mailto:wholesale@webbscigars.com" className="text-[#C9A961] hover:text-[#D4B872] transition-colors">
                wholesale@webbscigars.com
              </a>
            </p>
            <div className="border-t border-[#3E2723]/30 pt-4">
              <p className="text-[#8B7355] font-serif text-xs mb-2">Don't have a wholesale account?</p>
              <Link
                to="/wholesale"
                className="inline-flex items-center gap-2 text-[#C9A961] hover:text-[#D4B872] font-serif text-sm tracking-[0.1em] transition-colors group"
              >
                <Handshake size={16} />
                Apply for Partnership
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>

          {/* Tier info */}
          <div className="mt-8 bg-[#1A1A1A]/50 border border-[#3E2723]/30 rounded-xl p-5">
            <p className="text-[#C9A961] font-serif text-[10px] tracking-[0.3em] uppercase mb-3 text-center">WHOLESALE PRICING TIERS</p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { tier: 'Standard', discount: '30% off', min: '50+ units' },
                { tier: 'Premium', discount: '40% off', min: '200+ units' },
                { tier: 'Elite', discount: '50% off', min: '500+ units' },
              ].map(t => (
                <div key={t.tier} className="text-center">
                  <p className="text-[#D4C5A9] font-serif text-xs font-semibold">{t.tier}</p>
                  <p className="text-[#C9A961] font-serif text-sm font-bold">{t.discount}</p>
                  <p className="text-[#5A4A3A] font-serif text-[10px]">{t.min}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
