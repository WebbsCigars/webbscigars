import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import { Mail, Lock, User, Eye, EyeOff, ArrowRight, Loader2, Shield, ChevronLeft } from 'lucide-react';

export default function LoginPage() {
  const { login, register, isAuthenticated, customer } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/account';
  const initialTab = searchParams.get('tab');

  const [mode, setMode] = useState<'login' | 'register'>(initialTab === 'register' ? 'register' : 'login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { setError('Please fill in all fields.'); return; }
    setLoading(true);
    setError('');

    const result = await login(email, password);
    if (!result.success) {
      setError(result.error || 'Login failed.');
    }
    setLoading(false);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !name) { setError('Please fill in all fields.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setLoading(true);
    setError('');

    const result = await register(email, password, name);
    if (!result.success) {
      setError(result.error || 'Registration failed.');
      setLoading(false);
    }
    // On success, AuthContext will set customer and redirect will happen via useEffect
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <Header />
      <CartDrawer />

      <div className="pt-28 lg:pt-36 pb-20">
        <div className="max-w-md mx-auto px-6">
          <Link to="/" className="inline-flex items-center gap-2 text-[#8B7355] font-serif text-sm hover:text-[#C9A961] transition-colors mb-8">
            <ChevronLeft size={16} /> Back to Store
          </Link>

          <div className="bg-[#1A1A1A] border border-[#3E2723]/50 rounded-xl overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-br from-[#1A1A1A] to-[#0D0D0D] p-8 text-center border-b border-[#3E2723]/50">
              <div className="w-16 h-16 rounded-full bg-[#C9A961]/10 border border-[#C9A961]/20 flex items-center justify-center mx-auto mb-4">
                <Shield size={28} className="text-[#C9A961]" />
              </div>
              <h1 className="font-serif text-2xl text-white tracking-wide">
                {mode === 'login' ? 'Welcome Back' : 'Create Account'}
              </h1>
              <p className="text-[#8B7355] font-serif text-sm mt-2">
                {mode === 'login'
                  ? 'Sign in to your Webb\'s Cigars account'
                  : 'Join the Webb\'s Cigars community'}
              </p>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-[#3E2723]/50">
              <button
                onClick={() => { setMode('login'); setError(''); setSuccess(''); }}
                className={`flex-1 py-3 font-serif text-xs tracking-[0.2em] uppercase transition-all ${
                  mode === 'login'
                    ? 'text-[#C9A961] border-b-2 border-[#C9A961] bg-[#C9A961]/5'
                    : 'text-[#5A4A3A] hover:text-[#8B7355]'
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => { setMode('register'); setError(''); setSuccess(''); }}
                className={`flex-1 py-3 font-serif text-xs tracking-[0.2em] uppercase transition-all ${
                  mode === 'register'
                    ? 'text-[#C9A961] border-b-2 border-[#C9A961] bg-[#C9A961]/5'
                    : 'text-[#5A4A3A] hover:text-[#8B7355]'
                }`}
              >
                Register
              </button>
            </div>

            {/* Form */}
            <form onSubmit={mode === 'login' ? handleLogin : handleRegister} className="p-6 space-y-4">
              {mode === 'register' && (
                <div className="relative">
                  <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
                  <input
                    type="text"
                    value={name}
                    onChange={e => { setName(e.target.value); setError(''); }}
                    placeholder="Full Name"
                    className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] pl-11 pr-4 py-3.5 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60 transition-all"
                  />
                </div>
              )}

              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
                <input
                  type="email"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setError(''); }}
                  placeholder="Email Address"
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] pl-11 pr-4 py-3.5 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60 transition-all"
                />
              </div>

              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A4A3A]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError(''); }}
                  placeholder="Password"
                  className="w-full bg-[#0D0D0D] border border-[#3E2723] text-[#D4C5A9] placeholder-[#5A4A3A] pl-11 pr-12 py-3.5 rounded-lg font-serif text-sm focus:outline-none focus:border-[#C9A961]/60 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5A4A3A] hover:text-[#8B7355] transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {mode === 'register' && (
                <p className="text-[#5A4A3A] font-serif text-xs">
                  Password must be at least 6 characters.
                </p>
              )}

              {error && (
                <div className="bg-red-900/20 border border-red-400/20 rounded-lg p-3">
                  <p className="text-red-400 font-serif text-sm">{error}</p>
                </div>
              )}

              {success && (
                <div className="bg-emerald-900/20 border border-emerald-400/20 rounded-lg p-3">
                  <p className="text-emerald-400 font-serif text-sm">{success}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-gradient-to-r from-[#C9A961] to-[#A8893D] text-[#1A1A1A] font-serif font-bold text-xs tracking-[0.2em] uppercase rounded-lg hover:from-[#D4B872] hover:to-[#B8994D] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <><Loader2 size={16} className="animate-spin" /> {mode === 'login' ? 'Signing In...' : 'Creating Account...'}</>
                ) : (
                  <>{mode === 'login' ? 'Sign In' : 'Create Account'} <ArrowRight size={16} /></>
                )}
              </button>
            </form>

            {/* Benefits for register */}
            {mode === 'register' && (
              <div className="px-6 pb-6">
                <div className="bg-[#0D0D0D] border border-[#3E2723]/30 rounded-lg p-4">
                  <p className="text-[#8B7355] font-serif text-xs tracking-wider uppercase mb-3">Account Benefits</p>
                  <ul className="space-y-2">
                    {[
                      'Track orders & shipments',
                      'Earn & redeem loyalty points',
                      'Save shipping addresses',
                      'Manage gift card balances',
                      'Exclusive member offers',
                    ].map((benefit, i) => (
                      <li key={i} className="flex items-center gap-2 text-[#D4C5A9] font-serif text-xs">
                        <div className="w-1 h-1 rounded-full bg-[#C9A961]" />
                        {benefit}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
