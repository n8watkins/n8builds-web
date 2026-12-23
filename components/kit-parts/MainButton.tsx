'use client'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { LuCheck, LuTriangleAlert } from 'react-icons/lu'
import lit from '@/components/wire/LitButton.module.css'
import { usePress } from './usePress'
import press from './Press.module.css'
import styles from './MainButton.module.css'

export type ButtonKind = 'primary' | 'secondary' | 'quiet'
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
 * The site's one main button: a primary, a secondary and a quiet kind, all standing on the lit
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

  if (props.href !== undefined)
    return (
      <Link href={props.href} aria-haspopup={props.opensDialog ? 'dialog' : undefined} {...shared}>
        <span className={`${lit.face} ${press.face} ${styles.face}`}>
          <Label icon={icon}>{children}</Label>
        </span>
      </Link>
    )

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
          {state === 'busy' && (
            <span aria-hidden="true" className={styles.ring}>
              <span className={styles.comet} />
            </span>
          )}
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

function Label({ icon, hidden = false, children }: { icon?: ReactNode; hidden?: boolean; children: string }) {
  return (
    <span className={styles.label} aria-hidden={hidden || undefined} data-shown={hidden ? undefined : ''}>
      {icon}
      {children}
    </span>
  )
}
