'use client'

import type { DemoProps } from '../types'
import WasmDemo from '../wasm/WasmDemo'

/**
 * Traybay's live demo: its real window, built for the browser at each release
 * (Traybay's native-web-demo), loaded from demos.n8builds.dev by WasmDemo.
 * The scene ids the feature list plays are the pack's own (data/builds.tsx).
 */
export default function TraybayDemo(props: DemoProps) {
  return <WasmDemo app="traybay" name="Traybay" {...props} />
}
