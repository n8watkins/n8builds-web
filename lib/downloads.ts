import { usesFixtures } from '@/lib/fixtures'

/**
 * Stable download links for builds that ship installers: n8builds.dev/download/<app>
 * always points at the newest release's file, though its name carries the
 * version (Scribe_0.8.0_x64-setup.exe).
 */

export interface Download {
  /** The GitHub repo (`owner/name`) whose latest release holds the file. */
  repo: string
  /** Picks the file among the release's assets. */
  asset: RegExp
}

export const DOWNLOADS: Record<string, Download> = {
  // The NSIS installer: the smaller of Scribe's two Windows installers, and the one its site offers.
  scribe: { repo: 'n8watkins/scribe', asset: /_x64-setup\.exe$/ },
  // macOS and Linux, in beta since 2026-11-09, matched by their file type so a
  // renamed file still matches: one universal .dmg, an AppImage, and a .deb.
  'scribe-mac': { repo: 'n8watkins/scribe', asset: /\.dmg$/i },
  'scribe-linux': { repo: 'n8watkins/scribe', asset: /\.AppImage$/i },
  'scribe-deb': { repo: 'n8watkins/scribe', asset: /\.deb$/i },
  // Pulse's per-user installer (Pulse-<version>-setup.exe), Windows only.
  pulse: { repo: 'n8watkins/pulse', asset: /-setup\.exe$/ },
  // Traybay's Windows installer (Traybay_<version>_x64-setup.exe since the 0.9.0 rename release;
  // older releases are N8Tray_<version>_...). The .sig and checksum files don't match.
  traybay: { repo: 'n8watkins/traybay', asset: /_x64-setup\.exe$/ },
}

/** A desktop OS a build ships for. */
export type DesktopOs = 'windows' | 'mac' | 'linux'

/** One OS's download of a desktop app, as its download button and the line under it show it. */
export interface PlatformDownload {
  /** Its stable link, n8builds.dev/download/<app>. */
  href: string
  /** What it runs on, then the release and size when GitHub can say: "Windows 10 and 11, 64-bit · v0.8.0 · 12 MB". */
  facts: string
  /** A build still in beta (Scribe's Mac and Linux builds). */
  beta: boolean
  /** A sentence after the facts: the first-run step a Mac needs. */
  note?: string
  /** A second file for the same OS (Linux's .deb beside the AppImage). */
  alt?: { href: string; label: string }
}

/** What one OS's download says about itself, before the newest release adds its version and size. */
interface OsDownload {
  app: string
  runsOn: string
  beta: boolean
  note?: string
  alt?: { app: string; label: string }
}

/**
 * The desktop apps' downloads per OS (owner, 2026-11-29). An OS an app has no
 * release for is left out: its page says so, and never links a file there.
 */
const DESKTOP: Record<string, Partial<Record<DesktopOs, OsDownload>>> = {
  // Scribe (owner, 2026-11-09: Windows, and macOS and Linux in beta). Windows 10 and 11, 64-bit only (its README).
  // Linux is x86_64 only (AppImage and .deb, no Arm build); a browser can't reliably tell Arm Linux apart, so the facts say so in words (2026-11-30).
  scribe: {
    windows: { app: 'scribe', runsOn: 'Windows 10 and 11, 64-bit', beta: false },
    mac: {
      app: 'scribe-mac',
      runsOn: 'macOS, Apple silicon and Intel',
      beta: true,
      note: 'Not notarized by Apple: open it once, then allow it in System Settings > Privacy & Security > Open Anyway.',
    },
    linux: { app: 'scribe-linux', runsOn: 'Linux, x64 (Intel or AMD, not Arm)', beta: true, alt: { app: 'scribe-deb', label: '.deb' } },
  },
  // Pulse is a native Windows tray app, Windows only (its README; its manifest says Windows 10 and 11).
  // An x64 build only, so the facts say x64, not "64-bit": Windows on Arm runs it through emulation.
  // The installer is not code signed.
  pulse: {
    windows: {
      app: 'pulse',
      runsOn: 'Windows 10 and 11, x64',
      beta: false,
      note: 'Not code signed: if SmartScreen says "Windows protected your PC", choose More info, then Run anyway.',
    },
  },
  // Traybay: Windows only (an x64 installer). Not code signed either (no signing step in its release workflows, checked 2026-12-10).
  traybay: {
    windows: {
      app: 'traybay',
      runsOn: 'Windows 10 and 11, x64',
      beta: false,
      note: 'Not code signed: if SmartScreen says "Windows protected your PC", choose More info, then Run anyway.',
    },
  },
}

/** A desktop app's download for each OS (null where it has none), with the newest release's version and size where GitHub can say. */
export async function desktopDownloads(slug: string): Promise<Record<DesktopOs, PlatformDownload | null>> {
  const entries = await Promise.all(
    (['windows', 'mac', 'linux'] as const).map(async (os) => {
      const spec = DESKTOP[slug]?.[os]
      if (!spec) return [os, null] as const
      const { app, runsOn, beta, note, alt } = spec
      const asset = await latestAsset(DOWNLOADS[app])
      const facts = [runsOn, ...(asset ? [asset.version, formatSize(asset.size)] : [])].join(' · ')
      return [os, { href: `/download/${app}`, facts, beta, note, alt: alt && { href: `/download/${alt.app}`, label: alt.label } }] as const
    }),
  )
  return Object.fromEntries(entries) as Record<DesktopOs, PlatformDownload | null>
}

/** The apps with a per-OS download block on their build page. */
export const isDesktopApp = (slug: string | undefined): slug is string => !!slug && slug in DESKTOP

