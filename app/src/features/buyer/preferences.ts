/** 個人化偏好（Figma 02）。4 號自己的 localStorage key；只存在本機。 */
export interface BuyerPreferences { departmentId: string; interests: string[]; savedAt: string }

const KEY = 'rebook.buyer.prefs';

export const INTEREST_OPTIONS = [
  { id: 'required', label: 'Required' },
  { id: 'general', label: 'General Ed' },
  { id: 'languages', label: 'Languages' },
  { id: 'business', label: 'Business' },
  { id: 'social', label: 'Social Science' },
  { id: 'literature', label: 'Literature' },
] as const;

export function loadPreferences(): BuyerPreferences | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as BuyerPreferences;
    return typeof p.departmentId === 'string' && Array.isArray(p.interests) ? p : null;
  } catch { return null; }
}

export function savePreferences(p: Omit<BuyerPreferences, 'savedAt'>): boolean {
  try { localStorage.setItem(KEY, JSON.stringify({ ...p, savedAt: new Date().toISOString() })); return true; } catch { return false; }
}
