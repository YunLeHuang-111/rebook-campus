import { useEffect, useState } from 'react';
import type { Listing, PageDeps } from '../../contracts';
import { EmptyState, ErrorState, Icon, ListingCard, LoadingState, TextField } from '../../ui';
import { HomeSectionHeading, HomeTile, TILE_ICONS } from './HomeTiles';
import { DEPT_ICONS, DEPT_SHORT, pickDepartmentTiles } from './DeptIcons';
import { bookPath, departmentPath } from './paths';
import { searchPath } from './queryParams';
import { loadPreferences } from './preferences';
import { getDepartment } from '../../reference/nccu';
import { getLang, t } from '../../i18n';
import { useUnreadNotices } from './notifications';

type Load = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'done'; listings: Listing[] };

/** Figma 首頁（iPhone 16 & 17 Pro - 1 截圖）：標題＋鈴鐺、搜尋、Find by Course、Browse by Department、教科書卡片。 */

export function HomePage({ services, navigate }: PageDeps) {
  const [keyword, setKeyword] = useState('');
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);
  const myDept = getDepartment(loadPreferences()?.departmentId);
  const notices = useUnreadNotices(services);
  // 依科系瀏覽：第一格是自己的科系，其餘三格每次打開首頁隨機
  const [deptTiles] = useState(() => pickDepartmentTiles(myDept?.id));

  useEffect(() => {
    let alive = true;
    setLoad({ state: 'loading' });
    services.catalog.search({}).then((r) => {
      if (!alive) return;
      if (r.ok) setLoad({ state: 'done', listings: [...r.data].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4) });
      else setLoad({ state: 'error', message: r.error.message, code: r.error.code });
    });
    return () => { alive = false; };
  }, [services, reloadKey]);

  return (
    <div className="buyer-page buyer-home">
      <header className="buyer-home-header">
        <h1 className="buyer-home-title">ReBook NCCU</h1>
        {/* 通知：新書上架、收藏的書已售出（notifications.ts）；數字是未讀通知數 */}
        <button
          type="button" className="rb-icon-button buyer-bell"
          aria-label={notices > 0 ? t('Notifications, {n} new', { n: notices }) : t('Notifications')}
          onClick={() => navigate('/notifications')}
        >
          <Icon name="bell" size={30} color="var(--color-ink)" strokeWidth={1.9} />
          {notices > 0 && <span className="rb-count-badge buyer-bell__badge" aria-hidden="true">{notices > 99 ? '99+' : notices}</span>}
        </button>
      </header>

      <form role="search" onSubmit={(e) => { e.preventDefault(); navigate(searchPath({ keyword: keyword.trim() || undefined })); }}>
        <TextField
          label="Search books" hideLabel shape="pill" icon="search" type="search"
          placeholder="search by title, course or teacher" value={keyword} onChange={setKeyword} maxLength={200} enterKeyHint="search"
        />
      </form>

      <section aria-labelledby="home-course" className="buyer-home-section">
        <HomeSectionHeading id="home-course" title="Find by Course" seeAllHref="/browse" navigate={navigate} />
        <div className="buyer-tiles buyer-tiles--3">
          <HomeTile size="course" icon={TILE_ICONS.allCourses} label="All Courses" href="/browse" navigate={navigate} />
          <HomeTile size="course" icon={TILE_ICONS.required} label="Required Courses" href="/browse/required" navigate={navigate} />
          <HomeTile size="course" icon={TILE_ICONS.popular} label="Popular Courses" href="/browse/popular" navigate={navigate} />
        </div>
      </section>

      <section aria-labelledby="home-dept" className="buyer-home-section">
        <HomeSectionHeading id="home-dept" title="Browse by Department" seeAllHref="/departments" navigate={navigate} />
        {myDept && (
          <a className="buyer-your-dept" href={departmentPath(myDept.id)} onClick={(e) => { e.preventDefault(); navigate(departmentPath(myDept.id)); }}>
            <Icon name="cap" size={18} color="currentColor" /> {t('Your department: {name}', { name: myDept.name })} ›
          </a>
        )}
        <div className="buyer-tiles buyer-tiles--4">
          {deptTiles.map((id) => (
            <HomeTile
              key={id} size="dept" icon={DEPT_ICONS[id]} href={departmentPath(id)} navigate={navigate}
              label={DEPT_SHORT[id]?.[getLang() === 'zh-Hant' ? 'zh' : 'en'] ?? getDepartment(id)?.name ?? id}
            />
          ))}
        </div>
      </section>

      <section aria-labelledby="home-books" className="buyer-home-section">
        <HomeSectionHeading id="home-books" title="Latest Textbooks" seeAllHref="/browse" navigate={navigate} />
        {load.state === 'loading' && <LoadingState />}
        {load.state === 'error' && <ErrorState message={load.message} code={load.code} onAction={() => setReloadKey((k) => k + 1)} />}
        {load.state === 'done' && load.listings.length === 0 && (
          <EmptyState title="No books listed yet" description="Be the first to list a course book." actionLabel="Sell a book" onAction={() => navigate('/sell')} />
        )}
        {load.state === 'done' && load.listings.length > 0 && (
          <ul className="buyer-list">{load.listings.map((l) => <ListingCard key={l.id} listing={l} href={bookPath(l.id)} navigate={navigate} />)}</ul>
        )}
        <a className="buyer-link" href="/condition-guide" onClick={(e) => { e.preventDefault(); navigate('/condition-guide'); }}>
          <Icon name="info" size={16} color="currentColor" />&nbsp;{t('What do the left lights and chapter conditions mean?')}
        </a>
      </section>
    </div>
  );
}
