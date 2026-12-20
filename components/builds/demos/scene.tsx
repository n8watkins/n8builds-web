'use client'

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'

/**
 * How a build page's feature list drives its live demo. The list calls `play`
 * with a scene id (hover, focus, tap) and the demo frame, which sits elsewhere
 * on the page, passes the request on to the demo as a typed prop: the demo puts
 * itself in that named state, nothing clicks its controls. The ids are the
 * build's own (`scene` on each feature in data/builds.tsx); nothing here
 * knows which build or demo it serves.
 */
export interface SceneRequest {
  /** Which scene, by the id the demo knows. */
  id: string
  /** Counts up with every request, so asking for the same scene again still reaches the demo. */
  n: number
  /** The frame should bring the demo into view (a tap, where the demo may be off screen). */
  reveal: boolean
  /**
   * Hands-on, for a demo that supports it (Scribe's preview page): instead of
   * playing the scene for the visitor, the demo sets it up for them to do it
   * and points at the control to use. 'try' also moves the focus there (a
   * click on a feature); 'hint' only points (a first look at the demo).
   */
  hands?: 'hint' | 'try'
}

interface SceneApi {
  scene: SceneRequest | null
  /** The scene the visitor last chose, for the list's selected state. */
  selected: string | null
  play: (id: string, options?: { reveal?: boolean; hands?: SceneRequest['hands'] }) => void
  /** Back to how the demo started (its Reset, or the pointer leaving a scene that is only a preview). */
  clear: () => void
}

const none: SceneApi = { scene: null, selected: null, play: () => {}, clear: () => {} }
const Scenes = createContext<SceneApi>(none)

export function DemoSceneProvider({ children }: { children: ReactNode }) {
  const [scene, setScene] = useState<SceneRequest | null>(null)
  const count = useRef(0)
  const play = useCallback((id: string, options?: { reveal?: boolean; hands?: SceneRequest['hands'] }) => {
    count.current += 1
    setScene({ id, n: count.current, reveal: options?.reveal ?? false, hands: options?.hands })
  }, [])
  const clear = useCallback(() => setScene(null), [])
  const value = useMemo(() => ({ scene, selected: scene?.id ?? null, play, clear }), [scene, play, clear])
  return <Scenes.Provider value={value}>{children}</Scenes.Provider>
}

export const useDemoScene = () => useContext(Scenes)
