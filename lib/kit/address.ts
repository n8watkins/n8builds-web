/**
 * The component library's address (/preview/components): the page's hash holds the
 * example on stage and its variations, so a copied link opens exactly what was on
 * screen and Back and Forward step through what was looked at. `#tabs?spring=Loose`
 * is one example; `#mix?tabs=spring%3DLoose&lit-button=` is a mix of several.
 * Only settings that differ from the example's defaults are written, and anything
 * the page does not know (an unknown example, a value that is not one of its
 * options, a number out of range) reads as the default, so no link can break it.
 */

/** One of a few named options, shown as a segmented control. The first is the default. */
export interface ChoiceControl {
  kind: 'choice'
  key: string
  label: string
  options: readonly string[]
}

/** A number in a range, shown as a slider. */
export interface RangeControl {
  kind: 'range'
  key: string
  label: string
  min: number
  max: number
  step: number
  initial: number
  /** Written after the number, as in "3 px". */
  unit?: string
}

export type Control = ChoiceControl | RangeControl

/** An example's settings by control key, each as it is written in the address. */
export type Values = Readonly<Record<string, string>>

/** The library's two sides, in the order they are shown. */
export const SIDES = ['Components', 'Motion'] as const
export type Side = (typeof SIDES)[number]

export interface ExampleMeta {
  id: string
  name: string
  group: Side
  controls: readonly Control[]
}

export type Route =
  | { view: 'example'; id: string; values: Values }
  | { view: 'mix'; items: { id: string; values: Values }[] }

/** The view of a mix of pinned examples. */
export const MIX = 'mix'

const decimals = (step: number) => (String(step).split('.')[1] ?? '').length

/** The default of one control, as written in the address. */
export function initialValue(control: Control): string {
  return control.kind === 'choice' ? control.options[0] : String(control.initial)
}

/** A control's value read from the address: an option it has, or a number snapped into its range; anything else is the default. */
export function readValue(control: Control, raw: string | null | undefined): string {
  if (raw == null) return initialValue(control)
  if (control.kind === 'choice') return control.options.includes(raw) ? raw : initialValue(control)
  if (!/^-?\d+(\.\d+)?$/.test(raw.trim())) return initialValue(control)
  const n = Number(raw)
  const { min, max, step } = control
  const snapped = Math.min(max, Math.max(min, min + Math.round((n - min) / step) * step))
  return String(Number(snapped.toFixed(decimals(step))))
}

export function defaults(controls: readonly Control[]): Values {
  return Object.fromEntries(controls.map((c) => [c.key, initialValue(c)]))
}

/** Every control's value from a query string, defaults filled in. */
export function readValues(controls: readonly Control[], query: string | URLSearchParams): Values {
  const params = typeof query === 'string' ? new URLSearchParams(query) : query
  return Object.fromEntries(controls.map((c) => [c.key, readValue(c, params.get(c.key))]))
}

/** The settings that differ from the defaults, in the controls' order. */
export function formatQuery(controls: readonly Control[], values: Values): string {
  const params = new URLSearchParams()
  for (const c of controls) {
    const value = readValue(c, values[c.key])
    if (value !== initialValue(c)) params.set(c.key, value)
  }
  return params.toString()
}

export function exampleHash(meta: ExampleMeta, values: Values = {}): string {
  const query = formatQuery(meta.controls, values)
  return `#${meta.id}${query ? `?${query}` : ''}`
}

/** A mix as an address: each pinned example's settings, as its own query, under its id. */
export function mixHash(items: readonly { id: string; values: Values }[], catalog: readonly ExampleMeta[]): string {
  const params = new URLSearchParams()
  for (const { id, values } of items) {
    const meta = catalog.find((m) => m.id === id)
    if (meta && !params.has(id)) params.set(id, formatQuery(meta.controls, values))
  }
  const query = params.toString()
  return `#${MIX}${query ? `?${query}` : ''}`
}

/** Reads the page's hash. An empty or unknown one is the first example with its defaults. */
export function parseHash(hash: string, catalog: readonly ExampleMeta[]): Route {
  const raw = hash.replace(/^#/, '')
  const at = raw.indexOf('?')
  const id = decodeURIComponent(at < 0 ? raw : raw.slice(0, at))
  const query = at < 0 ? '' : raw.slice(at + 1)
  if (id === MIX) {
    const items: { id: string; values: Values }[] = []
    for (const [key, settings] of new URLSearchParams(query)) {
      const meta = catalog.find((m) => m.id === key)
      if (meta && !items.some((i) => i.id === key)) items.push({ id: key, values: readValues(meta.controls, settings) })
    }
    return { view: 'mix', items }
  }
  const meta = catalog.find((m) => m.id === id) ?? catalog[0]
  return { view: 'example', id: meta.id, values: readValues(meta.controls, meta.id === id ? query : '') }
}

/** The settings in words, as "Tab: Roofing, Lift: 5 px". */
export function describeValues(meta: ExampleMeta, values: Values): string {
  return meta.controls
    .map((c) => {
      const value = readValue(c, values[c.key])
      return `${c.label}: ${value}${c.kind === 'range' && c.unit ? ` ${c.unit}` : ''}`
    })
    .join(', ')
}
