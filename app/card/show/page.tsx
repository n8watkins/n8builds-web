import { headers } from 'next/headers'
import ShowCodes from '@/components/card/ShowCodes'
import { CARD, VCARD_PATH, buildVCard, cardUrl, fullName } from '@/lib/card'
import { businessPhone, personalPhone } from '@/lib/card-phone'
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

/** The served contact file with the personal number (app/card/show/personal.vcf/route.ts). */
const PERSONAL_VCARD_PATH = '/card/show/personal.vcf'

// Medium error correction, up from low, to pay for the mark: a 15-module hole is
// about 3% of the code, of the 15% it can recover.
const contactCode = (phone: string | undefined) => qrSvg(buildVCard(CARD, { phone }), { ecc: 'M', hole: CONTACT_HOLE })

/**
 * n8builds.dev/card/show: the page the owner opens on his own phone to show
 * someone. One big QR code to /card (tagged ?src=phone), and a second view
 * whose code is the contact itself (vCard text), for a phone that can't open
 * links. The codes are SVG made on the server; nothing loads from elsewhere.
 *
 * Rendered per request: the contact code carries the n8builds number from the
 * CARD_PHONE_BUSINESS secret. When the request also carries his verified
 * Cloudflare Access sign-in (lib/card-phone.ts), the contact view gets a
 * Business | Personal switch, and the personal code is in this response only.
 * A response that reads the request's headers is never cached (Next marks it
 * private, no-store).
 */
export default async function CardShowPage() {
  const link = cardUrl('phone')
  const business = contactCode(businessPhone())
  const personal = await personalPhone(await headers())
  return (
    <ShowCodes
      name={fullName(CARD)}
      title={CARD.title}
      codes={[
        {
          id: 'link',
          tab: 'My card',
          title: 'Scan to open my card',
          // High error correction: the link is short, so the code stays coarse and quick to scan,
          // and can spare a 9-module hole (7% of it, of the 25% it can recover) for the n8 mark.
          qr: qrSvg(link, { ecc: 'Q', hole: LINK_HOLE }),
        },
        {
          id: 'contact',
          tab: 'My contact',
          title: 'Scan to save my contact',
          qr: business,
          // Which number the contact carries (owner, 2026-12-13: "pick which one depending on who I talk to").
          choices: personal
            ? [
                { id: 'business', label: 'Business', qr: business, saveHref: VCARD_PATH },
                { id: 'personal', label: 'Personal', qr: contactCode(personal), saveHref: PERSONAL_VCARD_PATH },
              ]
            : undefined,
        },
      ]}
    />
  )
}
