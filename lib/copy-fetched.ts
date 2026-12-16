import { copyText } from '@/lib/copy-text'

/**
 * Copy the text at a same-site address (a Markdown copy of a page), fetched on
 * the click so the page carries no second copy. Safari allows a copy only
 * inside the click, so where ClipboardItem exists the pending text goes to the
 * clipboard as a promise; otherwise it is fetched, then copied.
 */
export async function copyFetched(path: string): Promise<boolean> {
  const load = async () => {
    const res = await fetch(path)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return res.text()
  }
  try {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      const blob = load().then((t) => new Blob([t], { type: 'text/plain' }))
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })])
      return true
    }
    return await copyText(await load())
  } catch {
    try {
      return await copyText(await load())
    } catch {
      return false
    }
  }
}
