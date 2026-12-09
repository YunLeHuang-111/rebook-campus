import type { CourseUse, Listing } from '../../contracts';
import { BookCover } from '../BookCover';
import { TradeStatusIndicator } from '../TradeStatusIndicator';
import { formatTwd } from '../format';
import { formatEdition } from '../../edition';

export interface BookTileProps {
  listing: Listing;
  href: string;
  navigate: (path: string) => void;
  /** Course record to show under the title (e.g. the one for this department). Default: first. */
  use?: CourseUse;
}

/**
 * 書架陳列用的直式卡片（書店式網格）。交易燈號仍在最左側、書封左邊（契約）。
 * 顯示：書名、版次、課程、價格；細節（老師、學年學期、章節書況）在詳情頁。
 */
export function BookTile({ listing, href, navigate, use }: BookTileProps) {
  const shown = use ?? listing.courseUses[0];
  return (
    <li className={`rb-tile rb-tile--${listing.tradeStatus}`}>
      <a
        className="rb-tile__link"
        href={href}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          e.preventDefault();
          navigate(href);
        }}
      >
        <span className="rb-tile__media">
          <TradeStatusIndicator status={listing.tradeStatus} variant="rail" />
          <BookCover title={listing.title} coverUrl={listing.coverUrl} size="lg" />
        </span>
        <span className="rb-tile__title">{listing.title}</span>
        <span className="rb-tile__meta">{formatEdition(listing.edition)}</span>
        {shown?.courseName.trim() && <span className="rb-tile__course">{shown.courseName}</span>}
        <span className="rb-tile__price">{formatTwd(listing.priceTwd)}</span>
      </a>
    </li>
  );
}
