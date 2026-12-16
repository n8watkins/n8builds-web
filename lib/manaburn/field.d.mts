/** Types for the part of Manaburn's field this site uses (lib/manaburn/field.mjs, MIT, Misty Step). */
export type FieldForm = 'organic' | 'currents' | 'caustics' | 'flock' | 'bloom' | 'cinders'
export interface Field {
  /** Change what the dots do; from `origin` (px in the box) the new form sweeps outward. */
  setForm(form: FieldForm, origin?: [number, number] | null): void
  setColors(colors: { canvas?: [string, string]; ink?: [string, string]; accent?: [string, string] }): void
  tune(next: Partial<Record<'cell' | 'dot' | 'count' | 'speed' | 'balance' | 'calm' | 'lens' | 'lensReach' | 'ripple' | 'rippleReach', number>>): void
  poke(x: number, y: number): void
  pointer(x: number, y: number): void
  leave(): void
  pause(on: boolean): void
  destroy(): void
}
export declare const FIELD_FORMS: readonly FieldForm[]
export declare function mountField(box: HTMLElement, canvas: HTMLCanvasElement, theme: 'light' | 'dark', calmBox?: () => Iterable<Element>): Field
