import { useId, type SelectHTMLAttributes } from 'react';
import { tr } from '../i18n';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value'> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  /** Optional first option with value "" (e.g. "Any") */
  placeholder?: string;
  error?: string;
  hint?: string;
  hideLabel?: boolean;
}

export function SelectField({
  label, value, onChange, options, placeholder, error, hint, hideLabel, disabled, id, className, ...rest
}: SelectFieldProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const describedBy = [error && `${selectId}-err`, hint && `${selectId}-hint`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={['rb-field', disabled && 'rb-field--disabled', className].filter(Boolean).join(' ')}>
      <label htmlFor={selectId} className={hideLabel ? 'sr-only' : 'rb-field__label'}>{tr(label)}</label>
      <div className={['rb-field__control', 'rb-field__control--select', error && 'rb-field__control--error'].filter(Boolean).join(' ')}>
        <select
          {...rest}
          id={selectId}
          value={value}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
        >
          {placeholder !== undefined && <option value="">{tr(placeholder)}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>{tr(o.label)}</option>
          ))}
        </select>
      </div>
      {hint && !error && <p id={`${selectId}-hint`} className="rb-field__hint">{tr(hint)}</p>}
      {error && <p id={`${selectId}-err`} className="rb-field__error" role="alert">{tr(error)}</p>}
    </div>
  );
}
