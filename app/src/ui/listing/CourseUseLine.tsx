import type { CourseUse } from '../../contracts';
import { Badge } from '../Badge';
import { departmentLabel, formatAcademicTerm } from '../format';
import { t, tRecord } from '../../i18n';
import { formatEdition } from '../../edition';

/** 來源只說「賣家填報／示範資料」，絕不寫成老師官方指定。 */
export const SOURCE_LABEL: Record<CourseUse['sourceType'], string> = tRecord({
  sellerReported: 'Seller-reported',
  demo: 'Demo data',
});

export function teacherText(u: CourseUse): string {
  return u.teacherName.trim() || t('Teacher not provided');
}

export function courseText(u: CourseUse): string {
  return u.courseName.trim() || t('Course not provided');
}

interface Props {
  use: CourseUse;
  /** compact = card line; full = detail record */
  variant?: 'compact' | 'full';
  matched?: boolean;
}

export function CourseUseLine({ use, variant = 'compact', matched }: Props) {
  if (variant === 'compact') {
    return (
      <div className="rb-course rb-course--compact">
        <p className="rb-course__who">
          <span className={use.teacherName.trim() ? undefined : 'rb-unknown'}>{teacherText(use)}</span>
          {' · '}
          <span className={use.courseName.trim() ? undefined : 'rb-unknown'}>{courseText(use)}</span>
        </p>
        {/* 學年度／學期只在詳情顯示（使用者 2026-12-02 決定） */}
        <p className="rb-course__term">{departmentLabel(use.department)}</p>
        <p className="rb-course__badges">
          <Badge tone="info">{SOURCE_LABEL[use.sourceType]}</Badge>
          {matched && <Badge tone="success" icon="check">{t('Exact match')}</Badge>}
        </p>
      </div>
    );
  }
  return (
    <div className={['rb-course', 'rb-course--full', matched && 'rb-course--matched'].filter(Boolean).join(' ')}>
      {matched && <Badge tone="success" icon="check">{t('Matches your search')}</Badge>}
      <dl className="rb-dl">
        <div><dt>{t('Teacher')}</dt><dd className={use.teacherName.trim() ? undefined : 'rb-unknown'}>{teacherText(use)}</dd></div>
        <div><dt>{t('Department')}</dt><dd className={use.department?.trim() ? undefined : 'rb-unknown'}>{departmentLabel(use.department)}</dd></div>
        <div><dt>{t('Course')}</dt><dd className={use.courseName.trim() ? undefined : 'rb-unknown'}>{courseText(use)}</dd></div>
        <div><dt>{t('Term')}</dt><dd>{formatAcademicTerm(use.academicYear, use.semester)}</dd></div>
        <div><dt>{t('Edition')}</dt><dd>{use.edition ? formatEdition(use.edition) : t('Not provided')}</dd></div>
        <div><dt>{t('Source')}</dt><dd>{SOURCE_LABEL[use.sourceType]}{use.sourceNote ? ` — ${use.sourceNote}` : ''}</dd></div>
      </dl>
    </div>
  );
}
