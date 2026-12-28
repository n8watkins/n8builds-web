/**
 * The library is a full-screen tool of its own (owner, 2026-12-22): no navbar, the footer and the corner live player,
 * which the root layout renders, are hidden, and the page itself does not scroll (its panels do), so it also gives
 * back the room the site keeps for a scrollbar.
 */
export default function LibraryLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style>{'[data-site-footer],[data-live-player]{display:none}html{scrollbar-gutter:auto}body{overflow:hidden}'}</style>
      {children}
    </>
  )
}
