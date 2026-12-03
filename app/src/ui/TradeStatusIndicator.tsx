import type { TradeStatus } from '../contracts';
import { Icon, type IconName } from './Icon';
import { getLang, t } from '../i18n';

/**
 * 左側交易燈號 — 只表示交易狀態，不是書況。
 * 綠 available＝可購買；黃 reserved＝洽談／保留中；紅 sold＝已售出。永遠同時顯示 icon＋文字。
 */
type Meta = { label: string; short: string; zh: string; icon: IconName; description: string };
/** label／short／description 取值時依目前語言翻譯（getter）；zh 固定為中文 */
function meta(label: string, short: string, zh: string, icon: IconName, description: string): Meta {
  return { get label() { return t(label); }, get short() { return t(short); }, zh, icon, get description() { return t(description); } };
}
export const TRADE_STATUS_META: Record<TradeStatus, Meta> = {
  available: meta('Available', 'Available', '可購買', 'check', 'You can contact the seller to buy this book.'),
  reserved: meta('Reserved · in talks', 'Reserved', '洽談／保留中', 'pause', 'The seller is holding this book for someone. You can still ask, but it may not be available.'),
  sold: meta('Sold', 'Sold', '已售出', 'close', 'This book has been sold. New chats are closed; existing chats stay readable.'),
};

export interface TradeStatusIndicatorProps {
  status: TradeStatus;
  /**
   * rail  = narrow column at the far left of a listing card (left of the cover)
   * panel = taller column at the left of the detail summary
   * inline = small pill for lists / chat summaries
   */
  variant?: 'rail' | 'panel' | 'inline';
}

export function TradeStatusIndicator({ status, variant = 'rail' }: TradeStatusIndicatorProps) {
  const meta = TRADE_STATUS_META[status];
  return (
    <span
      className={`rb-trade rb-trade--${variant} rb-trade--${status}`}
      data-trade-status={status}
      title={getLang() === 'zh-Hant' ? meta.label : `${meta.label}（${meta.zh}）`}
    >
      <span className="rb-trade__dot" aria-hidden="true">
        <Icon name={meta.icon} size={variant === 'panel' ? 18 : 14} color="#FFFFFF" strokeWidth={2.4} />
      </span>
      <span className="rb-trade__label">
        <span className="sr-only">{t('Trade status: ')}</span>
        {variant === 'inline' ? meta.label : meta.short}
      </span>
    </span>
  );
}
