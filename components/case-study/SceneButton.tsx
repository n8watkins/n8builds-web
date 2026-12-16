'use client'

import { FiPlay } from 'react-icons/fi'
import { useDemoScene } from '@/components/builds/demos/scene'

/** Plays one of the live demo's scenes and brings the demo into view (the page's DemoSceneProvider). */
export default function SceneButton({ label, scene }: { label: string; scene: string }) {
  const { play } = useDemoScene()
  return (
    <button
      type="button"
      onClick={() => play(scene, { reveal: true })}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-400/[0.06] px-4 text-sm font-semibold text-cyan-200 transition-colors hover:border-cyan-300/60 hover:bg-cyan-400/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
      data-case-scene={scene}
    >
      <FiPlay aria-hidden className="h-4 w-4" />
      {label}
    </button>
  )
}
