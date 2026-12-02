import type { ChapterCondition, Listing } from '../../contracts';
import { Badge } from '../Badge';
import { Icon } from '../Icon';
import { DISCLOSURE_META, EXERCISES_LABEL, HIGHLIGHTING_LABEL, LEVEL_SHORT, NOTES_LABEL, buildChapterRows, hasMarkings } from './condition';

interface Props {
  listing: Pick<Listing, 'chapterConditions' | 'totalChapters' | 'chapterDisclosure'>;
}

function markedSummary(c: ChapterCondition): string[] {
  const out: string[] = [];
  if (c.highlighting !== 'none') out.push(HIGHLIGHTING_LABEL[c.highlighting].toLowerCase());
  if (c.exercises !== 'blank') out.push(EXERCISES_LABEL[c.exercises].toLowerCase());
  if (c.notes !== 'none') out.push(NOTES_LABEL[c.notes].toLowerCase());
  return out;
}

/**
 * 逐章書況（UX-03）：三個維度分開列出；未填章節顯示 Unknown；揭露程度明示。
 * 有筆記／作答只是資訊，不標成「較差」。
 */
export function ChapterConditionList({ listing }: Props) {
  const rows = buildChapterRows(listing);
  const disclosure = DISCLOSURE_META[listing.chapterDisclosure];
  const marked = listing.chapterConditions.filter(hasMarkings).sort((a, b) => a.chapterNumber - b.chapterNumber);

  return (
    <div className="rb-chapters">
      <div className="rb-chapters__disclosure">
        <Badge tone={disclosure.tone} icon={listing.chapterDisclosure === 'complete' ? 'check' : 'question'}>{disclosure.label}</Badge>
        <p className="rb-hint">
          {disclosure.description}
          {listing.totalChapters ? ` · ${listing.totalChapters} chapters in total` : ' · Total chapters not stated'}
        </p>
      </div>

      {marked.length > 0 && (
        <nav aria-label="Chapters with markings" className="rb-chapters__jump">
          <p className="rb-subheading">Chapters with markings</p>
          <ul>
            {marked.map((c) => (
              <li key={c.chapterNumber}>
                <a href={`#chapter-${c.chapterNumber}`}>Ch. {c.chapterNumber}: {markedSummary(c).join(', ')}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {rows.length === 0 ? (
        <p className="rb-unknown rb-chapters__none">
          <Icon name="question" size={18} color="currentColor" /> No chapters described. Condition is unknown — ask the seller.
        </p>
      ) : (
        <ol className="rb-chapter-list">
          {rows.map((row) => row.kind === 'unknown' ? (
            <li key={row.chapterNumber} id={`chapter-${row.chapterNumber}`} className="rb-chapter rb-chapter--unknown">
              <p className="rb-chapter__title"><span className="rb-chapter__num">Ch. {row.chapterNumber}</span> Not described</p>
              <p className="rb-chapter__levels"><span className="rb-level rb-level--unknown"><Icon name="question" size={14} color="currentColor" /> Unknown — may have highlights, answers or notes</span></p>
            </li>
          ) : (
            <li key={row.chapterNumber} id={`chapter-${row.chapterNumber}`} className={['rb-chapter', hasMarkings(row.condition) && 'rb-chapter--marked'].filter(Boolean).join(' ')}>
              <p className="rb-chapter__title">
                <span className="rb-chapter__num">Ch. {row.chapterNumber}</span> {row.condition.chapterTitle || 'Untitled chapter'}
              </p>
              <dl className="rb-chapter__levels">
                <div className={`rb-level${row.condition.highlighting !== 'none' ? ' rb-level--on' : ''}`}>
                  <dt>Highlighting</dt><dd>{LEVEL_SHORT.highlighting[row.condition.highlighting]}</dd>
                </div>
                <div className={`rb-level${row.condition.exercises !== 'blank' ? ' rb-level--on' : ''}`}>
                  <dt>Exercises</dt><dd>{LEVEL_SHORT.exercises[row.condition.exercises]}</dd>
                </div>
                <div className={`rb-level${row.condition.notes !== 'none' ? ' rb-level--on' : ''}`}>
                  <dt>Notes</dt><dd>{LEVEL_SHORT.notes[row.condition.notes]}</dd>
                </div>
              </dl>
              {row.condition.noteText.trim() && <p className="rb-chapter__note">“{row.condition.noteText.trim()}”</p>}
              {row.condition.photoUrls.length > 0 && (
                <ul className="rb-chapter__photos" aria-label={`Photos of chapter ${row.chapterNumber}`}>
                  {row.condition.photoUrls.slice(0, 5).map((src, i) => (
                    <li key={i}><img src={src} alt={`Chapter ${row.chapterNumber} photo ${i + 1}`} loading="lazy" /></li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
