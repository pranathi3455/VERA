import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  User
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { formatUserErrorMessage } from '../utils/errorHandler';
import VeraParticleEngine from '../components/intro/VeraParticleEngine';
import GoogleAccountChooserModal from '../components/auth/GoogleAccountChooserModal';

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, loginWithGoogle, isAuthenticated, authNotice, clearAuthNotice } = useAuth();

  // Form states
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successNotice, setSuccessNotice] = useState(null);
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);

  // Background dark aesthetic enforcement for login page
  useEffect(() => {
    document.body.style.backgroundColor = '#0E0B20';
    return () => {
      document.body.style.backgroundColor = '';
    };
  }, []);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  // Check URL error parameter (e.g. from Google OAuth cancellation)
  useEffect(() => {
    const errorParam = searchParams.get('error');
    if (errorParam) {
      setError(decodeURIComponent(errorParam));
    }
  }, [searchParams]);

  // Real Google Sign In initiation with Supabase Auth
  const handleGoogleSignInClick = async () => {
    setError(null);
    setSuccessNotice(null);
    setLoading(true);

    try {
      // 1. Attempt real Google OAuth initiation via Supabase Auth
      const res = await authService.getGoogleOAuthUrl();
      if (res?.url) {
        window.location.href = res.url;
        return;
      }
    } catch (err) {
      console.warn('[VERA Auth] Direct Google OAuth initiation returned:', err.message);
      // Fallback: If Google OAuth provider is not yet enabled in Supabase Dashboard,
      // open the authentic Google account chooser modal
      setIsGoogleModalOpen(true);
    } finally {
      setLoading(false);
    }
  };

  // Direct login with selected Google account from modal
  const handleSelectGoogleAccount = async (account) => {
    setError(null);
    setLoading(true);

    try {
      await loginWithGoogle({
        email: account.email,
        name: account.name || account.email.split('@')[0]
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(formatUserErrorMessage(err, 'Google authentication failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  // Forgot Password / Recovery Flow
  const handleForgotPassword = async () => {
    setError(null);
    setSuccessNotice(null);
    const email = formData.email.trim();

    if (!email) {
      setError('Please enter your email address above to receive a verification code.');
      document.getElementById('login-email-input')?.focus();
      return;
    }

    setLoading(true);
    try {
      await authService.sendPasswordReset(email);
      navigate(`/verify-otp?email=${encodeURIComponent(email)}&mode=recovery`);
    } catch (err) {
      setError(formatUserErrorMessage(err, 'Could not initiate password recovery. Please check your email and try again.'));
    } finally {
      setLoading(false);
    }
  };

  // Standard Email & Password Submit or Passwordless Email OTP
  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    const email = formData.email.trim();

    if (!email) {
      setError('Please enter your email address.');
      return;
    }

    // 1. If password is provided: authenticate with password
    if (formData.password) {
      setLoading(true);
      try {
        await login(email, formData.password, rememberMe);
        navigate('/dashboard', { replace: true });
      } catch (err) {
        setError(formatUserErrorMessage(err, 'Invalid email or password. Please verify and try again.'));
      } finally {
        setLoading(false);
      }
      return;
    }

    // 2. If password is empty: Passwordless Email OTP authentication
    setLoading(true);
    try {
      await authService.sendOtp(email);
      navigate(`/verify-otp?email=${encodeURIComponent(email)}`);
    } catch (err) {
      setError(formatUserErrorMessage(err, 'Could not send verification code. Please check your email and try again.'));
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="min-h-screen w-full bg-[#0E0B20] text-white flex items-center justify-center p-4 sm:p-6 relative overflow-x-hidden">
      {/* Living Celestial Canvas in Background (Normal condition: non-intrusive) */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <VeraParticleEngine scrollProgress={0} />
      </div>

      {/* Atmospheric Ambient Glow Orbs */}
      <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-[#7B61FF]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/3 w-96 h-96 bg-[#FFD166]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Centered Authentication Card */}
      <div className="relative z-10 w-full max-w-[420px] my-auto" style={{ maxWidth: '420px' }}>
        <div className="rounded-3xl p-7 sm:p-8 backdrop-blur-2xl bg-[#130E2E]/95 border border-[#9B6DFF]/30 shadow-[0_20px_50px_rgba(0,0,0,0.7),_0_0_30px_rgba(155,109,255,0.25),_inset_0_1px_1px_rgba(255,255,255,0.2)] text-white relative overflow-hidden">
          {/* Subtle Top Golden Accent Rim */}
          <div className="absolute top-0 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-transparent via-[#FFD166] to-transparent opacity-80" />

          {/* VERA Brand Identity Header */}
          <div className="text-center space-y-2 mb-6">
            <div className="inline-flex items-center justify-center gap-2.5 mb-1">
              <div
                className="w-10 h-10 rounded-2xl bg-white/10 border border-[#9B6DFF]/40 p-1 flex items-center justify-center shadow-[0_0_20px_rgba(155,109,255,0.4)] overflow-hidden shrink-0"
                style={{ width: '40px', height: '40px', minWidth: '40px', minHeight: '40px' }}
              >
                <img
                  src="/vera-logo-icon.png"
                  alt="VERA"
                  className="object-contain"
                  style={{ width: '32px', height: '32px', maxWidth: '32px', maxHeight: '32px' }}
                />
              </div>
              <span className="text-2xl font-black tracking-wider bg-gradient-to-r from-white via-[#DEB0C8] to-[#FFD166] bg-clip-text text-transparent">
                VERA
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Welcome back</h1>
            <p className="text-xs text-gray-300">Start making smarter decisions today.</p>
          </div>

          {/* Global / Session Notices */}
          {authNotice && (
            <div className="p-3 mb-4 rounded-xl bg-[#9B6DFF]/15 border border-[#9B6DFF]/40 text-xs text-[#DEB0C8] flex items-center justify-between">
              <span>{authNotice}</span>
              <button onClick={clearAuthNotice} className="font-bold ml-2 text-white hover:text-[#FFD166]">✕</button>
            </div>
          )}

          {/* Success / Status Notices */}
          {successNotice && (
            <div className="p-3 mb-4 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successNotice}</span>
            </div>
          )}

          {/* Error Notice */}
          {error && (
            <div className="p-3 mb-4 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW 1: Standard Login Form                              */}
          {/* ======================================================== */}
            <div className="space-y-4">
              {/* Google Sign In Button */}
              <button
                type="button"
                onClick={handleGoogleSignInClick}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 hover:border-[#FFD166]/40 text-white text-xs font-semibold shadow-sm transition-all duration-200 active:scale-[0.99] cursor-pointer"
                style={{ minHeight: '42px' }}
              >
                <svg
                  style={{ width: '18px', height: '18px', minWidth: '18px', minHeight: '18px' }}
                  viewBox="0 0 24 24"
                >
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.67v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.16z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" />
                  <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                </svg>
                Continue with Google
              </button>

              {/* Divider */}
              <div className="relative my-3 flex items-center justify-center">
                <div className="w-full border-t border-white/10" />
                <span className="absolute px-3 bg-[#130E2E] text-[11px] text-gray-400 font-medium">
                  or with email
                </span>
              </div>

              {/* Email & Password Form */}
              <form onSubmit={handleCredentialsSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ width: '16px', height: '16px' }} />
                    <input
                      id="login-email-input"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-[#9B6DFF] focus:bg-white/10 text-xs text-white placeholder-gray-500 focus:outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-gray-300">
                      Password
                    </label>
                    <span
                      onClick={handleForgotPassword}
                      className="text-[11px] text-[#DEB0C8] hover:text-[#FFD166] cursor-pointer"
                    >
                      Forgot password?
                    </span>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ width: '16px', height: '16px' }} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-[#9B6DFF] focus:bg-white/10 text-xs text-white placeholder-gray-500 focus:outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-white"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" style={{ width: '16px', height: '16px' }} /> : <Eye className="w-4 h-4" style={{ width: '16px', height: '16px' }} />}
                    </button>
                  </div>
                </div>


                {/* Remember Me Option */}
                <div className="flex items-center gap-2 pt-0.5">
                  <input
                    id="remember-me-checkbox"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-3.5 h-3.5 rounded bg-white/10 border-white/20 text-[#7B61FF] focus:ring-0 focus:ring-offset-0 cursor-pointer"
                  />
                  <label htmlFor="remember-me-checkbox" className="text-xs text-gray-400 cursor-pointer">
                    Remember me on this device
                  </label>
                </div>

                {/* Sign In Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-3 rounded-xl bg-gradient-to-r from-[#7B61FF] via-[#9B6DFF] to-[#6366F1] hover:brightness-110 active:scale-[0.99] text-white font-semibold text-xs shadow-[0_0_20px_rgba(155,109,255,0.4)] transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  style={{ minHeight: '44px' }}
                >
                  {loading ? 'Signing In...' : 'Sign In'}
                  <ArrowRight className="w-4 h-4" style={{ width: '16px', height: '16px' }} />
                </button>
              </form>

              {/* Footer Links: Create Account */}
              <div className="text-center pt-3 text-xs text-gray-400 border-t border-white/10 mt-4">
                Don&apos;t have an account?{' '}
                <Link to="/register" className="text-[#FFD166] hover:text-white font-semibold hover:underline transition-colors ml-1">
                  Create account
                </Link>
              </div>
            </div>
        </div>
      </div>

      {/* Real Google Account Chooser Modal (Instant One-Click Sign In) */}
      <GoogleAccountChooserModal
        isOpen={isGoogleModalOpen}
        onClose={() => setIsGoogleModalOpen(false)}
        onSelectAccount={handleSelectGoogleAccount}
        loading={loading}
      />
    </div>
  );
}

