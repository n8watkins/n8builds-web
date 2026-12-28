/**
 * The kit's pages (its cover, its library and its terms) stand on their own: no navbar, and the footer and the corner
 * live player, which the root layout renders, are hidden while one of them is open (as on /card).
 */
export default function KitLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style>{'[data-site-footer],[data-live-player]{display:none}'}</style>
      {children}
    </>
  )
}
