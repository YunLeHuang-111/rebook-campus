import { Icon, type IconName } from './Icon';
import { t, tr } from '../i18n';

const tr2 = (key: string, n: number) => t(key, { n });

function scrollToTop() {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  // 焦點移到頁面標題，讓鍵盤與螢幕閱讀器使用者也回到開頭
  const heading = document.querySelector<HTMLElement>('.app-main h1');
  if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
}

export type NavTab = 'home' | 'search' | 'sell' | 'chat' | 'profile';

const TABS: { key: NavTab; label: string; icon: IconName; path: string }[] = [
  { key: 'home', label: 'Home', icon: 'home', path: '/' },
  { key: 'search', label: 'Search', icon: 'search', path: '/search' },
  { key: 'sell', label: 'Sell', icon: 'plus', path: '/sell' },
  { key: 'chat', label: 'Chat', icon: 'chat', path: '/messages' },
  { key: 'profile', label: 'Profile', icon: 'user', path: '/profile' },
];

export interface BottomNavProps {
  active: NavTab | null;
  navigate: (path: string) => void;
  /** 分頁上的數字徽章（例如聊聊的未讀數）；0 或未填不顯示 */
  badges?: Partial<Record<NavTab, number>>;
}

/** Figma "Bottom navigation": 5 tabs, 27px icons, white bar with top divider. Rendered once by App. */
export function BottomNav({ active, navigate, badges }: BottomNavProps) {
  return (
    <nav className="rb-bottom-nav" aria-label={t('Main')}>
      {TABS.map((t) => {
        const isActive = t.key === active;
        const count = badges?.[t.key] ?? 0;
        return (
          <a
            key={t.key}
            href={t.path}
            className={['rb-bottom-nav__tab', isActive && 'rb-bottom-nav__tab--active'].filter(Boolean).join(' ')}
            aria-current={isActive ? 'page' : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              e.preventDefault();
              // 已經在這個分頁的首頁時再點一次：捲回最上面（不重新載入，保留搜尋條件等狀態）
              if (window.location.pathname === t.path) { scrollToTop(); return; }
              navigate(t.path);
            }}
          >
            <span className="rb-bottom-nav__icon">
              <Icon name={t.icon} size={27} color={isActive ? 'var(--color-brand)' : 'var(--color-accent)'} />
              {count > 0 && <span className="rb-count-badge rb-bottom-nav__badge" aria-hidden="true">{count > 99 ? '99+' : count}</span>}
            </span>
            <span>{tr(t.label)}</span>
            {count > 0 && <span className="sr-only">{tr2('{n} unread', count)}</span>}
          </a>
        );
      })}
    </nav>
  );
}
