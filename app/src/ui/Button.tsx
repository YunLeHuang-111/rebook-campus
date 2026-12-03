import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { trNode } from '../i18n';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children: ReactNode;
  /** primary = brown fill (Figma Button / Primary); secondary = card fill (Button / Secondary); text = accent link-style */
  variant?: 'primary' | 'secondary' | 'text';
  /** Shows a spinner, sets aria-busy and blocks clicks (prevents double submit) */
  loading?: boolean;
  fullWidth?: boolean;
  icon?: IconName;
}

export function Button({
  children, variant = 'primary', loading = false, fullWidth = false, icon, disabled, className, type = 'button', onClick, ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;
  return (
    <button
      {...rest}
      type={type}
      className={['rb-button', `rb-button--${variant}`, fullWidth && 'rb-button--full', className].filter(Boolean).join(' ')}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      onClick={isDisabled ? undefined : onClick}
    >
      {loading ? <span className="rb-spinner" aria-hidden="true" /> : icon ? <Icon name={icon} size={18} color="currentColor" /> : null}
      <span>{trNode(children)}</span>
    </button>
  );
}
