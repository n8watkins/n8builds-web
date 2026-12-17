/**
 * The contact panel's address and history (owner, 2026-12-16): `#contact` is
 * the panel, on any page. A link to `/#contact` (or `/?inquiry=<id>#contact`)
 * opens it in place, wherever the visitor is; arriving at such an address
 * opens it on load. Nothing on a page has the id `contact`, so the browser
 * never scrolls anywhere for it.
 *
 * History works like the featured detail's (components/sections/FeaturedDetail.tsx):
 * opening pushes one entry at `#contact`, so Back closes the panel, and
 * closing it any other way steps back off that entry, so none is left behind.
 * An arrival at `#contact` becomes the page without the hash, with the
 * panel's entry over it.
 *
 * Kept small: the loader that imports it is on every page.
 */

export const CONTACT_HASH = '#contact'

/** Marks the history entries the panel pushed (Next copies its own state in beside it). */
const OURS = 'contactPanel'

const base = () => window.location.pathname + window.location.search

export const atContact = () => window.location.hash === CONTACT_HASH

/**
 * Inline in the root layout's head: a contact link tapped before the page
 * hydrates (a slow phone) turns the address to `#contact`, and Next's router,
 * hydrating, then writes back the address it started from, so the hash is gone
 * by the time the loader runs. This notes the tap on <html> for the loader to
 * read; once the loader listens (`data-contact-ready`) it does nothing.
 */
export const EARLY_TAP_ATTR = 'data-contact-tap'
// The event's own new address, not `location`: hashchange is queued, and the router hydrating
// can write the old address back before it is delivered, so `location.hash` may already be gone.
export const EARLY_TAP_SCRIPT = `addEventListener('hashchange',function(e){var d=document.documentElement;if(e.newURL.split('#')[1]==='${CONTACT_HASH.slice(1)}'&&!d.hasAttribute('data-contact-ready'))d.setAttribute('${EARLY_TAP_ATTR}','')})`

/** A hashchange that went to `#contact`, judged by the event's own address (see EARLY_TAP_SCRIPT). */
export const hashChangedToContact = (e: HashChangeEvent) => e.newURL.split('#')[1] === CONTACT_HASH.slice(1)

export const isOurs = () => !!(window.history.state as Record<string, unknown> | null)?.[OURS]

/**
 * An entry's state: the router's own (copied whole, so Back to the entry is one the
 * router can restore), with or without the panel's mark.
 */
function entryState(ours: boolean) {
  const { [OURS]: _mark, ...router } = (window.history.state as Record<string, unknown> | null) ?? {}
  return ours ? { ...router, [OURS]: true } : router
}

/** Writes the address: a new entry (`push`) or the current one, with `#contact` or the page alone. */
export function writeEntry(how: 'push' | 'replace', panel: boolean) {
  const url = base() + (panel ? CONTACT_HASH : '')
  if (how === 'push') window.history.pushState(entryState(true), '', url)
  else window.history.replaceState(entryState(panel), '', url)
}

/** The page's own address without `?inquiry=` (read once, then dropped). */
export function dropInquiry() {
  const url = new URL(window.location.href)
  if (!url.searchParams.has('inquiry')) return
  url.searchParams.delete('inquiry')
  window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
}

/**
 * The link a click or hover is on, if it leads to the contact panel: a same-site
 * link whose hash is `#contact`, on any path (`/#contact` from /blog opens the
 * panel on /blog). Returns its preset id (`?inquiry=`), if any.
 */
export function contactLink(target: EventTarget | null): { link: HTMLAnchorElement; inquiry: string | null } | null {
  if (!(target instanceof Element)) return null
  const link = target.closest('a[href]')
  if (!(link instanceof HTMLAnchorElement)) return null
  if (link.target && link.target !== '_self') return null
  if (link.hasAttribute('download')) return null
  let url: URL
  try {
    url = new URL(link.href, window.location.href)
  } catch {
    return null
  }
  if (url.origin !== window.location.origin || url.hash !== CONTACT_HASH) return null
  return { link, inquiry: url.searchParams.get('inquiry') }
}
