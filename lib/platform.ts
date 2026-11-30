/** The visitor's desktop OS, or `other` (a phone, a tablet, ChromeOS, anything else). */
export type Platform = 'windows' | 'mac' | 'linux' | 'other'

/** What `detectPlatform` reads: a navigator, or a stand-in for one in tests. */
export type PlatformNavigator = Pick<Navigator, 'userAgent' | 'maxTouchPoints'> & {
  userAgentData?: { platform?: string; mobile?: boolean }
}

/**
 * The client hint where there is one (Chromium: "Windows", "macOS", "Linux",
 * "Android", "Chrome OS"...), else the user agent string. An iPad asks for
 * the desktop site with a Mac's user agent, so a Mac with a touch screen
 * counts as a tablet.
 *
 * It must stay self-contained (no imports, no outside names): PLATFORM_SCRIPT
 * sends its source to the browser as it is.
 */
export function detectPlatform(nav: PlatformNavigator): Platform {
  const hint = nav.userAgentData
  if (hint?.platform) {
    if (hint.mobile) return 'other'
    if (/^windows$/i.test(hint.platform)) return 'windows'
    if (/^macos$/i.test(hint.platform)) return 'mac'
    if (/^linux$/i.test(hint.platform)) return 'linux'
    return 'other'
  }
  const ua = nav.userAgent
  if (/Android|iPhone|iPad|iPod|CrOS|Mobile/i.test(ua)) return 'other'
  if (/Windows NT/i.test(ua)) return 'windows'
  if (/Macintosh|Mac OS X/i.test(ua)) return nav.maxTouchPoints > 1 ? 'other' : 'mac'
  if (/Linux|X11/i.test(ua)) return 'linux'
  return 'other'
}

/** The attribute on <html> that says the visitor's platform, set before the page paints. */
export const PLATFORM_ATTRIBUTE = 'data-visitor-os'

/**
 * Run in the root layout's head, before anything paints: it puts the visitor's
 * platform on <html> (`data-visitor-os="mac"`), so a desktop app's build page
 * shows the right download and the right "You're on macOS." line on its first
 * paint (components/builds/PlatformDownload.tsx), with no wrong line flashing
 * while the page hydrates. Without script (a crawler, script turned off) the
 * attribute is missing and the page shows its neutral version.
 */
export const PLATFORM_SCRIPT = `try{document.documentElement.setAttribute(${JSON.stringify(PLATFORM_ATTRIBUTE)},(${detectPlatform.toString()})(navigator))}catch(e){}`
