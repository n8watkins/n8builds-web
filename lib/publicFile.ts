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
 * answers 404 for every file. So when the binding cannot serve the file, public/
 * on disk is tried before giving up (on Workers there is no disk, so that fails
 * and the binding's answer is the error).
 */
export async function readPublicFile(path: string): Promise<ArrayBuffer> {
  let assets: { fetch(url: URL): Promise<Response> } | undefined
  try {
    assets = getCloudflareContext().env.ASSETS
  } catch {
    // Not on Workers.
  }

  let failure: Error | undefined
  if (assets) {
    const response = await assets.fetch(new URL(path, 'https://assets.local'))
    if (response.ok) return response.arrayBuffer()
    failure = new Error(`${path}: static asset answered ${response.status}`)
  }

  try {
    const [{ readFile }, { join }] = await Promise.all([import('node:fs/promises'), import('node:path')])
    const file = await readFile(join(process.cwd(), 'public', path))
    return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer
  } catch (error) {
    throw failure ?? error
  }
}
