/** What AppDemoFrame gives a build's demo. */
export interface DemoProps {
  /** On screen and the tab visible: run timers only then. */
  active: boolean
  /** Called once the demo has drawn itself, so the frame can take the still picture away. */
  onReady?: () => void
  /** A scene the page's feature list asks for; the demo puts itself in that named state. */
  scene?: { id: string; n: number; hands?: 'hint' | 'try' } | null
}
