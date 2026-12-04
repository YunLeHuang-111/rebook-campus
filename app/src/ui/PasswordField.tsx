import { useId, useState } from 'react';
import { Icon } from './Icon';
import { t, tr } from '../i18n';

export interface PasswordFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** new-password：設定新密碼；current-password：登入或輸入原密碼 */
  autoComplete: 'new-password' | 'current-password';
  error?: string;
  hint?: string;
  disabled?: boolean;
  onEnter?: () => void;
}

/** 密碼欄：預設隱藏，右側按鈕可暫時顯示（按鈕有 aria-pressed，螢幕閱讀器念得出狀態） */
export function PasswordField({ label, value, onChange, autoComplete, error, hint, disabled, onEnter }: PasswordFieldProps) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const describedBy = [error && `${id}-err`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={['rb-field', disabled && 'rb-field--disabled'].filter(Boolean).join(' ')}>
      <label htmlFor={id} className="rb-field__label">{tr(label)}</label>
      <div className={['rb-field__control', 'rb-field__control--field', error && 'rb-field__control--error'].filter(Boolean).join(' ')}>
        <Icon name="lock" size={20} />
        <input
          id={id} type={shown ? 'text' : 'password'} value={value} disabled={disabled} autoComplete={autoComplete}
          autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={72}
          aria-invalid={error ? true : undefined} aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && onEnter) { e.preventDefault(); onEnter(); } }}
        />
        <button
          type="button" className="rb-password-toggle" aria-pressed={shown} aria-label={t('Show password')}
          disabled={disabled} onClick={() => setShown((s) => !s)}
        ><Icon name={shown ? 'eyeOff' : 'eye'} size={20} /></button>
      </div>
      {hint && !error && <p id={`${id}-hint`} className="rb-field__hint">{tr(hint)}</p>}
      {error && <p id={`${id}-err`} className="rb-field__error" role="alert">{tr(error)}</p>}
    </div>
  );
}
