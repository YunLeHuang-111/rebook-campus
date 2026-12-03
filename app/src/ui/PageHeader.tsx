import type { ReactNode } from 'react';
import { Icon } from './Icon';
import { tr } from '../i18n';

export interface PageHeaderProps {
  title: string;
  /** Figma "Navigation" row: back · centered title · more. Omit onBack for top-level pages. */
  onBack?: () => void;
  backLabel?: string;
  /** Large left-aligned title (Sell / Messages / My profile style) instead of centered nav title */
  variant?: 'nav' | 'large';
  trailing?: ReactNode;
}

export function PageHeader({ title: rawTitle, onBack, backLabel: rawBack = 'Back', variant = 'nav', trailing }: PageHeaderProps) {
  const title = tr(rawTitle);
  const backLabel = tr(rawBack);
  if (variant === 'large') {
    return (
      <header className="rb-page-header rb-page-header--large">
        {onBack && (
          <button type="button" className="rb-icon-button" onClick={onBack} aria-label={backLabel}>
            <Icon name="back" />
          </button>
        )}
        <h1>{title}</h1>
        {trailing}
      </header>
    );
  }
  return (
    <header className="rb-page-header">
      {onBack ? (
        <button type="button" className="rb-icon-button" onClick={onBack} aria-label={backLabel}>
          <Icon name="back" />
        </button>
      ) : <span className="rb-icon-button rb-icon-button--spacer" aria-hidden="true" />}
      <h1>{title}</h1>
      {trailing ?? <span className="rb-icon-button rb-icon-button--spacer" aria-hidden="true" />}
    </header>
  );
}
