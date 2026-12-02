/** 4 號設計原型共用：標示、頭像縮寫、時間格式。原型不是正式實作，正式頁由 5 號負責。 */
import { Icon } from '../ui';

export function PrototypeBanner({ feature, owner = 5 }: { feature: string; owner?: 5 | 6 }) {
  return (
    <p className="proto-banner" role="note">
      <Icon name="info" size={14} color="currentColor" />
      Design prototype by role 4 · role {owner} builds the real page ({feature})
    </p>
  );
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return [...parts[0]].slice(0, 2).join('').toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  return (
    <span className="proto-avatar" style={{ width: size, height: size, fontSize: Math.round(size / 3) }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

/** Figma inbox: "14:32" today, "1d", weekday within a week, else date. */
export function formatListTime(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const days = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (days <= 1) return '1d';
  if (days < 7) return d.toLocaleDateString('en-US', { weekday: 'short' });
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** Figma chat timestamp: "Today, 14:20". */
export function formatStamp(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === now.toDateString()) return `Today, ${time}`;
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${time}`;
}

/** 「無已知瑕疵」的保存方式：defects 只含此字串（待 5 確認正式表示法）。 */
export const NO_KNOWN_DEFECTS = 'No known defects';
