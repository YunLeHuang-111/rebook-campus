import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { Listing, PageDeps, TradeStatus } from '../../contracts';
import {
  Button, Chip, EmptyState, ErrorState, Icon, ListingCard, LoadingState, SEMESTER_LABEL, SelectField, TextField,
  TRADE_STATUS_META, departmentLabel, formatTwd,
} from '../../ui';
import { COLLEGES, DEPARTMENTS, getCollege, getDepartment, requiredCoursesOf } from '../../reference/nccu';
import { findMatchingCourseUse, hasCourseConditions, searchListings, type BuyerQuery } from './matching';
import { bookPath } from './paths';
import { parseSearchQuery, rememberLastQuery, searchPath } from './queryParams';
import { t } from '../../i18n';
import { formatEdition, isNumericEdition } from '../../edition';

export interface SearchPageProps extends PageDeps {
  /** location.search passed by App (e.g. "?teacher=…&year=115") */
  search?: string;
}

const PRICE_CEILING = 2000;
const PRICE_STEP = 50;

interface Draft {
  keyword: string;
  college: string;
  department: string;
  teacherName: string;
  courseName: string;
  edition: string;
  minPrice: number;
  maxPrice: number; // PRICE_CEILING = no upper limit
  tradeStatus: '' | TradeStatus;
}

function toDraft(q: BuyerQuery): Draft {
  return {
    keyword: q.keyword ?? '',
    college: q.college ?? getDepartment(q.department)?.collegeId ?? '',
    department: q.department ?? '',
    teacherName: q.teacherName ?? '',
    courseName: q.courseName ?? '',
    edition: q.edition ?? '',
    minPrice: Math.min(q.minPrice ?? 0, PRICE_CEILING),
    maxPrice: q.maxPrice !== undefined ? Math.min(q.maxPrice, PRICE_CEILING) : PRICE_CEILING,
    tradeStatus: q.tradeStatus ?? '',
  };
}

function toQuery(d: Draft): BuyerQuery {
  const q: BuyerQuery = {};
  if (d.keyword.trim()) q.keyword = d.keyword.trim();
  // 有科系時學院由科系決定，只送 department；只選學院時送 college
  if (d.department) q.department = d.department;
  else if (d.college) q.college = d.college;
  if (d.teacherName.trim()) q.teacherName = d.teacherName.trim();
  if (d.courseName.trim()) q.courseName = d.courseName.trim();
  if (d.edition) q.edition = d.edition;
  if (d.minPrice > 0) q.minPrice = d.minPrice;
  if (d.maxPrice < PRICE_CEILING) q.maxPrice = d.maxPrice;
  if (d.tradeStatus) q.tradeStatus = d.tradeStatus;
  return q;
}

interface Facets { teachers: string[]; courses: string[]; years: number[]; editions: string[] }

function collectFacets(listings: Listing[]): Facets {
  const teachers = new Set<string>(), courses = new Set<string>(), years = new Set<number>(), editions = new Set<string>();
  for (const l of listings) {
    if (isNumericEdition(l.edition)) editions.add(l.edition.trim());
    for (const u of l.courseUses) {
      if (u.teacherName.trim()) teachers.add(u.teacherName.trim());
      if (u.courseName.trim()) courses.add(u.courseName.trim());
      if (u.academicYear !== null) years.add(u.academicYear);
      if (isNumericEdition(u.edition)) editions.add(u.edition.trim());
    }
  }
  const zh = (a: string, b: string) => a.localeCompare(b, 'zh-Hant');
  return { teachers: [...teachers].sort(zh), courses: [...courses].sort(zh), years: [...years].sort((a, b) => b - a), editions: [...editions].sort(zh) };
}

/** Human-readable active filters, each removable. */
function activeFilters(q: BuyerQuery): { key: keyof BuyerQuery | 'price'; label: string }[] {
  const out: { key: keyof BuyerQuery | 'price'; label: string }[] = [];
  if (q.keyword) out.push({ key: 'keyword', label: `“${q.keyword}”` });
  if (q.college) out.push({ key: 'college', label: t('College: {name}', { name: getCollege(q.college)?.name ?? q.college }) });
  if (q.department) out.push({ key: 'department', label: t('Dept: {name}', { name: departmentLabel(q.department) }) });
  if (q.teacherName) out.push({ key: 'teacherName', label: t('Teacher: {name}', { name: q.teacherName }) });
  if (q.courseName) out.push({ key: 'courseName', label: t('Course: {name}', { name: q.courseName }) });
  if (q.academicYear !== undefined) out.push({ key: 'academicYear', label: t('AY {year}', { year: q.academicYear }) });
  if (q.semester) out.push({ key: 'semester', label: SEMESTER_LABEL[q.semester] });
  if (q.edition) out.push({ key: 'edition', label: q.edition });
  if (q.minPrice !== undefined || q.maxPrice !== undefined) {
    out.push({ key: 'price', label: `${formatTwd(q.minPrice ?? 0)} – ${q.maxPrice !== undefined ? formatTwd(q.maxPrice) : t('any')}` });
  }
  if (q.tradeStatus) out.push({ key: 'tradeStatus', label: TRADE_STATUS_META[q.tradeStatus].label });
  return out;
}

