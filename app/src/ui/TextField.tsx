import { useId, type InputHTMLAttributes } from 'react';
import { Icon, type IconName } from './Icon';
import { tr } from '../i18n';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Error text; also sets aria-invalid */
  error?: string;
  hint?: string;
  icon?: IconName;
  /** Visually hide the label (still read by screen readers) */
  hideLabel?: boolean;
  /** pill = Figma search field (r22) */
  shape?: 'field' | 'pill';
}

export function TextField({
  label, value, onChange, error, hint, icon, hideLabel, shape = 'field', disabled, id, className, ...rest
}: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const describedBy = [error && `${inputId}-err`, hint && `${inputId}-hint`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={['rb-field', disabled && 'rb-field--disabled', className].filter(Boolean).join(' ')}>
      <label htmlFor={inputId} className={hideLabel ? 'sr-only' : 'rb-field__label'}>{tr(label)}</label>
      <div className={['rb-field__control', `rb-field__control--${shape}`, error && 'rb-field__control--error'].filter(Boolean).join(' ')}>
        {icon && <Icon name={icon} size={20} />}
        <input
          {...rest}
          placeholder={tr(rest.placeholder)}
          id={inputId}
          value={value}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      {hint && !error && <p id={`${inputId}-hint`} className="rb-field__hint">{tr(hint)}</p>}
      {error && <p id={`${inputId}-err`} className="rb-field__error" role="alert">{tr(error)}</p>}
    </div>
  );
}
