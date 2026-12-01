'use client'
import { useSyncExternalStore } from 'react'
import { detectPlatform, type Platform } from '@/lib/platform'

export { detectPlatform, type Platform }

/** Nothing to listen to: the platform doesn't change while the page is open. */
function subscribe() {
  return () => {}
}

const current = () => detectPlatform(navigator as Parameters<typeof detectPlatform>[0])

/**
 * The visitor's platform, for a desktop app's download to offer the right
 * file there (Scribe: Windows, and macOS and Linux in beta since 2026-11-09)
 * and to lead with its full story anywhere else. The server and the first
 * render say Windows, so the server's HTML is the Windows version; the
 * browser checks its platform once hydrated.
 *
 * A build page's download (components/builds/PlatformDownload.tsx) does not
 * use this: it reads the attribute the root layout sets before the first
 * paint (lib/platform.ts), so its line never shows the wrong system.
 */
export function usePlatform(): Platform {
  return useSyncExternalStore(subscribe, current, () => 'windows')
}
