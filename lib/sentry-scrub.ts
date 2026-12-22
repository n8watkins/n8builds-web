import type { ErrorEvent, init } from '@sentry/nextjs'

/**
 * What never reaches Sentry, whichever runtime reports it (the Worker,
 * `next start`, the edge runtime and the browser all use these hooks):
 *
 * - The contents of a request: its body, its cookies and its credentials. A
 *   form's body is a visitor's name, address and message; the cookies hold
 *   the card app's session.
 * - The private codes in links: the card's `?k=`, the waitlist emails' `?t=`
 *   and the draft preview's secret, wherever an address is written (the page,
 *   the referrer, a breadcrumb, a trace, a recording).
 * - For an alert to the owner (lib/sentry/alert.ts), anything about the
 *   visitor whose request ran into the problem.
 */

/** The query parameters whose value is a secret. */
const PRIVATE_PARAMS = 'k|t|sanity-preview-secret'
const REMOVED = '[removed]'

// In an address (after ? or &, or their encoded forms), and in a bare query string.
const IN_ADDRESS = new RegExp(`((?:[?&]|%3F|%26)(?:${PRIVATE_PARAMS})(?:=|%3D))[^&#\\s"'<>\\\\]+?(?=%26|%23|[&#\\s"'<>\\\\]|$)`, 'gi')
const BARE_QUERY = new RegExp(`^((?:${PRIVATE_PARAMS})=)[^&#\\s]+`, 'i')
const PRIVATE_PARAM = new RegExp(`^(?:${PRIVATE_PARAMS})$`, 'i')

export const withoutCodes = (text: string) => text.replace(IN_ADDRESS, `$1${REMOVED}`).replace(BARE_QUERY, `$1${REMOVED}`)

/** Whether an address carries one of the private codes. */
export const hasPrivateCode = (address: string) => withoutCodes(address) !== address

/** A copy of a value with the private codes gone from every string in it. */
export function stripCodes<T>(value: T, seen = new WeakMap<object, unknown>()): T {
  if (typeof value === 'string') return withoutCodes(value) as T
  if (!value || typeof value !== 'object') return value
  // Only plain data is rebuilt; anything else (a Date, a typed array) is left as it is.
  const proto = Object.getPrototypeOf(value)
  if (!Array.isArray(value) && proto !== Object.prototype && proto !== null) return value
  const done = seen.get(value)
  if (done) return done as T
  if (Array.isArray(value)) {
    const list: unknown[] = []
    seen.set(value, list)
    for (const item of value) list.push(stripCodes(item, seen))
    return list as T
  }
  const copy: Record<string, unknown> = {}
  seen.set(value, copy)
  for (const [key, item] of Object.entries(value)) copy[key] = stripCodes(item, seen)
  return copy as T
}

/** A query string as Sentry may hold it (text, pairs or an object), without the private codes. */
function cleanQuery(query: unknown): unknown {
  if (Array.isArray(query)) return query.map((pair) => (Array.isArray(pair) && PRIVATE_PARAM.test(String(pair[0])) ? [pair[0], REMOVED] : pair))
  if (query && typeof query === 'object') {
    return Object.fromEntries(Object.entries(query).map(([key, value]) => [key, PRIVATE_PARAM.test(key) ? REMOVED : value]))
  }
  return query
}

const PRIVATE_HEADERS = /^(?:cookie|set-cookie|authorization|x-kit-api-key|sanity-webhook-signature)$/i

/** The tag lib/sentry/alert.ts puts on an alert to the owner. */
export const ALERT_TAG = 'owner_alert'

/** Sentry's `beforeSend`: every error and message, just before it goes. */
export function scrubEvent<T extends ErrorEvent>(event: T): T {
  const clean = stripCodes(event)
  if (clean.request) {
    const request = { ...clean.request }
    delete request.data
    delete request.cookies
    if (request.query_string) request.query_string = cleanQuery(request.query_string) as typeof request.query_string
    if (request.headers) request.headers = Object.fromEntries(Object.entries(request.headers).filter(([name]) => !PRIVATE_HEADERS.test(name)))
    clean.request = request
  }
  if (clean.tags?.[ALERT_TAG]) {
    delete clean.request
    delete clean.breadcrumbs
    delete clean.extra
    // An empty user, and no address worked out from the connection either.
    clean.user = { ip_address: null } as unknown as T['user']
    clean.sdk = { ...clean.sdk, settings: { ...clean.sdk?.settings, infer_ip: 'never' } } as T['sdk']
    if (clean.contexts) {
      clean.contexts = Object.fromEntries(Object.entries(clean.contexts).filter(([name]) => name === 'runtime' || name === 'trace'))
      if (clean.contexts.trace) delete clean.contexts.trace.data
    }
  }
  return clean
}

// A span's request body, response body, cookies and credentials, under any of the names the SDK gives them.
const PRIVATE_ATTRIBUTE = /(?:^|\.)(?:body(?:\.data|\.text)?|cookies?|set[-_]cookie|authorization)(?:\.|$)|^http\.request\.(?:data|body)/i
const PRIVATE_QUERY_ATTRIBUTE = new RegExp(`query(?:\\.|_param(?:eter)?s?\\.)(?:${PRIVATE_PARAMS})$`, 'i')
/** Sizes of a body say nothing about what is in it. */
const SIZE_ATTRIBUTE = /(?:size|length)$/i

type SpanHook = NonNullable<NonNullable<Parameters<typeof init>[0]>['beforeSendSpan']>
type Span = Parameters<SpanHook>[0]

/** Sentry's `beforeSendSpan`: every traced request, page load and fetch, just before it goes. */
export function scrubSpan(span: Span): Span {
  const clean = stripCodes(span)
  if (clean.attributes) {
    clean.attributes = Object.fromEntries(
      Object.entries(clean.attributes)
        .filter(([name]) => !PRIVATE_ATTRIBUTE.test(name) || SIZE_ATTRIBUTE.test(name))
        .map(([name, value]) => [name, PRIVATE_QUERY_ATTRIBUTE.test(name) ? REMOVED : value])
    ) as Span['attributes']
  }
  return clean
}
