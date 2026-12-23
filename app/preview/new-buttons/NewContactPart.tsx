'use client'
import { useContactPanelPart, type LoadPanel } from '@/components/ContactForm/panelPart'

const load: LoadPanel = () => import('./NewContactPanel').then((mod) => mod.default)

/** Draws nothing: while the page is open, its contact links open the panel in the new style. */
export default function NewContactPart() {
  useContactPanelPart(load)
  return null
}
