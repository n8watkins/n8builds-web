import ShowCodes from '@/components/card/ShowCodes'
import { CARD, buildVCard, cardUrl, fullName } from '@/lib/card'
import { qrSvg } from '@/lib/qr'
import { pageMetadata } from '@/lib/seo'

export const metadata = {
  ...pageMetadata({
    title: `Scan to connect | ${fullName(CARD)}`,
    description: `Scan to open ${fullName(CARD)}'s card, or to save the contact straight to your phone.`,
    path: '/card/show',
  }),
  robots: { index: false, follow: false },
}

// The holes for the n8 mark, in modules. Odd, so they center on the code's middle module.
const LINK_HOLE = 9
const CONTACT_HOLE = 15

/**
 * n8builds.dev/card/show: the page the owner opens on his own phone to show
 * someone. One big QR code to /card (tagged ?src=phone), and a second view
 * whose code is the contact itself (vCard text), for a phone that can't open
 * links. Both are made at build time as SVG; nothing loads from elsewhere.
 */
export default function CardShowPage() {
  const link = cardUrl('phone')
  return (
    <ShowCodes
      name={fullName(CARD)}
      title={CARD.title}
      codes={[
        {
          id: 'link',
          tab: 'My card',
          title: 'Scan to open my card',
          detail: link.replace(/^https:\/\//, '').replace(/\?.*$/, ''),
          // High error correction: the link is short, so the code stays coarse and quick to scan,
          // and can spare a 9-module hole (7% of it, of the 25% it can recover) for the n8 mark.
          qr: qrSvg(link, { ecc: 'Q', hole: LINK_HOLE }),
        },
        {
          id: 'contact',
          tab: 'My contact',
          title: 'Scan to save my contact',
          detail: 'Works without opening a website',
          // Medium error correction, up from low, to pay for the mark: a 15-module hole is 3.4% of
          // the code, of the 15% it can recover. The code grows from 69 to 81 modules a side.
          qr: qrSvg(buildVCard(CARD), { ecc: 'M', hole: CONTACT_HOLE }),
        },
      ]}
    />
  )
}
