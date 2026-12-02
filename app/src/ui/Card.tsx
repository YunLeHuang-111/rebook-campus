import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  /** card = #F8E9DA listing card (r4); field = #FFF8F0 info panel (r6–8) */
  tone?: 'card' | 'field' | 'plain';
  as?: 'div' | 'section' | 'article' | 'li';
  padding?: 'none' | 'sm' | 'md';
}

export function Card({ children, tone = 'card', as: Tag = 'div', padding = 'md', className, ...rest }: CardProps) {
  return (
    <Tag {...rest} className={['rb-card', `rb-card--${tone}`, `rb-card--pad-${padding}`, className].filter(Boolean).join(' ')}>
      {children}
    </Tag>
  );
}
