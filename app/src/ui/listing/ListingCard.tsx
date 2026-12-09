import type { CourseUse, Listing } from '../../contracts';
import type { ReactNode } from 'react';
import { BookCover } from '../BookCover';
import { TradeStatusIndicator } from '../TradeStatusIndicator';
import { formatTwd } from '../format';
import { displayNameOf } from '../people';
import { conditionSummary } from './condition';
import { CourseUseLine } from './CourseUseLine';
import { t } from '../../i18n';
import { formatEdition } from '../../edition';

export interface ListingCardProps {
  listing: Listing;
  /** In-app path the card opens, e.g. /books/:id */
  href: string;
  navigate: (path: string) => void;
  /** CourseUse to highlight (from a search). null + mismatch=true shows a warning. Default: first record. */
  matchedUse?: CourseUse | null;
  /** The query had course filters but no single record matched — show a warning instead of pretending. */
  mismatch?: boolean;
  /** Extra content under the price (e.g. seller controls in a profile). Rendered outside the link. */
  footer?: ReactNode;
  /** li (default, for lists) or div */
  as?: 'li' | 'div';
}

/**
 * Figma "Book / Seller listing" card, extended: [交易燈號 rail | 書封 | 資訊]。
 * 燈號在卡片最左側、書封左邊（契約）。共用：買家搜尋、5 號個人頁、預覽、刊登成功頁。
 */
export function ListingCard({ listing, href, navigate, matchedUse, mismatch, footer, as: Tag = 'li' }: ListingCardProps) {
  const shown = matchedUse ?? listing.courseUses[0] ?? null;
  const others = listing.courseUses.length - (shown ? 1 : 0);
  const seller = displayNameOf(listing.sellerId);

  return (
    <Tag className={`rb-card-listing rb-card-listing--${listing.tradeStatus}`}>
      <a
        className="rb-card-listing__link"
        href={href}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          e.preventDefault();
          navigate(href);
        }}
      >
        <TradeStatusIndicator status={listing.tradeStatus} variant="rail" />
        <BookCover title={listing.title || t('Untitled')} coverUrl={listing.coverUrl} size="md" />
        <div className="rb-card-listing__info">
          <h3 className="rb-card-listing__title">{listing.title || t('Untitled draft')}</h3>
          <p className="rb-card-listing__meta">{listing.edition ? formatEdition(listing.edition) : t('Edition not set')} · {seller}</p>
          {shown ? (
            <CourseUseLine use={shown} matched={Boolean(matchedUse)} />
          ) : (
            <p className="rb-card-listing__meta rb-unknown">{t('Teacher & course not provided')}</p>
          )}
          {mismatch && <p className="rb-card-listing__warn" role="note">{t('No single course record matches all filters')}</p>}
          {others > 0 && <p className="rb-card-listing__meta">{t(others > 1 ? '+{n} more course records' : '+{n} more course record', { n: others })}</p>}
          <p className="rb-card-listing__meta">{conditionSummary(listing)}</p>
          <p className="rb-card-listing__price">{formatTwd(listing.priceTwd)}</p>
        </div>
      </a>
      {footer && <div className="rb-card-listing__footer">{footer}</div>}
    </Tag>
  );
}
