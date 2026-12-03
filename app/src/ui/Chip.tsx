import type { ReactNode } from 'react';
import { trNode } from '../i18n';

export interface ChipProps {
  children: ReactNode;
  selected: boolean;
  onClick: () => void;
  disabled?: boolean;
}

/** Figma Chip / Default & Chip / Selected as a toggle button (aria-pressed). */
export function Chip({ children, selected, onClick, disabled }: ChipProps) {
  return (
    <button
      type="button"
      className={['rb-chip', selected && 'rb-chip--selected'].filter(Boolean).join(' ')}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
    >
      {trNode(children)}
    </button>
  );
}
