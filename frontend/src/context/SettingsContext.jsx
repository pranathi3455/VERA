import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { settingsService } from '../services/settingsService';
import { useAuth } from './AuthContext';

const SettingsContext = createContext(null);

const STORAGE_KEY = 'vera_user_settings';
const THEME_KEY = 'vera_theme';
const ACCENT_KEY = 'vera_accent';

export const ACCENT_PALETTE = [
  { name: 'Purple', hex: '#7B61FF', hover: '#6949F8', soft: 'rgba(123, 97, 255, 0.15)' },
  { name: 'Violet', hex: '#8B5CF6', hover: '#7C3AED', soft: 'rgba(139, 92, 246, 0.15)' },
  { name: 'Blue', hex: '#3B82F6', hover: '#2563EB', soft: 'rgba(59, 130, 246, 0.15)' },
  { name: 'Teal', hex: '#14B8A6', hover: '#0D9488', soft: 'rgba(20, 184, 166, 0.15)' },
  { name: 'Green', hex: '#10B981', hover: '#059669', soft: 'rgba(16, 185, 129, 0.15)' },
];

export const DEFAULT_SETTINGS = {
  theme: 'Light', // 'Light' | 'Dark' | 'System'
  accentColor: '#7B61FF',
  activeTab: 'General',
  general: {
    autoSave: true,
    explanationDetail: 'detailed', // 'concise' | 'detailed'
    defaultDecisionView: 'full',   // 'summary' | 'full'
    confirmBeforeDeleting: true,
  },
  appearance: {
    density: 'comfortable', // 'comfortable' | 'compact'
    reduceMotion: false,
  },
  research: {
    webSearch: true,
    evidenceTransparency: true,
    includeRiskAnalysis: true,
    prominentWhatIf: true,
    showConfidenceMetrics: true,
  },
  notifications: {
    researchUpdates: false,
    securityAlerts: true,
    saveFailureAlerts: true,
    emailAlerts: true,
  },
  privacy: {
    storeQueryHistory: true,
    shareAnalytics: false,
  },
  language: {
    primary: 'English (US)',
    dateFormat: 'YYYY-MM-DD',
    timezone: 'UTC',
  },
  // Backward compatible flat toggles map
  toggles: {
    webSearch: true,
    autoSave: true,
    detailedExplanations: true,
    researchUpdates: false,
  }
};

/**
 * Normalize any theme string to 'Light' | 'Dark' | 'System'
 */
export function normalizeTheme(val) {
  if (!val) return 'Light';
  const lower = String(val).trim().toLowerCase();
  if (lower === 'dark') return 'Dark';
  if (lower === 'light') return 'Light';
  if (lower === 'system') return 'System';
  return 'Light';
}

/**
 * Resolve theme preference against operating system media query
 */
export function resolveTheme(preference) {
  const normalized = normalizeTheme(preference);
  if (normalized === 'System') {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'Dark' : 'Light';
    }
    return 'Light';
  }
  return normalized === 'Dark' ? 'Dark' : 'Light';
}

/**
 * Apply theme to document element and body
 */
export function applyThemeToDOM(themePreference) {
  const resolved = resolveTheme(themePreference);
  if (typeof document === 'undefined') return resolved;
  const root = document.documentElement;
  const body = document.body;
  const isDark = resolved === 'Dark';

  if (isDark) {
    root.classList.add('dark');
    root.setAttribute('data-theme', 'dark');
    if (body) {
      body.classList.add('dark');
      body.setAttribute('data-theme', 'dark');
    }
  } else {
    root.classList.remove('dark');
    root.setAttribute('data-theme', 'light');
    if (body) {
      body.classList.remove('dark');
      body.setAttribute('data-theme', 'light');
      // Clean up any stale inline background left by login page or scripts
      if (body.style.backgroundColor) {
        body.style.backgroundColor = '';
      }
    }
  }
  return resolved;
}

/**
 * Apply accent color variables to DOM root
 */
export function applyAccentToDOM(colorHex) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const match = ACCENT_PALETTE.find(
    (c) => c.hex.toLowerCase() === (colorHex || '').toLowerCase()
  ) || ACCENT_PALETTE[0];

  root.style.setProperty('--color-primary-accent', match.hex);
  root.style.setProperty('--color-accent-hover', match.hover);
  root.style.setProperty('--color-soft-accent', match.soft);
}

/**
 * Apply appearance options to DOM
 */
export function applyAppearanceToDOM(appearance = {}) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (appearance.density === 'compact') {
    root.classList.add('density-compact');
  } else {
    root.classList.remove('density-compact');
  }

  if (appearance.reduceMotion) {
    root.classList.add('reduce-motion');
  } else {
    root.classList.remove('reduce-motion');
  }
}

