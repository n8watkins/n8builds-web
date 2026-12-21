/**
 * Holds the page still behind a modal (the contact panel, the Featured detail,
 * the waitlist): `html.modal-open` (app/globals.css) hides its overflow.
 *
 * Without moving it sideways: `scrollbar-gutter: stable` on html keeps the
 * scrollbar's room in Chromium and Firefox, but WebKit gives the room up once
 * the root's overflow is hidden. Where scrollbars take room (WebKit on Linux,
 * Safari set to always show them) the page then widened by the bar and its
 * centred content slid sideways under the modal. The room it lost is put back
 * as `--modal-gutter`, padding the body keeps clear.
 */
export function lockPageScroll(lock: boolean): void {
  const root = document.documentElement
  if (!lock) {
    root.classList.remove('modal-open')
    root.style.removeProperty('--modal-gutter')
    return
  }
  if (root.classList.contains('modal-open')) return
  const before = root.clientWidth
  root.classList.add('modal-open')
  const lost = root.clientWidth - before
  if (lost > 0) root.style.setProperty('--modal-gutter', `${lost}px`)
}
