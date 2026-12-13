/**
 * 刊登發布驗證（5 號維護）
 *
 * 規則來源：docs/PARALLEL_CONTRACT.md「發布欄位規則」。團隊自訂，非教師或校方規定。
 * 草稿可不完整；進付款前（6 號 quote／createOrder）與正式發布（publishPaidDraft）都呼叫同一個 validateForPublish。
 * 純函式，不做 I/O；回傳所有問題，讓表單一次標出全部錯誤欄位。
 */

import {
  LISTING_LIMITS as L,
  SEMESTERS,
  err,
  ok,
  type ChapterCondition,
  type FieldIssue,
  type Listing,
  type Result,
} from '../contracts';
import { isNumericEdition } from '../edition';

const HIGHLIGHTING = ['none', 'some', 'heavy'];
const EXERCISES = ['blank', 'partial', 'completed'];
const NOTES = ['none', 'some', 'heavy'];
const DISCLOSURES = ['complete', 'partial', 'unknown'];

/** 以字元（code point）計算長度，中文與 emoji 都算 1 字 */
export function charLength(s: string): number {
  return Array.from(s).length;
}

function isIntInRange(n: unknown, min: number, max: number): n is number {
  return typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
}

type PublishCheckable = Pick<
  Listing,
  | 'title'
  | 'author'
  | 'edition'
  | 'priceTwd'
  | 'description'
  | 'courseUses'
  | 'chapterConditions'
  | 'chapterDisclosure'
  | 'totalChapters'
  | 'defects'
  | 'noKnownDefects'
>;

export function collectPublishIssues(x: PublishCheckable): FieldIssue[] {
  const issues: FieldIssue[] = [];
  const add = (field: string, message: string) => issues.push({ field, message });

  const title = x.title.trim();
  if (!title) add('title', '請填寫書名');
  else if (charLength(title) > L.titleMax) add('title', `書名最多 ${L.titleMax} 字`);

  const edition = x.edition.trim();
  if (edition && !isNumericEdition(edition)) add('edition', '版次只能填寫小寫數字');
  if (!edition) add('edition', '請填寫版次');
  else if (charLength(edition) > L.editionMax) add('edition', `版次最多 ${L.editionMax} 字`);

  if (charLength(x.author.trim()) > L.authorMax) add('author', `作者最多 ${L.authorMax} 字`);
  if (charLength(x.description.trim()) > L.descriptionMax) add('description', `描述最多 ${L.descriptionMax} 字`);

  if (x.priceTwd === null) add('priceTwd', '請填寫書價');
  else if (!isIntInRange(x.priceTwd, L.priceMin, L.priceMax))
    add('priceTwd', `書價需為 ${L.priceMin}–${L.priceMax} 的整數（新台幣）`);

  // 老師用書
  if (x.courseUses.length < L.courseUsesMin) add('courseUses', '至少需要 1 筆完整的老師用書紀錄');
  if (x.courseUses.length > L.courseUsesMax) add('courseUses', `老師用書紀錄最多 ${L.courseUsesMax} 筆`);
  x.courseUses.forEach((cu, i) => {
    const p = `courseUses.${i}`;
    const teacher = cu.teacherName.trim();
    const course = cu.courseName.trim();
    if (!teacher) add(`${p}.teacherName`, '請填寫老師姓名');
    else if (charLength(teacher) > L.teacherNameMax) add(`${p}.teacherName`, `老師姓名最多 ${L.teacherNameMax} 字`);
    if (!course) add(`${p}.courseName`, '請填寫課程名稱');
    else if (charLength(course) > L.courseNameMax) add(`${p}.courseName`, `課程名稱最多 ${L.courseNameMax} 字`);
    if (!isIntInRange(cu.academicYear, L.academicYearMin, L.academicYearMax))
      add(`${p}.academicYear`, `學年度需為民國 ${L.academicYearMin}–${L.academicYearMax} 的整數（不是出版年）`);
    if (cu.semester === null || !SEMESTERS.includes(cu.semester)) add(`${p}.semester`, '請選擇學期');
    if (cu.edition.trim() !== edition) add(`${p}.edition`, '老師用書紀錄的版次必須與本書版次一致');
    if (charLength(cu.sourceNote.trim()) > L.sourceNoteMax) add(`${p}.sourceNote`, `來源說明最多 ${L.sourceNoteMax} 字`);
  });

  // 章節書況
  if (!DISCLOSURES.includes(x.chapterDisclosure)) add('chapterDisclosure', '請選擇章節揭露程度');
  issues.push(...collectChapterIssues(x.chapterConditions, x.totalChapters));

  if (x.totalChapters !== null && !isIntInRange(x.totalChapters, L.chapterNumberMin, L.chapterNumberMax))
    add('totalChapters', `總章數需為 ${L.chapterNumberMin}–${L.chapterNumberMax} 的整數`);

  if (x.chapterDisclosure === 'complete') {
    if (x.totalChapters === null) add('totalChapters', '選擇「逐章完整揭露」時需填寫總章數');
    else if (isIntInRange(x.totalChapters, L.chapterNumberMin, L.chapterNumberMax)) {
      const have = new Set(x.chapterConditions.map((c) => c.chapterNumber));
      const missing: number[] = [];
      for (let n = 1; n <= x.totalChapters; n++) if (!have.has(n)) missing.push(n);
      if (missing.length)
        add('chapterConditions', `「逐章完整揭露」需填完第 1–${x.totalChapters} 章，缺：第 ${missing.join('、')} 章`);
    }
  }
  if (x.chapterDisclosure === 'partial' && x.chapterConditions.length === 0)
    add('chapterConditions', '「部分揭露」至少需填 1 章；若完全未填請選「未揭露」');

  // 瑕疵
  if (x.noKnownDefects && x.defects.length > 0) add('defects', '已勾選「無已知瑕疵」時不能同時列出瑕疵');
  if (!x.noKnownDefects && x.defects.length === 0) add('defects', '請勾選「無已知瑕疵」或列出瑕疵內容');
  if (x.defects.length > L.defectsMax) add('defects', `瑕疵最多列 ${L.defectsMax} 項`);
  x.defects.forEach((d, i) => {
    const t = d.trim();
    if (!t) add(`defects.${i}`, '瑕疵內容不能空白');
    else if (charLength(t) > L.defectTextMax) add(`defects.${i}`, `每項瑕疵最多 ${L.defectTextMax} 字`);
  });

  return issues;
}