export function SettingsProvider({ children }) {
  const { token, user } = useAuth();

  // Initialize synchronously from localStorage to prevent flash of wrong theme
  const [settings, setSettings] = useState(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      const explicitTheme = localStorage.getItem(THEME_KEY);
      const explicitAccent = localStorage.getItem(ACCENT_KEY);

      if (cached) {
        const parsed = JSON.parse(cached);
        const resolvedTheme = normalizeTheme(explicitTheme || parsed.theme || DEFAULT_SETTINGS.theme);
        const resolvedAccent = explicitAccent || parsed.accentColor || DEFAULT_SETTINGS.accentColor;

        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          theme: resolvedTheme,
          accentColor: resolvedAccent,
          general: { ...DEFAULT_SETTINGS.general, ...(parsed.general || {}) },
          appearance: { ...DEFAULT_SETTINGS.appearance, ...(parsed.appearance || {}) },
          research: { ...DEFAULT_SETTINGS.research, ...(parsed.research || {}) },
          notifications: { ...DEFAULT_SETTINGS.notifications, ...(parsed.notifications || {}) },
          privacy: { ...DEFAULT_SETTINGS.privacy, ...(parsed.privacy || {}) },
          language: { ...DEFAULT_SETTINGS.language, ...(parsed.language || {}) },
          toggles: { ...DEFAULT_SETTINGS.toggles, ...(parsed.toggles || {}) },
        };
      }
      if (explicitTheme || explicitAccent) {
        return {
          ...DEFAULT_SETTINGS,
          theme: normalizeTheme(explicitTheme || DEFAULT_SETTINGS.theme),
          accentColor: explicitAccent || DEFAULT_SETTINGS.accentColor,
        };
      }
    } catch (e) {
      console.warn('Could not read cached settings:', e);
    }
    return DEFAULT_SETTINGS;
  });

  const [resolvedTheme, setResolvedTheme] = useState(() => resolveTheme(settings.theme));
  const [syncStatus, setSyncStatus] = useState('synced');

  // Immediate DOM styling application
  useEffect(() => {
    const actual = applyThemeToDOM(settings.theme);
    setResolvedTheme(actual);
    applyAccentToDOM(settings.accentColor);
    applyAppearanceToDOM(settings.appearance);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      localStorage.setItem(THEME_KEY, settings.theme);
      localStorage.setItem(ACCENT_KEY, settings.accentColor);
    } catch (e) {
      console.warn('Could not cache settings to localStorage:', e);
    }
  }, [settings.theme, settings.accentColor, settings.appearance]);

  // Listen to OS theme changes when System theme is selected
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    if (settings.theme !== 'System') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleOSThemeChange = () => {
      const active = applyThemeToDOM('System');
      setResolvedTheme(active);
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleOSThemeChange);
      return () => mediaQuery.removeEventListener('change', handleOSThemeChange);
    } else if (mediaQuery.addListener) {
      mediaQuery.addListener(handleOSThemeChange);
      return () => mediaQuery.removeListener(handleOSThemeChange);
    }
  }, [settings.theme]);

  // Save changes to backend
  const persistToBackend = useCallback(async (updatedSettings) => {
    setSyncStatus('syncing');
    try {
      await settingsService.updateSettings(updatedSettings);
      setSyncStatus('synced');
    } catch (err) {
      console.warn('Could not persist settings to backend:', err.message);
      setSyncStatus('error');
    }
  }, []);

  // Load from backend on mount or auth change
  useEffect(() => {
    let isMounted = true;

    const loadRemoteSettings = async () => {
      try {
        setSyncStatus('syncing');
        const remote = await settingsService.getSettings();
        if (isMounted && remote) {
          setSettings((prev) => {
            const explicitLocalTheme = localStorage.getItem(THEME_KEY);
            const normalizedLocal = explicitLocalTheme ? normalizeTheme(explicitLocalTheme) : null;
            const normalizedRemote = remote.theme ? normalizeTheme(remote.theme) : null;

            // Explicit choice on the user device ALWAYS takes precedence over stale server state
            const resolvedThemeValue = normalizedLocal || normalizedRemote || normalizeTheme(prev.theme);

            const merged = {
              ...prev,
              ...remote,
              theme: resolvedThemeValue,
              accentColor: remote.accentColor || prev.accentColor,
              general: { ...prev.general, ...(remote.general || {}) },
              appearance: { ...prev.appearance, ...(remote.appearance || {}) },
              research: { ...prev.research, ...(remote.research || {}) },
              notifications: { ...prev.notifications, ...(remote.notifications || {}) },
              privacy: { ...prev.privacy, ...(remote.privacy || {}) },
              language: { ...prev.language, ...(remote.language || {}) },
              toggles: { ...prev.toggles, ...(remote.toggles || {}) },
            };

            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
              localStorage.setItem(THEME_KEY, merged.theme);
              localStorage.setItem(ACCENT_KEY, merged.accentColor);
            } catch {}

            // Keep server synchronized if user device had explicit choice
            if (normalizedLocal && normalizedLocal !== normalizedRemote) {
              persistToBackend({ theme: normalizedLocal });
            }

            const appliedTheme = applyThemeToDOM(merged.theme);
            setResolvedTheme(appliedTheme);
            applyAccentToDOM(merged.accentColor);
            applyAppearanceToDOM(merged.appearance);
            return merged;
          });
          setSyncStatus('synced');
        }
      } catch (err) {
        console.warn('Remote settings load fallback to local storage:', err.message);
        if (isMounted) setSyncStatus('synced');
      }
    };

    loadRemoteSettings();

    return () => {
      isMounted = false;
    };
  }, [token, user?.id, persistToBackend]);

  // Update theme (Light, Dark, System)
  const setTheme = useCallback((newTheme) => {
    const valid = normalizeTheme(newTheme);
    const actual = applyThemeToDOM(valid);
    setResolvedTheme(actual);

    try {
      localStorage.setItem(THEME_KEY, valid);
    } catch {}

    setSettings((prev) => {
      const next = { ...prev, theme: valid };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      persistToBackend({ theme: valid });
      return next;
    });
  }, [persistToBackend]);

  // Toggle theme between Light and Dark
  const toggleTheme = useCallback(() => {
    setSettings((prev) => {
      const currentResolved = resolveTheme(prev.theme);
      const nextTheme = currentResolved === 'Dark' ? 'Light' : 'Dark';
      const actual = applyThemeToDOM(nextTheme);
      setResolvedTheme(actual);

      try {
        localStorage.setItem(THEME_KEY, nextTheme);
        const next = { ...prev, theme: nextTheme };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        persistToBackend({ theme: nextTheme });
        return next;
      } catch {
        return { ...prev, theme: nextTheme };
      }
    });
  }, [persistToBackend]);

  // Update accent color
  const setAccentColor = useCallback((hex) => {
    applyAccentToDOM(hex);
    try {
      localStorage.setItem(ACCENT_KEY, hex);
    } catch {}

    setSettings((prev) => {
      const next = { ...prev, accentColor: hex };
      persistToBackend({ accentColor: hex });
      return next;
    });
  }, [persistToBackend]);

  // Update general options
  const setGeneralOption = useCallback((key, value) => {
    setSettings((prev) => {
      const updatedGeneral = {
        ...prev.general,
        [key]: value !== undefined ? value : !prev.general[key],
      };
      // Keep legacy toggles in sync
      const updatedToggles = { ...prev.toggles };
      if (key === 'autoSave') updatedToggles.autoSave = updatedGeneral.autoSave;
      if (key === 'explanationDetail') {
        updatedToggles.detailedExplanations = updatedGeneral.explanationDetail === 'detailed';
      }

      const next = { ...prev, general: updatedGeneral, toggles: updatedToggles };
      persistToBackend({ general: updatedGeneral, toggles: updatedToggles });
      return next;
    });
  }, [persistToBackend]);

  // Update appearance options
  const setAppearanceOption = useCallback((key, value) => {
    setSettings((prev) => {
      const updatedAppearance = {
        ...prev.appearance,
        [key]: value !== undefined ? value : !prev.appearance[key],
      };
      applyAppearanceToDOM(updatedAppearance);
      const next = { ...prev, appearance: updatedAppearance };
      persistToBackend({ appearance: updatedAppearance });
      return next;
    });
  }, [persistToBackend]);

  // Update research options
  const setResearchOption = useCallback((key, value) => {
    setSettings((prev) => {
      const updatedResearch = {
        ...prev.research,
        [key]: value !== undefined ? value : !prev.research[key],
      };
      // Keep legacy toggles in sync
      const updatedToggles = { ...prev.toggles };
      if (key === 'webSearch') updatedToggles.webSearch = updatedResearch.webSearch;

      const next = { ...prev, research: updatedResearch, toggles: updatedToggles };
      persistToBackend({ research: updatedResearch, toggles: updatedToggles });
      return next;
    });
  }, [persistToBackend]);

  // Update notification options
  const setNotificationOption = useCallback((key, value) => {
    setSettings((prev) => {
      const updatedNotifications = {
        ...prev.notifications,
        [key]: value !== undefined ? value : !prev.notifications[key],
      };
      // Keep legacy toggles in sync
      const updatedToggles = { ...prev.toggles };
      if (key === 'researchUpdates') updatedToggles.researchUpdates = updatedNotifications.researchUpdates;

      const next = { ...prev, notifications: updatedNotifications, toggles: updatedToggles };
      persistToBackend({ notifications: updatedNotifications, toggles: updatedToggles });
      return next;
    });
  }, [persistToBackend]);

  // Update privacy options
  const setPrivacyOption = useCallback((key, value) => {
    setSettings((prev) => {
      const updatedPrivacy = {
        ...prev.privacy,
        [key]: value !== undefined ? value : !prev.privacy[key],
      };
      const next = { ...prev, privacy: updatedPrivacy };
      persistToBackend({ privacy: updatedPrivacy });
      return next;
    });
  }, [persistToBackend]);

  // Update language options
  const setLanguageOption = useCallback((key, value) => {
    setSettings((prev) => {
      const updatedLanguage = { ...prev.language, [key]: value };
      const next = { ...prev, language: updatedLanguage };
      persistToBackend({ language: updatedLanguage });
      return next;
    });
  }, [persistToBackend]);

  // Backward-compatible toggle helper
  const setToggle = useCallback((key, value) => {
    if (key === 'webSearch') setResearchOption('webSearch', value);
    else if (key === 'autoSave') setGeneralOption('autoSave', value);
    else if (key === 'detailedExplanations') {
      const val = value !== undefined ? value : !settings.general?.explanationDetail === 'detailed';
      setGeneralOption('explanationDetail', val ? 'detailed' : 'concise');
    } else if (key === 'researchUpdates') setNotificationOption('researchUpdates', value);
    else {
      setSettings((prev) => {
        const updatedToggles = {
          ...prev.toggles,
          [key]: value !== undefined ? value : !prev.toggles[key],
        };
        const next = { ...prev, toggles: updatedToggles };
        persistToBackend({ toggles: updatedToggles });
        return next;
      });
    }
  }, [setResearchOption, setGeneralOption, setNotificationOption, persistToBackend, settings.general]);

  // Reset to default
  const resetToDefaults = useCallback(async () => {
    setSettings(DEFAULT_SETTINGS);
    applyThemeToDOM(DEFAULT_SETTINGS.theme);
    applyAccentToDOM(DEFAULT_SETTINGS.accentColor);
    applyAppearanceToDOM(DEFAULT_SETTINGS.appearance);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SETTINGS));
      localStorage.setItem(THEME_KEY, DEFAULT_SETTINGS.theme);
      localStorage.setItem(ACCENT_KEY, DEFAULT_SETTINGS.accentColor);
      await settingsService.resetSettings();
      setSyncStatus('synced');
    } catch {
      setSyncStatus('error');
    }
  }, []);

  const value = {
    settings,
    syncStatus,
    setTheme,
    toggleTheme,
    setAccentColor,
    setGeneralOption,
    setAppearanceOption,
    setResearchOption,
    setNotificationOption,
    setPrivacyOption,
    setLanguageOption,
    setToggle,
    resetToDefaults,
    persistAll: () => persistToBackend(settings),

    // State getters
    theme: settings.theme,
    resolvedTheme,
    isDark: resolvedTheme === 'Dark',
    accentColor: settings.accentColor,
    webSearchEnabled: Boolean(settings.research?.webSearch ?? settings.toggles?.webSearch),
    autoSaveEnabled: Boolean(settings.general?.autoSave ?? settings.toggles?.autoSave),
    detailedExplanationsEnabled: (settings.general?.explanationDetail === 'detailed') || Boolean(settings.toggles?.detailedExplanations),
    defaultDecisionView: settings.general?.defaultDecisionView || 'full',
    confirmBeforeDeleting: Boolean(settings.general?.confirmBeforeDeleting ?? true),
    evidenceTransparencyEnabled: Boolean(settings.research?.evidenceTransparency ?? true),
    riskAnalysisEnabled: Boolean(settings.research?.includeRiskAnalysis ?? true),
    whatIfAnalysisEnabled: Boolean(settings.research?.prominentWhatIf ?? true),
    confidenceMetricsEnabled: Boolean(settings.research?.showConfidenceMetrics ?? true),
    researchUpdatesEnabled: Boolean(settings.notifications?.researchUpdates ?? false),
  };

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}

export default SettingsContext;
