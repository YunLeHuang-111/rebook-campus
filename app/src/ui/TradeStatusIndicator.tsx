import type { TradeStatus } from '../contracts';
import { Icon, type IconName } from './Icon';

/**
 * 左側交易燈號 — 只表示交易狀態，不是書況。
 * 綠 available＝可購買；黃 reserved＝洽談／保留中；紅 sold＝已售出。永遠同時顯示 icon＋文字。
 */
export const TRADE_STATUS_META: Record<TradeStatus, { label: string; short: string; zh: string; icon: IconName; description: string }> = {
  available: { label: 'Available', short: 'Available', zh: '可購買', icon: 'check', description: 'You can contact the seller to buy this book.' },
  reserved: { label: 'Reserved · in talks', short: 'Reserved', zh: '洽談／保留中', icon: 'pause', description: 'The seller is holding this book for someone. You can still ask, but it may not be available.' },
  sold: { label: 'Sold', short: 'Sold', zh: '已售出', icon: 'close', description: 'This book has been sold. New chats are closed; existing chats stay readable.' },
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
      title={`${meta.label}（${meta.zh}）`}
    >
      <span className="rb-trade__dot" aria-hidden="true">
        <Icon name={meta.icon} size={variant === 'panel' ? 18 : 14} color="#FFFFFF" strokeWidth={2.4} />
      </span>
      <span className="rb-trade__label">
        <span className="sr-only">Trade status: </span>
        {variant === 'inline' ? meta.label : meta.short}
      </span>
    </span>
  );
}