/** 章節欄位本身的檢查；草稿儲存時也可用，避免存入重複章號 */
export function collectChapterIssues(chapters: ChapterCondition[], totalChapters: number | null): FieldIssue[] {
  const issues: FieldIssue[] = [];
  const add = (field: string, message: string) => issues.push({ field, message });
  const seen = new Set<number>();
  chapters.forEach((c, i) => {
    const p = `chapterConditions.${i}`;
    if (!isIntInRange(c.chapterNumber, L.chapterNumberMin, L.chapterNumberMax))
      add(`${p}.chapterNumber`, `章號需為 ${L.chapterNumberMin}–${L.chapterNumberMax} 的正整數`);
    else if (seen.has(c.chapterNumber)) add(`${p}.chapterNumber`, `第 ${c.chapterNumber} 章重複`);
    else if (totalChapters !== null && c.chapterNumber > totalChapters)
      add(`${p}.chapterNumber`, `章號不能大於總章數 ${totalChapters}`);
    seen.add(c.chapterNumber);
    if (charLength(c.chapterTitle.trim()) > L.chapterTitleMax) add(`${p}.chapterTitle`, `章名最多 ${L.chapterTitleMax} 字`);
    if (charLength(c.noteText.trim()) > L.noteTextMax) add(`${p}.noteText`, `說明最多 ${L.noteTextMax} 字`);
    if (c.photoUrls.length > L.photosPerChapterMax) add(`${p}.photoUrls`, `每章最多 ${L.photosPerChapterMax} 張照片`);
    if (c.highlighting !== null && !HIGHLIGHTING.includes(c.highlighting)) add(`${p}.highlighting`, '請選擇劃記程度');
    if (c.exercises !== null && !EXERCISES.includes(c.exercises)) add(`${p}.exercises`, '請選擇習題作答程度');
    if (c.notes !== null && !NOTES.includes(c.notes)) add(`${p}.notes`, '請選擇筆記程度');
  });
  return issues;
}

export function validateForPublish(x: PublishCheckable): Result<void> {
  const issues = collectPublishIssues(x);
  return issues.length ? err('VALIDATION_ERROR', `刊登資料尚有 ${issues.length} 項需修正`, issues) : ok(undefined);
}
