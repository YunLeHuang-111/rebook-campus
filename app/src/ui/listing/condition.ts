/**
 * 書況呈現規則（UX-03）。交易燈號 ≠ 書況；這裡只處理章節劃記／習題／筆記。
 * 未填的章節一律「Unknown」，不能被當成全新無筆記。
 */
import type { ChapterCondition, ChapterDisclosure, ExercisesLevel, HighlightingLevel, Listing, NotesLevel } from '../../contracts';

export const HIGHLIGHTING_LABEL: Record<HighlightingLevel, string> = { none: 'No highlighting', some: 'Some highlighting', heavy: 'Heavy highlighting' };
export const EXERCISES_LABEL: Record<ExercisesLevel, string> = { blank: 'Exercises blank', partial: 'Exercises partly answered', completed: 'Exercises answered' };
export const NOTES_LABEL: Record<NotesLevel, string> = { none: 'No notes', some: 'Some notes', heavy: 'Heavy notes' };

/** Short level words for the compact chapter grid. */
export const LEVEL_SHORT = {
  highlighting: { none: 'None', some: 'Some', heavy: 'Heavy' } as Record<HighlightingLevel, string>,
  exercises: { blank: 'Blank', partial: 'Partial', completed: 'Answered' } as Record<ExercisesLevel, string>,
  notes: { none: 'None', some: 'Some', heavy: 'Heavy' } as Record<NotesLevel, string>,
};

export const DISCLOSURE_META: Record<ChapterDisclosure, { label: string; description: string; tone: 'success' | 'warning' }> = {
  complete: { label: 'Fully disclosed', description: 'The seller described every chapter.', tone: 'success' },
  partial: { label: 'Not fully disclosed · 未完整揭露', description: 'Only some chapters were described. Chapters marked Unknown may still have highlights, answers or notes.', tone: 'warning' },
  unknown: { label: 'Not disclosed · 未揭露', description: 'The seller has not described chapters yet. Do not assume the book is clean — ask the seller.', tone: 'warning' },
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
  return c.highlighting !== 'none' || c.exercises !== 'blank' || c.notes !== 'none';
}

/** One-line summary for cards, e.g. "3 of 10 chapters marked" / "Chapters not disclosed". */
export function conditionSummary(listing: Pick<Listing, 'chapterConditions' | 'totalChapters' | 'chapterDisclosure'>): string {
  if (listing.chapterDisclosure === 'unknown' || listing.chapterConditions.length === 0) return 'Chapter condition not disclosed';
  const marked = listing.chapterConditions.filter(hasMarkings).length;
  const described = listing.chapterConditions.length;
  const total = listing.totalChapters;
  if (listing.chapterDisclosure === 'complete' && total) return `${marked} of ${total} chapters marked`;
  return `${described}${total ? ` of ${total}` : ''} chapters described · rest unknown`;
}
