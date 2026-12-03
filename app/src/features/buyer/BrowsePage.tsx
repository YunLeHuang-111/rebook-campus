import { useMemo, useState } from 'react';
import type { Listing, PageDeps } from '../../contracts';
import { BookTile, EmptyState, ErrorState, LoadingState, PageHeader, SelectField } from '../../ui';
import { COLLEGES, REQUIRED_COURSES, getDepartment } from '../../reference/nccu';
import { CourseShelfSection } from './CourseShelfSection';
import { goBack } from './nav';
import { bookPath, departmentPath } from './paths';
import { mostListedCourses, shelvesForDepartment } from './shelf';
import { useListings } from './useListings';
import { t } from '../../i18n';

export interface BrowsePageProps extends PageDeps { collection?: string }

type Sort = 'newest' | 'priceAsc' | 'priceDesc' | 'status';

/** 出售狀況排序：可購買 → 保留中 → 已售出；同狀態內較新的在前 */
const STATUS_ORDER = { available: 0, reserved: 1, sold: 2 } as const;

export function sortListings(ls: Listing[], sort: Sort): Listing[] {
  const a = [...ls];
  if (sort === 'priceAsc') a.sort((x, y) => (x.priceTwd ?? 0) - (y.priceTwd ?? 0));
  else if (sort === 'priceDesc') a.sort((x, y) => (y.priceTwd ?? 0) - (x.priceTwd ?? 0));
  else if (sort === 'status') a.sort((x, y) => STATUS_ORDER[x.tradeStatus] - STATUS_ORDER[y.tradeStatus] || y.updatedAt.localeCompare(x.updatedAt));
  else a.sort((x, y) => y.updatedAt.localeCompare(x.updatedAt));
  return a;
}

/** 首頁「Find by Course」三個方塊的書架頁：All／Required／Popular。 */
export function BrowsePage({ services, navigate, collection = 'all' }: BrowsePageProps) {
  const [sort, setSort] = useState<Sort>('newest');
  const [college, setCollege] = useState('');
  const [load, retry] = useListings(services, college ? { college } : {});
  const kind = collection === 'required' || collection === 'popular' ? collection : 'all';
  const title = kind === 'required' ? 'Required Courses' : kind === 'popular' ? 'Popular Courses' : 'All Courses';

  const sorted = useMemo(() => (load.state === 'done' ? sortListings(load.listings, sort) : []), [load, sort]);

  return (
    <div className="buyer-page">
      <PageHeader title={title} onBack={() => goBack(navigate, '/')} />
      {load.state === 'loading' && <LoadingState label="Loading books…" />}
      {load.state === 'error' && <ErrorState message={load.message} code={load.code} onAction={retry} />}

      {kind === 'all' && (
        <>
          <div className="buyer-two">
            <SelectField label="College" value={college} onChange={setCollege} placeholder="All colleges" options={COLLEGES.map((c) => ({ value: c.id, label: c.name }))} />
            <SelectField label="Sort" value={sort} onChange={(v) => setSort(v as Sort)} options={[{ value: 'newest', label: 'Newest' }, { value: 'priceAsc', label: 'Price: low to high' }, { value: 'priceDesc', label: 'Price: high to low' }, { value: 'status', label: 'Status: available, reserved, sold' }]} />
          </div>
          {load.state === 'done' && <p className="buyer-hint" aria-live="polite">{t(sorted.length === 1 ? '{n} book' : '{n} books', { n: sorted.length })}</p>}
          {load.state === 'done' && sorted.length === 0 && <EmptyState title="No books here yet" actionLabel="Sell a book" onAction={() => navigate('/sell')} />}
          {sorted.length > 0 && (
            <ul className="rb-shelf">{sorted.map((l) => <BookTile key={l.id} listing={l} href={bookPath(l.id)} navigate={navigate} />)}</ul>
          )}
        </>
      )}

      {kind === 'required' && load.state === 'done' && (
        <>
          <p className="buyer-hint">{t('Books for required courses, by department. Only departments whose required list we’ve entered are shown.')}</p>
          {REQUIRED_COURSES.map((r) => {
            const dept = getDepartment(r.departmentId);
            const shelves = shelvesForDepartment(r.departmentId, load.listings).required.filter((s) => s.items.length > 0);
            if (!dept || shelves.length === 0) return null;
            return (
              <section key={r.departmentId} className="buyer-section" aria-label={dept.name}>
                <div className="buyer-section__heading">
                  <h2>{dept.name}</h2>
                  <a className="buyer-link" href={departmentPath(dept.id)} onClick={(e) => { e.preventDefault(); navigate(departmentPath(dept.id)); }}>{t('See all')} ›</a>
                </div>
                {shelves.map((s) => <CourseShelfSection key={s.key} shelf={s} navigate={navigate} />)}
              </section>
            );
          })}
        </>
      )}

      {kind === 'popular' && load.state === 'done' && (
        <>
          <p className="buyer-hint">{t('“Popular” here means the courses with the most books listed right now — not views or sales.')}</p>
          {mostListedCourses(load.listings).map((s) => (
            <CourseShelfSection key={s.key} shelf={s} navigate={navigate} subtitle={getDepartment(s.departmentId)?.name} />
          ))}
        </>
      )}
    </div>
  );
}
