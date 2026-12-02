import type { ReactNode } from 'react';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

interface ActionProps {
  actionLabel?: string;
  onAction?: () => void;
}

export interface EmptyStateProps extends ActionProps {
  title: string;
  description?: ReactNode;
  icon?: IconName;
}

export function EmptyState({ title, description, icon = 'book', actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="rb-state" role="status">
      <span className="rb-state__icon"><Icon name={icon} size={28} /></span>
      <p className="rb-state__title">{title}</p>
      {description && <div className="rb-state__desc">{description}</div>}
      {actionLabel && onAction && <Button variant="secondary" onClick={onAction}>{actionLabel}</Button>}
    </div>
  );
}

export interface ErrorStateProps extends ActionProps {
  title?: string;
  /** Show the service error message; code is shown small for debugging/handoff */
  message: string;
  code?: string;
}

export function ErrorState({ title = 'Something went wrong', message, code, actionLabel = 'Try again', onAction }: ErrorStateProps) {
  return (
    <div className="rb-state rb-state--error" role="alert">
      <span className="rb-state__icon"><Icon name="alert" size={28} color="var(--color-danger)" /></span>
      <p className="rb-state__title">{title}</p>
      <p className="rb-state__desc">{message}</p>
      {code && <p className="rb-state__code">Error code: {code}</p>}
      {onAction && <Button variant="secondary" onClick={onAction}>{actionLabel}</Button>}
    </div>
  );
}

export interface LoadingStateProps {
  label?: string;
}

export function LoadingState({ label = 'Loading…' }: LoadingStateProps) {
  return (
    <div className="rb-state" role="status" aria-live="polite">
      <span className="rb-spinner rb-spinner--lg" aria-hidden="true" />
      <p className="rb-state__desc">{label}</p>
    </div>
  );
}
