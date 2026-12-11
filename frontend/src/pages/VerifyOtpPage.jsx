import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Loader2,
  Mail
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { formatUserErrorMessage } from '../utils/errorHandler';
import VeraParticleEngine from '../components/intro/VeraParticleEngine';

export default function VerifyOtpPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setSession, isAuthenticated } = useAuth();

  const emailParam = searchParams.get('email') || '';
  const mode = searchParams.get('mode') || 'login'; // 'login' | 'recovery'

  const [email] = useState(emailParam);
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [cooldown, setCooldown] = useState(60);
  const [isResending, setIsResending] = useState(false);

  const inputRefs = useRef([]);

  // Redirect if already authenticated and not in recovery mode
  useEffect(() => {
    if (isAuthenticated && mode !== 'recovery') {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, mode, navigate]);

  // If no email was provided, redirect back to login
  useEffect(() => {
    if (!emailParam) {
      navigate('/login', { replace: true });
    }
  }, [emailParam, navigate]);

  // Focus the first input on mount
  useEffect(() => {
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  // Cooldown countdown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  // Mask email address: j***e@example.com
  const maskEmail = (raw) => {
    if (!raw || !raw.includes('@')) return raw || 'your email';
    const [user, domain] = raw.split('@');
    if (user.length <= 2) {
      return `${user[0]}***@${domain}`;
    }
    return `${user[0]}***${user[user.length - 1]}@${domain}`;
  };

  // Handle single digit input
  const handleDigitChange = (index, value) => {
    setError(null);
    const cleaned = value.replace(/[^0-9]/g, '');

    // Single digit input
    const newDigits = [...otpDigits];
    newDigits[index] = cleaned ? cleaned[cleaned.length - 1] : '';
    setOtpDigits(newDigits);

    // Auto advance to next box
    if (cleaned && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto submit if all 6 digits are filled
    const fullCode = newDigits.join('');
    if (fullCode.length === 6 && cleaned) {
      handleVerify(fullCode);
    }
  };

  // Handle backspace key
  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // Handle paste full code
  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
    if (!pasted) return;

    const newDigits = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      newDigits[i] = pasted[i];
    }
    setOtpDigits(newDigits);

    // Focus appropriate box
    const nextIdx = Math.min(pasted.length, 5);
    inputRefs.current[nextIdx]?.focus();

    if (pasted.length === 6) {
      handleVerify(pasted);
    }
  };

  // Submit verification code
  const handleVerify = async (codeToVerify) => {
    const code = codeToVerify || otpDigits.join('');
    if (code.length !== 6) {
      setError('Please enter all 6 digits of your verification code.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const result = await authService.verifyOtp(email, code);

      if (mode === 'recovery') {
        // Navigate to password reset page with token
        navigate(`/reset-password?email=${encodeURIComponent(email)}&token=${encodeURIComponent(result.token || code)}`, { replace: true });
      } else {
        // Successful login: establish authenticated session
        if (result.token && result.user) {
          setSession(result.token, result.user, true);
        }
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(formatUserErrorMessage(err, 'Invalid or expired verification code. Please check and try again.'));
      setOtpDigits(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  // Resend verification code
  const handleResend = async () => {
    if (cooldown > 0 || isResending) return;

    setError(null);
    setResendSuccess(false);
    setIsResending(true);

    try {
      await authService.sendOtp(email);
      setResendSuccess(true);
      setCooldown(60);
      setOtpDigits(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
      setTimeout(() => setResendSuccess(false), 5000);
    } catch (err) {
      setError(formatUserErrorMessage(err, 'Failed to resend verification code. Please try again later.'));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0E0B20] text-white flex items-center justify-center p-4 sm:p-6 relative overflow-x-hidden">
      {/* Background Particles Engine */}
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
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center justify-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#9B6DFF]" />
              Enter verification code
            </h1>
            <p className="text-xs text-gray-300">
              We sent a 6-digit code to{' '}
              <span className="font-semibold text-white">{maskEmail(email)}</span>
            </p>
          </div>

          {/* Status / Resend Notice */}
          {resendSuccess && (
            <div className="p-3 mb-4 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>A new verification code has been sent to your email.</span>
            </div>
          )}

          {/* Error Notice */}
          {error && (
            <div className="p-3 mb-4 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-start gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          {/* 6-Digit Code Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleVerify();
            }}
            className="space-y-5"
          >
            {/* Six Individual Digit Boxes */}
            <div className="flex justify-between items-center gap-2" onPaste={handlePaste}>
              {otpDigits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => (inputRefs.current[index] = el)}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  disabled={loading}
                  className={`w-11 h-13 sm:w-12 sm:h-14 rounded-xl text-center text-xl sm:text-2xl font-mono font-bold transition-all focus:outline-none ${
                    digit
                      ? 'bg-white/15 border-2 border-[#9B6DFF] text-white shadow-[0_0_15px_rgba(155,109,255,0.35)]'
                      : 'bg-white/5 border border-white/20 text-white focus:border-[#9B6DFF] focus:bg-white/10'
                  }`}
                />
              ))}
            </div>

            {/* Verify Button */}
            <button
              type="submit"
              disabled={loading || otpDigits.join('').length !== 6}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#7B61FF] via-[#9B6DFF] to-[#6366F1] hover:brightness-110 active:scale-[0.99] text-white font-semibold text-xs shadow-[0_0_20px_rgba(155,109,255,0.4)] transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              style={{ minHeight: '44px' }}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Code...</span>
                </>
              ) : (
                <>
                  <span>Verify & Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Resend Code & Cooldown */}
          <div className="text-center pt-4 text-xs text-gray-400 space-y-2">
            <div className="flex items-center justify-center gap-1.5">
              <span>Didn&apos;t receive the code?</span>
              {cooldown > 0 ? (
                <span className="text-[#FFD166] font-medium">
                  Resend in {cooldown}s
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={isResending}
                  className="text-[#FFD166] hover:text-white font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  {isResending ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-3 h-3" />
                      <span>Resend code</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Change Email Action */}
            <div className="pt-2 border-t border-white/10 mt-3 flex items-center justify-center">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="text-xs text-[#DEB0C8] hover:text-[#FFD166] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Change email address</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
