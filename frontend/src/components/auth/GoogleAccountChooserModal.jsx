import React, { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';

/**
 * Authentic Real-World Google Accounts matching user's exact uploaded screenshot:
 * 1. GUDEPU PRANATHI . (2025eb01960@online.bits-pilani.ac.in)
 * 2. bitspilani-offline (bitspilanioffline@gmail.com)
 */
export const DEFAULT_GOOGLE_ACCOUNTS = [
  {
    name: 'GUDEPU PRANATHI .',
    email: '2025eb01960@online.bits-pilani.ac.in',
    avatarLetter: 'G',
    color: '#7B1FA2',
    status: 'Signed out'
  },
  {
    name: 'bitspilani-offline',
    email: 'bitspilanioffline@gmail.com',
    avatarLetter: 'b',
    color: '#A0410D',
    status: 'Signed out'
  }
];

export default function GoogleAccountChooserModal({
  isOpen,
  onClose,
  onSelectAccount,
  loading = false
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [addError, setAddError] = useState('');

  // Initialize saved Google accounts, ensuring the 2 screenshot accounts are always primary
  const [accounts, setAccounts] = useState(() => {
    try {
      const stored = localStorage.getItem('vera_saved_google_accounts');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const map = new Map();
          DEFAULT_GOOGLE_ACCOUNTS.forEach((a) => map.set(a.email.toLowerCase(), a));
          parsed.forEach((a) => {
            if (!map.has(a.email.toLowerCase())) {
              map.set(a.email.toLowerCase(), a);
            }
          });
          return Array.from(map.values());
        }
      }
    } catch {
      // Fallback to default presets
    }
    return DEFAULT_GOOGLE_ACCOUNTS;
  });

  // Handle ESC key to close modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !loading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const handleAccountClick = (acc) => {
    setSelectedEmail(acc.email);
    onSelectAccount(acc);
  };

  const handleAddNewAccount = (e) => {
    e.preventDefault();
    setAddError('');

    const email = newEmail.trim().toLowerCase();
    if (!email || !email.includes('@') || !email.includes('.')) {
      setAddError('Enter a valid Google email address.');
      return;
    }

    const defaultName = newName.trim() || email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
    const colors = ['#4285F4', '#34A853', '#FBBC05', '#EA4335', '#7B61FF', '#9B6DFF', '#7B1FA2'];
    const assignedColor = colors[Math.abs(email.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)) % colors.length];

    const newAcc = {
      email,
      name: defaultName,
      avatarLetter: defaultName[0].toUpperCase(),
      color: assignedColor,
      status: 'Signed out'
    };

    const updated = [...accounts.filter((a) => a.email.toLowerCase() !== email), newAcc];
    setAccounts(updated);
    try {
      localStorage.setItem('vera_saved_google_accounts', JSON.stringify(updated));
    } catch (err) {
      console.warn('Storage failed:', err);
    }

    setNewEmail('');
    setNewName('');
    setShowAddForm(false);
    handleAccountClick(newAcc);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-4 sm:p-6 bg-[#F0F4F9] overflow-y-auto animate-in fade-in duration-200 select-none font-sans"
      onClick={onClose}
    >
      {/* Outer Card Container matching real Google Sign-In */}
      <div
        className="w-full max-w-[760px] bg-white rounded-[28px] border border-[#E0E2EC] shadow-[0_4px_24px_rgba(60,64,67,0.08)] overflow-hidden transition-all my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Bar: Google "G" icon + "Sign in with Google" */}
        <div className="flex items-center justify-between px-8 sm:px-10 py-4 border-b border-[#E0E2EC]">
          <div className="flex items-center gap-3">
            {/* Authentic 4-color Google G icon */}
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.67v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.16z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span className="text-sm font-medium text-[#1F1F1F]">
              Sign in with Google
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="w-8 h-8 rounded-full hover:bg-[#F2F2F2] flex items-center justify-center text-[#5F6368] hover:text-[#1F1F1F] transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Indeterminate loading bar if authenticating */}
        {loading && (
          <div className="h-[3px] w-full bg-[#E0E2EC] overflow-hidden">
            <div className="h-full bg-[#0B57D0] animate-pulse w-full transition-all" />
          </div>
        )}

        {/* Card Main Body */}
        <div className="p-8 sm:p-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-start">
            {/* Left Column: App Branding and "Choose an account" heading */}
            <div className="flex flex-col items-start pr-0 md:pr-4">
              {/* VERA Brand App Icon */}
              <div className="w-11 h-11 rounded-2xl bg-[#0E0B20] border border-[#E0E2EC] p-1.5 flex items-center justify-center shadow-xs overflow-hidden">
                <img
                  src="/vera-logo-icon.png"
                  alt="VERA"
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>

              <h1 className="text-3xl sm:text-[34px] font-normal text-[#1F1F1F] tracking-tight mt-6 leading-tight">
                Choose an account
              </h1>

              <p className="text-sm text-[#1F1F1F] mt-2 font-normal">
                to continue to{' '}
                <span className="text-[#0B57D0] font-medium cursor-pointer hover:underline">
                  VERA
                </span>
              </p>
            </div>

            {/* Right Column: Google Accounts List or 'Use another account' input */}
            <div>
              {!showAddForm ? (
                <div className="flex flex-col">
                  {/* Accounts List */}
                  <div className="space-y-1">
                    {accounts.map((acc) => {
                      const isCurrentLoading = loading && selectedEmail === acc.email;

                      return (
                        <button
                          key={acc.email}
                          type="button"
                          onClick={() => !loading && handleAccountClick(acc)}
                          disabled={loading}
                          className={`w-full text-left py-2.5 px-3 rounded-lg hover:bg-[#F2F2F2] active:bg-[#E8EAED] transition-colors flex items-center justify-between group cursor-pointer disabled:opacity-60 ${
                            isCurrentLoading ? 'bg-[#E8F0FE]' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            {/* Colorful Circle Avatar */}
                            <div
                              className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium text-white shrink-0 shadow-xs"
                              style={{ backgroundColor: acc.color || '#7B1FA2' }}
                            >
                              {acc.avatarLetter || acc.name?.[0]?.toUpperCase() || acc.email[0].toUpperCase()}
                            </div>

                            {/* Name and Google Email */}
                            <div className="min-w-0 truncate">
                              <div className="text-sm font-medium text-[#1F1F1F] truncate leading-tight">
                                {acc.name || acc.email.split('@')[0]}
                              </div>
                              <div className="text-xs text-[#5F6368] truncate leading-tight mt-0.5">
                                {acc.email}
                              </div>
                            </div>
                          </div>

                          {/* "Signed out" status indicator */}
                          <div className="text-xs text-[#5F6368] font-normal shrink-0 ml-3">
                            {isCurrentLoading ? (
                              <Loader2 className="w-4 h-4 text-[#0B57D0] animate-spin" />
                            ) : (
                              acc.status || 'Signed out'
                            )}
                          </div>
                        </button>
                      );
                    })}

                    {/* Option 3: Use another account */}
                    <button
                      type="button"
                      onClick={() => setShowAddForm(true)}
                      disabled={loading}
                      className="w-full text-left py-2.5 px-3 rounded-lg hover:bg-[#F2F2F2] active:bg-[#E8EAED] transition-colors flex items-center gap-3.5 cursor-pointer disabled:opacity-60 mt-1"
                    >
                      <div className="w-8 h-8 rounded-full border border-[#747775]/50 flex items-center justify-center text-[#444746] shrink-0">
                        <svg
                          className="w-4 h-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                        >
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                      </div>
                      <div className="text-sm font-medium text-[#1F1F1F]">
                        Use another account
                      </div>
                    </button>
                  </div>

                  {/* Horizontal Divider Line */}
                  <div className="border-b border-[#E0E2EC] my-4" />

                  {/* Privacy Policy & Terms of Service Disclaimer */}
                  <p className="text-xs text-[#5F6368] leading-relaxed">
                    Before using this app, you can review VERA&apos;s{' '}
                    <span className="text-[#0B57D0] hover:underline cursor-pointer">
                      Privacy Policy
                    </span>{' '}
                    and{' '}
                    <span className="text-[#0B57D0] hover:underline cursor-pointer">
                      Terms of Service
                    </span>
                    .
                  </p>
                </div>
              ) : (
                /* Use Another Account Screen */
                <form onSubmit={handleAddNewAccount} className="space-y-4">
                  <div className="space-y-1">
                    <h3 className="text-lg font-normal text-[#1F1F1F]">Sign in</h3>
                    <p className="text-xs text-[#5F6368]">to continue to VERA</p>
                  </div>

                  {addError && (
                    <div className="text-xs text-[#B3261E] bg-[#F9DEDC]/60 border border-[#F2B8B5] p-2.5 rounded-lg">
                      {addError}
                    </div>
                  )}

                  <div className="space-y-3 pt-1">
                    <div>
                      <label className="block text-xs font-medium text-[#444746] mb-1">
                        Email or phone
                      </label>
                      <input
                        type="email"
                        required
                        autoFocus
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        placeholder="yourname@gmail.com"
                        className="w-full px-3.5 py-2.5 rounded-md border border-[#747775] text-sm text-[#1F1F1F] placeholder-gray-400 focus:outline-none focus:border-[#0B57D0] focus:ring-1 focus:ring-[#0B57D0] transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#444746] mb-1">
                        Display name <span className="text-gray-400">(optional)</span>
                      </label>
                      <input
                        type="text"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="e.g. Your Name"
                        className="w-full px-3.5 py-2.5 rounded-md border border-[#747775] text-sm text-[#1F1F1F] placeholder-gray-400 focus:outline-none focus:border-[#0B57D0] focus:ring-1 focus:ring-[#0B57D0] transition-all"
                      />
                    </div>

                    <div className="text-xs text-[#0B57D0] font-medium hover:underline cursor-pointer pt-0.5">
                      Forgot email?
                    </div>

                    <p className="text-xs text-[#5F6368] leading-relaxed pt-1">
                      Not your computer? Use Guest mode to sign in privately.{' '}
                      <span className="text-[#0B57D0] hover:underline cursor-pointer">
                        Learn more
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="text-[#0B57D0] hover:bg-[#E8F0FE] px-4 py-2 rounded-full font-medium text-xs sm:text-sm transition-colors cursor-pointer"
                    >
                      Back
                    </button>

                    <button
                      type="submit"
                      disabled={loading}
                      className="bg-[#0B57D0] hover:bg-[#0842A0] active:bg-[#063380] text-white font-medium text-xs sm:text-sm px-6 py-2.5 rounded-full shadow-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Signing in...</span>
                        </>
                      ) : (
                        'Next'
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Page Footer outside the card matching Google OAuth layout */}
      <div className="max-w-[760px] w-full mt-4 px-2 sm:px-4 flex items-center justify-between text-xs text-[#5F6368]">
        {/* Language selector dropdown */}
        <div className="flex items-center gap-1.5 cursor-pointer hover:bg-black/5 px-2 py-1 rounded transition-colors">
          <span>English (United States)</span>
          <svg className="w-3 h-3 text-[#5F6368]" viewBox="0 0 24 24" fill="currentColor">
            <path d="M7 10l5 5 5-5z" />
          </svg>
        </div>

        {/* Auxiliary Links */}
        <div className="flex items-center gap-6">
          <span className="hover:text-[#1F1F1F] cursor-pointer">Help</span>
          <span className="hover:text-[#1F1F1F] cursor-pointer">Privacy</span>
          <span className="hover:text-[#1F1F1F] cursor-pointer">Terms</span>
        </div>
      </div>
    </div>
  );
}
