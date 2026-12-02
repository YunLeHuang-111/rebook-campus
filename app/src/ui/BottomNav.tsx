import { Icon, type IconName } from './Icon';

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
}

/** Figma "Bottom navigation": 5 tabs, 27px icons, white bar with top divider. Rendered once by App. */
export function BottomNav({ active, navigate }: BottomNavProps) {
  return (
    <nav className="rb-bottom-nav" aria-label="Main">
      {TABS.map((t) => {
        const isActive = t.key === active;
        return (
          <a
            key={t.key}
            href={t.path}
            className={['rb-bottom-nav__tab', isActive && 'rb-bottom-nav__tab--active'].filter(Boolean).join(' ')}
            aria-current={isActive ? 'page' : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              e.preventDefault();
              navigate(t.path);
            }}
          >
            <Icon name={t.icon} size={27} color={isActive ? 'var(--color-brand)' : 'var(--color-accent)'} />
            <span>{t.label}</span>
          </a>
        );
      })}
    </nav>
  );
}
