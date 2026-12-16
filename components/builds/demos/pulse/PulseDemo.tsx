'use client'

import type { DemoProps } from '../types'
import WasmDemo from '../wasm/WasmDemo'

/**
 * Pulse's live demo: its real panel, built for the browser at each release
 * (Pulse's web demo), loaded from demos.n8builds.dev by WasmDemo. The scene ids
 * the feature list plays are the pack's own (data/builds.tsx). Pulse's manifest
 * names the canvas width but no height, so the panel's 620 px (the page reserves
 * the same) stands in.
 */
export const PULSE_PANEL_HEIGHT = 620

export default function PulseDemo(props: DemoProps) {
  return <WasmDemo app="pulse" name="Pulse" height={PULSE_PANEL_HEIGHT} {...props} />
}
