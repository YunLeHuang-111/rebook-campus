import { t } from '../i18n';
const COVER_COLORS = ['#08646A', '#394F8F', '#699DB7', '#7A4E8C', '#9B673F'];

function hashIndex(s: string, n: number): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h) % n;
}

export interface BookCoverProps {
  title: string;
  coverUrl?: string | null;
  /** Figma sizes: card 62×80, chat 40×54, detail 100×132 */
  size?: 'sm' | 'md' | 'lg';
}

/** Shared cover + placeholder (契約：缺封面用共用 placeholder). Placeholder mimics design/preview.html `.book`. */
export function BookCover({ title, coverUrl, size = 'md' }: BookCoverProps) {
  if (coverUrl) {
    return <img className={`rb-cover rb-cover--${size}`} src={coverUrl} alt={`Cover of ${title}`} loading="lazy" />;
  }
  return (
    <div className={`rb-cover rb-cover--${size} rb-cover--placeholder`} style={{ background: COVER_COLORS[hashIndex(title, COVER_COLORS.length)] }} role="img" aria-label={t('No cover photo · {title}', { title })}>
      <span>{title}</span>
      <b>ReBook</b>
    </div>
  );
}
