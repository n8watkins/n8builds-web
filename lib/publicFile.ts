import { getCloudflareContext } from '@opennextjs/cloudflare'

/**
 * The bytes of a file in public/ (`path` starts with "/").
 *
 * On Workers the server has no disk: public/ is uploaded as static assets, so
 * the file comes from the ASSETS binding (no network hop). During `next build`
 * and under `next start` it is read from public/ on disk.
 *
 * `next start` (the e2e stack) also exposes a Cloudflare context, with an ASSETS
 * binding pointed at .open-next/assets, which only the Worker build creates: it
 * answers 404 for every file there. So the binding is used only inside workerd
 * itself (whose user agent is "Cloudflare-Workers"), never just because it exists.
 */
export async function readPublicFile(path: string): Promise<ArrayBuffer> {
  let assets: { fetch(url: URL): Promise<Response> } | undefined
  if (typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers') {
    try {
      assets = getCloudflareContext().env.ASSETS
    } catch {
      // No context.
    }
  }

  if (assets) {
    const response = await assets.fetch(new URL(path, 'https://assets.local'))
    if (!response.ok) throw new Error(`${path}: static asset answered ${response.status}`)
    return response.arrayBuffer()
  }

  const [{ readFile }, { join }] = await Promise.all([import('node:fs/promises'), import('node:path')])
  const file = await readFile(join(process.cwd(), 'public', path))
  return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer
}
