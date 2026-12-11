import React, { useState } from 'react';
import {
  User,
  Mail,
  Shield,
  CreditCard,
  Calendar,
  Sparkles,
  ArrowUpRight,
  Edit2,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || 'Vasista Sri Kalyan');

  const email = user?.email || 'vasista.srikalyan@example.com';

  const getUserInitials = () => {
    if (!name) return 'VC';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="p-6 sm:p-8 max-w-4xl mx-auto space-y-6 select-none">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-vera-primary tracking-tight">
          My Profile
        </h1>
        <p className="text-xs sm:text-sm text-vera-secondary">
          Manage your account and preferences.
        </p>
      </div>

      {/* Top User Card */}
      <div className="bg-surface-elevated rounded-3xl p-6 sm:p-8 border border-vera-border shadow-vera-sm flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          {/* Avatar Circle */}
          <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-vera-accent to-vera-accent-hover text-white font-bold text-xl flex items-center justify-center shadow-md shadow-indigo-500/20 shrink-0">
            {getUserInitials()}
          </div>
          <div>
            <h2 className="text-lg font-bold text-vera-primary">{name}</h2>
            <p className="text-xs text-vera-muted mt-0.5">{email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setEditing(!editing)}
          className="px-4 py-2 rounded-xl border border-vera-border bg-surface hover:bg-surface-elevated text-xs font-semibold text-vera-primary transition-colors flex items-center gap-2 cursor-pointer"
        >
          <Edit2 className="w-3.5 h-3.5 text-vera-secondary" />
          <span>{editing ? 'Save Profile' : 'Edit Profile'}</span>
        </button>
      </div>

      {/* Account Information Section */}
      <div className="bg-surface-elevated rounded-3xl p-6 sm:p-8 border border-vera-border shadow-vera-sm space-y-5">
        <h3 className="text-sm font-bold text-vera-primary">Account Information</h3>

        <div className="space-y-4 text-xs divide-y divide-vera-border-subtle">
          <div className="flex items-center justify-between pt-2">
            <span className="text-vera-secondary">Name</span>
            {editing ? (
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="px-3 py-1 rounded-lg border border-vera-accent bg-surface text-xs font-semibold text-vera-primary"
              />
            ) : (
              <span className="font-semibold text-vera-primary">{name}</span>
            )}
          </div>

          <div className="flex items-center justify-between pt-4">
            <span className="text-vera-secondary">Email</span>
            <span className="font-semibold text-vera-primary">{email}</span>
          </div>

          <div className="flex items-center justify-between pt-4">
            <span className="text-vera-secondary">Plan</span>
            <div className="flex items-center gap-3">
              <span className="font-semibold text-vera-primary">Free Plan</span>
              <button
                type="button"
                className="px-3.5 py-1 rounded-full bg-vera-accent hover:bg-vera-accent-hover text-white text-[11px] font-bold shadow-xs hover:scale-105 transition-all cursor-pointer"
              >
                Upgrade
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4">
            <span className="text-vera-secondary">Member since</span>
            <span className="font-semibold text-vera-primary">October 2026</span>
          </div>
        </div>
      </div>

      {/* Usage Section */}
      <div className="bg-surface-elevated rounded-3xl p-6 sm:p-8 border border-vera-border shadow-vera-sm space-y-5">
        <h3 className="text-sm font-bold text-vera-primary">Usage</h3>

        <div className="space-y-5">
          {/* Progress 1: Research credits */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-vera-secondary">Research credits</span>
              <span className="text-vera-primary">0 / 50</span>
            </div>
            <div className="w-full h-2 rounded-full bg-surface overflow-hidden border border-vera-border">
              <div className="h-full bg-vera-accent rounded-full" style={{ width: '0%' }} />
            </div>
          </div>

          {/* Progress 2: File uploads */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-vera-secondary">File uploads</span>
              <span className="text-vera-primary">0 / 10</span>
            </div>
            <div className="w-full h-2 rounded-full bg-surface overflow-hidden border border-vera-border">
              <div className="h-full bg-vera-accent rounded-full" style={{ width: '0%' }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