/** Scribe's download for each OS, with the newest release's version and size where GitHub can say. */
export async function scribeDownloads(): Promise<Record<DesktopOs, PlatformDownload>> {
  return (await desktopDownloads('scribe')) as Record<DesktopOs, PlatformDownload>
}

interface Release {
  tag_name: string
  assets: { name: string; browser_download_url: string; size: number }[]
}

// The E2E suite's releases (BUILD_LOG_FIXTURE=1), so the tests never call GitHub.
const SCRIBE_FIXTURE: Release = {
  tag_name: 'v0.8.0',
  assets: [
    { name: 'latest.json', browser_download_url: 'https://github.com/n8watkins/scribe/releases/download/v0.8.0/latest.json', size: 667 },
    {
      name: 'Scribe_0.8.0_x64-setup.exe',
      browser_download_url: 'https://github.com/n8watkins/scribe/releases/download/v0.8.0/Scribe_0.8.0_x64-setup.exe',
      size: 12519464,
    },
    {
      name: 'Scribe_0.8.0_x64_en-US.msi',
      browser_download_url: 'https://github.com/n8watkins/scribe/releases/download/v0.8.0/Scribe_0.8.0_x64_en-US.msi',
      size: 30674944,
    },
    // The Mac and Linux betas (2026-11-09), under the stable names their release step gives them.
    {
      name: 'Scribe-macos-universal.dmg',
      browser_download_url: 'https://github.com/n8watkins/scribe/releases/download/v0.8.0/Scribe-macos-universal.dmg',
      size: 21495808,
    },
    {
      name: 'Scribe-linux-x86_64.AppImage',
      browser_download_url: 'https://github.com/n8watkins/scribe/releases/download/v0.8.0/Scribe-linux-x86_64.AppImage',
      size: 88080384,
    },
    {
      name: 'Scribe-linux-amd64.deb',
      browser_download_url: 'https://github.com/n8watkins/scribe/releases/download/v0.8.0/Scribe-linux-amd64.deb',
      size: 9437184,
    },
  ],
}

// Pulse's and Traybay's real file names and sizes, as of v0.5.0 and v0.6.0 (2026-11-29).
const PULSE_FIXTURE: Release = {
  tag_name: 'v0.5.0',
  assets: [
    {
      name: 'Pulse-0.5.0-setup.exe',
      browser_download_url: 'https://github.com/n8watkins/pulse/releases/download/v0.5.0/Pulse-0.5.0-setup.exe',
      size: 6974046,
    },
  ],
}

const TRAYBAY_FIXTURE: Release = {
  tag_name: 'v0.9.0',
  assets: [
    { name: 'latest.json', browser_download_url: 'https://github.com/n8watkins/traybay/releases/download/v0.9.0/latest.json', size: 1193 },
    {
      name: 'Traybay_0.9.0_x64-setup.exe',
      browser_download_url: 'https://github.com/n8watkins/traybay/releases/download/v0.9.0/Traybay_0.9.0_x64-setup.exe',
      size: 8502621,
    },
    {
      name: 'Traybay_0.9.0_x64-setup.exe.sig',
      browser_download_url: 'https://github.com/n8watkins/traybay/releases/download/v0.9.0/Traybay_0.9.0_x64-setup.exe.sig',
      size: 436,
    },
  ],
}

const FIXTURES: Record<string, Release> = {
  'n8watkins/scribe': SCRIBE_FIXTURE,
  'n8watkins/pulse': PULSE_FIXTURE,
  'n8watkins/traybay': TRAYBAY_FIXTURE,
}

/** The releases page: where a visitor lands when the file can't be found. */
export const releasesPage = (download: Download) => `https://github.com/${download.repo}/releases/latest`

export interface Asset {
  url: string
  /** The release's tag, e.g. "v0.8.0". */
  version: string
  /** The file's size in bytes, as GitHub reports it. */
  size: number
}

/** The newest release's file for `download`, or null when GitHub can't say. */
export async function latestAsset(download: Download): Promise<Asset | null> {
  try {
    let release: Release
    if (usesFixtures()) {
      const fixture = FIXTURES[download.repo]
      if (!fixture) return null
      release = fixture
    } else {
      const token = process.env.GITHUB_TOKEN
      const res = await fetch(`https://api.github.com/repos/${download.repo}/releases/latest`, {
        headers: {
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'User-Agent': 'n8builds-web',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        // Six hours, like the build log: a new release is picked up the same day.
        next: { revalidate: 21600 },
        signal: AbortSignal.timeout(5000),
      })
      if (!res.ok) return null
      release = (await res.json()) as Release
    }
    const file = release.assets.find((a) => download.asset.test(a.name))
    return file ? { url: file.browser_download_url, version: release.tag_name, size: file.size } : null
  } catch {
    return null
  }
}

/** A file size the way Windows shows it (binary megabytes), e.g. 12519464 -> "12 MB". */
export function formatSize(bytes: number): string {
  const mb = bytes / (1024 * 1024)
  return mb >= 10 ? `${Math.round(mb)} MB` : `${mb.toFixed(1)} MB`
}

/**
 * What a download button fetches, said under it: "Windows 10 and 11, 64-bit ·
 * v0.8.0 · 12 MB" from the newest release, just the platforms when GitHub
 * can't say. Scribe supports Windows 10 and 11, 64-bit only (its README).
 */
export async function downloadCaption(app: string): Promise<string | undefined> {
  const download = DOWNLOADS[app]
  if (!download) return undefined
  const asset = await latestAsset(download)
  return ['Windows 10 and 11, 64-bit', ...(asset ? [asset.version, formatSize(asset.size)] : [])].join(' · ')
}
