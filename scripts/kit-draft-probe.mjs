// Checks that the Kit account behind KIT_API_KEY may create broadcasts.
// Run: pass-env run -e KIT_API_KEY=<entry> -- node scripts/kit-draft-probe.mjs
// Creates one draft (send_at null, so Kit never sends it) and deletes it again.
// Prints status codes only. Never prints the key or any address.
const key = process.env.KIT_API_KEY
if (!key) {
  console.error('KIT_API_KEY is not set')
  process.exit(2)
}
const API = 'https://api.kit.com/v4'
async function call(method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: { 'X-Kit-Api-Key': key, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  let json = null
  try {
    json = await res.json()
  } catch {}
  return { status: res.status, body: json }
}

const created = await call('POST', '/broadcasts', {
  subject: 'Draft probe (never sent)',
  content: '<p>Draft probe. Safe to delete.</p>',
  description: 'kit-draft-probe.mjs',
  public: false,
  send_at: null,
})
const id = created.body?.broadcast?.id
console.log('create draft:', created.status, created.body?.errors ?? '', id == null ? '' : `id ${id}`)
if (id == null) process.exit(1)

const removed = await call('DELETE', `/broadcasts/${id}`)
console.log('delete draft:', removed.status, removed.body?.errors ?? '')
process.exit(removed.status === 204 ? 0 : 1)
