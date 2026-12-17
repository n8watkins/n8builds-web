/**
 * The tight phone page's shared class strings (owner, 2026-12-16: the home page
 * "dramatically tighter" on phones; /preview/tight). Every class here carries
 * the `tight:` variant (app/globals.css), so it does nothing on the live page or
 * from 640px up.
 */

/**
 * A stack of cards that becomes one sideways swipe rail on a tight phone: each
 * card most of the screen wide, the next one peeking in at the edge, so a
 * section is one card tall instead of every card's height added up. Put it on
 * the list; its children are the cards. It snaps a card to the page's 20px
 * padding line. On a list inside the page's padded column, add TIGHT_BLEED so
 * the rail runs to the screen's edges; a list that is itself the padded
 * column (`max-w-site px-5`) needs nothing more. It is `relative` so the cards'
 * screen-reader-only text (absolutely placed) stays clipped inside the rail and
 * cannot widen the page.
 */
export const TIGHT_RAIL =
  'tight:relative tight:flex tight:snap-x tight:snap-mandatory tight:scroll-px-5 tight:gap-3 tight:overflow-x-auto tight:overscroll-x-contain tight:pb-1 tight:[scrollbar-width:none] tight:*:w-[84%] tight:*:max-w-[21rem] tight:*:flex-none tight:*:snap-start'

/** A rail inside the page's 20px padding, run out to the screen's edges. */
export const TIGHT_BLEED = 'tight:-mx-5 tight:px-5'
