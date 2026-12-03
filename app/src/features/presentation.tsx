/** Small shared presentation helpers used by the seller and chat features. */
import './presentation.css';
import { locale, t } from '../i18n';

export function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials = parts.length === 0 ? '?' : parts.length === 1
    ? [...parts[0]].slice(0, 2).join('').toUpperCase()
    : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return (
    <span className="feature-avatar" style={{ width: size, height: size, fontSize: Math.round(size / 3) }} aria-hidden="true">
      {initials}
    </span>
  );
}

export function formatListTime(iso: string, now = new Date()): string {
  const date = new Date(iso);
  if (date.toDateString() === now.toDateString()) return date.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', hour12: false });
  const days = Math.floor((now.getTime() - date.getTime()) / 86400000);
  if (days <= 1) return t('1d');
  if (days < 7) return date.toLocaleDateString(locale(), { weekday: 'short' });
  return date.toLocaleDateString(locale(), { month: 'short', day: 'numeric' });
}

export function formatStamp(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const time = date.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', hour12: false });
  if (date.toDateString() === now.toDateString()) return t('Today, {time}', { time });
  return `${date.toLocaleDateString(locale(), { month: 'short', day: 'numeric' })}, ${time}`;
}
