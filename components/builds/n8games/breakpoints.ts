/**
 * Where the n8games page's hero changes clip: the wide strip of floor from 760px
 * of viewport, the taller crop on a phone. Each query is used twice and must
 * match exactly: by LoopVideo's `media` (which poster is preloaded, which clip
 * may load) and by `.wideOnly` / `.tallOnly` in n8games.module.css (which one
 * shows). tests/unit/n8games.test.ts holds the stylesheet to these strings.
 *
 * Viewport queries, not the page's `stage` container: a preload link can only
 * test the viewport. Range syntax, so no width falls between the two.
 */
export const HERO_WIDE = '(width >= 760px)'
export const HERO_TALL = '(width < 760px)'
