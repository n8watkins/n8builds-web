/**
 * Download a video file without sending a Referer. X's video host answers 403 to a
 * request that carries another site's Referer, and a <video> element cannot leave it
 * out, so the card fetches the file itself (the host allows the cross-origin read) and
 * plays it from a blob. Throws on a failed or refused answer.
 */
export async function fetchVideoBlob(src: string, signal?: AbortSignal, fetchImpl: typeof fetch = fetch): Promise<Blob> {
  const res = await fetchImpl(src, { referrerPolicy: 'no-referrer', credentials: 'omit', mode: 'cors', signal })
  if (!res.ok) throw new Error(`video ${res.status}`)
  return res.blob()
}
