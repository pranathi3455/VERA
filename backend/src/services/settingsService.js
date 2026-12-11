import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import supabase from './supabaseClient.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const SETTINGS_FILE = path.join(DATA_DIR, 'user_settings.json');

export const DEFAULT_SETTINGS = {
  theme: 'Light',
  accentColor: '#7B61FF',
  activeTab: 'General',
  general: {
    autoSave: true,
    explanationDetail: 'detailed',
    defaultDecisionView: 'full',
    confirmBeforeDeleting: true
  },
  appearance: {
    density: 'comfortable',
    reduceMotion: false,
    highContrast: false,
    fontSize: 'medium'
  },
  research: {
    webSearch: true,
    evidenceTransparency: true,
    includeRiskAnalysis: true,
    prominentWhatIf: true,
    showConfidenceMetrics: true
  },
  notifications: {
    researchUpdates: false,
    securityAlerts: true,
    saveFailureAlerts: true,
    emailAlerts: true
  },
  privacy: {
    storeQueryHistory: true,
    shareAnalytics: false,
    retentionDays: 90
  },
  language: {
    primary: 'English (US)',
    dateFormat: 'YYYY-MM-DD',
    timezone: 'UTC'
  },
  toggles: {
    webSearch: true,
    autoSave: true,
    detailedExplanations: true,
    researchUpdates: false
  }
};

/**
 * Ensure the local JSON data store exists
 */
async function ensureStoreExists() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    try {
      await fs.access(SETTINGS_FILE);
    } catch {
      await fs.writeFile(SETTINGS_FILE, JSON.stringify({}, null, 2), 'utf-8');
    }
  } catch (err) {
    console.error('Error ensuring settings store exists:', err);
  }
}

/**
 * Read all settings from local fallback store
 */
async function readLocalStore() {
  await ensureStoreExists();
  try {
    const raw = await fs.readFile(SETTINGS_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

/**
 * Write all settings to local fallback store
 */
async function writeLocalStore(data) {
  await ensureStoreExists();
  try {
    await fs.writeFile(SETTINGS_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing settings to local store:', err);
  }
}

/**
 * Deep merge utility for settings objects
 */
function deepMerge(target, source) {
  const output = { ...target };
  if (source && typeof source === 'object') {
    Object.keys(source).forEach((key) => {
      if (
        source[key] !== null &&
        typeof source[key] === 'object' &&
        !Array.isArray(source[key]) &&
        key in target &&
        typeof target[key] === 'object'
      ) {
        output[key] = deepMerge(target[key], source[key]);
      } else if (source[key] !== undefined) {
        output[key] = source[key];
      }
    });
  }
  return output;
}

/**
 * Retrieve settings for a user
 * @param {string|null} userId
 */
export async function getUserSettings(userId) {
  const userKey = userId || 'guest';

  // 1. Try Supabase if available
  if (supabase && userId) {
    try {
      const { data, error } = await supabase
        .from('user_settings')
        .select('settings')
        .eq('user_id', userId)
        .maybeSingle();

      if (!error && data?.settings) {
        return deepMerge(DEFAULT_SETTINGS, data.settings);
      }
    } catch {
      // Supabase table may not exist yet; fall back gracefully to local file store
    }
  }

  // 2. Read from local store
  const store = await readLocalStore();
  const savedSettings = store[userKey] || store['guest'] || {};
  return deepMerge(DEFAULT_SETTINGS, savedSettings);
}

/**
 * Update and persist settings for a user
 * @param {string|null} userId
 * @param {object} partialSettings
 */
export async function updateUserSettings(userId, partialSettings = {}) {
  const userKey = userId || 'guest';
  const current = await getUserSettings(userId);
  const updated = deepMerge(current, partialSettings);

  // 1. Persist to local JSON store
  const store = await readLocalStore();
  store[userKey] = updated;
  if (userKey !== 'guest') {
    store['guest'] = updated; // also mirror to guest so unauthenticated views stay consistent
  }
  await writeLocalStore(store);

  // 2. Attempt upsert to Supabase if available
  if (supabase && userId) {
    try {
      await supabase
        .from('user_settings')
        .upsert(
          {
            user_id: userId,
            settings: updated,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'user_id' }
        );
    } catch (err) {
      // Graceful fallback if table doesn't exist
      console.warn('Supabase user_settings table not available yet, saved locally:', err.message);
    }
  }

  return updated;
}

/**
 * Reset settings back to system defaults
 * @param {string|null} userId
 */
export async function resetUserSettings(userId) {
  return await updateUserSettings(userId, DEFAULT_SETTINGS);
}
