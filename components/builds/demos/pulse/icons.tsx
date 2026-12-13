/**
 * Pulse's own icons (apps/native/ui/*.svg in the Pulse repo, MIT), drawn in
 * the text color. Decorative: every button that shows one names itself.
 */
import type { ReactNode } from 'react'

const Line = ({ children, width = 2 }: { children: ReactNode; width?: number }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {children}
  </svg>
)

export const Icon = {
  close: () => (
    <Line>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </Line>
  ),
  gear: () => (
    <Line>
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </Line>
  ),
  toCompact: () => (
    <Line>
      <polyline points="4 14 10 14 10 20" />
      <polyline points="20 10 14 10 14 4" />
      <line x1="14" x2="21" y1="10" y2="3" />
      <line x1="3" x2="10" y1="21" y2="14" />
    </Line>
  ),
  toExpanded: () => (
    <Line>
      <polyline points="15 3 21 3 21 9" />
      <polyline points="9 21 3 21 3 15" />
      <line x1="21" x2="14" y1="3" y2="10" />
      <line x1="3" x2="10" y1="21" y2="14" />
    </Line>
  ),
  taskManager: () => (
    <Line>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M7 14h2.5l1.5-4 2 6 1.5-3H17" />
    </Line>
  ),
  monitor: () => (
    <Line>
      <rect width="20" height="14" x="2" y="3" rx="2" />
      <line x1="8" x2="16" y1="21" y2="21" />
      <line x1="12" x2="12" y1="17" y2="21" />
    </Line>
  ),
  hardDrive: () => (
    <Line>
      <line x1="22" x2="2" y1="12" y2="12" />
      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
      <line x1="6" x2="6.01" y1="16" y2="16" />
      <line x1="10" x2="10.01" y1="16" y2="16" />
    </Line>
  ),
  graphicsSettings: () => (
    <Line>
      <rect x="3" y="4" width="18" height="12" rx="1.5" />
      <path d="M8 20h8M12 16v4" />
      <path d="M9 10h6" />
      <circle cx="12" cy="10" r="1.6" />
    </Line>
  ),
  sun: () => (
    <Line>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2m-7.07-17.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </Line>
  ),
  pin: () => (
    <Line>
      <path d="M12 17v5" />
      <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
    </Line>
  ),
  power: () => (
    <Line>
      <path d="M12 2v10" />
      <path d="M18.4 6.6a9 9 0 1 1-12.77.04" />
    </Line>
  ),
  keyboard: () => (
    <Line>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" />
    </Line>
  ),
  refresh: () => (
    <Line>
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
    </Line>
  ),
  panelTop: () => (
    <Line>
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M3 9h18" />
    </Line>
  ),
  list: () => (
    <Line>
      <path d="M8 6h13M8 12h13M8 18h7M3 6h.01M3 12h.01M3 18h.01" />
    </Line>
  ),
  panelTaps: () => (
    <Line>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 15h18M9 15v6" />
    </Line>
  ),
  clock: () => (
    <Line>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Line>
  ),
  chip: () => (
    <Line>
      <rect x="5" y="5" width="14" height="14" rx="2" />
      <rect x="9" y="9" width="6" height="6" />
      <path d="M9 2v3M15 2v3M9 19v3M15 19v3M19 9h3M19 14h3M2 9h3M2 14h3" />
    </Line>
  ),
  thermometer: () => (
    <Line>
      <path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z" />
    </Line>
  ),
  battery: () => (
    <Line>
      <rect x="2" y="7" width="16" height="10" rx="2" />
      <path d="M22 11v2M6 11v2" />
    </Line>
  ),
  bell: () => (
    <Line>
      <path d="M10.268 21a2 2 0 0 0 3.464 0" />
      <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
    </Line>
  ),
  eye: () => (
    <Line>
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
      <circle cx="12" cy="12" r="3" />
    </Line>
  ),
  download: () => (
    <Line>
      <path d="M12 15V3" />
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m7 10 5 5 5-5" />
    </Line>
  ),
  circuitBoard: () => (
    <Line>
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M11 9h4a2 2 0 0 0 2-2V3" />
      <circle cx="9" cy="9" r="2" />
      <path d="M7 21v-4a2 2 0 0 1 2-2h4" />
      <circle cx="15" cy="15" r="2" />
    </Line>
  ),
  network: () => (
    <Line>
      <rect x="16" y="16" width="6" height="6" rx="1" />
      <rect x="2" y="16" width="6" height="6" rx="1" />
      <rect x="9" y="2" width="6" height="6" rx="1" />
      <path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3M12 12V8" />
    </Line>
  ),
  chevron: () => (
    <Line width={1.8}>
      <path d="M6 9 L12 15 L18 9" />
    </Line>
  ),
  star: () => (
    <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6-4.5-4.2 6.1-.8z" />
    </svg>
  ),
  github: () => (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  ),
}

/** Pulse's mark (apps/native/ui/logo.svg). */
export const Logo = () => (
  <svg viewBox="0 0 256 256" aria-hidden="true" focusable="false">
    <rect x="16" y="16" width="224" height="224" rx="52" fill="#0d0f0e" />
    <path d="M50 140 L92 140 L112 88 L140 182 L160 120 L174 140 L206 140" fill="none" stroke="#b8f5d0" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

/** Tux, for the WSL row (the app shows wsl.exe's own icon). */
export const Tux = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <ellipse cx="12" cy="12.5" rx="7" ry="9.5" fill="#1b1b1b" />
    <ellipse cx="12" cy="15" rx="4.6" ry="6" fill="#fff" />
    <circle cx="10" cy="7.5" r="1.1" fill="#fff" />
    <circle cx="14" cy="7.5" r="1.1" fill="#fff" />
    <path d="M10.4 10h3.2L12 11.8z" fill="#f5b400" />
    <ellipse cx="8.3" cy="21.6" rx="2.6" ry="1.2" fill="#f5b400" />
    <ellipse cx="15.7" cy="21.6" rx="2.6" ry="1.2" fill="#f5b400" />
  </svg>
)

/** The connection icons: Ethernet, a monitor with a plug; Wi-Fi, a fan whose lit arcs show the signal. */
export function NetIcon({ kind, bars = 3 }: { kind: 'eth' | 'wifi'; bars?: number }) {
  if (kind === 'eth')
    return (
      <svg className="nic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <rect x="2.5" y="3.5" width="14" height="10.5" rx="1.5" />
        <path d="M6.5 19h6M9.5 14v5" />
        <rect x="15.5" y="13.5" width="6" height="5" rx="1" />
        <path d="M17.5 18.5v2.5M19.5 18.5v2.5M18.5 13.5v-2" />
      </svg>
    )
  const arc = (r: number, lit: boolean) => (
    <path
      d={`M${(12 - r * 0.707).toFixed(2)} ${(19 - r * 0.707).toFixed(2)}A${r} ${r} 0 0 1 ${(12 + r * 0.707).toFixed(2)} ${(19 - r * 0.707).toFixed(2)}`}
      opacity={lit ? undefined : 0.42}
    />
  )
  return (
    <svg className="nic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="19" r="1.4" fill="currentColor" stroke="none" />
      {arc(4.5, bars >= 1)}
      {arc(9, bars >= 2)}
      {arc(13.5, bars >= 3)}
    </svg>
  )
}
