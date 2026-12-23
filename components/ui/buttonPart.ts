import type { ComponentType, ReactNode } from 'react'

/** A link that looks like a button, as a preview hands it to a homepage section (components/wire/LitButton.tsx). */
export type ButtonPart = ComponentType<{ href: string; children: ReactNode; className?: string }>
