import { request } from '../utils/apiClient';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

function getAuthHeaders() {
  const token = localStorage.getItem('vera_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export const settingsService = {
  async getSettings() {
    return await request(`${API_BASE}/api/settings`, {
      method: 'GET',
      headers: getAuthHeaders()
    });
  },

  async updateSettings(partialSettings) {
    return await request(`${API_BASE}/api/settings`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(partialSettings)
    });
  },

  async resetSettings() {
    return await request(`${API_BASE}/api/settings/reset`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
  },

  /**
   * Apply theme to DOM
   */
  applyTheme(theme) {
    const root = document.documentElement;
    const isDark =
      theme === 'Dark' ||
      (theme === 'System' && window.matchMedia('(prefers-color-scheme: dark)').matches);

    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  },

  /**
   * Apply accent color to DOM custom CSS variables
   */
  applyAccentColor(hex) {
    if (!hex) return;
    const root = document.documentElement;
    root.style.setProperty('--color-primary-accent', hex);
    root.style.setProperty('--vera-accent', hex);
    root.style.setProperty('--color-soft-accent', `${hex}1A`); // 10% opacity
  }
};
