/**
 * Hands-on prompts for the Scribe demo (Scribe's preview page, owner,
 * 2026-12-20: each feature should put the visitor into the demo doing that
 * thing, "Seven themes: the visitor clicks through the themes themselves").
 * A click on a feature sets its scene up and the demo points at the control
 * to use, with one short line; `home` is the first look at the demo. The
 * selector is inside the demo's window. Plain data, so the page can show the
 * same line outside the window on a phone, where the window is scaled down.
 *
 * Export (GitHub backup, Markdown, CSV, JSON) is not hands-on: those write
 * files or reach GitHub, which the demo does not do, so Notes and export puts
 * the visitor in Notes only.
 */
import type { SceneId } from './state'

export const COACH: Record<SceneId, { target: string; text: string }> = {
  home: { target: '[data-start]', text: 'Try it: press Start for a sample dictation. No microphone is used.' },
  dictate: { target: '[data-start]', text: 'Your turn: press Start, as if you held Ctrl + Win. Stop when you like.' },
  live: { target: '[data-start]', text: 'Press Start and watch the words arrive phrase by phrase.' },
  models: { target: '.mlist', text: 'Pick a model: it becomes the one Scribe uses.' },
  history: { target: '.search-field', text: 'Search your dictations, or copy and delete them.' },
  notes: { target: '.search-field', text: 'Search your notes, or copy one.' },
  themes: { target: '.themes', text: 'Click through the themes: the whole window changes.' },
}
