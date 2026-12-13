import { t } from '../../i18n';

const steps = [
  'Book information',
  'Course information',
  'Chapter condition',
  'Preview',
] as const;

interface Props {
  current: 1 | 2 | 3 | 4;
  onStep?: (step: 1 | 2 | 3) => void;
}

export function ListingProgress({ current, onStep }: Props) {
  return (
    <nav className="seller-progress" aria-label={t('Listing progress')}>
      <ol>
        {steps.map((label, index) => {
          const number = (index + 1) as 1 | 2 | 3 | 4;
          const content = <><span className="seller-progress__number">{number}</span><span>{t(label)}</span></>;
          return (
            <li key={label} aria-current={current === number ? 'step' : undefined}>
              {onStep && number < current
                ? <button type="button" onClick={() => number < 4 && onStep(number as 1 | 2 | 3)}>{content}</button>
                : <span className="seller-progress__step">{content}</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}