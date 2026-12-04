/** Thin warm-brown line icons. Paths copied verbatim from design/build_design.py ICONS. */

const PATHS = {
  back: <path d="m15 5-7 7 7 7" />,
  search: <><circle cx="10" cy="10" r="6.5" /><path d="m15 15 6 6" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  book: <path d="M12 5C8 2 4 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-2-1-6-2-10 1Zm0 0v16M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1" />,
  shield: <><path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6Z" /><path d="m8 12 3 3 5-6" /></>,
  lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
  eye: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><path d="M3 3l18 18" /><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 4.4-1" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>,
  mail: <><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m3 5 9 8 9-8" /></>,
  cap: <path d="m2 8 10-5 10 5-10 5L2 8Zm4 3v6l6 3 6-3v-6m4-3v10" />,
  heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />,
  pin: <><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  home: <path d="m3 10 9-7 9 7v11h-6v-7H9v7H3Z" />,
  plus: <><circle cx="12" cy="12" r="10" /><path d="M12 6v12M6 12h12" /></>,
  chat: <><path d="M3 3h18v15H8l-5 4V3Z" /><circle cx="7" cy="10" r=".5" /><circle cx="12" cy="10" r=".5" /><circle cx="17" cy="10" r=".5" /></>,
  user: <><circle cx="12" cy="12" r="10" /><circle cx="12" cy="8" r="3" /><path d="M5 19a7 7 0 0 1 14 0" /></>,
  send: <path d="m3 3 18 9-18 9 4-9-4-9Zm4 9h14" />,
  more: <><circle cx="4" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="20" cy="12" r="1" /></>,
  filter: <path d="M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-8 0v6" />,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  // Additions for the MVP, same 1.7 stroke style:
  close: <path d="M6 6l12 12M18 6 6 18" />,
  pause: <path d="M9 6v12M15 6v12" />,
  alert: <><path d="M12 3 2 21h20L12 3Z" /><path d="M12 10v5m0 3v.01" /></>,
  info: <><circle cx="12" cy="12" r="10" /><path d="M12 11v6m0-10v.01" /></>,
  pencil: <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Zm-2 2 3 3" />,
  bell: <><path d="M6 9a6 6 0 0 1 12 0c0 6 2 8 2 8H4s2-2 2-8Z" /><path d="M10 20a2 2 0 0 0 4 0" /></>,
  question: <><circle cx="12" cy="12" r="10" /><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14m0 3v.01" /></>,
} as const;

export type IconName = keyof typeof PATHS;

export interface IconProps {
  name: IconName;
  size?: number;
  /** CSS color; defaults to brand */
  color?: string;
  strokeWidth?: number;
  /** Provide a label only when the icon is the sole content of a control */
  label?: string;
  className?: string;
  /** 填滿顏色（例如已收藏的實心愛心）；預設不填 */
  fill?: string;
}

export function Icon({ name, size = 24, color = 'var(--color-brand)', strokeWidth = 1.7, label, className, fill = 'none' }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {PATHS[name]}
    </svg>
  );
}
