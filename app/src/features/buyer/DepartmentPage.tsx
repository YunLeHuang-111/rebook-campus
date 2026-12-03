import { useState } from 'react';
import type { PageDeps } from '../../contracts';
import { Chip, EmptyState, ErrorState, LoadingState, MockNotice, PageHeader } from '../../ui';
import { getCollege, getDepartment, requiredCoursesOf } from '../../reference/nccu';
import { CourseShelfSection } from './CourseShelfSection';
import { goBack } from './nav';
import { searchPath } from './queryParams';
import { shelvesForDepartment } from './shelf';
import { useListings } from './useListings';
import { t } from '../../i18n';

export interface DepartmentPageProps extends PageDeps { departmentId: string }

/** 科系書架：依該系必修／選修課程陳列所需書籍。必修清單取自公開課程地圖；選修＝賣家填報的其他課程。 */
export function DepartmentPage({ services, navigate, departmentId }: DepartmentPageProps) {
  const dept = getDepartment(departmentId);
  const [tab, setTab] = useState<'required' | 'elective'>('required');
  const [load, retry] = useListings(services, { department: dept?.id ?? departmentId });

  if (!dept) {
    return (
      <div className="buyer-page">
        <PageHeader title="Department" onBack={() => goBack(navigate, '/departments')} />
        <EmptyState title="Department not found" actionLabel="All departments" onAction={() => navigate('/departments')} />
      </div>
    );
  }

  const college = getCollege(dept.collegeId);
  const list = requiredCoursesOf(dept.id);

  return (
    <div className="buyer-page">
      <PageHeader title={dept.name} onBack={() => goBack(navigate, '/')} />
      <p className="buyer-hint buyer-center">{college?.name}{dept.short ? ` · ${dept.short}` : ''}</p>

      <div className="buyer-tabs" role="group" aria-label={t('Course type')}>
        <Chip selected={tab === 'required'} onClick={() => setTab('required')}>{t('Required')}</Chip>
        <Chip selected={tab === 'elective'} onClick={() => setTab('elective')}>{t('Elective')}</Chip>
      </div>

      {load.state === 'loading' && <LoadingState label="Loading books…" />}
      {load.state === 'error' && <ErrorState message={load.message} code={load.code} onAction={retry} />}
      {load.state === 'done' && (() => {
        const { required, elective } = shelvesForDepartment(dept.id, load.listings);
        if (tab === 'required') {
          if (!list) {
            return (
              <MockNotice title="Required-course list not entered yet">
                <p>{t('We haven’t entered {name}’s required courses. Check the Elective tab for books sellers listed under this department, or the official required-course table from the registrar.', { name: dept.name })}</p>
              </MockNotice>
            );
          }
          const withBooks = required.filter((s) => s.items.length > 0);
          const empty = required.filter((s) => s.items.length === 0);
          return (
            <>
              {withBooks.length === 0 && <EmptyState title="No books for required courses yet" actionLabel="Search all books" onAction={() => navigate('/search')} />}
              {withBooks.map((s) => <CourseShelfSection key={s.key} shelf={s} navigate={navigate} />)}
              {empty.length > 0 && (
                <section className="buyer-section" aria-label={t('Required courses without books')}>
                  <h3 className="buyer-subheading">{t('No books listed yet')}</h3>
                  <ul className="buyer-course-chips">
                    {empty.map((s) => <li key={s.key}>{s.courseName}</li>)}
                  </ul>
                </section>
              )}
              <p className="buyer-hint">
                {list.partial ? t('Partial list.') + ' ' : ''}{t('Required courses from')} <a href={list.source.url} target="_blank" rel="noreferrer">{list.source.label}</a>{t(' — may differ from this year’s official list.')}
              </p>
            </>
          );
        }
        return elective.length === 0
          ? <EmptyState title="No elective books listed yet" description="Electives here are courses sellers reported under this department." actionLabel="Search all books" onAction={() => navigate(searchPath({ department: dept.id }))} />
          : (
            <>
              <p className="buyer-hint">{t('Courses sellers reported under this department that are not on the required list.')}</p>
              {elective.map((s) => <CourseShelfSection key={s.key} shelf={s} navigate={navigate} subtitle="Seller-reported" />)}
            </>
          );
      })()}
    </div>
  );
}
