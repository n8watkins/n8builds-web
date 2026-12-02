import { getLogMonthRows, getLogMonths } from '@/lib/log-months'

/**
 * One month of the homepage build log's rows, as JSON (2026-12-01): the
 * homepage carries only its first month's rows, and the card asks here for an
 * earlier month's when the visitor goes back to it (or points at the arrow
 * that would; components/sections/BuildLogMonths.tsx).
 *
 * `month` is a month id from the card (lib/log-months.ts): `YYYY-MM`, or
 * `recent` for a quiet month's last 30 days. Built from the same GitHub log as
 * the homepage and /builds, and cached the same way: each month is a static
 * answer regenerated about every six hours (those of the build are made with
 * it, a month that turns up later on its first request). When the log can't
 * be read on a revalidation, the request fails, so the last good answer keeps
 * being served (as /builds/months.json does).
 *
 * Shape (version 1): { version, id, rows: LogRowData[] } (lib/log-row.ts).
 */

export const dynamic = 'force-static'
export const revalidate = 21600

const MONTH_ID = /^(?:\d{4}-(?:0[1-9]|1[0-2])|recent)$/

export async function generateStaticParams(): Promise<{ month: string }[]> {
  return ((await getLogMonths()) ?? []).map((m) => ({ month: m.id }))
}

const notFound = () => Response.json({ error: 'No such month in the build log' }, { status: 404 })

export async function GET(_request: Request, { params }: { params: Promise<{ month: string }> }) {
  const { month } = await params
  if (!MONTH_ID.test(month)) return notFound()
  const rows = await getLogMonthRows(month)
  if (rows === null) throw new Error('Build log month: the log could not be read')
  if (!rows) return notFound()
  return Response.json(
    { version: 1, id: month, rows },
    { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=21600, stale-while-revalidate=86400' } }
  )
}
