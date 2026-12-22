/**
 * Rate-limit key for a client IP: IPv4 as is, IPv6 reduced to its /64 prefix.
 * ISPs hand each subscriber a /64 (or larger), so per-address IPv6 limits are
 * trivially bypassed by rotating the low 64 bits.
 *
 * On its own, with no imports, because the Worker (worker/index.js) uses it too.
 */
export function rateLimitIpKey(ip: string): string {
  if (!ip.includes(':')) return ip
  // Drop a zone index, and an IPv4-mapped tail (::ffff:1.2.3.4 is just IPv4).
  const address = ip.split('%')[0].toLowerCase()
  const mapped = address.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)
  if (mapped) return mapped[1]

  const [head, tail] = address.split('::')
  const headParts = head ? head.split(':') : []
  const tailParts = tail ? tail.split(':') : []
  const groups =
    tail === undefined ? headParts : [...headParts, ...Array(8 - headParts.length - tailParts.length).fill('0'), ...tailParts]
  return `${groups
    .slice(0, 4)
    .map((g) => (parseInt(g, 16) || 0).toString(16))
    .join(':')}::/64`
}
