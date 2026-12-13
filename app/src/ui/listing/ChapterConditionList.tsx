import type { ChapterCondition, Listing } from '../../contracts';
import { Badge } from '../Badge';
import { Icon } from '../Icon';
import { getLang, t } from '../../i18n';
import { DISCLOSURE_META, EXERCISES_LABEL, HIGHLIGHTING_LABEL, LEVEL_SHORT, NOTES_LABEL, buildChapterRows, conditionSummary, hasMarkings } from './condition';

interface Props {
  listing: Pick<Listing, 'chapterConditions' | 'totalChapters' | 'chapterDisclosure'>;
}

function markedSummary(c: ChapterCondition): string[] {
  const out: string[] = [];
  const lower = (s: string) => (getLang() === 'en' ? s.toLowerCase() : s);
  if (c.highlighting && c.highlighting !== 'none') out.push(lower(HIGHLIGHTING_LABEL[c.highlighting]));
  if (c.exercises && c.exercises !== 'blank') out.push(lower(EXERCISES_LABEL[c.exercises]));
  if (c.notes && c.notes !== 'none') out.push(lower(NOTES_LABEL[c.notes]));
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
      <section className="rb-chapters__overview" aria-label={t('Condition summary')}>
        <h3>{t('Condition summary')}</h3>
        <p>{conditionSummary(listing)}</p>
      </section>
      <div className="rb-chapters__disclosure">
        <Badge tone={disclosure.tone} icon={listing.chapterDisclosure === 'complete' ? 'check' : 'question'}>{disclosure.label}</Badge>
        <p className="rb-hint">
          {disclosure.description}
          {getLang() === 'en' ? ' · ' : ''}{listing.totalChapters ? t('{n} chapters in total', { n: listing.totalChapters }) : t('Total chapters not stated')}
        </p>
      </div>

      {marked.length > 0 && (
        <nav aria-label={t('Chapters with markings')} className="rb-chapters__jump">
          <p className="rb-subheading">{t('Chapters with markings')}</p>
          <ul>
            {marked.map((c) => (
              <li key={c.chapterNumber}>{t('Ch. {n}', { n: c.chapterNumber })}{getLang() === 'en' ? ': ' : '：'}{markedSummary(c).join(getLang() === 'en' ? ', ' : '、')}</li>
            ))}
          </ul>
        </nav>
      )}

      {rows.length === 0 ? (
        <p className="rb-unknown rb-chapters__none">
          <Icon name="question" size={18} color="currentColor" /> {t('No chapters described. Condition is unknown — ask the seller.')}
        </p>
      ) : (
        <details className="rb-chapters__details">
          <summary>{t('View chapter details ({n})', { n: rows.length })}</summary>
          <ol className="rb-chapter-list">
            {rows.map((row) => row.kind === 'unknown' ? (
            <li key={row.chapterNumber} id={`chapter-${row.chapterNumber}`} className="rb-chapter rb-chapter--unknown">
              <p className="rb-chapter__title"><span className="rb-chapter__num">{t('Ch. {n}', { n: row.chapterNumber })}</span> {t('Not described')}</p>
              <p className="rb-chapter__levels"><span className="rb-level rb-level--unknown"><Icon name="question" size={14} color="currentColor" /> {t('Unknown — may have highlights, answers or notes')}</span></p>
            </li>
          ) : (
            <li key={row.chapterNumber} id={`chapter-${row.chapterNumber}`} className={['rb-chapter', hasMarkings(row.condition) && 'rb-chapter--marked'].filter(Boolean).join(' ')}>
              <p className="rb-chapter__title">
                <span className="rb-chapter__num">{t('Ch. {n}', { n: row.chapterNumber })}</span> {row.condition.chapterTitle || t('Untitled chapter')}
              </p>
              <dl className="rb-chapter__levels">
                <div className={`rb-level${row.condition.highlighting && row.condition.highlighting !== 'none' ? ' rb-level--on' : ''}${row.condition.highlighting === null ? ' rb-level--unknown' : ''}`}>
                  <dt>{t('Highlighting')}</dt><dd>{row.condition.highlighting ? LEVEL_SHORT.highlighting[row.condition.highlighting] : t('Unknown')}</dd>
                </div>
                <div className={`rb-level${row.condition.exercises && row.condition.exercises !== 'blank' ? ' rb-level--on' : ''}${row.condition.exercises === null ? ' rb-level--unknown' : ''}`}>
                  <dt>{t('Exercises')}</dt><dd>{row.condition.exercises ? LEVEL_SHORT.exercises[row.condition.exercises] : t('Unknown')}</dd>
                </div>
                <div className={`rb-level${row.condition.notes && row.condition.notes !== 'none' ? ' rb-level--on' : ''}${row.condition.notes === null ? ' rb-level--unknown' : ''}`}>
                  <dt>{t('Notes')}</dt><dd>{row.condition.notes ? LEVEL_SHORT.notes[row.condition.notes] : t('Unknown')}</dd>
                </div>
              </dl>
              {row.condition.noteText.trim() && <p className="rb-chapter__note">“{row.condition.noteText.trim()}”</p>}
              {row.condition.photoUrls.length > 0 && (
                <ul className="rb-chapter__photos" aria-label={t('Photos of chapter {n}', { n: row.chapterNumber })}>
                  {row.condition.photoUrls.slice(0, 5).map((src, i) => (
                    <li key={i}><img src={src} alt={t('Chapter {n} photo {i}', { n: row.chapterNumber, i: i + 1 })} loading="lazy" /></li>
                  ))}
                </ul>
              )}
            </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
