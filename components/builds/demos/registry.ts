import type { ComponentType } from 'react'
import type { DemoProps } from './types'

/**
 * The builds' live demos, by the id a build names in data/builds.tsx
 * (`demo.id`). Each is its own chunk, loaded only when its frame comes into
 * view, so a build page's first paint carries none of it.
 */
export const DEMOS: Record<string, () => Promise<{ default: ComponentType<DemoProps> }>> = {
  pulse: () => import('./pulse/PulseDemo'),
  scribe: () => import('./scribe/ScribeDemo'),
  // The app's real window built for the browser (wasm/WasmDemo.tsx), loaded from its release's pack.
  traybay: () => import('./traybay/TraybayDemo'),
}
