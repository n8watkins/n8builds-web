/** What AppDemoFrame gives a build's demo. */
export interface DemoProps {
  /** On screen and the tab visible: run timers only then. */
  active: boolean
  /** Called once the demo has drawn itself, so the frame can take the still picture away. */
  onReady?: () => void
}
