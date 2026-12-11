import React, { useState, useEffect } from 'react';
import {
  SlidersHorizontal,
  Palette,
  Sparkles,
  Bell,
  Shield,
  Sun,
  Moon,
  Monitor,
  Check,
  Save,
  RotateCcw,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Info,
  Trash2,
  Download,
  User,
  Key,
  Layers,
  FileText,
  BarChart3,
  Compass,
  Lock,
  ExternalLink,
  ShieldAlert
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { decisionService } from '../services/decisionService';

export default function SettingsPage() {
  const {
    settings,
    syncStatus,
    resolvedTheme,
    setTheme,
    setGeneralOption,
    setAppearanceOption,
    setResearchOption,
    setNotificationOption,
    setPrivacyOption,
    setToggle,
    resetToDefaults,
    persistAll
  } = useSettings();

  const { user, token } = useAuth();

  const [activeTab, setActiveTab] = useState('General');
  const [toastMessage, setToastMessage] = useState(null);
  const [isManualSaving, setIsManualSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
  );

  const sideTabs = [
    { name: 'General', icon: SlidersHorizontal, desc: 'Behavior & decisions' },
    { name: 'Appearance', icon: Palette, desc: 'Themes & branding' },
    { name: 'Research & Analysis', icon: Sparkles, desc: 'Evidence & retrieval' },
    { name: 'Notifications', icon: Bell, desc: 'Alerts & updates' },
    { name: 'Data & Privacy', icon: Shield, desc: 'Account & data export' },
  ];

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  const handleManualSave = async () => {
    setIsManualSaving(true);
    try {
      await persistAll();
      showToast('All settings successfully saved to database');
    } catch {
      showToast('Error syncing settings');
    } finally {
      setIsManualSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Reset all settings to default VERA values?')) return;
    try {
      await resetToDefaults();
      showToast('Settings restored to defaults');
    } catch {
      showToast('Failed to reset settings');
    }
  };

  const handleClearCache = () => {
    try {
      localStorage.removeItem('vera_decision_draft');
      localStorage.removeItem('vera_chat_history_sessions');
      localStorage.removeItem('vera_convo_messages');
      showToast('Local browser drafts and cache cleared');
    } catch {
      showToast('Could not clear local storage');
    }
  };

  const handleRequestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('System notifications are not supported in this browser');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotificationPermission(perm);
      if (perm === 'granted') {
        showToast('Browser notification permission granted');
      } else {
        showToast(`Notification permission: ${perm}`);
      }
    } catch (e) {
      showToast('Permission request cancelled');
    }
  };

  const handleExportData = async () => {
    setIsExporting(true);
    try {
      let savedDecisions = [];
      if (token) {
        try {
          savedDecisions = await decisionService.getDecisions(token);
        } catch (e) {
          console.warn('Could not fetch decisions from server during export:', e);
        }
      }

      let localDraft = null;
      let chatHistory = [];
      try {
        localDraft = JSON.parse(localStorage.getItem('vera_decision_draft') || 'null');
        chatHistory = JSON.parse(localStorage.getItem('vera_chat_history_sessions') || '[]');
      } catch (e) {}

      const exportPayload = {
        exportedAt: new Date().toISOString(),
        veraVersion: '1.0.0-production',
        account: {
          id: user?.id || 'guest',
          name: user?.name || 'Research Analyst',
          email: user?.email || 'analyst@vera.local',
        },
        settings: settings,
        decisions: savedDecisions,
        activeDraft: localDraft,
        chatSessionsCount: chatHistory.length,
        chatSessions: chatHistory,
      };

      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(exportPayload, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `vera-workspace-export-${new Date().toISOString().slice(0, 10)}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      showToast('Workspace data package downloaded successfully');
    } catch (err) {
      console.error('Data export error:', err);
      showToast('Failed to generate export file');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-6xl mx-auto space-y-6 select-none relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-vera-primary text-white text-xs font-semibold shadow-xl border border-white/10 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header with Save Status & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-vera-primary tracking-tight">
            Settings
          </h1>
          <p className="text-xs sm:text-sm text-vera-secondary">
            Configure decision parameters, display branding, and data governance.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Reset Button */}
          <button
            type="button"
            onClick={handleReset}
            className="p-2 rounded-xl border border-vera-border bg-surface-elevated text-vera-secondary hover:text-vera-primary hover:bg-surface focus:outline-none focus:ring-2 focus:ring-vera-accent transition-colors"
            title="Reset all settings to default values"
            aria-label="Reset all settings to defaults"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Explicit Save Button */}
          <button
            type="button"
            onClick={handleManualSave}
            disabled={isManualSaving}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-vera-accent hover:bg-vera-accent-hover active:scale-95 text-white text-xs font-semibold shadow-vera-sm focus:outline-none focus:ring-2 focus:ring-vera-accent transition-all cursor-pointer"
          >
            {isManualSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>Save Settings</span>
          </button>
        </div>
      </div>

      {/* Main Settings Container (2-Column Grid matching Screen 10) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
        {/* Left Side Navigation Tabs */}
        <div className="bg-surface-elevated rounded-2xl p-2 border border-vera-border space-y-1 shadow-xs">
          {sideTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.name;

            return (
              <button
                key={tab.name}
                type="button"
                onClick={() => setActiveTab(tab.name)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-vera-accent ${
                  active
                    ? 'bg-vera-accent-soft text-vera-accent font-bold shadow-xs'
                    : 'text-vera-secondary hover:text-vera-primary hover:bg-surface'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-vera-accent' : 'text-vera-muted'}`} />
                <div className="truncate">
                  <div>{tab.name}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Content Panel */}
        <div className="md:col-span-3 bg-surface-elevated rounded-3xl p-6 sm:p-8 border border-vera-border shadow-vera-sm space-y-8 min-h-[480px]">
          {/* ============================================================== */}
          {/* TAB 1: GENERAL                                                 */}
          {/* ============================================================== */}
          {activeTab === 'General' && (
            <div className="space-y-8 animate-fade-in">
              <div className="border-b border-vera-border-subtle pb-4">
                <h2 className="text-base font-bold text-vera-primary">General Decision Preferences</h2>
                <p className="text-xs text-vera-muted mt-0.5">Control automated saving, presentation depth, and deletion safeguards.</p>
              </div>

              {/* A. Auto-save decisions */}
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-vera-primary">Auto-save decisions</p>
                    {settings.general?.autoSave ? (
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        Active • Cloud checkpointing
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                        Manual save mode
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-vera-muted mt-0.5">
                    Automatically persist criteria, weights, and candidate scores to the database as you edit in the decision creator.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setGeneralOption('autoSave', !settings.general?.autoSave)}
                  className={`w-11 h-6 rounded-full transition-colors relative p-0.5 focus:outline-none focus:ring-2 focus:ring-vera-accent shrink-0 cursor-pointer ${
                    settings.general?.autoSave ? 'bg-vera-accent' : 'bg-gray-300 dark:bg-gray-700'
                  }`}
                  role="switch"
                  aria-checked={Boolean(settings.general?.autoSave)}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                      settings.general?.autoSave ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* B. Explanation Detail */}
              <div className="space-y-3 pt-4 border-t border-vera-border-subtle">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-vera-muted">
                    Explanation Detail
                  </h3>
                  <p className="text-[11px] text-vera-muted mt-0.5">
                    Controls analytical presentation depth without modifying underlying mathematical rankings.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Concise */}
                  <button
                    type="button"
                    onClick={() => setGeneralOption('explanationDetail', 'concise')}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-vera-accent ${
                      settings.general?.explanationDetail === 'concise'
                        ? 'border-vera-accent bg-vera-accent-soft ring-1 ring-vera-accent shadow-xs'
                        : 'border-vera-border bg-surface hover:bg-surface-elevated'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-vera-accent" />
                        <span className="text-xs font-bold text-vera-primary">Concise Mode</span>
                      </div>
                      {settings.general?.explanationDetail === 'concise' && (
                        <Check className="w-3.5 h-3.5 text-vera-accent stroke-[3]" />
                      )}
                    </div>
                    <p className="text-[11px] text-vera-secondary leading-relaxed">
                      Highlights top recommendation, primary rationale, key risks, and major uncertainty in an executive summary view.
                    </p>
                  </button>

                  {/* Detailed */}
                  <button
                    type="button"
                    onClick={() => setGeneralOption('explanationDetail', 'detailed')}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-vera-accent ${
                      settings.general?.explanationDetail === 'detailed'
                        ? 'border-vera-accent bg-vera-accent-soft ring-1 ring-vera-accent shadow-xs'
                        : 'border-vera-border bg-surface hover:bg-surface-elevated'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-vera-accent" />
                        <span className="text-xs font-bold text-vera-primary">Detailed Breakdown</span>
                      </div>
                      {settings.general?.explanationDetail === 'detailed' && (
                        <Check className="w-3.5 h-3.5 text-vera-accent stroke-[3]" />
                      )}
                    </div>
                    <p className="text-[11px] text-vera-secondary leading-relaxed">
                      Displays full criteria weighting, scoring justifications, trade-off analysis, assumptions, data quality, and reversal thresholds.
                    </p>
                  </button>
                </div>
              </div>

              {/* C. Default Decision View */}
              <div className="space-y-3 pt-4 border-t border-vera-border-subtle">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-vera-muted">
                    Default Decision View
                  </h3>
                  <p className="text-[11px] text-vera-muted mt-0.5">
                    Choose which tab opens first when viewing a decision report.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setGeneralOption('defaultDecisionView', 'summary')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-vera-accent ${
                      settings.general?.defaultDecisionView === 'summary'
                        ? 'border-vera-accent bg-vera-accent-soft ring-1 ring-vera-accent'
                        : 'border-vera-border bg-surface hover:bg-surface-elevated'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Compass className="w-4 h-4 text-vera-accent" />
                      <span className="text-xs font-bold text-vera-primary">Executive Summary</span>
                    </div>
                    <p className="text-[11px] text-vera-muted">Opens directly to high-level recommendation and synthesis.</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGeneralOption('defaultDecisionView', 'full')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-vera-accent ${
                      settings.general?.defaultDecisionView === 'full'
                        ? 'border-vera-accent bg-vera-accent-soft ring-1 ring-vera-accent'
                        : 'border-vera-border bg-surface hover:bg-surface-elevated'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <BarChart3 className="w-4 h-4 text-vera-accent" />
                      <span className="text-xs font-bold text-vera-primary">Full Analysis Matrix</span>
                    </div>
                    <p className="text-[11px] text-vera-muted">Opens directly to multi-criteria scoring and sensitivity analysis.</p>
                  </button>
                </div>
              </div>

              {/* D. Confirm before deleting */}
              <div className="flex items-center justify-between gap-4 pt-4 border-t border-vera-border-subtle">
                <div>
                  <p className="text-xs font-bold text-vera-primary">Confirm before deleting decisions</p>
                  <p className="text-[11px] text-vera-muted mt-0.5">
                    Display an explicit confirmation modal before permanently removing any decision record or matrix.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setGeneralOption('confirmBeforeDeleting', !settings.general?.confirmBeforeDeleting)}
                  className={`w-11 h-6 rounded-full transition-colors relative p-0.5 focus:outline-none focus:ring-2 focus:ring-vera-accent shrink-0 cursor-pointer ${
                    settings.general?.confirmBeforeDeleting ? 'bg-vera-accent' : 'bg-gray-300 dark:bg-gray-700'
                  }`}
                  role="switch"
                  aria-checked={Boolean(settings.general?.confirmBeforeDeleting)}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                      settings.general?.confirmBeforeDeleting ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 2: APPEARANCE                                              */}
          {/* ============================================================== */}
          {activeTab === 'Appearance' && (
            <div className="space-y-8 animate-fade-in">
              <div className="border-b border-vera-border-subtle pb-4">
                <h2 className="text-base font-bold text-vera-primary">Appearance & Theming</h2>
                <p className="text-xs text-vera-muted mt-0.5">Tailor visual styles, global display modes, and accessible branding.</p>
              </div>

              {/* A. Theme Selection (Light, Dark, System) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-vera-muted">
                    Global Display Mode
                  </h3>
                  <span className="text-[11px] font-semibold text-vera-secondary">
                    Active: {settings.theme === 'System' ? `System (${resolvedTheme})` : `${settings.theme} Mode`}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {/* Light */}
                  <button
                    type="button"
                    onClick={() => setTheme('Light')}
                    className={`flex flex-col items-center justify-center p-4 rounded-2xl border text-center transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-vera-accent ${
                      settings.theme === 'Light'
                        ? 'border-vera-accent bg-vera-accent-soft ring-1 ring-vera-accent shadow-xs'
                        : 'border-vera-border bg-surface hover:bg-surface-elevated hover:border-vera-accent/40'
                    }`}
                  >
                    <Sun className={`w-5 h-5 mb-2 ${settings.theme === 'Light' ? 'text-vera-accent' : 'text-vera-muted'}`} />
                    <span className="text-xs font-bold text-vera-primary">Light</span>
                    <span className="text-[10px] text-vera-muted mt-0.5 hidden sm:block">Clean daylight</span>
                  </button>

                  {/* Dark */}
                  <button
                    type="button"
                    onClick={() => setTheme('Dark')}
                    className={`flex flex-col items-center justify-center p-4 rounded-2xl border text-center transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-vera-accent ${
                      settings.theme === 'Dark'
                        ? 'border-vera-accent bg-vera-accent-soft ring-1 ring-vera-accent shadow-xs'
                        : 'border-vera-border bg-surface hover:bg-surface-elevated hover:border-vera-accent/40'
                    }`}
                  >
                    <Moon className={`w-5 h-5 mb-2 ${settings.theme === 'Dark' ? 'text-vera-accent' : 'text-vera-muted'}`} />
                    <span className="text-xs font-bold text-vera-primary">Dark</span>
                    <span className="text-[10px] text-vera-muted mt-0.5 hidden sm:block">Sleek obsidian</span>
                  </button>

                  {/* System */}
                  <button
                    type="button"
                    onClick={() => setTheme('System')}
                    className={`flex flex-col items-center justify-center p-4 rounded-2xl border text-center transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-vera-accent ${
                      settings.theme === 'System'
                        ? 'border-vera-accent bg-vera-accent-soft ring-1 ring-vera-accent shadow-xs'
                        : 'border-vera-border bg-surface hover:bg-surface-elevated hover:border-vera-accent/40'
                    }`}
                  >
                    <Monitor className={`w-5 h-5 mb-2 ${settings.theme === 'System' ? 'text-vera-accent' : 'text-vera-muted'}`} />
                    <span className="text-xs font-bold text-vera-primary">System</span>
                    <span className="text-[10px] text-vera-muted mt-0.5 hidden sm:block">Match OS</span>
                  </button>
                </div>
              </div>



              {/* C. Reduced Motion Accessibility */}
              <div className="flex items-center justify-between gap-4 pt-4 border-t border-vera-border-subtle">
                <div>
                  <p className="text-xs font-bold text-vera-primary">Reduced motion</p>
                  <p className="text-[11px] text-vera-muted mt-0.5">
                    Minimizes animated keyframes, particle effects, and 3D floating motions for accessibility.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAppearanceOption('reduceMotion', !settings.appearance?.reduceMotion)}
                  className={`w-11 h-6 rounded-full transition-colors relative p-0.5 focus:outline-none focus:ring-2 focus:ring-vera-accent shrink-0 cursor-pointer ${
                    settings.appearance?.reduceMotion ? 'bg-vera-accent' : 'bg-gray-300 dark:bg-gray-700'
                  }`}
                  role="switch"
                  aria-checked={Boolean(settings.appearance?.reduceMotion)}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                      settings.appearance?.reduceMotion ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* D. Interface Density */}
              <div className="space-y-3 pt-4 border-t border-vera-border-subtle">
                <h3 className="text-xs font-bold uppercase tracking-wider text-vera-muted">
                  Interface Density
                </h3>
                <div className="grid grid-cols-2 gap-3 max-w-sm">
                  {[
                    { id: 'comfortable', label: 'Comfortable', desc: 'Standard luxury spacing' },
                    { id: 'compact', label: 'Compact', desc: 'High data density' }
                  ].map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setAppearanceOption('density', d.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-vera-accent ${
                        settings.appearance?.density === d.id
                          ? 'border-vera-accent bg-vera-accent-soft ring-1 ring-vera-accent'
                          : 'border-vera-border bg-surface hover:bg-surface-elevated'
                      }`}
                    >
                      <p className="text-xs font-bold text-vera-primary">{d.label}</p>
                      <p className="text-[10px] text-vera-muted">{d.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: RESEARCH & ANALYSIS                                     */}
          {/* ============================================================== */}
          {activeTab === 'Research & Analysis' && (
            <div className="space-y-8 animate-fade-in">
              <div className="border-b border-vera-border-subtle pb-4">
                <h2 className="text-base font-bold text-vera-primary">Research & Analytical Engine Preferences</h2>
                <p className="text-xs text-vera-muted mt-0.5">Configure live web intelligence, epistemic labeling, and sensitivity metrics.</p>
              </div>

              {/* A. Enable Web Search */}
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-vera-primary">Enable live web search</p>
                    {settings.research?.webSearch ? (
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        Live Citations Active
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                        Local Context Only
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-vera-muted mt-0.5">
                    Allow decision queries to search external public evidence, benchmarks, and market citations via server-side pipelines.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setResearchOption('webSearch', !settings.research?.webSearch)}
                  className={`w-11 h-6 rounded-full transition-colors relative p-0.5 focus:outline-none focus:ring-2 focus:ring-vera-accent shrink-0 cursor-pointer ${
                    settings.research?.webSearch ? 'bg-vera-accent' : 'bg-gray-300 dark:bg-gray-700'
                  }`}
                  role="switch"
                  aria-checked={Boolean(settings.research?.webSearch)}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                      settings.research?.webSearch ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* B. Evidence Transparency */}
              <div className="flex items-center justify-between gap-4 pt-4 border-t border-vera-border-subtle">
                <div>
                  <p className="text-xs font-bold text-vera-primary">Evidence transparency tags</p>
                  <p className="text-[11px] text-vera-muted mt-0.5">
                    Explicitly distinguish between Sourced Evidence, Calculated Results, User-Provided Data, AI Insights, and Assumptions.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setResearchOption('evidenceTransparency', !settings.research?.evidenceTransparency)}
                  className={`w-11 h-6 rounded-full transition-colors relative p-0.5 focus:outline-none focus:ring-2 focus:ring-vera-accent shrink-0 cursor-pointer ${
                    settings.research?.evidenceTransparency ? 'bg-vera-accent' : 'bg-gray-300 dark:bg-gray-700'
                  }`}
                  role="switch"
                  aria-checked={Boolean(settings.research?.evidenceTransparency)}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                      settings.research?.evidenceTransparency ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* C. Risk Analysis by Default */}
              <div className="flex items-center justify-between gap-4 pt-4 border-t border-vera-border-subtle">
                <div>
                  <p className="text-xs font-bold text-vera-primary">Include risk & failure mode analysis</p>
                  <p className="text-[11px] text-vera-muted mt-0.5">
                    Include vulnerability profiles and critical hazard considerations by default in generated decision outputs.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setResearchOption('includeRiskAnalysis', !settings.research?.includeRiskAnalysis)}
                  className={`w-11 h-6 rounded-full transition-colors relative p-0.5 focus:outline-none focus:ring-2 focus:ring-vera-accent shrink-0 cursor-pointer ${
                    settings.research?.includeRiskAnalysis ? 'bg-vera-accent' : 'bg-gray-300 dark:bg-gray-700'
                  }`}
                  role="switch"
                  aria-checked={Boolean(settings.research?.includeRiskAnalysis)}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                      settings.research?.includeRiskAnalysis ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* D. Prominent What-If Analysis */}
              <div className="flex items-center justify-between gap-4 pt-4 border-t border-vera-border-subtle">
                <div>
                  <p className="text-xs font-bold text-vera-primary">Prominent What-If sensitivity controls</p>
                  <p className="text-[11px] text-vera-muted mt-0.5">
                    Show interactive criteria sliders and decision reversal threshold calculations prominently in decision reports.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setResearchOption('prominentWhatIf', !settings.research?.prominentWhatIf)}
                  className={`w-11 h-6 rounded-full transition-colors relative p-0.5 focus:outline-none focus:ring-2 focus:ring-vera-accent shrink-0 cursor-pointer ${
                    settings.research?.prominentWhatIf ? 'bg-vera-accent' : 'bg-gray-300 dark:bg-gray-700'
                  }`}
                  role="switch"
                  aria-checked={Boolean(settings.research?.prominentWhatIf)}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                      settings.research?.prominentWhatIf ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* E. Decision Confidence & Limitations */}
              <div className="flex items-center justify-between gap-4 pt-4 border-t border-vera-border-subtle">
                <div>
                  <p className="text-xs font-bold text-vera-primary">Show confidence bounds & uncertainty metrics</p>
                  <p className="text-[11px] text-vera-muted mt-0.5">
                    Highlight mathematical certainty intervals and note missing information rather than implying complete evidence certainty.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setResearchOption('showConfidenceMetrics', !settings.research?.showConfidenceMetrics)}
                  className={`w-11 h-6 rounded-full transition-colors relative p-0.5 focus:outline-none focus:ring-2 focus:ring-vera-accent shrink-0 cursor-pointer ${
                    settings.research?.showConfidenceMetrics ? 'bg-vera-accent' : 'bg-gray-300 dark:bg-gray-700'
                  }`}
                  role="switch"
                  aria-checked={Boolean(settings.research?.showConfidenceMetrics)}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                      settings.research?.showConfidenceMetrics ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 4: NOTIFICATIONS                                           */}
          {/* ============================================================== */}
          {activeTab === 'Notifications' && (
            <div className="space-y-8 animate-fade-in">
              <div className="border-b border-vera-border-subtle pb-4">
                <h2 className="text-base font-bold text-vera-primary">Notification Channels</h2>
                <p className="text-xs text-vera-muted mt-0.5">Manage research monitoring, critical system alerts, and permissions.</p>
              </div>

              {/* Research-update notifications */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold text-vera-primary">Continuous research updates & contradiction alerts</p>
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        Daemon Unconfigured
                      </span>
                    </div>
                    <p className="text-[11px] text-vera-muted mt-0.5">
                      Notify when updated market benchmarks or empirical findings contradict active decision assumptions.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNotificationOption('researchUpdates', !settings.notifications?.researchUpdates)}
                    className={`w-11 h-6 rounded-full transition-colors relative p-0.5 focus:outline-none focus:ring-2 focus:ring-vera-accent shrink-0 cursor-pointer ${
                      settings.notifications?.researchUpdates ? 'bg-vera-accent' : 'bg-gray-300 dark:bg-gray-700'
                    }`}
                    role="switch"
                    aria-checked={Boolean(settings.notifications?.researchUpdates)}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                        settings.notifications?.researchUpdates ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
                {/* Transparent Notice */}
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
                  <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <span>
                    <strong>Notice:</strong> Background research contradiction monitoring daemon is not yet deployed in this environment. Your preference is recorded and will take effect once the background daemon is launched.
                  </span>
                </div>
              </div>

              {/* Security alerts */}
              <div className="flex items-center justify-between gap-4 pt-4 border-t border-vera-border-subtle">
                <div>
                  <p className="text-xs font-bold text-vera-primary">Important account and security alerts</p>
                  <p className="text-[11px] text-vera-muted mt-0.5">
                    Critical authentication dispatches, new device sign-ins, and security credential updates.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotificationOption('securityAlerts', !settings.notifications?.securityAlerts)}
                  className={`w-11 h-6 rounded-full transition-colors relative p-0.5 focus:outline-none focus:ring-2 focus:ring-vera-accent shrink-0 cursor-pointer ${
                    settings.notifications?.securityAlerts ? 'bg-vera-accent' : 'bg-gray-300 dark:bg-gray-700'
                  }`}
                  role="switch"
                  aria-checked={Boolean(settings.notifications?.securityAlerts)}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                      settings.notifications?.securityAlerts ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Decision-save failure alerts */}
              <div className="flex items-center justify-between gap-4 pt-4 border-t border-vera-border-subtle">
                <div>
                  <p className="text-xs font-bold text-vera-primary">Decision-save failure alerts</p>
                  <p className="text-[11px] text-vera-muted mt-0.5">
                    Surface immediate warnings if auto-save fails due to network disconnection or session timeout.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotificationOption('saveFailureAlerts', !settings.notifications?.saveFailureAlerts)}
                  className={`w-11 h-6 rounded-full transition-colors relative p-0.5 focus:outline-none focus:ring-2 focus:ring-vera-accent shrink-0 cursor-pointer ${
                    settings.notifications?.saveFailureAlerts ? 'bg-vera-accent' : 'bg-gray-300 dark:bg-gray-700'
                  }`}
                  role="switch"
                  aria-checked={Boolean(settings.notifications?.saveFailureAlerts)}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                      settings.notifications?.saveFailureAlerts ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Browser Push Notification Permission Handler */}
              <div className="p-4 rounded-2xl border border-vera-border bg-surface space-y-3 pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-vera-primary">Browser Push Notification Permission</p>
                    <p className="text-[11px] text-vera-muted mt-0.5">Status: <span className="font-semibold text-vera-primary capitalize">{notificationPermission}</span></p>
                  </div>
                  {notificationPermission !== 'granted' && (
                    <button
                      type="button"
                      onClick={handleRequestNotificationPermission}
                      className="px-3.5 py-1.5 rounded-xl bg-vera-accent hover:bg-vera-accent-hover text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                    >
                      Request Permission
                    </button>
                  )}
                  {notificationPermission === 'granted' && (
                    <span className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                      <Check className="w-3.5 h-3.5 stroke-[3]" /> Enabled
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 5: DATA & PRIVACY                                          */}
          {/* ============================================================== */}
          {activeTab === 'Data & Privacy' && (
            <div className="space-y-8 animate-fade-in">
              <div className="border-b border-vera-border-subtle pb-4">
                <h2 className="text-base font-bold text-vera-primary">Account Data & Governance</h2>
                <p className="text-xs text-vera-muted mt-0.5">Inspect verified account details, export research decisions, and manage local storage.</p>
              </div>

              {/* A. Account Data (Real User Details) */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-vera-muted">
                  Authenticated Identity
                </h3>
                <div className="p-4 rounded-2xl bg-surface border border-vera-border grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-[11px] text-vera-muted block mb-0.5">Account Name</span>
                    <span className="font-bold text-vera-primary">{user?.name || 'Vasista Sri Kalyan'}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-vera-muted block mb-0.5">Primary Email</span>
                    <span className="font-bold text-vera-primary">{user?.email || 'analyst@vera.local'}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-vera-muted block mb-0.5">User Identity UUID</span>
                    <span className="font-mono text-[11px] text-vera-secondary">{user?.id || 'guest-session-local'}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-vera-muted block mb-0.5">Authentication Security</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                      <Lock className="w-3 h-3" /> Supabase JWT Active
                    </span>
                  </div>
                </div>
              </div>

              {/* B. Export Data (Real Functional JSON Download) */}
              <div className="p-4 rounded-2xl bg-surface border border-vera-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Download className="w-4 h-4 text-vera-accent" />
                    <p className="text-xs font-bold text-vera-primary">Export Workspace Data</p>
                  </div>
                  <p className="text-[11px] text-vera-muted">
                    Download all your saved decisions, criteria weights, alternatives, chat sessions, and settings as a standard JSON archive.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportData}
                  disabled={isExporting}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-vera-accent hover:bg-vera-accent-hover text-white text-xs font-semibold shadow-xs transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  <span>Export JSON</span>
                </button>
              </div>

              {/* C. Privacy & Query Retention */}
              <div className="space-y-4 pt-4 border-t border-vera-border-subtle">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold text-vera-primary">Store query history & drafts</p>
                    <p className="text-[11px] text-vera-muted mt-0.5">
                      Retain analysis chat threads and uncommitted decision iterations in your secure local workspace audit log.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPrivacyOption('storeQueryHistory', !settings.privacy?.storeQueryHistory)}
                    className={`w-11 h-6 rounded-full transition-colors relative p-0.5 focus:outline-none focus:ring-2 focus:ring-vera-accent shrink-0 cursor-pointer ${
                      settings.privacy?.storeQueryHistory ? 'bg-vera-accent' : 'bg-gray-300 dark:bg-gray-700'
                    }`}
                    role="switch"
                    aria-checked={Boolean(settings.privacy?.storeQueryHistory)}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                        settings.privacy?.storeQueryHistory ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold text-vera-primary">Anonymous quality telemetry</p>
                    <p className="text-[11px] text-vera-muted mt-0.5">
                      Optionally share anonymous performance statistics to help refine deterministic ranking engine performance.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPrivacyOption('shareAnalytics', !settings.privacy?.shareAnalytics)}
                    className={`w-11 h-6 rounded-full transition-colors relative p-0.5 focus:outline-none focus:ring-2 focus:ring-vera-accent shrink-0 cursor-pointer ${
                      settings.privacy?.shareAnalytics ? 'bg-vera-accent' : 'bg-gray-300 dark:bg-gray-700'
                    }`}
                    role="switch"
                    aria-checked={Boolean(settings.privacy?.shareAnalytics)}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                        settings.privacy?.shareAnalytics ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* D. Clear Local Storage Cache */}
              <div className="pt-4 border-t border-vera-border-subtle flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleClearCache}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-vera-border text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 focus:outline-none focus:ring-2 focus:ring-rose-500 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Local Browser Drafts & Cache</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
