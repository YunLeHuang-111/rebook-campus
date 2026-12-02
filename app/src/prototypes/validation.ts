/**
 * 發布前驗證（PARALLEL_CONTRACT「發布欄位規則」逐條實作）— 4 號原型版本，供 5 號正式實作參考或直接搬用。
 * 草稿可不完整；進付款前與發布時都要通過同一組規則。回傳 field → 英文錯誤訊息。
 */
import type { Listing } from '../contracts';

export type PublishErrors = Record<string, string>;

const len = (s: string | undefined) => (s ?? '').trim().length;

export function validateForPublish(l: Pick<Listing,
  'title' | 'edition' | 'author' | 'description' | 'priceTwd' | 'courseUses' | 'chapterConditions' | 'chapterDisclosure' | 'totalChapters' | 'defects'>,
  opts: { noKnownDefects: boolean },
): PublishErrors {
  const e: PublishErrors = {};
  if (len(l.title) < 1) e.title = 'Enter the book title.';
  else if (len(l.title) > 200) e.title = 'Title must be 200 characters or fewer.';
  if (len(l.edition) < 1) e.edition = 'Enter the edition of this copy (e.g. 8th edition).';
  else if (len(l.edition) > 100) e.edition = 'Edition must be 100 characters or fewer.';
  if (len(l.author) > 100) e.author = 'Author must be 100 characters or fewer.';
  if (len(l.description) > 2000) e.description = 'Description must be 2000 characters or fewer.';
  if (!Number.isInteger(l.priceTwd) || l.priceTwd < 1 || l.priceTwd > 999999) e.price = 'Price must be a whole number from 1 to 999,999.';

  if (l.courseUses.length < 1) e.courseUses = 'Add at least one teacher & course record.';
  if (l.courseUses.length > 10) e.courseUses = 'You can add up to 10 course records.';
  l.courseUses.forEach((u, i) => {
    if (len(u.teacherName) < 1 || len(u.teacherName) > 100) e[`course.${i}.teacherName`] = 'Teacher is required (1–100 characters).';
    if (len(u.courseName) < 1 || len(u.courseName) > 100) e[`course.${i}.courseName`] = 'Course is required (1–100 characters).';
    if (!Number.isInteger(u.academicYear) || u.academicYear < 100 || u.academicYear > 200) e[`course.${i}.academicYear`] = 'Academic year must be an ROC year from 100 to 200 (e.g. 115).';
    if (!['first', 'second', 'summer'].includes(u.semester)) e[`course.${i}.semester`] = 'Choose a semester.';
    if (len(l.edition) && u.edition.trim() !== l.edition.trim()) e[`course.${i}.edition`] = 'Course record edition must match this copy’s edition.';
  });

  const seen = new Set<number>();
  l.chapterConditions.forEach((c, i) => {
    if (!Number.isInteger(c.chapterNumber) || c.chapterNumber < 1 || c.chapterNumber > 999) e[`chapter.${i}.chapterNumber`] = 'Chapter number must be a whole number from 1 to 999.';
    else if (seen.has(c.chapterNumber)) e[`chapter.${i}.chapterNumber`] = `Chapter ${c.chapterNumber} is listed twice.`;
    seen.add(c.chapterNumber);
    if (len(c.chapterTitle) > 100) e[`chapter.${i}.chapterTitle`] = 'Chapter title must be 100 characters or fewer.';
    if (len(c.noteText) > 1000) e[`chapter.${i}.noteText`] = 'Notes must be 1000 characters or fewer.';
    if (c.photoUrls.length > 5) e[`chapter.${i}.photos`] = 'Up to 5 photos per chapter.';
  });

  if (l.chapterDisclosure === 'complete') {
    if (!l.totalChapters || !Number.isInteger(l.totalChapters) || l.totalChapters < 1) e.totalChapters = 'Fully disclosed needs the total number of chapters.';
    else {
      const missing = [];
      for (let n = 1; n <= l.totalChapters; n++) if (!seen.has(n)) missing.push(n);
      if (missing.length) e.chapters = `Fully disclosed needs every chapter. Missing: ${missing.slice(0, 8).join(', ')}${missing.length > 8 ? '…' : ''}.`;
    }
  } else if (l.chapterDisclosure === 'partial' && l.chapterConditions.length < 1) {
    e.chapters = 'Partly disclosed needs at least one chapter.';
  }
  if (l.totalChapters !== null && (!Number.isInteger(l.totalChapters) || l.totalChapters < 1 || l.totalChapters > 999)) e.totalChapters = 'Total chapters must be a whole number from 1 to 999.';

  if (!opts.noKnownDefects && l.defects.filter((d) => d.trim()).length === 0) e.defects = 'List other defects, or tick “No known defects”.';
  return e;
}
