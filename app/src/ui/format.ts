import { DEPARTMENTS, getDepartment } from '../reference/nccu';
import type { Semester, VerificationStatus } from '../contracts';

/** "NT$ 1,000" — Figma price format (space after NT$). */
/** 書價；草稿未填（null）顯示「Price not set」 */
export function formatTwd(amount: number | null): string {
  return amount === null ? 'Price not set' : `NT$ ${amount.toLocaleString('en-US')}`;
}

export const SEMESTER_LABEL: Record<Semester, string> = {
  first: '1st semester',
  second: '2nd semester',
  summer: 'Summer',
};

/** 民國學年度 + 學期，e.g. "AY 115 · 1st semester (115-1)". */
export function formatAcademicTerm(academicYear: number | null, semester: Semester | null): string {
  if (academicYear === null || semester === null) return academicYear === null ? 'Term not set' : `AY ${academicYear}`;
  const code = semester === 'summer' ? `${academicYear}-summer` : `${academicYear}-${semester === 'first' ? 1 : 2}`;
  return `AY ${academicYear} · ${SEMESTER_LABEL[semester]} (${code})`;
}

/** MVP：demoVerified 顯示「示範驗證完成」，不顯示為正式 NCCU 驗證。 */
export const VERIFICATION_LABEL: Record<VerificationStatus, string> = {
  unverified: 'Not verified',
  demoVerified: 'Demo verified · 示範驗證完成',
  nccuVerified: 'NCCU email verified · 政大信箱驗證完成',
};

/** 科系選項：政大全部學士班單位（reference/nccu.ts）。value＝department id。 */
export const DEPARTMENT_OPTIONS: { value: string; label: string }[] = DEPARTMENTS.map((d) => ({ value: d.id, label: d.name }));

export function departmentLabel(code: string | undefined): string {
  if (!code?.trim()) return 'Department not provided';
  const d = getDepartment(code);
  return d ? d.name : code.trim();
}

/** 訂單／草稿等長 ID 的短顯示（手機上不換行）：order-920e94a5-… → #920E94A5；完整 ID 放 title 給需要時查 */
export function formatShortId(id: string): string {
  const core = id.replace(/^[a-z]+-/i, '').replace(/-/g, '');
  return `#${core.slice(0, 8).toUpperCase()}`;
}
