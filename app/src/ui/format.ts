import { DEPARTMENTS, getDepartment } from '../reference/nccu';
import type { Semester, VerificationStatus } from '../contracts';
import { getLang, t } from '../i18n';

/** "NT$ 1,000" — Figma price format (space after NT$). */
/** 書價；草稿未填（null）顯示「Price not set」 */
export function formatTwd(amount: number | null): string {
  return amount === null ? t('Price not set') : `NT$ ${amount.toLocaleString('en-US')}`;
}

/** 取值時依目前語言翻譯（getter），各頁照舊用 SEMESTER_LABEL[s] */
export const SEMESTER_LABEL: Record<Semester, string> = {
  get first() { return t('1st semester'); },
  get second() { return t('2nd semester'); },
  get fullYear() { return t('Full year'); },
  get summer() { return t('Summer'); },
};

/** 民國學年度 + 學期，e.g. "AY 115 · 1st semester (115-1)". */
export function formatAcademicTerm(academicYear: number | null, semester: Semester | null): string {
  if (academicYear === null || semester === null) return academicYear === null ? t('Term not set') : t('AY {year}', { year: academicYear });
  const code = semester === 'summer' ? `${academicYear}-${getLang() === 'zh-Hant' ? '暑' : 'summer'}`
    : semester === 'fullYear' ? `${academicYear}-1${getLang() === 'zh-Hant' ? '、' : ' & '}${academicYear}-2`
    : `${academicYear}-${semester === 'first' ? 1 : 2}`;
  return t('AY {year} · {semester} ({code})', { year: academicYear, semester: SEMESTER_LABEL[semester], code });
}

/** MVP：demoVerified 顯示「示範驗證完成」，不顯示為正式 NCCU 驗證。 */
export const VERIFICATION_LABEL: Record<VerificationStatus, string> = {
  get unverified() { return t('Not verified'); },
  get demoVerified() { return t('Demo verified'); },
  get nccuVerified() { return t('NCCU email verified'); },
};

/** 科系選項：政大全部學士班單位（reference/nccu.ts）。value＝department id。 */
export const DEPARTMENT_OPTIONS: { value: string; label: string }[] = DEPARTMENTS.map((d) => ({ value: d.id, label: d.name }));

export function departmentLabel(code: string | undefined): string {
  if (!code?.trim()) return t('Department not provided');
  const d = getDepartment(code);
  return d ? d.name : code.trim();
}

/** 訂單／草稿等長 ID 的短顯示（手機上不換行）：order-920e94a5-… → #920E94A5；完整 ID 放 title 給需要時查 */
export function formatShortId(id: string): string {
  const core = id.replace(/^[a-z]+-/i, '').replace(/-/g, '');
  return `#${core.slice(0, 8).toUpperCase()}`;
}
