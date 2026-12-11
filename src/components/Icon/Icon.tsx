import type { TransportMode } from '../../types/transit'

/**
 * Transitly's one icon set: thin line icons (1.7 px stroke, round caps), 24 × 24, in currentColor.
 * See docs/DESIGN.md → Icons.
 */
const PATHS = {
  trips: (
    <>
      <circle cx="6" cy="18" r="2.2" />
      <circle cx="18" cy="6" r="2.2" />
      <path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8" />
    </>
  ),
  passport: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2.5" />
      <circle cx="12" cy="10" r="3.2" />
      <path d="M9 16.5h6" />
    </>
  ),
  friends: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17.5 14.6c1.6.7 2.7 2.2 3 4.4" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8.5" r="3.7" />
      <path d="M4.5 20c.9-3.6 3.8-5.7 7.5-5.7s6.6 2.1 7.5 5.7" />
    </>
  ),
  settings: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  back: <path d="M14.5 5.5 8 12l6.5 6.5" />,
  close: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  chevron: <path d="M9.5 5.5 16 12l-6.5 6.5" />,
  swap: <path d="M8 19V5M4.5 8.5 8 5l3.5 3.5M16 5v14M12.5 15.5 16 19l3.5-3.5" />,
  share: <path d="M12 4v11M8 8l4-4 4 4M6 12v6.5A1.5 1.5 0 0 0 7.5 20h9a1.5 1.5 0 0 0 1.5-1.5V12" />,
  edit: <path d="M14.5 5.5l4 4M5 19l1-4.5L15.5 5a1.4 1.4 0 0 1 2 0l1.5 1.5a1.4 1.4 0 0 1 0 2L9.5 18z" />,
  play: <path d="M8.5 5.8v12.4L18.5 12z" />,
  stop: <rect x="7" y="7" width="10" height="10" rx="1.5" />,
  note: <path d="M6 6.5h12M6 11.5h12M6 16.5h7.5" />,
  trash: <path d="M5 7h14M10 7V5h4v2M7 7l.8 12h8.4L17 7M10.5 10.5v5.5M13.5 10.5v5.5" />,
  // Transport categories.
  train: (
    <>
      <rect x="6" y="3.5" width="12" height="13" rx="3" />
      <path d="M6 10.5h12M9.5 20l-2-3.5M14.5 20l2-3.5" />
      <circle cx="9.3" cy="13.6" r=".6" />
      <circle cx="14.7" cy="13.6" r=".6" />
    </>
  ),
  bus: (
    <>
      <rect x="5" y="3.5" width="14" height="14" rx="2.5" />
      <path d="M5 10.5h14M8 17.5V20M16 17.5V20M9 3.5v7" />
      <circle cx="8.5" cy="14" r=".6" />
      <circle cx="15.5" cy="14" r=".6" />
    </>
  ),
  metro: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.8 8v5a3.2 3.2 0 0 0 6.4 0V8" />
    </>
  ),
  tram: (
    <>
      <path d="M9 3.5h6M12 3.5v3" />
      <rect x="6.5" y="6.5" width="11" height="11" rx="2.5" />
      <path d="M6.5 12h11M9 20.5l1.2-3M15 20.5l-1.2-3" />
    </>
  ),
  'cable-car': (
    <>
      <path d="M3 5.5l18-3M12 4v4.5" />
      <rect x="6.5" y="8.5" width="11" height="11" rx="2.5" />
      <path d="M6.5 13.5h11" />
    </>
  ),
  ferry: (
    <>
      <path d="M4 14.5h16l-2.2 4.5H6.2zM7 14.5V10h10v4.5M10 10V6.5h4V10" />
      <path d="M3 21.5c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1" />
    </>
  ),
} as const

export type IconName = keyof typeof PATHS

interface IconProps {
  name: IconName | TransportMode
  size?: number
}

export function Icon({ name, size = 22 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  )
}
