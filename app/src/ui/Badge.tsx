import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { trNode } from '../i18n';

export interface BadgeProps {
  children: ReactNode;
  /** neutral = Figma Badge / Verified look (field bg, brand text) */
  tone?: 'neutral' | 'info' | 'warning' | 'danger' | 'success';
  icon?: IconName;
  className?: string;
}

export function Badge({ children, tone = 'neutral', icon, className }: BadgeProps) {
  return (
    <span className={['rb-badge', `rb-badge--${tone}`, className].filter(Boolean).join(' ')}>
      {icon && <Icon name={icon} size={14} color="currentColor" />}
      {trNode(children)}
    </span>
  );
}
