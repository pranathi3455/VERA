import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import VeraParticleEngine from '../components/intro/VeraParticleEngine';

export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const processCallback = async () => {
      try {
        // 1. Check for errors in query params
        const searchParams = new URLSearchParams(window.location.search);
        const errorDesc = searchParams.get('error_description') || searchParams.get('error');

        // 2. Parse hash fragment: #access_token=...&refresh_token=...
        const hash = window.location.hash.substring(1);
        const hashParams = new URLSearchParams(hash);
        const hashError = hashParams.get('error_description') || hashParams.get('error');

        if (errorDesc || hashError) {
          throw new Error(errorDesc || hashError || 'Google authentication was cancelled or failed.');
        }

        const accessToken = hashParams.get('access_token') || searchParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token') || searchParams.get('refresh_token');
        const code = searchParams.get('code');

        if (accessToken) {
          // Token flow: Exchange with VERA backend for session synchronization
          const result = await authService.handleOAuthCallback({
            access_token: accessToken,
            refresh_token: refreshToken
          });

          if (isMounted) {
            setSession(result.token, result.user, true);
            navigate('/dashboard', { replace: true });
          }
          return;
        }

        if (code) {
          // PKCE code flow
          const result = await authService.handleOAuthCallback({
            code
          });

          if (isMounted) {
            setSession(result.token, result.user, true);
            navigate('/dashboard', { replace: true });
          }
          return;
        }

        // If neither was present in URL, redirect back to login
        setTimeout(() => {
          if (isMounted) {
            navigate('/login', { replace: true });
          }
        }, 1500);
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Google authentication failed.');
          setTimeout(() => {
            navigate(`/login?error=${encodeURIComponent(err.message || 'Authentication failed')}`, { replace: true });
          }, 2500);
        }
      }
    };

    processCallback();

    return () => {
      isMounted = false;
    };
  }, [navigate, setSession]);

  return (
    <div className="min-h-screen w-full bg-[#0E0B20] text-white flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Particles */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <VeraParticleEngine scrollProgress={0} />
      </div>

      <div className="relative z-10 w-full max-w-[420px] text-center">
        <div className="rounded-3xl p-8 backdrop-blur-2xl bg-[#130E2E]/95 border border-[#9B6DFF]/30 shadow-[0_20px_50px_rgba(0,0,0,0.7)] text-white space-y-4">
          <div className="inline-flex items-center justify-center gap-2 mb-2">
            <div className="w-10 h-10 rounded-2xl bg-white/10 border border-[#9B6DFF]/40 p-1 flex items-center justify-center shadow-[0_0_20px_rgba(155,109,255,0.4)]">
              <img src="/vera-logo-icon.png" alt="VERA" className="w-8 h-8 object-contain" />
            </div>
            <span className="text-2xl font-black tracking-wider bg-gradient-to-r from-white via-[#DEB0C8] to-[#FFD166] bg-clip-text text-transparent">
              VERA
            </span>
          </div>

          {error ? (
            <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          ) : (
            <div className="space-y-3 py-4">
              <Loader2 className="w-8 h-8 text-[#9B6DFF] animate-spin mx-auto" />
              <h2 className="text-lg font-bold text-white">Completing Google Sign In...</h2>
              <p className="text-xs text-gray-400">Authenticating your VERA session securely</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
