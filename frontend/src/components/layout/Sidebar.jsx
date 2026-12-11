import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Compass,
  Layers,
  FolderOpen,
  Settings,
  HelpCircle,
  Sparkles,
  Crown,
  LogOut,
  User,
  ChevronsUpDown,
  Pin,
  Trash2,
  Plus,
  RotateCcw,
  Sun,
  Moon
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useSettings } from '../../context/SettingsContext';

export default function Sidebar({ className = '', onOpenSettings, onCloseMobile }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { resolvedTheme, isDark, toggleTheme } = useSettings();
  const {
    historySessions,
    activeSessionId,
    togglePin,
    deleteHistoryItem,
    loadSession,
    clearChat
  } = useChat();

  const [profileOpen, setProfileOpen] = useState(false);

  const navLinks = [
    { name: 'Home', path: '/dashboard', icon: Home },
    { name: 'Explore', path: '/explore', icon: Compass },
    { name: 'Decisions', path: '/decisions', icon: Layers },
    { name: 'Workspace', path: '/workspace', icon: FolderOpen },
    { name: 'Settings', path: '/settings', icon: Settings },
    { name: 'Help', path: '/help', icon: HelpCircle },
  ];

  const isActive = (path) => {
    if (path === '/decisions') {
      return location.pathname === '/decisions' || location.pathname === '/create-decision' || location.pathname.startsWith('/decision/');
    }
    return location.pathname === path;
  };

  const handleLinkClick = () => {
    if (onCloseMobile) onCloseMobile();
  };

  const getUserInitials = () => {
    if (!user) return 'VS';
    if (user.name) {
      const parts = user.name.trim().split(' ');
      if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      return parts[0].slice(0, 2).toUpperCase();
    }
    return user.email ? user.email.slice(0, 2).toUpperCase() : 'VS';
  };

  const handleLogout = () => {
    logout();
    setProfileOpen(false);
    navigate('/login');
  };

  const pinnedSessions = (historySessions || []).filter((s) => s.isPinned);
  const recentSessions = (historySessions || []).filter((s) => !s.isPinned);

  const renderHistoryItem = (item) => {
    const isCurrentActive = location.pathname === '/dashboard' && activeSessionId === item.id;

    return (
      <div
        key={item.id}
        onClick={() => {
          loadSession(item);
          navigate('/dashboard');
          if (onCloseMobile) onCloseMobile();
        }}
        className={`group relative flex items-center justify-between px-3 py-1.5 rounded-xl text-xs cursor-pointer transition-all ${
          isCurrentActive
            ? 'bg-vera-accent-soft text-vera-accent font-semibold'
            : 'text-vera-secondary hover:text-vera-primary hover:bg-secondary-bg'
        }`}
      >
        <span className="truncate flex-1 pr-1.5 text-[12px] leading-tight">
          {item.title}
        </span>

        {/* Hover Action Buttons */}
        <div
          className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Pin / Unpin Button with Black Tooltip */}
          <div className="relative group/pin">
            <button
              type="button"
              onClick={() => togglePin(item.id)}
              className={`p-1 rounded-md transition-colors ${
                item.isPinned
                  ? 'text-vera-accent hover:bg-vera-accent-soft'
                  : 'text-vera-muted hover:text-vera-primary hover:bg-secondary-bg'
              }`}
            >
              <Pin className={`w-3 h-3 ${item.isPinned ? 'fill-current' : ''}`} />
            </button>
            <div className="absolute right-0 bottom-full mb-1 hidden group-hover/pin:flex items-center justify-center bg-[#0F172A] text-white text-[10px] font-medium py-1 px-2 rounded-md whitespace-nowrap shadow-lg z-50 pointer-events-none">
              {item.isPinned ? 'Unpin chat' : 'Pin chat'}
            </div>
          </div>

          {/* Delete Button with Black Tooltip */}
          <div className="relative group/del">
            <button
              type="button"
              onClick={() => deleteHistoryItem(item.id)}
              className="p-1 rounded-md text-vera-muted hover:text-[#E11D48] hover:bg-[#FFE4E6] dark:hover:bg-[#E11D48]/20 transition-colors"
            >
              <Trash2 className="w-3 h-3" />
            </button>
            <div className="absolute right-0 bottom-full mb-1 hidden group-hover/del:flex items-center justify-center bg-[#0F172A] text-white text-[10px] font-medium py-1 px-2 rounded-md whitespace-nowrap shadow-lg z-50 pointer-events-none">
              Delete chat
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <aside className={`sidebar-themed relative w-[240px] border-r border-[#D9E1F5] dark:border-[#1E293B] flex flex-col justify-between shrink-0 select-none overflow-hidden ${className}`}>
      {/* Background Theme Layer: Aurora Curves & Stardust (exact match to Image 1) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <svg
          className="absolute inset-0 w-full h-full"
          preserveAspectRatio="none"
          viewBox="0 0 240 800"
          fill="none"
        >
          <defs>
            <linearGradient id="sbCurveGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#C4B5FD" stopOpacity="0.45" />
              <stop offset="35%" stopColor="#FED7AA" stopOpacity="0.55" />
              <stop offset="70%" stopColor="#93C5FD" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#DDD6FE" stopOpacity="0.2" />
            </linearGradient>
            <linearGradient id="sbCurveGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.35" />
              <stop offset="50%" stopColor="#E9D5FF" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#FBCFE8" stopOpacity="0.3" />
            </linearGradient>
            <radialGradient id="starGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#FED7AA" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#FED7AA" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Sweeping Aurora Curved Arcs (matching Image 1) */}
          <path
            d="M -30 200 C 60 270, 150 410, 260 510"
            stroke="url(#sbCurveGrad1)"
            strokeWidth="1.2"
          />
          <path
            d="M 270 240 C 150 340, 70 540, -20 640"
            stroke="url(#sbCurveGrad2)"
            strokeWidth="1.1"
          />
          <path
            d="M -40 440 C 80 500, 170 630, 260 710"
            stroke="url(#sbCurveGrad1)"
            strokeWidth="0.9"
          />
          <path
            d="M 270 410 C 130 480, 50 690, 10 830"
            stroke="url(#sbCurveGrad2)"
            strokeWidth="0.9"
          />

          {/* Sparkling Stardust Nodes & Star Specks (matching Image 1) */}
          <circle cx="65" cy="275" r="2.2" fill="#FFFFFF" className="animate-pulse" />
          <circle cx="65" cy="275" r="7" fill="url(#starGlow)" />

          <circle cx="178" cy="355" r="2" fill="#FFFFFF" />
          <circle cx="178" cy="355" r="6" fill="url(#starGlow)" />

          <circle cx="42" cy="495" r="1.5" fill="#FFFFFF" opacity="0.8" />
          <circle cx="152" cy="565" r="1.6" fill="#C4B5FD" opacity="0.9" />
          <circle cx="95" cy="670" r="1.4" fill="#FED7AA" opacity="0.75" />
          <circle cx="135" cy="210" r="1.2" fill="#93C5FD" opacity="0.65" />
          <circle cx="195" cy="470" r="1.3" fill="#FFFFFF" opacity="0.7" />
        </svg>

        {/* Delicate Atmospheric Ambient Tint */}
        <div className="absolute top-[25%] -left-10 w-44 h-44 rounded-full bg-indigo-300/15 dark:bg-indigo-500/10 blur-2xl pointer-events-none" />
        <div className="absolute bottom-[20%] -right-10 w-48 h-48 rounded-full bg-purple-300/15 dark:bg-purple-500/10 blur-2xl pointer-events-none" />
      </div>

      {/* Brand Header with 24K HD Logo */}
      <div className="relative z-10 p-5 pb-3">
        <Link to="/dashboard" onClick={handleLinkClick} className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl bg-surface dark:bg-[#151D30] border border-vera-border dark:border-[#334155] p-0.5 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform overflow-hidden shrink-0">
            <img src="/vera-logo-icon.png" alt="VERA Logo" className="w-full h-full object-contain rounded-lg" />
          </div>
          <div>
            <div className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-vera-primary via-[#4338CA] to-vera-accent bg-clip-text text-transparent leading-none flex items-center gap-1.5">
              VERA
            </div>
            <div className="text-[10px] text-vera-muted dark:text-[#94A3B8] font-medium tracking-wide mt-1">
              Understand. Analyze. Decide.
            </div>
          </div>
        </Link>
      </div>

      {/* Middle Scrollable Section: Nav Links + Chat History (Pinned & Recents) */}
      <div className="relative z-10 flex-1 overflow-y-auto px-3 py-1 space-y-3 min-h-0 scrollbar-thin scrollbar-thumb-gray-200">
        {/* Navigation Links */}
        <div className="space-y-0.5">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <Link
                key={item.name}
                to={item.path}
                onClick={handleLinkClick}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'bg-vera-accent-soft text-vera-accent shadow-xs'
                    : 'text-vera-secondary dark:text-[#94A3B8] hover:text-vera-primary dark:hover:text-[#F8FAFC] hover:bg-secondary-bg dark:hover:bg-[#151D30]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${active ? 'text-vera-accent' : 'text-vera-muted dark:text-[#64748B]'}`} />
                  <span>{item.name}</span>
                </div>
                {active && <span className="w-1.5 h-1.5 rounded-full bg-vera-accent" />}
              </Link>
            );
          })}
        </div>

        {/* Divider */}
        <div className="border-t border-[#F0F2FA] dark:border-[#1E293B] my-1" />

        {/* ============================================================== */}
        {/* CHAT HISTORY: PINNED & RECENTS                                 */}
        {/* ============================================================== */}
        <div className="space-y-3 pb-2">
          {/* Pinned Section */}
          {pinnedSessions.length > 0 && (
            <div className="space-y-1">
              <div className="px-3 text-[11px] font-bold text-[#8C95AA] dark:text-[#94A3B8] uppercase tracking-wider flex items-center justify-between">
                <span>Pinned</span>
              </div>
              <div className="space-y-0.5">
                {pinnedSessions.map((item) => renderHistoryItem(item))}
              </div>
            </div>
          )}

          {/* New Decision Action Button directly above Recents */}
          <div className="px-1 pt-1 pb-1">
            <button
              type="button"
              onClick={() => {
                clearChat();
                navigate('/dashboard');
                if (onCloseMobile) onCloseMobile();
              }}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFF1F2] hover:bg-[#FFE4E6] dark:bg-[#E11D48]/15 dark:hover:bg-[#E11D48]/25 text-xs font-semibold text-[#E11D48] dark:text-[#FB7185] border border-[#FECDD3] dark:border-[#E11D48]/30 transition-all cursor-pointer shadow-2xs hover:shadow-xs active:scale-[0.98]"
              title="Start a new decision conversation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New Decision</span>
            </button>
          </div>

          {/* Recents Section */}
          <div className="space-y-1">
            <div className="px-3 text-[11px] font-bold text-[#8C95AA] dark:text-[#94A3B8] uppercase tracking-wider flex items-center justify-between">
              <span>Recents</span>
              <button
                type="button"
                onClick={() => {
                  clearChat();
                  navigate('/dashboard');
                  if (onCloseMobile) onCloseMobile();
                }}
                className="text-[#8C95AA] hover:text-[#7B61FF] dark:hover:text-[#A78BFA] p-0.5 rounded transition-colors"
                title="New decision chat"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-0.5">
              {recentSessions.length > 0 ? (
                recentSessions.map((item) => renderHistoryItem(item))
              ) : (
                <div className="px-3 py-1.5 text-[11px] text-[#A0ABBB] dark:text-[#64748B] italic">
                  No recent chats
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Area (Left Side Down): VERA Pro + User Profile */}
      <div className="relative z-10 p-3 pt-2 space-y-2 border-t border-[#F0F2FA] dark:border-[#1E293B]">
        {/* VERA Pro Card */}
        <div className={`p-3 rounded-2xl border shadow-2xs relative overflow-hidden group ${
          isDark
            ? 'bg-gradient-to-br from-[#1E1B4B] to-[#0F172A] border-[#312E81]'
            : 'bg-gradient-to-br from-[#F5F3FF] to-[#EDE9FE] border-[#DDD6FE]'
        }`}>
          <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-400/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center gap-2 mb-1">
            <div className="w-5 h-5 rounded-lg bg-gradient-to-br from-[#7B61FF] to-[#6366F1] flex items-center justify-center text-white shadow-2xs">
              <Crown className="w-3 h-3" />
            </div>
            <span className={`text-xs font-bold ${isDark ? 'text-[#F8FAFC]' : 'text-[#17213D]'}`}>VERA Pro</span>
          </div>
          <p className={`text-[10px] leading-relaxed ${isDark ? 'text-[#94A3B8]' : 'text-[#5E6882]'}`}>
            Unlock deeper analysis & features.
          </p>
        </div>

        {/* Quick Theme Switcher Pill (1-Click Light/Dark) */}
        <div className={`flex items-center justify-between p-1.5 rounded-xl border shadow-2xs backdrop-blur-xs transition-colors ${
          isDark
            ? 'bg-[#1E293B]/80 border-[#334155]'
            : 'bg-white/80 border-[#D9E1F5]'
        }`}>
          <span className={`text-[11px] font-semibold flex items-center gap-1.5 pl-1.5 ${
            isDark ? 'text-[#94A3B8]' : 'text-[#5E6882]'
          }`}>
            {isDark ? (
              <Moon className="w-3.5 h-3.5 text-[#A78BFA]" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-[#F59E0B]" />
            )}
            <span>{isDark ? 'Dark' : 'Light'} Mode</span>
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer shadow-2xs hover:scale-105 ${
              isDark
                ? 'bg-[#0F172A] hover:bg-[#1E1B4B] text-[#A78BFA] border-[#4338CA]/40'
                : 'bg-[#F0F2FA] hover:bg-[#EEF0FD] text-[#7B61FF] border-[#DDD6FE]'
            }`}
            title={`Active mode is ${resolvedTheme}. Click to switch to ${isDark ? 'Light' : 'Dark'} Mode.`}
          >
            {isDark ? (
              <>
                <Sun className="w-3 h-3 text-[#F59E0B]" />
                <span>Set Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3 h-3 text-[#7B61FF]" />
                <span>Set Dark</span>
              </>
            )}
          </button>
        </div>

        {/* User Profile Bar (Left Side Down) */}
        <div className="relative">
          {profileOpen && (
            <div className="absolute bottom-full left-0 mb-2 w-56 bg-white dark:bg-[#1E293B] rounded-2xl shadow-xl border border-[#E2E6F5] dark:border-[#334155] py-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-100">
              <div className="px-3.5 py-2 border-b border-[#F0F2FA] dark:border-[#334155]">
                <p className="font-bold text-[#17213D] dark:text-[#F8FAFC] truncate">{user?.name || 'Vasista Sri Kalyan'}</p>
                <p className="text-[11px] text-[#7C849A] dark:text-[#94A3B8] truncate">{user?.email || 'analyst@vera.local'}</p>
              </div>
              <button
                onClick={() => {
                  setProfileOpen(false);
                  navigate('/profile');
                  if (onCloseMobile) onCloseMobile();
                }}
                className="w-full text-left px-3.5 py-2 text-[#5E6882] dark:text-[#94A3B8] hover:text-[#17213D] dark:hover:text-[#F8FAFC] hover:bg-[#F8F9FE] dark:hover:bg-[#151D30] flex items-center gap-2 transition-colors cursor-pointer"
              >
                <User className="w-3.5 h-3.5 text-[#7B61FF]" /> My Profile
              </button>
              <button
                onClick={() => {
                  setProfileOpen(false);
                  if (onOpenSettings) onOpenSettings();
                  else navigate('/settings');
                  if (onCloseMobile) onCloseMobile();
                }}
                className="w-full text-left px-3.5 py-2 text-[#5E6882] dark:text-[#94A3B8] hover:text-[#17213D] dark:hover:text-[#F8FAFC] hover:bg-[#F8F9FE] dark:hover:bg-[#151D30] flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-[#7B61FF]" /> Settings
              </button>
              <div className="border-t border-[#F0F2FA] dark:border-[#334155] my-1" />
              <button
                onClick={handleLogout}
                className="w-full text-left px-3.5 py-2 text-[#E11D48] hover:bg-[#FFF1F2] dark:hover:bg-[#E11D48]/20 flex items-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-[#F4F6FD] dark:hover:bg-[#151D30] border border-transparent hover:border-[#E2E6F5] dark:hover:border-[#334155] transition-all text-left group cursor-pointer"
            title={user?.name || 'Vasista Sri Kalyan'}
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#7B61FF] to-[#6366F1] text-white font-bold text-xs flex items-center justify-center shadow-xs shrink-0 group-hover:ring-2 group-hover:ring-[#7B61FF]/30 transition-all">
              {getUserInitials()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-[#17213D] dark:text-[#F8FAFC] truncate leading-tight">
                {user?.name || 'Vasista Sri Kalyan'}
              </div>
              <div className="text-[10px] text-[#7C849A] dark:text-[#94A3B8] truncate mt-0.5">
                {user?.email || 'analyst@vera.local'}
              </div>
            </div>
            <ChevronsUpDown className="w-3.5 h-3.5 text-[#8C95AA] dark:text-[#64748B] group-hover:text-[#17213D] dark:group-hover:text-[#F8FAFC] shrink-0" />
          </button>
        </div>
      </div>
    </aside>
  );
}
