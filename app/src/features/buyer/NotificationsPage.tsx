import { useEffect, useState } from 'react';
import type { PageDeps } from '../../contracts';
import { EmptyState, Icon, LoadingState, PageHeader } from '../../ui';
import { t } from '../../i18n';
import { formatListTime } from '../presentation';
import { bookPath, verifyPath } from './paths';
import { goBack } from './nav';
import { markAllNoticesRead, syncNotices, type Notice } from './notifications';

type Load = { state: 'loading' } | { state: 'signedOut' } | { state: 'done'; items: Notice[] };

/** 通知（首頁小鈴鐺）：新書上架、收藏的書已售出。打開這頁就把通知標成已讀（本次仍以粗體標出新通知）。 */
export function NotificationsPage({ services, navigate }: PageDeps) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });

  useEffect(() => {
    let alive = true;
    syncNotices(services).then((r) => {
      if (!alive) return;
      if (!r) { setLoad({ state: 'signedOut' }); return; }
      setLoad({ state: 'done', items: r.items });
      markAllNoticesRead(r.userId);
    }, () => { if (alive) setLoad({ state: 'done', items: [] }); });
    return () => { alive = false; };
  }, [services]);

  return (
    <div className="buyer-page">
      <PageHeader title="Notifications" onBack={() => goBack(navigate, '/')} backLabel="Back to home" />
      {load.state === 'loading' && <LoadingState />}
      {load.state === 'signedOut' && (
        <EmptyState icon="bell" title="Sign in to get notifications" description="We’ll let you know about new books and when a book you saved is sold." actionLabel="Sign in" onAction={() => navigate(verifyPath('/notifications'))} />
      )}
      {load.state === 'done' && load.items.length === 0 && (
        <EmptyState icon="bell" title="No notifications yet" description="We’ll let you know when new books are listed or a book you saved is sold." actionLabel="Search books" onAction={() => navigate('/search')} />
      )}
      {load.state === 'done' && load.items.length > 0 && (
        <ul className="buyer-notices">
          {load.items.map((n) => {
            const href = bookPath(n.listingId);
            return (
              <li key={n.id}>
                <a className={`buyer-notice${n.read ? '' : ' buyer-notice--new'}`} href={href} onClick={(e) => { e.preventDefault(); navigate(href); }}>
                  <span className={`buyer-notice__icon buyer-notice__icon--${n.kind}`}><Icon name={n.kind === 'favoriteSold' ? 'heart' : 'book'} size={20} color="currentColor" /></span>
                  <span className="buyer-notice__body">
                    <span className="buyer-notice__kind">{t(n.kind === 'favoriteSold' ? 'A book you saved was sold' : 'New book listed')}{!n.read && <span className="sr-only"> ({t('new')})</span>}</span>
                    <span className="buyer-notice__title">{n.title}</span>
                  </span>
                  <span className="buyer-notice__time">{formatListTime(n.at)}</span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
      <p className="buyer-hint">{t('Notifications are checked when you open the app — they are not real-time push messages.')}</p>
    </div>
  );
}
