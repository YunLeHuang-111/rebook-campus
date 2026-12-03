import type { PageDeps } from '../../contracts';
import { ErrorState, LoadingState, PageHeader } from '../../ui';
import { COLLEGES, departmentsOf } from '../../reference/nccu';
import { goBack } from './nav';
import { departmentPath } from './paths';
import { countByDepartment } from './shelf';
import { useListings } from './useListings';
import { t } from '../../i18n';

/** 全部學院與學士班科系（政大 114-2 教學單位清單）。 */
export function DepartmentsPage({ services, navigate }: PageDeps) {
  const [load, retry] = useListings(services, {});
  const counts = load.state === 'done' ? countByDepartment(load.listings) : new Map<string, number>();
  return (
    <div className="buyer-page">
      <PageHeader title="Browse by Department" onBack={() => goBack(navigate, '/')} />
      {load.state === 'loading' && <LoadingState />}
      {load.state === 'error' && <ErrorState message={load.message} code={load.code} onAction={retry} />}
      {COLLEGES.map((c) => (
        <section key={c.id} className="buyer-section" aria-labelledby={`college-${c.id}`}>
          <h2 id={`college-${c.id}`}>{c.name}</h2>
          <ul className="buyer-dept-list">
            {departmentsOf(c.id).map((d) => (
              <li key={d.id}>
                <a href={departmentPath(d.id)} onClick={(e) => { e.preventDefault(); navigate(departmentPath(d.id)); }}>
                  <span>{d.name}</span>
                  <span className="buyer-hint">{counts.get(d.id) ?? 0}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="buyer-hint">{t('Source: NCCU 114-2 teaching-unit list (bachelor programs).')}</p>
    </div>
  );
}