type Load = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'done'; listings: Listing[] };

export function SearchPage({ services, navigate, search = '' }: SearchPageProps) {
  const query = useMemo(() => parseSearchQuery(search), [search]);
  const [draft, setDraft] = useState<Draft>(() => toDraft(query));
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [facets, setFacets] = useState<Facets>({ teachers: [], courses: [], years: [], editions: [] });
  const [reloadKey, setReloadKey] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // URL changed (apply, back/forward) → sync form and fetch
  useEffect(() => { setDraft(toDraft(query)); }, [query]);

  useEffect(() => {
    let alive = true;
    setLoad({ state: 'loading' });
    rememberLastQuery(query);
    searchListings(services, query).then((r) => {
      if (!alive) return;
      if (r.ok) setLoad({ state: 'done', listings: r.data });
      else setLoad({ state: 'error', message: r.error.message, code: r.error.code });
    });
    return () => { alive = false; };
  }, [services, query, reloadKey]);

  // Suggestions from the published catalog (no teacher directory exists yet → demo catalog).
  useEffect(() => {
    let alive = true;
    services.catalog.search({}).then((r) => { if (alive && r.ok) setFacets(collectFacets(r.data)); });
    return () => { alive = false; };
  }, [services]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  function apply(e?: FormEvent) {
    e?.preventDefault();
    navigate(searchPath(toQuery(draft)));
  }

  function removeFilter(key: keyof BuyerQuery | 'price') {
    const next = { ...query };
    if (key === 'price') { delete next.minPrice; delete next.maxPrice; } else delete next[key];
    navigate(searchPath(next));
  }

  const filters = activeFilters(query);
  const exact = hasCourseConditions(query);
  const deptOptions = DEPARTMENTS.filter((d) => !draft.college || d.collegeId === draft.college).map((d) => ({ value: d.id, label: d.name }));
  const courseSuggestions = [...new Set([...(requiredCoursesOf(draft.department)?.courses ?? []), ...facets.courses])];
  const editionOptions = [...new Set([...facets.editions, ...(query.edition && isNumericEdition(query.edition) ? [query.edition] : [])])];

  return (
    <div className="buyer-page">
      <form className="buyer-search-header" role="search" onSubmit={apply}>
        <button type="button" className="rb-icon-button" aria-label={t('Back to home')} onClick={() => navigate('/')}>
          <Icon name="back" />
        </button>
        <TextField
          label="Book title"
          hideLabel
          shape="pill"
          icon="search"
          type="search"
          placeholder="Book title (or author, course)"
          value={draft.keyword}
          onChange={(v) => set('keyword', v)}
          enterKeyHint="search"
          maxLength={200}
          className="buyer-grow"
        />
      </form>

      <form className="buyer-filters" data-open={filtersOpen} onSubmit={apply} aria-labelledby="refine-heading">
        <div className="buyer-filters__heading">
          <h2 id="refine-heading">{t('Refine your search')}</h2>
          <div className="buyer-filters__actions">
            <Button type="button" variant="text" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen}>
              {filtersOpen ? 'Hide filters' : 'More filters'}
            </Button>
            <Button type="button" variant="text" onClick={() => setDraft(toDraft({}))}>Reset</Button>
          </div>
        </div>
        <p className="buyer-hint">{t('Teacher and course are optional. When you fill several, they must match the same course record. Year and semester are shown on each book’s page.')}</p>

        <div className="buyer-two">
          <SelectField
            label="College"
            value={draft.college}
            onChange={(v) => setDraft((d) => ({ ...d, college: v, department: getDepartment(d.department)?.collegeId === v ? d.department : '' }))}
            placeholder="All colleges"
            options={COLLEGES.map((c) => ({ value: c.id, label: c.name }))}
          />
          <SelectField
            label="Department"
            value={draft.department}
            onChange={(v) => setDraft((d) => ({ ...d, department: v, college: getDepartment(v)?.collegeId ?? d.college }))}
            placeholder="All departments"
            options={deptOptions}
          />
        </div>
        <TextField label="Teacher (optional)" value={draft.teacherName} onChange={(v) => set('teacherName', v)} list="buyer-teachers" maxLength={100} autoComplete="off" />
        <datalist id="buyer-teachers">{facets.teachers.map((t) => <option key={t} value={t} />)}</datalist>
        <TextField label="Course (optional)" value={draft.courseName} onChange={(v) => set('courseName', v)} list="buyer-courses" maxLength={100} autoComplete="off" hint={requiredCoursesOf(draft.department) ? 'Suggestions include this department’s required courses' : undefined} />
        <datalist id="buyer-courses">{courseSuggestions.map((c) => <option key={c} value={c} />)}</datalist>
        <TextField
          label="Book edition"
          value={draft.edition}
          onChange={(v) => set('edition', v.replace(/[^\d]/g, ''))}
          list="buyer-editions"
          placeholder="Any edition"
          inputMode="numeric"
          maxLength={100}
          autoComplete="off"
        />
        <datalist id="buyer-editions">{editionOptions.map((e) => <option key={e} value={e} label={formatEdition(e)} />)}</datalist>

        <PriceRange min={draft.minPrice} max={draft.maxPrice} onChange={(min, max) => setDraft((d) => ({ ...d, minPrice: min, maxPrice: max }))} />

        <fieldset className="buyer-chips">
          <legend>{t('Trade status')}</legend>
          <Chip selected={draft.tradeStatus === ''} onClick={() => set('tradeStatus', '')}>Any</Chip>
          {(['available', 'reserved', 'sold'] as TradeStatus[]).map((s) => (
            <Chip key={s} selected={draft.tradeStatus === s} onClick={() => set('tradeStatus', s)}>{TRADE_STATUS_META[s].short}</Chip>
          ))}
        </fieldset>

        <Button type="submit" fullWidth>Apply filters</Button>
      </form>

      <section aria-labelledby="results-heading" className="buyer-results">
        <div className="buyer-results__heading">
          <h2 id="results-heading" aria-live="polite">
            {load.state === 'done' ? t(load.listings.length === 1 ? '{n} book found' : '{n} books found', { n: load.listings.length }) : t('Results')}
          </h2>
          {filters.length > 0 && <Button variant="text" onClick={() => navigate('/search')}>Clear filters</Button>}
        </div>

        {filters.length > 0 && (
          <ul className="buyer-active-filters" aria-label={t('Active filters')}>
            {filters.map((f) => (
              <li key={f.key}>
                <button type="button" onClick={() => removeFilter(f.key)} aria-label={t('Remove filter {label}', { label: f.label })}>
                  <span>{f.label}</span><Icon name="close" size={14} color="currentColor" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {exact && load.state === 'done' && load.listings.length > 0 && (
          <p className="buyer-hint">{t('Showing books whose seller-reported course record matches every course filter. Sellers report this; it is not an official teacher list.')}</p>
        )}

        {load.state === 'loading' && <LoadingState label="Searching…" />}
        {load.state === 'error' && <ErrorState message={load.message} code={load.code} onAction={() => setReloadKey((k) => k + 1)} />}
        {load.state === 'done' && load.listings.length === 0 && (
          <EmptyState
            title="No exact match"
            description={exact
              ? 'No listing has one course record matching all of these filters. Try removing the year, semester or edition.'
              : 'No published listing matches these filters.'}
            actionLabel={filters.length ? 'Clear filters' : undefined}
            onAction={filters.length ? () => navigate('/search') : undefined}
          />
        )}
        {load.state === 'done' && load.listings.length > 0 && (
          <ul className="buyer-list">
            {load.listings.map((l) => {
              const matched = exact ? findMatchingCourseUse(l, query) : undefined;
              return (
                <ListingCard
                  key={l.id} listing={l} href={bookPath(l.id)} navigate={navigate}
                  matchedUse={matched} mismatch={exact && !matched}
                />
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function PriceRange({ min, max, onChange }: { min: number; max: number; onChange: (min: number, max: number) => void }) {
  const left = (min / PRICE_CEILING) * 100;
  const right = 100 - (max / PRICE_CEILING) * 100;
  return (
    <fieldset className="buyer-range">
      <legend className="buyer-range__heading">
        <span>{t('Price range')}</span>
        <output>{formatTwd(min)} – {max >= PRICE_CEILING ? `${formatTwd(PRICE_CEILING)}+` : formatTwd(max)}</output>
      </legend>
      <div className="buyer-range__rails">
        <div className="buyer-range__track" />
        <div className="buyer-range__fill" style={{ left: `calc(${left}% * .9 + 5%)`, right: `calc(${right}% * .9 + 5%)` }} />
        <input
          type="range" min={0} max={PRICE_CEILING} step={PRICE_STEP} value={min}
          aria-label={t('Minimum price')}
          aria-valuetext={formatTwd(min)}
          onChange={(e) => onChange(Math.min(Number(e.target.value), max - PRICE_STEP), max)}
        />
        <input
          type="range" min={0} max={PRICE_CEILING} step={PRICE_STEP} value={max}
          aria-label={t('Maximum price')}
          aria-valuetext={max >= PRICE_CEILING ? t('No maximum') : formatTwd(max)}
          onChange={(e) => onChange(min, Math.max(Number(e.target.value), min + PRICE_STEP))}
        />
      </div>
      <div className="buyer-range__limits"><span>{formatTwd(0)}</span><span>{formatTwd(PRICE_CEILING)}+</span></div>
    </fieldset>
  );
}
