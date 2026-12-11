import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { formatUserErrorMessage } from '../utils/errorHandler';
import VeraParticleEngine from '../components/intro/VeraParticleEngine';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setSession } = useAuth();

  const email = searchParams.get('email') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!email) {
      setError('Missing email parameter. Please restart password recovery.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);
    try {
      const result = await authService.updatePassword(email, password);
      setSuccess(true);
      if (result.token && result.user) {
        setSession(result.token, result.user, true);
      }
      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1500);
    } catch (err) {
      setError(formatUserErrorMessage(err, 'Failed to update password. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0E0B20] text-white flex items-center justify-center p-4 sm:p-6 relative overflow-x-hidden">
      {/* Background Particles Engine */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <VeraParticleEngine scrollProgress={0} />
      </div>

      <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-[#7B61FF]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/3 w-96 h-96 bg-[#FFD166]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-[420px] my-auto" style={{ maxWidth: '420px' }}>
        <div className="rounded-3xl p-7 sm:p-8 backdrop-blur-2xl bg-[#130E2E]/95 border border-[#9B6DFF]/30 shadow-[0_20px_50px_rgba(0,0,0,0.7)] text-white relative overflow-hidden">
          <div className="absolute top-0 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-transparent via-[#FFD166] to-transparent opacity-80" />

          <div className="text-center space-y-2 mb-6">
            <div className="inline-flex items-center justify-center gap-2.5 mb-1">
              <div className="w-10 h-10 rounded-2xl bg-white/10 border border-[#9B6DFF]/40 p-1 flex items-center justify-center shadow-[0_0_20px_rgba(155,109,255,0.4)]">
                <img src="/vera-logo-icon.png" alt="VERA" className="w-8 h-8 object-contain" />
              </div>
              <span className="text-2xl font-black tracking-wider bg-gradient-to-r from-white via-[#DEB0C8] to-[#FFD166] bg-clip-text text-transparent">
                VERA
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Set New Password</h1>
            <p className="text-xs text-gray-300">Choose a secure password for {email}</p>
          </div>

          {success && (
            <div className="p-3 mb-4 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Password updated successfully! Redirecting to dashboard...</span>
            </div>
          )}

          {error && (
            <div className="p-3 mb-4 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">
                New password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-[#9B6DFF] focus:bg-white/10 text-xs text-white placeholder-gray-500 focus:outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">
                Confirm new password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-[#9B6DFF] focus:bg-white/10 text-xs text-white placeholder-gray-500 focus:outline-none transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || success}
              className="w-full mt-2 py-3 rounded-xl bg-gradient-to-r from-[#7B61FF] via-[#9B6DFF] to-[#6366F1] hover:brightness-110 active:scale-[0.99] text-white font-semibold text-xs shadow-[0_0_20px_rgba(155,109,255,0.4)] transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              style={{ minHeight: '44px' }}
            >
              {loading ? 'Saving...' : 'Update Password & Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="text-center pt-3 text-xs text-gray-400 border-t border-white/10 mt-4">
            <Link to="/login" className="text-[#DEB0C8] hover:text-[#FFD166] transition-colors">
              Return to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
