/**
 * Figma 首頁「Find by Course」「Browse by Department」的實心圖示磚。
 * 圖示依截圖重繪（實心深棕；Popular 火焰用 build_design.py 色票 orange #ED9362）。
 */
import type { ReactNode } from 'react';
import { t } from '../../i18n';

const INK = '#7A5232';
const ORANGE = '#ED9362';

export const TILE_ICONS: Record<string, ReactNode> = {
  allCourses: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path fill={INK} d="M4 12c9-3 19-3 28 3 9-6 19-6 28-3v40c-9-3-19-3-28 3-9-6-19-6-28-3Z" />
      <path fill="#F8E9DA" d="M9 16c7-2 14-1 20 3v29c-6-3-13-4-20-2Zm46 0c-7-2-14-1-20 3v29c6-3 13-4 20-2Z" />
      <path stroke={INK} strokeWidth="2.4" strokeLinecap="round" d="M13 23h12M13 29h12M13 35h12M39 23h12M39 29h12M39 35h12" />
    </svg>
  ),
  required: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path fill={INK} d="M32 10 2 24l30 14 30-14Z" />
      <path fill={INK} d="M14 32v12c0 5 8 9 18 9s18-4 18-9V32l-18 8Z" />
      <path stroke={INK} strokeWidth="3" strokeLinecap="round" d="M56 27v17" />
      <rect x="52" y="42" width="8" height="10" rx="2" fill={INK} />
    </svg>
  ),
  popular: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path fill={ORANGE} d="M33 4c3 10 15 16 15 31a16 16 0 0 1-32 0c0-8 4-13 8-17 0 6 3 9 6 10-2-9 0-17 3-24Z" />
      <path fill="#F8E9DA" d="M32 32c2 5 8 8 8 15a8 8 0 0 1-16 0c0-4 2-7 4-9 0 3 2 5 3 5-1-4 0-8 1-11Z" />
    </svg>
  ),
  MIS: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="10" y="12" width="44" height="30" rx="4" fill={INK} />
      <rect x="15" y="17" width="34" height="20" rx="1.5" fill="#F8E9DA" />
      <path fill={INK} d="M4 46h56l-3 6H7Z" />
    </svg>
  ),
  STAT: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="10" y="36" width="10" height="16" rx="2" fill={INK} />
      <rect x="25" y="24" width="10" height="28" rx="2" fill={INK} />
      <rect x="40" y="10" width="10" height="42" rx="2" fill={INK} />
      <path stroke={INK} strokeWidth="3" strokeLinecap="round" d="M6 56h52" />
    </svg>
  ),
  PSY: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path fill={INK} d="M32 8C17 8 6 17 6 29c0 6 3 11 8 15l-3 11 12-7c3 1 6 1 9 1 15 0 26-9 26-21S47 8 32 8Z" />
      <path fill="#F8E9DA" d="M32 40s-11-6-11-13a6 6 0 0 1 11-3 6 6 0 0 1 11 3c0 7-11 13-11 13Z" />
    </svg>
  ),
  ECON: (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path fill={INK} d="M22 6h20l-5 9H27Z" />
      <path fill={INK} d="M26 16h12c11 6 18 15 18 25 0 10-9 17-24 17S8 51 8 41c0-10 7-19 18-25Z" />
      <text x="32" y="48" textAnchor="middle" fontSize="22" fontWeight="700" fill="#F8E9DA" fontFamily="Inter, sans-serif">$</text>
    </svg>
  ),
};

interface TileProps {
  icon: ReactNode;
  label: string;
  href: string;
  navigate: (path: string) => void;
  size: 'course' | 'dept';
}

export function HomeTile({ icon, label, href, navigate, size }: TileProps) {
  return (
    <a
      className={`buyer-tile buyer-tile--${size}`}
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        navigate(href);
      }}
    >
      <span className="buyer-tile__icon">{icon}</span>
      <span className={`buyer-tile__label${Array.from(t(label)).length > 4 ? ' buyer-tile__label--long' : ''}`}>{t(label)}</span>
    </a>
  );
}

interface SectionHeadingProps {
  id: string;
  title: string;
  seeAllHref: string;
  navigate: (path: string) => void;
}

/** Figma section heading: title left, "See All >" right (accent). */
export function HomeSectionHeading({ id, title, seeAllHref, navigate }: SectionHeadingProps) {
  return (
    <div className="buyer-home-section__heading">
      <h2 id={id}>{t(title)}</h2>
      <a
        href={seeAllHref}
        className="buyer-see-all"
        aria-label={t('See all: {title}', { title: t(title) })}
        onClick={(e) => { e.preventDefault(); navigate(seeAllHref); }}
      >
        {t('See All')} <span aria-hidden="true">›</span>
      </a>
    </div>
  );
}
