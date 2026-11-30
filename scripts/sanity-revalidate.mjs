#!/usr/bin/env node
// Sends the site the same signed request Sanity's "Revalidate n8builds.dev"
// webhook sends (docs/SANITY.md), for when a publish did not show: the webhook
// is missing, its secret differs, or a delivery failed.
//
//   pass-env run -e SANITY_WEBHOOK_SECRET=n8builds-web/SANITY_WEBHOOK_SECRET -- \
//     node scripts/sanity-revalidate.mjs post <slug>
//   ... node scripts/sanity-revalidate.mjs logEntry <build>
//   ... node scripts/sanity-revalidate.mjs page
//
// The secret is read from the environment and never printed.
import { createHmac } from 'node:crypto'

const SITE = process.env.SITE_URL ?? 'https://n8builds.dev'
const TYPES = ['post', 'page', 'logEntry']

const [type, name] = process.argv.slice(2)
const secret = process.env.SANITY_WEBHOOK_SECRET
if (!TYPES.includes(type)) {
  console.error(`Usage: sanity-revalidate.mjs <${TYPES.join('|')}> [slug or build]`)
  process.exit(2)
}
if (!secret) {
  console.error('SANITY_WEBHOOK_SECRET is not set; run this through pass-env (see the top of this file).')
  process.exit(2)
}

// The webhook's projection: {_id, _type, "slug": slug.current, build}.
const payload = { _id: 'manual', _type: type }
if (name) payload[type === 'logEntry' ? 'build' : 'slug'] = name
const body = JSON.stringify(payload)

// Sanity's signature: t=<ms>,v1=<HMAC-SHA256 of "<t>.<body>", base64url>.
const timestamp = Date.now()
const signature = createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('base64url')

const response = await fetch(`${SITE}/api/sanity/revalidate`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'sanity-webhook-signature': `t=${timestamp},v1=${signature}` },
  body,
})
console.log(response.status, await response.text())
process.exit(response.ok ? 0 : 1)
