import type { ReactNode } from 'react';
import { Icon } from './Icon';
import { tr, trNode } from '../i18n';

export interface MockNoticeProps {
  children: ReactNode;
  title?: string;
}

/** 醒目的模擬標示：驗證、付款、stub 頁面共用（MVP：任何模擬服務都清楚標示）。 */
export function MockNotice({ title: rawTitle = 'Demo only', children }: MockNoticeProps) {
  const title = tr(rawTitle);
  return (
    <aside className="rb-mock-notice" aria-label={title}>
      <Icon name="info" size={20} color="var(--status-reserved-text)" />
      <div>
        <p className="rb-mock-notice__title">{title}</p>
        <div className="rb-mock-notice__body">{trNode(children)}</div>
      </div>
    </aside>
  );
}
