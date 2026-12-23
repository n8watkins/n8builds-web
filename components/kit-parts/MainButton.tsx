'use client'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { LuCheck, LuTriangleAlert } from 'react-icons/lu'
import IntentLink from '@/components/ui/IntentLink'
import lit from '@/components/wire/LitButton.module.css'
import { usePress } from './usePress'
import press from './Press.module.css'
import styles from './MainButton.module.css'

export type ButtonKind = 'primary' | 'white' | 'secondary' | 'quiet'
export type ButtonState = 'ready' | 'busy' | 'done' | 'failed'
export const BUTTON_STATES: readonly ButtonState[] = ['ready', 'busy', 'done', 'failed']

interface Props {
  kind?: ButtonKind
  /** 16px, left of the label. Done and failed bring their own. */
  icon?: ReactNode
  children: string
  className?: string
}
interface LinkProps extends Props {
  href: string
  /** The link opens a dialog over the page (the contact panel), and says so to a screen reader. */
  opensDialog?: boolean
  /** Its name to a screen reader, where several buttons on a page say the same word ("Download"). */
  name?: string
  /** The id of a line that says more about it. */
  describedBy?: string
  /**
   * What following it does. `page` (the default) preloads the page once the button is in view and `intent`
   * once a visitor reaches for it (IntentLink); `file` is a plain link, never fetched early, as a preload
   * would count as a download; `site` opens another site in a new tab.
   */
  to?: 'page' | 'intent' | 'file' | 'site'
  /** The light that says busy runs round it all the time, for the one action a section is about. */
  light?: boolean
}
interface ActionProps extends Props {
  href?: undefined
  type?: 'button' | 'submit'
  onClick?: () => void
  state?: ButtonState
  /** What the button says in its other states, if it has them. */
  labels?: Partial<Record<Exclude<ButtonState, 'ready'>, string>>
  /** What a screen reader hears when it fails, where the label alone ("Try again") does not say so. */
  failedNote?: string
  /** Something beside the button already says how it went, so the button must not say it too. */
  silent?: boolean
}

/**
 * The site's one main button: a primary (blue, or white), a secondary and a quiet kind, all standing on the lit
 * edge of LitButton. It lifts off the edge under a mouse and goes down under a press.
 * While it is busy the light runs round it; done and failed are said by its label and icon as well
 * as its edge. Every label it can show holds its place, so its width never changes, and it stays
 * focusable throughout (aria-disabled, not disabled), so the keyboard is never dropped.
 */
export default function MainButton(props: LinkProps | ActionProps) {
  const { kind = 'primary', icon, children, className = '' } = props
  const state = props.href === undefined ? (props.state ?? 'ready') : 'ready'
  const waiting = state === 'busy' || state === 'done'
  const { handlers } = usePress<HTMLElement>({ off: waiting })
  const shared = {
    ...handlers,
    'data-main-button': '',
    'data-kind': kind,
    'data-state': state,
    className: `${lit.lit} ${press.press} ${styles.button} ${className}`,
  }

  if (props.href !== undefined) {
    const { href, opensDialog, name, describedBy, to = 'page', light } = props
    const As = to === 'page' ? Link : to === 'intent' ? IntentLink : 'a'
    const newTab = to === 'site' ? { target: '_blank', rel: 'noopener noreferrer' } : {}
    return (
      <As href={href} aria-haspopup={opensDialog ? 'dialog' : undefined} aria-label={name} aria-describedby={describedBy} {...newTab} {...shared}>
        <span className={`${lit.face} ${press.face} ${styles.face}`}>
          <Label icon={icon}>{children}</Label>
          {light && <Light steady />}
        </span>
      </As>
    )
  }

  const { type = 'button', onClick, labels = {}, failedNote, silent } = props
  const words: Record<ButtonState, string> = { ready: children, busy: labels.busy ?? children, done: labels.done ?? children, failed: labels.failed ?? children }
  const icons: Record<ButtonState, ReactNode> = { ready: icon, busy: null, done: <LuCheck aria-hidden="true" />, failed: <LuTriangleAlert aria-hidden="true" /> }
  // Only the states it has names for need room.
  const possible = BUTTON_STATES.filter((s) => s === 'ready' || s === state || labels[s])
  return (
    <>
      <button
        type={type}
        aria-disabled={waiting || undefined}
        aria-busy={state === 'busy' || undefined}
        onClick={(e) => {
          // A busy submit button must not send the form a second time.
          if (waiting) e.preventDefault()
          else onClick?.()
        }}
        {...shared}
      >
        <span className={`${lit.face} ${press.face} ${styles.face}`}>
          {possible.map((s) => (
            <Label key={s} icon={icons[s]} hidden={s !== state}>
              {words[s]}
            </Label>
          ))}
          {state === 'busy' && <Light />}
        </span>
      </button>
      {!silent && (
        <span role="status" className="sr-only">
          {state === 'ready' ? '' : state === 'failed' ? (failedNote ?? words.failed) : words[state]}
        </span>
      )}
    </>
  )
}

/** The build loop's light, going round the rim: `steady` where it is always there, quicker while busy. */
function Light({ steady = false }: { steady?: boolean }) {
  return (
    <span aria-hidden="true" data-light={steady ? 'steady' : 'busy'} className={styles.ring}>
      <span className={styles.comet} />
    </span>
  )
}

function Label({ icon, hidden = false, children }: { icon?: ReactNode; hidden?: boolean; children: string }) {
  return (
    <span className={styles.label} aria-hidden={hidden || undefined} data-shown={hidden ? undefined : ''}>
      {icon}
      {children}
    </span>
  )
}
