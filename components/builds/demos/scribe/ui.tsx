'use client'

/**
 * Small pieces every page of the Scribe demo shares: the switch, the icon
 * button, and what a page is handed to tell the visitor things (a notice, a
 * confirm dialog, a copy).
 */
import type { Dispatch, ReactNode } from 'react'
import type { IconType } from 'react-icons'
import type { Action, DemoState } from './state'

export interface Ui {
  /** A short notice at the bottom right. */
  notify: (text: string, tone?: 'info' | 'success') => void
  /** A danger dialog, as the app asks before it deletes. */
  confirm: (c: { title: string; body: string; yes: string; onYes: () => void }) => void
  /** Copies to the visitor's clipboard (the only thing the demo writes) and says so. */
  copy: (text: string) => void
  /** Moves the keyboard focus to the page's heading, after a page change. */
  go: (page: DemoState['page']) => void
}

export interface PageProps {
  s: DemoState
  dispatch: Dispatch<Action>
  ui: Ui
}

/** A control that would act on a real PC: it says so when pressed (ScribeDemo shows the tip). */
export const inert = (what: string) => ({
  'data-tip': `Demo: on a real PC this ${what}`,
  'data-inert': '',
  'aria-description': `Demo only: on a real PC this ${what}`,
})

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="toggle" onClick={() => onChange(!on)}>
      <span />
    </button>
  )
}

export function IconButton({
  icon: Icon,
  label,
  danger,
  disabled,
  onClick,
  extra,
}: {
  icon: IconType
  label: string
  danger?: boolean
  disabled?: boolean
  onClick?: () => void
  extra?: Record<string, string>
}) {
  const tip = extra?.['data-tip'] ? `${label}. ${extra['data-tip']}` : label
  return (
    <button type="button" className={`ib ${danger ? 'danger' : ''}`} aria-label={label} disabled={disabled} onClick={onClick} {...extra} data-tip={tip}>
      <Icon size={15} aria-hidden />
    </button>
  )
}

export function Card({ title, icon: Icon, children, className = '', aside }: { title: string; icon?: IconType; children: ReactNode; className?: string; aside?: ReactNode }) {
  return (
    <section className={`card panel ${className}`} aria-label={title}>
      <div className="heading">
        <h2>
          {Icon && <Icon size={15} aria-hidden />}
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  )
}
