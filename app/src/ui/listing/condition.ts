/**
 * 書況呈現規則（UX-03）。交易燈號 ≠ 書況；這裡只處理章節劃記／習題／筆記。
 * 未填的章節一律「Unknown」，不能被當成全新無筆記。
 */
import type { ChapterCondition, ChapterDisclosure, ExercisesLevel, HighlightingLevel, Listing, NotesLevel } from '../../contracts';
import { t, tRecord } from '../../i18n';

export const HIGHLIGHTING_LABEL: Record<HighlightingLevel, string> = tRecord({ none: 'No highlighting', some: 'Some highlighting', heavy: 'Heavy highlighting' });
export const EXERCISES_LABEL: Record<ExercisesLevel, string> = tRecord({ blank: 'Exercises blank', partial: 'Exercises partly answered', completed: 'Exercises answered' });
export const NOTES_LABEL: Record<NotesLevel, string> = tRecord({ none: 'No notes', some: 'Some notes', heavy: 'Heavy notes' });

/** Short level words for the compact chapter grid. */
export const LEVEL_SHORT = {
  highlighting: tRecord<HighlightingLevel>({ none: 'None', some: 'Some', heavy: 'Heavy' }),
  exercises: tRecord<ExercisesLevel>({ blank: 'Blank', partial: 'Partial', completed: 'Answered' }),
  notes: tRecord<NotesLevel>({ none: 'None', some: 'Some', heavy: 'Heavy' }),
};

type DisclosureMeta = { label: string; description: string; tone: 'success' | 'warning' };
const disclosure = (label: string, description: string, tone: DisclosureMeta['tone']): DisclosureMeta =>
  ({ get label() { return t(label); }, get description() { return t(description); }, tone });
export const DISCLOSURE_META: Record<ChapterDisclosure, DisclosureMeta> = {
  complete: disclosure('Fully disclosed', 'The seller described every chapter.', 'success'),
  partial: disclosure('Not fully disclosed', 'Only some chapters were described. Chapters marked Unknown may still have highlights, answers or notes.', 'warning'),
  unknown: disclosure('Not disclosed', 'The seller has not described chapters yet. Do not assume the book is clean — ask the seller.', 'warning'),
};

export type ChapterRow =
  | { kind: 'known'; chapterNumber: number; condition: ChapterCondition }
  | { kind: 'unknown'; chapterNumber: number };

/**
 * Build the rows to display. If totalChapters is known, every chapter 1..N appears and missing ones are Unknown.
 * Chapters beyond totalChapters (data inconsistency) are still shown, never dropped. Sorted, de-duplicated by number.
 */
export function buildChapterRows(listing: Pick<Listing, 'chapterConditions' | 'totalChapters'>): ChapterRow[] {
  const byNumber = new Map<number, ChapterCondition>();
  for (const c of listing.chapterConditions) {
    if (!byNumber.has(c.chapterNumber)) byNumber.set(c.chapterNumber, c);
  }
  const numbers = new Set<number>(byNumber.keys());
  if (listing.totalChapters && listing.totalChapters > 0) {
    for (let n = 1; n <= listing.totalChapters; n++) numbers.add(n);
  }
  return [...numbers].sort((a, b) => a - b).map((n) => {
    const c = byNumber.get(n);
    return c ? { kind: 'known', chapterNumber: n, condition: c } : { kind: 'unknown', chapterNumber: n };
  });
}

/** True when the chapter has any marking — used only to draw attention, never as a "worse" score. */
export function hasMarkings(c: ChapterCondition): boolean {
  return c.highlighting === 'some' || c.highlighting === 'heavy' ||
    c.exercises === 'partial' || c.exercises === 'completed' ||
    c.notes === 'some' || c.notes === 'heavy';
}

function isFullyChecked(c: ChapterCondition): boolean {
  return Boolean(c.highlighting && c.exercises && c.notes);
}

/** One-line summary for cards, e.g. "3 of 10 chapters marked" / "Chapters not disclosed". */
export function conditionSummary(listing: Pick<Listing, 'chapterConditions' | 'totalChapters' | 'chapterDisclosure'>): string {
  if (listing.chapterDisclosure === 'unknown' || listing.chapterConditions.length === 0) return t('Chapter condition not disclosed');
  const rows = buildChapterRows(listing);
  const marked = rows.filter((row) => row.kind === 'known' && hasMarkings(row.condition)).length;
  const unknown = rows.filter((row) => row.kind === 'unknown' || !isFullyChecked(row.condition)).length;
  const total = listing.totalChapters;
  if (unknown > 0) {
    const markingText = marked === 1 ? t('1 chapter with reported markings') : t('{n} chapters with reported markings', { n: marked });
    const unknownText = unknown === 1 ? t('1 chapter not fully checked') : t('{n} chapters not fully checked', { n: unknown });
    return `${markingText} · ${unknownText}`;
  }
  if (listing.chapterDisclosure === 'complete' && total) return t('{marked} of {total} chapters marked', { marked, total });
  return t('{described} chapters described', { described: listing.chapterConditions.length });
}
