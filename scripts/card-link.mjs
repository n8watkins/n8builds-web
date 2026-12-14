#!/usr/bin/env node
// A card link made by hand (docs/DECISIONS.md, "The card behind a token"), for
// a code that cannot be updated, such as a new printed card:
//
//   pass-env run -- node scripts/card-link.mjs [--kind printed|business|personal] [--days <n>]
//
// The default is a printed-kind link (no phone number on the card) good for
// five years. It signs with CARD_TOKEN_KEY, the same secret the Worker holds
// (listed by name in .env.pass), so rotating that secret voids these links
// too. Prints only the link: the token carries the kind, never a number.
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { registerTsLoader } from './card-pdf.mjs'

function parseArgs(argv) {
  const args = { kind: 'printed', days: undefined }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--kind') args.kind = argv[++i]
    else if (argv[i] === '--days') args.days = Number(argv[++i])
    else if (argv[i] === '--help' || argv[i] === '-h') args.help = true
    else throw new Error(`unknown argument: ${argv[i]}`)
  }
  return args
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  if (args.help) {
    console.log('usage: pass-env run -- node scripts/card-link.mjs [--kind printed|business|personal] [--days <n>]')
    return
  }
  registerTsLoader()
  const { CARD } = await import('../lib/card.ts')
  const { CARD_KINDS, mintCardToken } = await import('../lib/card-token.ts')
  if (!CARD_KINDS.includes(args.kind)) throw new Error(`--kind must be one of ${CARD_KINDS.join(', ')}`)
  if (args.days !== undefined && !(args.days > 0)) throw new Error('--days must be a positive number')
  const minted = await mintCardToken(args.kind, args.days ? { ttlSeconds: Math.round(args.days * 86_400) } : {})
  if (!minted) throw new Error('CARD_TOKEN_KEY is not set (run it through pass-env run)')
  console.log(`${CARD.site}/card?k=${minted.token}`)
  console.error(`card-link: ${args.kind} link, good until ${new Date(minted.expires * 1000).toISOString().slice(0, 10)}`)
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main().catch((error) => {
    console.error(`card-link: ${error.message}`)
    process.exit(1)
  })
}
