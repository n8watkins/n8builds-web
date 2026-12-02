// Read-only check of the Kit account behind KIT_API_KEY.
// Run: pass-env run -e KIT_API_KEY=<entry> -- node scripts/kit-check.mjs
// Prints status codes, the plan, form names and counts. Never prints the key or any address.
const key = process.env.KIT_API_KEY
if (!key) {
  console.error('KIT_API_KEY is not set')
  process.exit(2)
}
const API = 'https://api.kit.com/v4'
async function get(path) {
  const res = await fetch(API + path, { headers: { 'X-Kit-Api-Key': key, Accept: 'application/json' } })
  let body = null
  try {
    body = await res.json()
  } catch {}
  return { status: res.status, body }
}

const account = await get('/account')
console.log('account:', account.status, account.body?.account?.plan_type ?? '', account.body?.errors ?? '')
if (account.status !== 200) process.exit(1)

const forms = await get('/forms?status=all&per_page=50')
console.log('forms:', forms.status)
for (const f of forms.body?.forms ?? []) {
  console.log('  -', JSON.stringify({ id: f.id, name: f.name, type: f.type, format: f.format, archived: f.archived }))
}

const subs = await get('/subscribers?status=active&include_total_count=true&per_page=1')
console.log('active subscribers:', subs.status, subs.body?.pagination?.total_count ?? '')

const tags = await get('/tags?per_page=100')
console.log('tags:', tags.status, (tags.body?.tags ?? []).map((t) => t.name).join(', ') || 'none')
