import type { IssueDesign } from '@/lib/newsletter/issue'

/** The three designs by their address: /preview/newsletter-email-2/a, /b and /c. */
export const DESIGNS = {
  a: { design: 'issue', name: 'Issue' },
  b: { design: 'letter', name: 'Letter' },
  c: { design: 'digest', name: 'Digest' },
} as const satisfies Record<string, { design: IssueDesign; name: string }>

export type Letter = keyof typeof DESIGNS
export const isLetter = (value: string): value is Letter => Object.hasOwn(DESIGNS, value)
