import type { ComponentType, ReactNode } from 'react'
import type { ExampleMeta, Values } from '@/lib/kit/address'

/** What a stage gets: its example's settings, the Replay count, and a way to change a setting from inside it. */
export interface StageProps {
  values: Values
  /** Goes up by one on each Replay; 0 until the first. */
  run: number
  /** Changes one setting, for a component that is changed from inside the stage (a tab pressed). */
  set: (key: string, value: string) => void
  /** Pieces the server rendered for the stages (a tool's card, a case study's flow), by name. */
  slots: Readonly<Record<string, ReactNode>>
}

/** One example in the library: its words and settings, and the stage that runs it. */
export interface KitExample extends ExampleMeta {
  what: string
  /** The file to link to on GitHub, for these settings. */
  code: (values: Values) => string
  Stage: ComponentType<StageProps>
  /** Fills the stage edge to edge, sitting on its floor (a strip of dots). */
  flush?: boolean
  /** Drawn for a full column's width: a narrow stage on a wide screen shows it smaller. */
  wide?: boolean
}
