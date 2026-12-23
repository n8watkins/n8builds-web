import 'server-only'
import { createHash } from 'node:crypto'
import { after } from 'next/server'
import { analyticsDb, type D1Database } from '@/lib/db'
import { logger } from '@/lib/logger'
import { checkRateLimit, getClientIp, rateLimitIpKey } from '@/lib/security/rateLimiter'

// Link previews and crawlers follow links too; they aren't visitors.
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|discord|telegram/i

/** Runs a count once the response has gone out. It never throws, so it can't fail or hold up what it counts. */
export function countAfter(count: (db: D1Database) => Promise<void>, allowed: () => Promise<boolean> = async () => true): void {
  try {
    after(async () => {
      try {
        const db = await analyticsDb()
        if (db && (await allowed())) await count(db)
      } catch (error) {
        logger.warn('Counting failed:', error instanceof Error ? error.message : 'error')
      }
    })
  } catch (error) {
    logger.warn('Counting failed:', error instanceof Error ? error.message : 'error')
  }
}

/**
 * Counts a visitor's click, download or the like after the response: not a crawler's, and at most
 * 20 of one `kind` an hour from one connection, so a script can't stuff the counts. The limit is
 * kept under a hash for that hour; the count itself holds nothing about the visitor.
 */
export function countVisit(headers: Headers, kind: 'ref' | 'download' | 'out', count: (db: D1Database) => Promise<void>): void {
  if (BOT.test(headers.get('user-agent') ?? '')) return
  const key = createHash('sha256').update(`${kind}\n${rateLimitIpKey(getClientIp(headers))}`).digest('hex').slice(0, 24)
  countAfter(count, async () => (await checkRateLimit('ref-ip', key)).allowed)
}
