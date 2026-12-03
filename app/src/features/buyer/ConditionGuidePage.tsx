import type { PageDeps } from '../../contracts';
import { Card, DISCLOSURE_META, PageHeader, TRADE_STATUS_META, TradeStatusIndicator } from '../../ui';
import type { TradeStatus } from '../../contracts';
import { goBack } from './nav';
import { t } from '../../i18n';

const DIMENSIONS = [
  {
    title: 'Highlighting',
    levels: [['None', 'No highlighter or underlining in this chapter.'], ['Some', 'A few key lines or definitions are marked.'], ['Heavy', 'Most pages have highlighting or underlining.']],
    tip: 'Highlights can help you spot what a previous student found important — or distract you. Your choice.',
  },
  {
    title: 'Exercises',
    levels: [['Blank', 'End-of-chapter problems are not written in.'], ['Partial', 'Some problems have answers written in.'], ['Answered', 'Most or all problems are answered.']],
    tip: 'If your teacher assigns these problems as homework, you may prefer blank exercises. Answers are not checked for correctness.',
  },
  {
    title: 'Notes',
    levels: [['None', 'No handwritten notes.'], ['Some', 'Occasional margin notes.'], ['Heavy', 'Dense notes on many pages.']],
    tip: 'Notes are not a defect by themselves. Lecture notes can be useful — read the seller’s description.',
  },
] as const;

export function ConditionGuidePage({ navigate }: PageDeps) {
  return (
    <div className="buyer-page">
      <PageHeader title="Condition guide" onBack={() => goBack(navigate, '/')} />

      <p className="buyer-lead">
        {t('Sellers describe each chapter on three separate dimensions. There is no single “good / bad” score — a book with notes may be exactly what you want.')}
      </p>

      {DIMENSIONS.map((d) => (
        <Card key={d.title} as="section" tone="field" aria-labelledby={`guide-${d.title}`}>
          <h2 id={`guide-${d.title}`} className="buyer-guide__title">{t(d.title)}</h2>
          <dl className="buyer-guide__levels">
            {d.levels.map(([name, desc]) => (
              <div key={name}><dt>{t(name)}</dt><dd>{t(desc)}</dd></div>
            ))}
          </dl>
          <p className="buyer-hint">{t(d.tip)}</p>
        </Card>
      ))}

      <section className="buyer-section" aria-labelledby="guide-disclosure">
        <h2 id="guide-disclosure">{t('Disclosure: how much did the seller describe?')}</h2>
        <dl className="buyer-guide__levels">
          {(['complete', 'partial', 'unknown'] as const).map((k) => (
            <div key={k}><dt>{DISCLOSURE_META[k].label}</dt><dd>{DISCLOSURE_META[k].description}</dd></div>
          ))}
        </dl>
        <p className="buyer-hint"><strong>{t('Unknown never means clean.')}</strong> {t('A chapter the seller didn’t describe is shown as “Unknown”.')}</p>
      </section>

      <section className="buyer-section" aria-labelledby="guide-trade">
        <h2 id="guide-trade">{t('The light on the left is trade status, not condition')}</h2>
        <p className="buyer-hint">{t('Every listing shows a light at its far left. It only tells you whether the book can still be bought.')}</p>
        <ul className="buyer-stack">
          {(['available', 'reserved', 'sold'] as TradeStatus[]).map((s) => (
            <li key={s} className="buyer-guide__trade">
              <TradeStatusIndicator status={s} variant="inline" />
              <span>{TRADE_STATUS_META[s].description}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
