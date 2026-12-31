import type { TechKey } from '@/lib/tech-icons'
import type { BuiltWithKey } from '@/components/builds/BuiltWith'
import type { HighlightIcon } from '@/lib/highlight-icons'
import { N8GAMES_REPO, N8GAMES_URL } from './n8games'

/** Where a piece of the stack sits, for the tabs of a build page's "How it's built". */
export type BuildLayer = 'Frontend' | 'Backend' | 'Cloud'

export interface BuildStackItem {
  name: string
  detail: string
  layer: BuildLayer
  /** The technologies' marks, shown on the card and the page's tech pills (lib/tech-icons.tsx). */
  tech?: TechKey[]
}

export interface BuildImage {
  src: string
  alt: string
  /** A tall window capture (Pulse's panel): the feature panel is taller, so it is not shown tiny. */
  tall?: boolean
}

export interface BuildAction {
  label: string
  href: string
  /** One of lib/downloads.ts's DOWNLOADS: a download mark, and what you get under the button. */
  download?: string
  /** A text link under the buttons instead of a button. */
  quiet?: boolean
}

/** A clip: VP9 WebM first, H.264 MP4 for browsers without it, the poster, and what it shows. */
export interface BuildClip {
  webm: string
  mp4: string
  poster: string
  alt: string
}

/** What one desktop system gets: whether it runs there today, a few words on it, and what a visitor on it is told. */
export type OsSupport =
  | {
      /** A few words: the build page's availability row and the Desktop apps cards on /builds. */
      short: string
      /** It can be downloaded and used on this system today: its download button says enough (owner, 2026-12-10). */
      works: true
    }
  | {
      short: string
      /** Not available ("planned" is not available either). */
      works: false
      /** Said to a visitor on this system, after "You're on macOS.": plainly, that it does not run there. */
      here: string
    }

export interface AvailableOn {
  windows: OsSupport
  mac: OsSupport
  linux: OsSupport
  /** A short line under the availability row. */
  note?: string
}

/**
 * Runs on Windows and nowhere else (Pulse, Traybay): its page and card say
 * "Windows only" in place of a row per system (owner, 2026-12-10: "just say
 * windows only").
 */
export const isWindowsOnly = (a: AvailableOn) => a.windows.works && !a.mac.works && !a.linux.works

/**
 * One thing a build does: a mark, a label of a few words and at most one short
 * line under it (owner, 2026-12-10: "more icons and tighter descriptions
 * instead of the checkmarks"). With a `shot` (one of the build's `images`, by
 * src) the page shows that screenshot beside it (owner, 2026-11-08).
 */
export interface Highlight {
  icon: HighlightIcon
  title: string
  detail?: string
  shot?: string
  /**
   * On a build with a live demo: the scene the demo plays when this feature is
   * hovered, focused or tapped (the demo's own id, components/builds/demos/).
   * Without one the feature is plain text, with no action. A build with a demo
   * shows no screenshots for its features.
   */
  scene?: string
  /** The scene to go back to when the pointer leaves this one's feature, for a scene that only previews (a tap or click keeps it). */
  leave?: string
  /** On Scribe's page: the part of the page where this feature is tried, instead of a scene in the demo (voice paste, on the sample). */
  href?: string
}

/** A build's live demo; see `demo` on Build. */
export interface BuildDemo {
  id: string
  width: number
  height: number
  still: { src: string; alt: string }
  watch?: { label: string; scene: string }
  /**
   * A demo drawn with Slint (a real window built for the browser): show the Slint
   * badge and a credit for each typeface the app embeds right under it
   * (components/builds/DemoNotices.tsx). Each font links to the license text that
   * app's own pack ships, kept under public/third-party/ (checked by a unit test).
   */
  notices?: { fonts: { name: string; href: string }[] }
}

export interface Build {
  slug: string
  name: string
  tagline: string
  category: string
  status?: 'shipped' | 'in the lab'
  /**
   * One of the owner's daily drivers (Scribe): a row in /loadout's "My daily
   * drivers", not the Lab, whatever its category.
   */
  mine?: boolean
  /**
   * `false`: not one of the homepage's builds (n8games, release-kit). Its page
   * stays, listed in the /builds index, and leads back there; one that is in
   * What's cookin' (Solara) leads back to that part (data/shelves.ts).
   */
  homepage?: false
  tags: string[]
  /** What the build does, near the top of its page: a mark and a few words each. */
  highlights?: Highlight[]
  color: string
  /** The problem the build solves, shown on its page (the n8builds case study has none). */
  problem?: string
  solution: string
  /**
   * A desktop app's short why and build, on its preview page only
   * (/preview/builds/<slug>; owner, 2026-12-16: "the why and the build should
   * be simpler and on brand"), pending his look: `why` in his voice, `lead`
   * one line, `facts` a few measured figures. The live page keeps
   * `problem` and `solution`.
   */
  pitch?: { why: string; lead: string; facts: { value: string; label: string }[] }
  stack: BuildStackItem[]
  /** One or two short sentences under "How it's built", on Scribe's page and in the Markdown copy: what the download is. */
  stackNote?: string
  process: string[]
  images: BuildImage[]
  /**
   * A short silent clip of the product in use (scripts/product-clips/), shown
   * full width under the page's header in place of a still, and its `phone`
   * take: the same use on a phone, for the stage's Phone view and for phones.
   */
  clip?: BuildClip & { phone?: BuildClip }
  /**
   * Where "Try it live" beside the clip goes (owner, 2026-11-09): the real
   * product, in a new tab, on a page that needs no sign-up. Never embedded.
   */
  tryLive?: string
  /**
   * A live demo of the app on sample data, beside the page's header in place
   * of a still (owner, 2026-12-10: "a demo version ... that obviously doesn't
   * work but has dummy data"). `id` names it in
   * components/builds/demos/registry.ts; `width` and `height` are its real
   * size; `still` is a picture of it at that size, shown until it is ready;
   * `watch`, for a demo of a whole window, makes it full width on a phone with
   * a button under it that plays one of its scenes, to watch rather than tap.
   */
  demo?: BuildDemo
  /**
   * A live demo shown only on the build's preview page (/preview/builds/<slug>),
   * not yet on its live page: the live page stays as it is until the owner
   * moves this to `demo`. Traybay's real window built for the browser
   * (owner, 2026-12-12), waiting on the Slint license question.
   */
  previewDemo?: BuildDemo
  /** People and projects the build stands on, credited with links on its page. */
  credits?: { name: string; href: string; note: string }[]
  /** Attribution badges its license asks for, shown as a "Built with" row (components/builds/BuiltWith.tsx). */
  builtWith?: BuiltWithKey[]
  /**
   * An invitation lower on the build's page, for a door its header doesn't
   * already open (Portfolio Rank: add your portfolio).
   */
  cta?: { heading: string; body: string; label: string; href: string }
  /**
   * The one main action, to the live thing: the app, the download or the
   * product's landing page when that is the product (owner, 2026-11-08). The
   * Lab row's primary button and the first action on the build's page.
   */
  tryIt?: BuildAction
  /**
   * More ways in, on the build's page only, never on its Lab row (OpenPing's
   * free tools and install guide; owner, 2026-11-08). `quiet` ones are a text
   * link under the buttons.
   */
  moreActions?: BuildAction[]
  github?: string
  /** Its privacy policy on this site, linked from its page's basics. */
  privacy?: string
  /**
   * What each desktop system gets (owner, 2026-11-29), shown as an "Available
   * on" table on the build page and as the line that says whether the app runs
   * on the visitor's system. "Planned" means not available: `works` is false.
   */
  availableOn?: AvailableOn
  liveSite?: string
  /**
   * `liveSite` is the product's landing page, not the app itself (Scribe's,
   * OpenPing's and Solara's): its build page says "Visit the landing page", not
   * "Visit live site" (round 4 of 2026-11-02).
   */
  liveSiteIsLanding?: boolean
  /**
   * The GitHub repo (`owner/name`) that feeds this build's entries in the
   * /builds log. The builds with a `repo` are the single list of tracked repos
   * (scripts/check-build-repos.mjs reads it too).
   */
  repo?: string
  /**
   * What the log shows from `repo`: `commits` (the default) shows releases and
   * the filtered commits between them, `releases` only releases (GitHub
   * Releases and version-bump commits), `off` nothing.
   */
  log?: 'releases' | 'commits' | 'off'
  /**
   * Log entries to hide: any commit-based entry whose title contains one of
   * these (case-insensitive), and any release note that does (the release
   * still shows, without it). The escape hatch for a commit the filters let
   * through that shouldn't be public.
   */
  logHide?: string[]
  /**
   * The site's own words for a release in the log, by version ("v0.7.0"):
   * `line` for a release whose GitHub page has no readable notes (GitHub's
   * generated list, or only a "Full Changelog" link), and `aside`, a short note
   * under the release (Scribe's Linux release, now that it is Windows only).
   * The release's own notes still win over `line` when it has them.
   */
  logReleases?: Record<string, { line?: string; aside?: string }>
}

export const builds: Build[] = [
  {
    // Called Piper TTS until 2026-11-02 (its repo was n8watkins/piper-tts); /builds/piper-tts redirects here.
    slug: 'voicedock',
    privacy: '/privacy/voicedock',
    name: 'VoiceDock',
    tagline: 'Read any page aloud, locally',
    category: 'Chrome extension',
    tags: ['Chrome', 'Piper', 'Kokoro'],
    highlights: [
      { icon: 'volume', title: 'Highlight and listen', detail: 'Right-click or press Alt+Shift+S', shot: '/builds/voicedock/popup.png' },
      { icon: 'cpu', title: 'Three local voice engines', detail: 'Light Piper, Kokoro (54 voices, 9 languages) or English Pocket TTS', shot: '/builds/voicedock/options-voices.png' },
      { icon: 'globe', title: 'Browser voice fallback', detail: 'Works at once, and covers for an engine that is off', shot: '/builds/voicedock/options-settings.png' },
      { icon: 'sliders', title: 'Voice profiles', detail: 'Engine, voice, speed and volume for each', shot: '/builds/voicedock/options-profiles.png' },
      { icon: 'lock', title: 'No accounts, no API keys', detail: 'With a local engine, no text leaves your computer' },
    ],
    color: 'from-green-500/20 to-teal-600/20',
    problem:
      "Read-aloud tools send your text to someone else's server and want a subscription or an API key.",
    solution:
      // Only the local engines keep the text on the computer: Chrome's own voice, the fallback, can be an online one (VoiceDock's PRIVACY.md).
      'A voice on your own machine reads any highlighted text aloud. With Piper, Kokoro or Pocket TTS, no text leaves your computer.',
    stack: [
      { name: 'Chrome MV3', layer: 'Frontend', detail: 'Service worker for the context menu and shortcuts, plus an offscreen document for audio playback', tech: ['chrome'] },
      { name: 'React · esbuild', layer: 'Frontend', detail: 'Popup and options UI (profiles, voices, settings), bundled with esbuild', tech: ['react', 'esbuild'] },
      { name: 'Node.js + Piper', layer: 'Backend', detail: 'Local server wrapping the Piper voice engine and its downloadable voices', tech: ['node', 'piper'] },
      { name: 'Python + Kokoro', layer: 'Backend', detail: 'Local server running the Kokoro-82M model, for more natural voices', tech: ['python'] },
      { name: 'Pocket TTS', layer: 'Backend', detail: "Kyutai's voice engine, one program with no Python: 26 English voices, fast on the CPU" },
    ],
    process: [
      'MV3 killed background audio, so playback runs in an offscreen document: one of those Chrome-platform quirks you only learn by hitting it.',
      'Piper and Kokoro implement one small HTTP API, so the extension picks an engine per profile and falls back to the browser voice when a server is down.',
      'Renamed from Piper TTS once it gained a second engine; settings saved under the old name carry over. Both servers refuse requests from web pages, so only the extension can use them.',
      'Screenshots are generated by a script that runs from WSL but drives Windows Chrome, with mocked servers.',
    ],
    images: [
      { src: '/builds/voicedock/popup.png', alt: 'VoiceDock popup with profile, speed, volume, test, and stop controls' },
      { src: '/builds/voicedock/options-profiles.png', alt: 'VoiceDock options: voice profiles tab' },
      { src: '/builds/voicedock/options-voices.png', alt: 'VoiceDock options: voices tab' },
      { src: '/builds/voicedock/options-settings.png', alt: 'VoiceDock options: settings tab with fallback and shortcuts' },
    ],
    github: 'https://github.com/n8watkins/voicedock',
    repo: 'n8watkins/voicedock',
  },
  {
    slug: 'tldw',
    privacy: '/privacy/tldw',
    name: 'TL;DW',
    tagline: 'Short summaries of YouTube videos',
    category: 'Chrome extension',
    tags: ['Chrome', 'Gemini', 'TypeScript'],
    highlights: [
      { icon: 'file', title: 'Summaries on YouTube', detail: "From the video's transcript, right on the page" },
      { icon: 'key', title: 'Works with Gemini', detail: 'In a Gemini tab with no key, or faster with your own free key' },
      { icon: 'sliders', title: 'Prompt profiles', detail: 'Your own questions shape each summary' },
      { icon: 'zap', title: 'Automatic summaries', detail: 'For the channels you pick' },
      { icon: 'skip', title: 'Skips sponsors', detail: 'With SponsorBlock' },
      { icon: 'lock', title: 'No backend', detail: 'No accounts and no analytics' },
    ],
    color: 'from-orange-500/20 to-yellow-600/20',
    problem:
      'A 40-minute video can hold two minutes of answer, and asking an AI means pasting the link and the same prompt every time.',
    solution:
      'A summary from the transcript, right on YouTube. It works in a Gemini tab with no key, or faster with your own free Gemini key.',
    stack: [
      { name: 'Chrome MV3 · TypeScript · React', layer: 'Frontend', detail: 'Reads the transcript, renders the summary on YouTube, and the options and history pages', tech: ['chrome', 'typescript', 'react'] },
      { name: 'Vite · CRXJS', layer: 'Frontend', detail: 'Builds the extension with @crxjs/vite-plugin', tech: ['vite'] },
      { name: 'Gemini API', layer: 'Cloud', detail: 'Summaries from Gemini 3.5 Flash-Lite with your own key, kept in Chrome storage; at a rate limit it switches to 3.1 Flash-Lite', tech: ['gemini'] },
    ],
    process: [
      'Bring your own key: no shared key, no backend, no accounts, analytics or telemetry. The key stays in Chrome storage and goes only to Google.',
      'The full transcript is never stored; history keeps the video and a transcript-free prompt, and summaries are cached for up to seven days.',
      'Every build auto-bumps the patch version and copies to the Windows folder Chrome loads from, so the version in the popup proves a reload picked up the new build.',
    ],
    images: [],
    github: 'https://github.com/n8watkins/tl-dw',
    repo: 'n8watkins/tl-dw',
  },
  {
    slug: 'tubevault',
    name: 'TubeVault',
    tagline: 'Local-first YouTube archiver',
    category: 'Chrome extension',
    tags: ['Chrome', 'yt-dlp', 'React'],
    highlights: [
      { icon: 'download', title: 'Archive buttons on YouTube', detail: 'Watch, Shorts, playlist and channel pages' },
      { icon: 'terminal', title: 'Runs on your machine', detail: 'Downloads with yt-dlp', shot: '/builds/tubevault/tubevault-options-status.png' },
      { icon: 'list', title: 'Playlists as a queue', detail: 'One visible job per video', shot: '/builds/tubevault/tubevault-popup.png' },
      { icon: 'film', title: 'Pick what to keep', detail: 'Video, audio, metadata and thumbnails', shot: '/builds/tubevault/tubevault-options-downloads.png' },
      { icon: 'tool', title: 'Guided setup', detail: 'A Setup tab for the local helper', shot: '/builds/tubevault/tubevault-options-setup.png' },
    ],
    color: 'from-red-500/20 to-rose-600/20',
    problem:
      'Videos go private and channels disappear, and the usual fix is a third-party downloader site.',
    solution:
      'Archive buttons on YouTube hand each job to yt-dlp on your own machine, with no remote server involved.',
    stack: [
      { name: 'Chrome MV3 · React · esbuild', layer: 'Frontend', detail: 'Content script UI on YouTube pages, popup queue, and options/history pages', tech: ['chrome', 'react', 'esbuild'] },
      { name: 'Node.js helper', layer: 'Backend', detail: 'Native-messaging host that drives yt-dlp in WSL', tech: ['node'] },
      { name: 'yt-dlp', layer: 'Backend', detail: 'The actual download engine - videos, thumbnails, and metadata', tech: ['ytdlp'] },
      { name: 'PowerShell', layer: 'Backend', detail: 'Installer that registers the native messaging host on Windows', tech: ['powershell'] },
    ],
    process: [
      'The split architecture is the whole trick: the extension never downloads anything itself - it hands jobs across Chrome\'s native-messaging bridge to a local helper, keeping the Web Store surface clean.',
      'Playlist and channel requests expand into per-video jobs, so a 300-video playlist is a queue you can watch drain, not a black box.',
      'A built-in Setup tab walks through the native host install - the part of local-first tools that usually loses people.',
      'Versioned like a real product: changelog, screenshots in the repo, v0.3.x and counting.',
    ],
    images: [
      { src: '/builds/tubevault/tubevault-popup.png', alt: 'TubeVault popup showing active downloads and queued work' },
      { src: '/builds/tubevault/tubevault-options-downloads.png', alt: 'TubeVault options - download history' },
      { src: '/builds/tubevault/tubevault-options-status.png', alt: 'TubeVault options - helper status panel' },
      { src: '/builds/tubevault/tubevault-options-setup.png', alt: 'TubeVault options - setup checklist' },
    ],
    github: 'https://github.com/n8watkins/tube-vault',
    repo: 'n8watkins/tube-vault',
  },
  {
    slug: 'scribe',
    name: 'Scribe',
    // T-Hub is no longer used (owner, round 8 of 2026-11-09): nothing on the site names it.
    logHide: ['T-Hub'],
    tagline: 'Speech-to-text for Windows',
    category: 'Desktop app',
    mine: true,
    tags: ['Slint', 'Rust', 'Whisper'],
    highlights: [
      // Each plays its scene in the live demo beside them (components/builds/demos/scribe/state.ts `sceneState`).
      { icon: 'mic', title: 'Works in any app', detail: 'Hold Ctrl + Win, talk, let go', scene: 'dictate' },
      { icon: 'type', title: 'Text as you talk', detail: 'Phrase by phrase', scene: 'live' },
      { icon: 'cpu', title: '11 Whisper models', detail: 'On your graphics card or the CPU', scene: 'models' },
      { icon: 'search', title: 'Searchable history', detail: 'Play back and combine dictations', scene: 'history' },
      { icon: 'file', title: 'Notes and export', detail: 'GitHub backup, Markdown, CSV or JSON', scene: 'notes' },
      { icon: 'droplet', title: 'Seven themes', detail: 'And shortcuts you can change', scene: 'themes' },
      // Tried on the sample higher up the page, not in the demo.
      { icon: 'volume', title: 'Voice paste', detail: 'Tap Shift to paste your recording', href: '#said' },
    ],
    color: 'from-slate-500/20 to-blue-600/20',
    problem:
      'Many dictation tools stream your voice to the cloud and charge a subscription, for something you use all day. I wanted one that does neither.',
    solution:
      'Hold a hotkey, talk, let go: whisper.cpp transcribes on your PC and the words land at your cursor. Scribe never uploads audio.',
    // The native Windows app (Scribe's native/, checked on its main 2026-12-16 and 28), the
    // download since 0.22.0.
    stack: [
      { name: 'Slint 1.19 · Rust', layer: 'Frontend', detail: 'The native window, tray menu and floating pill, drawn by Slint with no web view', tech: ['rust'] },
      { name: 'scribe-core · Rust', layer: 'Backend', detail: 'The shared engine: global hotkeys, audio capture with cpal, and text typed at your cursor through Win32, with your clipboard put back', tech: ['rust'] },
      { name: 'whisper.cpp', layer: 'Backend', detail: 'Speech to text on your PC: whisper-server keeps the model loaded, on your graphics card through Vulkan or on the CPU', tech: ['whispercpp'] },
      { name: 'NVIDIA Parakeet v3', layer: 'Backend', detail: 'A second speech engine: fast on a CPU, with punctuation built in, for 25 European languages', tech: ['nvidia'] },
      { name: 'SQLite (rusqlite)', layer: 'Backend', detail: 'History, notes and stats. Dictations are kept for 30 days unless you change it; notes keep their text until you delete them', tech: ['sqlite'] },
      // Only the updates are signed (with the updater's key); the installer has no code-signing certificate (Scribe's docs/install/windows.md).
      { name: 'GitHub Actions · Releases', layer: 'Cloud', detail: 'Installers built and tested in CI. Updates are signed, and the app checks the signature; the installer itself is not code signed', tech: ['actions'] },
    ],
    stackNote: 'The download is the native app, new in 0.22. It replaces the earlier Tauri build.',
    process: [
      'The warm-transcriber design is the speed trick: whisper-server holds the model in memory, so transcription starts at once.',
      'Live transcription runs phrase-by-phrase in the background while you talk, so text is ready the moment you release the hotkey.',
      'The native app is a Slint window around the shared engine, scribe-core, with no web view: the same dictation, in a lighter shell.',
      'The Windows installer is built and smoke-tested in CI on every release.',
      // From Scribe's README, Privacy (origin/main, 2026-12-16). "AI tools" are its selected-text
      // transform and note analysis: off by default, and they send text, never audio. Voice paste
      // (0.22.0) hands the recording to the app you paste into, which may send it on.
      'Privacy is mechanical, not a promise: speech is transcribed on your PC, and Scribe never uploads audio. A recording leaves your PC only if you paste it somewhere yourself. Scribe goes online only to download the speech models you choose and to check GitHub for updates. Two extras are off until you turn them on: GitHub backup, which copies your notes (and, if you choose, every transcript) as text to a private repo you own, and the AI tools (rewrite selected text, summarize a note), which send that text to the AI server you set, by default LM Studio on your own PC. No telemetry, no account.',
    ],
    // Its page shows the app through the demo below, with no screenshots section (owner, 2026-12-20).
    images: [],
    builtWith: ['slint'],
    // A working copy of the window on sample data (owner, 2026-12-12: "a working web app
    // version ... on the build page").
    demo: {
      id: 'scribe',
      width: 800,
      height: 620,
      // A phone shows the same window, scaled down, to watch (owner, 2026-12-12: people should "see
      // Scribe in action before they download it on Windows"); the features under it play scenes too.
      watch: { label: 'Play a dictation', scene: 'dictate' },
      still: {
        // The demo's own Home, so nothing changes when it loads (scripts/scribe-demo-pictures.mjs ... still).
        src: '/builds/scribe/demo-home.webp',
        alt: "Scribe's window on its Home page: ready for dictation, today's stats and the last transcript",
      },
    },
    tryIt: { label: 'Download for Windows', href: '/download/scribe', download: 'scribe' },
    github: 'https://github.com/n8watkins/scribe',
    availableOn: {
      // Windows only, no macOS or Linux version and no request link (owner, 2026-12-13: "change the
      // scribe page to say windows only now"). Native since 0.22.0.
      windows: { short: 'Native app, built with Slint', works: true },
      mac: { short: 'Paused: the last version, 0.21.2, still works but gets no updates for now', works: false, here: 'Scribe is Windows only.' },
      linux: { short: 'Paused: the last version, 0.21.2, still works but gets no updates for now', works: false, here: 'Scribe is Windows only.' },
      // Only the Markdown copy shows this: the page says it beside its download (data/scribe-page.ts).
      note: "The Windows installer isn't code signed, so SmartScreen warns on the first install: choose More info, then Run anyway. Copies installed with the regular Windows setup update themselves; MSI copies do not.",
    },
    repo: 'n8watkins/scribe',
    // Scribe publishes a GitHub Release for every version; those tell its story.
    log: 'releases',
    // Releases whose GitHub page has no readable notes, in words from Scribe's CHANGELOG
    // (origin/main, 2026-12-16), and a note under the Linux release now that it is Windows only.
    logReleases: {
      // Its GitHub page reads "no user-facing changes", but it is the first published release with
      // 0.21.0's changes (that tag never got a release), so its line is from 0.21.0's CHANGELOG.
      'v0.21.2': { line: "Scribe pastes into the app you're in when you stop talking, and pressing the key without speaking no longer types phantom text" },
      // Its notes lead with groundwork for the native app, which changed nothing in 0.20.0 itself.
      'v0.20.0': { line: 'Dictating over a full-screen game no longer minimizes it' },
      'v0.11.0': { aside: 'The Mac and Linux builds are paused: Scribe is Windows only for now.' },
      'v0.7.0': { line: 'Other apps can see when you are dictating, through a local server, a small command-line client and an MCP server' },
      'v0.6.0': { line: 'Whisper runs on your graphics card, with the CPU as the fallback, and a silent recording no longer pastes made-up text' },
      'v0.5.22': { line: 'Update checks no longer run into GitHub’s rate limit, so new versions are found again' },
      'v0.5.7': { line: 'Updates no longer fail on a file the speech server left locked' },
      'v0.2.0': { line: 'An early build, from before Scribe kept release notes' },
    },
  },
  {
    slug: 'pulse',
    name: 'Pulse',
    tagline: 'Live system health in your Windows tray',
    category: 'Desktop app',
    tags: ['Slint', 'Rust', 'Windows'],
    highlights: [
      { icon: 'tray', title: 'Tray only', detail: 'No taskbar button, no Alt+Tab entry' },
      { icon: 'grid', title: 'Live tiles', detail: 'Processor, memory, graphics, drives, network, battery and top apps', scene: 'panel' },
      { icon: 'chart', title: 'History per tile', detail: '3 minutes, 1 hour or 24 hours', scene: 'history' },
      { icon: 'terminal', title: 'WSL card', detail: 'Limits, agent sessions and dev servers', scene: 'wsl' },
      { icon: 'alert', title: 'Alerts on the title row', detail: 'Memory or a drive nearly full, or drive errors', scene: 'alerts' },
      { icon: 'star', title: 'Pin the drives you want', detail: 'Starred drives and graphics cards take turns on their tile', scene: 'pins' },
      // Since 0.10.0 (2026-12-21): downloaded and checked in the background, installed silently at the next start; Ask me and Off are options (Pulse's README, "Updates").
      { icon: 'refresh', title: 'Updates itself', detail: 'Installs at the next start, never while running; or Ask me, or Off', scene: 'update' },
      { icon: 'command', title: 'Click or Alt+Shift+P', detail: 'Expanded or compact, light or dark', scene: 'compact', leave: 'panel' },
    ],
    color: 'from-emerald-500/20 to-teal-600/20',
    // In the owner's words (2026-12-10): "my constant use of agents were drawing my ram and i wanted to save 100 mb spikes".
    problem:
      'I run coding agents all day and they were eating my RAM, so a monitor that costs about 100 MB every time I open it defeats the point.',
    solution:
      'Pulse is drawn natively: about 12 MB open and 7 MB hidden, where the webview version I built first took about 100 MB open and 28 MB hidden.',
    // Preview page only, pending the owner (2026-12-16). Figures from 0.4.1's measurement (process notes).
    pitch: {
      why: 'I run coding agents all day and they eat my RAM. A monitor that costs 100 MB every time I open it defeats the point.',
      lead: 'A native tray panel that watches memory without eating it.',
      facts: [
        { value: '~12 MB', label: 'open' },
        { value: '~7 MB', label: 'hidden in the tray' },
        { value: 'No webview', label: 'Rust and Slint, software rendered' },
        { value: 'Tray only', label: 'no taskbar button' },
      ],
    },
    stack: [
      { name: 'Slint · Skia (software)', layer: 'Frontend', detail: 'The panel is drawn natively, with no webview, for memory', tech: ['rust'] },
      { name: 'Rust', layer: 'Backend', detail: 'The tray app, and a system reader for processor, memory, top apps with icons, graphics, drive, network and battery', tech: ['rust'] },
      // Built on Windows with scripts/build-installer.ps1 (NSIS) and published by hand, not by Actions (Pulse's README).
      { name: 'Per-user installer · GitHub Releases', layer: 'Cloud', detail: 'Installs for the current user with no administrator rights; not code signed, so SmartScreen may ask once', tech: ['powershell'] },
    ],
    process: [
      'I built a Tauri webview shell first and compared it with a native Slint panel. The webview measured about 28 MB hidden at best and about 100 MB open; the native build measured about 7 MB hidden and about 12 MB open (version 0.4.1, private working set). Memory decided it, on 2026-11-25.',
      'The webview shell is parked, not deleted: a branch and a tag in the repo.',
      '0.7.0 shipped with tiles that needed two clicks, because every test opened cards through a switch and none clicked. Now a test on a Windows runner clicks every tile with real mouse input before anything merges.',
      'It reads Windows counters for graphics and per-drive speed, the way Task Manager does, so a card busy on compute work does not read as idle.',
      'The WSL row reads from outside Linux, so it shows only what it can know: which agent sessions exist, their folder name, busy or idle, processor and memory. It never implies what an agent is thinking.',
    ],
    // Real pictures of 0.8.0 from Pulse's CI (sample data, both themes; 2026-12-09), never the owner's PC.
    images: [
      { src: '/builds/pulse/panel-compact-dark.webp', alt: "Pulse's compact panel, dark: processor and memory tiles, the top apps by memory with WSL first, and graphics, drive and network tiles (sample data)" },
      { src: '/builds/pulse/panel-expanded-light.webp', alt: "Pulse's expanded panel, light: processor and memory tiles with sparklines, the top apps with their icons, and graphics, drive and network tiles (sample data)", tall: true },
      { src: '/builds/pulse/memory-24h-dark.webp', alt: "Pulse's memory card open over 24 hours: the chart against the 90% alert level, what is in use, cached and free, and the app that grew most", tall: true },
      { src: '/builds/pulse/wsl-dark.webp', alt: "Pulse's WSL card: memory, processors and swap against the .wslconfig limits, coding-agent sessions busy or idle, and the Linux programs (sample data)", tall: true },
      { src: '/builds/pulse/alerts-dark.webp', alt: "Pulse's alerts open from the title row: memory nearly full, a drive reporting errors and a drive almost full, each with a link to its card", tall: true },
      { src: '/builds/pulse/drives-stars-dark.webp', alt: "Pulse's drives card in the compact view: five drives, three of them starred, each with its free space and health" },
      { src: '/builds/pulse/panel-compact-light.webp', alt: "Pulse's compact panel in the light theme (sample data)" },
    ],
    // The mark Pulse's own installer and tray use (apps/native/assets/pulse.ico), at 256px.
    credits: [
      {
        name: 'Slint',
        href: 'https://slint.dev',
        note: "the native panel and the live demo are drawn with Slint, used under its royalty-free license.",
      },
      {
        name: 'Inter',
        href: '/third-party/pulse/OFL-Inter.txt',
        note: "one of the demo window's typefaces, under the SIL Open Font License 1.1.",
      },
      {
        name: 'Space Grotesk',
        href: '/third-party/pulse/OFL-SpaceGrotesk.txt',
        note: "the other typeface in the demo window, under the SIL Open Font License 1.1.",
      },
    ],
    builtWith: ['slint'],
    // Pulse's real panel, built for the browser at each release and loaded from demos.n8builds.dev
    // (components/builds/demos/wasm/), on sample data, beside the header. Live since the owner
    // settled the Slint license question (2026-12-16, Royalty-free 2.0, badge beside the demo).
    demo: {
      id: 'pulse',
      width: 380,
      height: 620,
      notices: {
        fonts: [
          { name: 'Inter', href: '/third-party/pulse/OFL-Inter.txt' },
          { name: 'Space Grotesk', href: '/third-party/pulse/OFL-SpaceGrotesk.txt' },
        ],
      },
      still: {
        // The release's own poster (0.10.0, dark), so the picture is in the page's first HTML and
        // nothing changes when the demo's poster replaces it.
        src: '/builds/pulse/demo-poster-dark.webp',
        alt: "Pulse's expanded panel, dark: processor and memory tiles with sparklines, the top apps with their icons, and graphics, drive and network tiles (sample data)",
      },
    },
    tryIt: { label: 'Download for Windows', href: '/download/pulse', download: 'pulse' },
    github: 'https://github.com/n8watkins/pulse',
    repo: 'n8watkins/pulse',
    availableOn: {
      // Windows only, no macOS or Linux version planned and no request link (owner, 2026-12-10).
      windows: { short: 'Works now', works: true },
      mac: { short: 'Not available', works: false, here: 'Pulse is Windows only.' },
      linux: { short: 'Not available', works: false, here: 'Pulse is Windows only.' },
    },
  },
  {
    slug: 'traybay',
    name: 'Traybay',
    tagline: 'One tray for your local apps',
    category: 'Desktop app',
    // Native (Slint, no web view) since 0.7.0 (Traybay's CHANGELOG and README, checked 2026-12-10).
    tags: ['Slint', 'Rust', 'Open contract'],
    highlights: [
      // The scenes are the web demo's own ids (Traybay's native-web-demo/scenes.json); only the preview page plays them.
      { icon: 'layers', title: 'One hub', detail: 'Your local apps together, each still running on its own', scene: 'hub' },
      { icon: 'activity', title: 'Cost per app', detail: 'Memory and CPU for each app, not the whole PC', scene: 'panel' },
      { icon: 'file', title: 'Open contract', detail: 'A small manifest and a status report', scene: 'trouble' },
      { icon: 'shield', title: 'Supervised', detail: 'Windows Job Objects; installs nothing unasked', scene: 'warning' },
      { icon: 'eye', title: 'Accessible hub', detail: 'Keyboard, screen reader and High Contrast' },
      // Since 0.11.0 (2026-12-17): downloaded in the background, installed silently at the next start, never while running; Ask me and Off are options.
      { icon: 'refresh', title: 'Updates itself', detail: 'Installs at the next start, never while running; or Ask me, or Off', scene: 'update' },
    ],
    color: 'from-slate-500/20 to-cyan-600/20',
    problem:
      'Every local tool brings its own tray icon, and nothing shows what they cost together.',
    solution:
      'One native tray hosts every app that follows its open contract and shows what each one costs; its window measured about 5 MB, against 66 MB for the web view version.',
    // Preview page only, pending the owner (2026-12-16), from his dictated story. The open window's
    // 4.0 to 4.3 MB is private memory measured in Traybay's Windows CI.
    pitch: {
      why: "I made a lot of local apps and Chrome extensions, and I wanted to see what each one costs in memory and CPU. I didn't want my tray full of things I'd made, but I still wanted to stop and start them without tearing them down.",
      lead: 'One lean, native tray for all of them.',
      facts: [
        { value: '~5 MB', label: 'installed' },
        { value: '4.0-4.3 MB', label: 'open window, measured in CI' },
        { value: 'No webview', label: 'Rust and Slint, software rendered' },
        { value: 'Job Objects', label: 'each app supervised by Windows' },
        { value: 'Signed updates', label: 'each checked before it runs' },
        { value: 'Open contract', label: 'a manifest and a status report' },
      ],
    },
    stack: [
      { name: 'Slint · Rust', layer: 'Frontend', detail: 'The tray icon, its menu and the hub window, drawn natively with no web view', tech: ['rust'] },
      { name: 'Rust workspace', layer: 'Backend', detail: 'The contract types and validation, the conformance kit, the OS layer (process snapshots, Job Objects, memory, GPU counters) and the host core', tech: ['rust'] },
      { name: 'The contract', layer: 'Backend', detail: 'A specification, JSON Schemas and fixtures that every implementation is tested against' },
      { name: 'GitHub Actions · Releases', layer: 'Cloud', detail: 'A per-user Windows installer and a signed update feed on GitHub Releases, which the app updates from', tech: ['actions'] },
    ],
    process: [
      'The contract came first, alone: specification, schemas, fixtures and a conformance kit, before any tray code, so apps such as VoiceDock could build against something fixed.',
      'Windows came first. The host core, measurement, the hub and self-update are done; checks and opt-in setup are next.',
      "0.7.0 moved it from a web view app to a native Slint window, for memory: the window measured about 5 MB, against 66 MB for the web view app of 0.6.x. The web view app is gone from the repo and lives on only in its history.",
      'Traybay was called N8 Tray until 0.9.0, the rename release. The installer and the repository now carry the new name.',
    ],
    // Real pictures from Traybay's CI (the native window end-to-end job on main, 2026-12-08), with the
    // conformance kit's stand-in test apps, never a real desktop.
    images: [
      { src: '/builds/traybay/hub.webp', alt: "Traybay's hub in its CI test run: the status, one stand-in test app with its stop button, one more app folded, and Traybay itself at 7 MB" },
      { src: '/builds/traybay/app-panel.webp', alt: "A hosted app's own panel: its state and its memory and CPU over the last 15 minutes, here a stand-in test app that is not running" },
      { src: '/builds/traybay/settings.webp', alt: "Traybay's settings: start at sign-in, notifications only for problems, and update checks where nothing installs without a click" },
    ],
    credits: [
      {
        name: 'Slint',
        href: 'https://slint.dev',
        note: 'the native window and the live demo are drawn with Slint, used under its royalty-free license.',
      },
      {
        name: 'Inter',
        href: '/third-party/Inter-OFL.txt',
        note: "the demo window's typeface, under the SIL Open Font License 1.1.",
      },
    ],
    builtWith: ['slint'],
    // Traybay's real window, built for the browser at each release and loaded from demos.n8builds.dev
    // (components/builds/demos/wasm/). Live since the owner settled the Slint license question
    // (2026-12-16, Royalty-free 2.0, badge beside the demo).
    demo: {
      id: 'traybay',
      width: 380,
      height: 400,
      notices: { fonts: [{ name: 'Inter', href: '/third-party/Inter-OFL.txt' }] },
      still: {
        // The release's own poster (0.10.0, dark), so nothing moves when the demo's poster replaces it.
        src: '/builds/traybay/demo-poster-dark.webp',
        alt: "Traybay's hub on sample data, dark: three of four apps running with their memory and CPU, one over its 1 GB warning",
      },
    },
    tryIt: { label: 'Download for Windows', href: '/download/traybay', download: 'traybay' },
    github: 'https://github.com/n8watkins/traybay',
    // The repo was renamed from n8tray to traybay with the 0.9.0 release (2026-12-08).
    repo: 'n8watkins/traybay',
    availableOn: {
      // Windows only, no macOS or Linux version planned and no request link (owner, 2026-12-07).
      // The native Windows build that is coming is in its process notes.
      windows: { short: 'Works now', works: true },
      mac: { short: 'Not available', works: false, here: 'Traybay is Windows only.' },
      linux: { short: 'Not available', works: false, here: 'Traybay is Windows only.' },
    },
  },
  {
    slug: 'openping',
    name: 'OpenPing',
    tagline: 'Uptime monitoring on your own Cloudflare',
    category: 'Web tool',
    tags: ['Cloudflare Workers', 'D1', 'React'],
    highlights: [
      { icon: 'activity', title: 'Every kind of check', detail: 'HTTP, TCP, DNS, SSL, domain expiry and heartbeat', shot: '/builds/openping/features.webp' },
      { icon: 'cloud', title: "On Cloudflare's free plan", detail: 'A check run every 12 minutes', shot: '/builds/openping/free-plan.webp' },
      { icon: 'clock', title: 'Schedule-aware', detail: 'Off-hours never count as downtime', shot: '/builds/openping/schedule-aware.webp' },
      { icon: 'globe', title: 'Public status pages', detail: 'Plus an embeddable widget and an SVG badge', shot: '/builds/openping/status.webp' },
      { icon: 'bell', title: 'Alerts where you are', detail: 'Slack, Teams, Discord, Telegram, email, phone or webhook' },
      { icon: 'tool', title: 'Free tools', detail: 'No sign-up', shot: '/builds/openping/is-it-down.webp' },
    ],
    color: 'from-sky-500/20 to-blue-600/20',
    problem:
      "Uptime monitors are subscriptions that keep your data, and they count an app's planned sleep as downtime.",
    solution:
      "It runs in your own Cloudflare account on the free plan, checks every 12 minutes and follows each app's schedule, so off-hours never cost uptime.",
    stack: [
      { name: 'Cloudflare Workers · Hono · Zod', layer: 'Backend', detail: 'The API, the scheduled checks and the public status feed', tech: ['workers', 'hono', 'zod'] },
      { name: 'Cloudflare D1', layer: 'Cloud', detail: 'Monitors, incidents and uptime history, rolled up from samples to daily and monthly', tech: ['d1'] },
      { name: 'React 19 · Vite · Tailwind v4', layer: 'Frontend', detail: 'The admin app (an installable PWA), status pages and free tools', tech: ['react', 'vite', 'tailwind', 'pwa'] },
      { name: 'Resend · Web Push · Discord', layer: 'Backend', detail: 'Alerts by email, phone notification, Discord or signed webhook', tech: ['resend', 'webpush', 'discord'] },
    ],
    process: [
      'Schedule-aware checking is the idea the rest follows: Render\'s free tier sleeps between visits, so OpenPing keeps the apps awake only when they matter and never counts the off-hours as an outage.',
      'It runs live at openping.n8builds.dev, watching my own sites and apps, with a public status page anyone can check.',
      'Secrets are handled like a product: monitor settings are encrypted with AES-GCM, heartbeat tokens are stored only as hashes, and first-run setup needs a one-time setup token.',
      'It stays inside Cloudflare\'s free plan: one scheduled run every 12 minutes, at most 200 checks per run.',
    ],
images: [
      { src: '/builds/openping/features.webp', alt: 'OpenPing features: HTTP and API, heartbeat and cron, DNS, TCP, domain and SSL checks, and suspended apps' },
      { src: '/builds/openping/free-plan.webp', alt: "What Cloudflare's free plan covers: a check run every 12 minutes, about 24 monitors at once, up to 200 per run" },
      { src: '/builds/openping/schedule-aware.webp', alt: 'Schedule-aware monitoring: an app watched Monday to Friday, 9 to 6, and shown as scheduled off outside those hours' },
      // Recapture once the live status page changes (the services it shows were retired on 2026-11-08).
      { src: '/builds/openping/status.webp', alt: 'A live OpenPing status page: each monitored service with 90 days of uptime bars' },
      { src: '/builds/openping/is-it-down.webp', alt: "OpenPing's free Is it down? tool: n8builds.dev is up, reachable with HTTP 200" },
    ],
    clip: {
      webm: '/builds/openping/clip.webm',
      mp4: '/builds/openping/clip.mp4',
      poster: '/builds/openping/clip-poster.webp',
      alt: 'A short clip of OpenPing in use: a status page with three services, then adding a check for n8builds.dev, which is checked at once, comes up and joins the status page as operational',
      phone: {
        webm: '/builds/openping/clip-phone.webm',
        mp4: '/builds/openping/clip-phone.mp4',
        poster: '/builds/openping/clip-phone-poster.webp',
        alt: 'The same on a phone: OpenPing\'s status page, adding a check for n8builds.dev from the phone layout, and the status page showing it operational',
      },
    },
    // Try it live: the free Is it down? tool, a real check with no sign-up.
    tryLive: 'https://openping.n8builds.dev/tools/is-it-down',
    // The landing page is the product's front door (owner, 2026-11-08).
    tryIt: { label: 'Host your own', href: 'https://openping.n8builds.dev/install' },
    moreActions: [
      { label: 'Try the free tools', href: 'https://openping.n8builds.dev/tools' },
    ],
    github: 'https://github.com/n8watkins/open-ping',
    liveSite: 'https://openping.n8builds.dev',
    liveSiteIsLanding: true,
    repo: 'n8watkins/open-ping',
  },
  {
    slug: 'solara',
    name: 'Solara',
    // In What's cookin' since 2026-12-30 (data/upcoming.ts), not a Lab card; its page leads back there.
    homepage: false,
    tagline: 'Know your sun window',
    category: 'Web app',
    tags: ['Next.js', 'Firebase', 'Stripe'],
    highlights: [
      { icon: 'sun', title: 'Lower-UV windows', detail: 'For each activity, your skin type and sunscreen', shot: '/builds/solara/app-activity-window.webp' },
      { icon: 'calendar', title: 'Live UV forecasts', detail: 'On a dashboard and a week calendar', shot: '/builds/solara/app-uv-today.webp' },
      { icon: 'user', title: 'No account needed', detail: 'Sign in free with Google to sync your plan', shot: '/builds/solara/app-skin-type.webp' },
      { icon: 'heart', title: 'Vitamin D log', detail: 'Kept in your browser', shot: '/builds/solara/app-vitamin-d.webp' },
      { icon: 'smartphone', title: 'English and Spanish', detail: 'Installable on your phone like an app', shot: '/builds/solara/landing-es.webp' },
    ],
    color: 'from-yellow-500/20 to-orange-600/20',
    problem:
      "The UV index is a number, not an answer: whether you can be outside depends on your skin, the activity and how long you'll be out.",
    solution:
      'Live UV, your skin type and your sunscreen become lower-UV windows for each activity, with no account needed.',
    stack: [
      { name: 'Next.js 16 · React 19 · TypeScript', layer: 'Frontend', detail: 'App Router with static export, installable as a PWA', tech: ['nextjs', 'react', 'typescript', 'pwa'] },
      { name: 'Tailwind CSS', layer: 'Frontend', detail: 'Dashboard and onboarding UI', tech: ['tailwind'] },
      { name: 'Open-Meteo', layer: 'Backend', detail: 'Live UV and weather forecasts (free, no API key)', tech: ['openmeteo'] },
      { name: 'Firebase', layer: 'Cloud', detail: 'Google sign-in, Firestore sync, Cloud Messaging push, Hosting, and Functions', tech: ['firebase'] },
      { name: 'Stripe', layer: 'Backend', detail: 'Pro plan billing through Firebase Functions (built, launching with Pro)', tech: ['stripe'] },
      { name: 'Vitest · Playwright · GitHub Actions', layer: 'Cloud', detail: 'Unit and browser tests gate every deploy', tech: ['vitest', 'playwright', 'actions'] },
    ],
    process: [
      'Static export keeps hosting fast and cheap: the windows are computed in the browser against the Open-Meteo API.',
      'Safe windows are computed per activity, skin profile and sunscreen setting, with durations adjustable in preferences.',
      'Free and Pro tiers: Stripe checkout will fulfill Pro through a Firebase Function, so the static site never handles payments.',
      'A planning aid, not medical advice: the app says so up front, because UV and individual sensitivity change quickly.',
    ],
images: [
      { src: '/builds/solara/app-activity-window.webp', alt: "Solara's dashboard in Sydney: the next lower-UV slot for a run, 6pm to 6:45pm, and the day's UV by hour" },
      { src: '/builds/solara/app-uv-today.webp', alt: "Solara's dashboard: today at a glance, live UV by the hour on a sun arc, burn time and a vitamin D estimate" },
      { src: '/builds/solara/app-skin-type.webp', alt: "Solara's setup with no account: choosing a skin type, each with its burn time" },
      { src: '/builds/solara/app-vitamin-d.webp', alt: "Solara's vitamin D log: today's and the last seven days' estimates, and sessions kept in the browser" },
      { src: '/builds/solara/landing-es.webp', alt: "Solara in Spanish: Sabe cuándo salir, with the app's dashboard in Spanish beside it" },
    ],
    clip: {
      webm: '/builds/solara/clip.webm',
      mp4: '/builds/solara/clip.mp4',
      poster: '/builds/solara/clip-poster.webp',
      alt: "A short clip of Solara in use: picking Sydney and a skin type, the day's UV by the hour, then adding a run and getting its lower-UV window",
      phone: {
        webm: '/builds/solara/clip-phone.webm',
        mp4: '/builds/solara/clip-phone.mp4',
        poster: '/builds/solara/clip-phone-poster.webp',
        alt: "The same on a phone: picking Sydney and a skin type, then adding a run and getting its lower-UV window",
      },
    },
    // Try it live: the planner as a guest.
    tryLive: 'https://solara-uv.web.app/app/',
    // Straight into the planner.
    tryIt: { label: 'Find your sun window', href: 'https://solara-uv.web.app/app/' },
    github: 'https://github.com/n8watkins/solara',
    liveSite: 'https://solara-uv.web.app',
    liveSiteIsLanding: true,
    repo: 'n8watkins/solara',
    // Refactors and internal milestones the filters let through.
    logHide: ['fmtH', 'V1 hardening'],
  },
  {
    // n8games (owner, 2026-11-16): its own page, fun and light in the games'
    // own look, with a page for each game under it (/builds/n8games/<game>).
    // Its address is linked from the games site ("Learn more"): keep the slug.
    slug: 'n8games',
    name: 'n8games',
    // Linked from the homepage's n8games ad and the /games card, not a Lab row.
    homepage: false,
    tagline: 'Party games on your phones, on an open-source room kit',
    category: 'Web app',
    status: 'in the lab',
    tags: ['Cloudflare Workers', 'Durable Objects', 'three.js', 'Open source'],
    color: 'from-amber-500/15 to-orange-700/15',
    solution:
      'n8games is party games for friends in one room, each on their own phone: a character room where you join with a code and vote for the next game by standing in its light, games for one phone passed around, and games played at a table. The rooms run on Cloudflare Durable Objects that sleep between moves, and the kit under them is MIT-licensed.',
    // Its page has its own layout (components/builds/n8games/), so it carries
    // none of the template's parts; its five games are data files in data/n8games/games/.
    stack: [],
    process: [],
    images: [],
    tryIt: { label: 'Play n8games', href: N8GAMES_URL },
    github: N8GAMES_REPO,
    // The build log follows it (owner, 2026-11-26: "we should add n8games and nettrailers").
    repo: 'n8watkins/n8-games',
    liveSite: N8GAMES_URL,
  },
  {
    slug: 'portfolio-rank',
    name: 'Portfolio Rank',
    tagline: 'The developer portfolio leaderboard',
    category: 'Web app',
    tags: ['Next.js', 'Cloudflare Workers', 'TypeScript'],
    highlights: [
      // From its own code and RANKING.md (checked 2026-12-22): code checks rank first, people's votes move a place from the fifth vote on, and no AI ranks anyone.
      // The count is the one its homepage shows (its lib/portfolio-count.ts).
      { icon: 'image', title: '3,000+ portfolios', detail: 'Each with a real screenshot' },
      { icon: 'check', title: 'Ranked by code checks first', detail: 'Speed, accessibility, project links, contact and more' },
      { icon: 'users', title: 'Then by your votes', detail: 'Two portfolios side by side: pick the better one' },
      { icon: 'github', title: 'One vote per matchup', detail: 'With a free sign-in' },
      { icon: 'gauge', title: 'Lighthouse scores', detail: 'For every site' },
      { icon: 'refresh', title: 'Synced daily', detail: 'From the open developer-portfolios list' },
    ],
    color: 'from-cyan-500/20 to-blue-600/20',
    problem:
      'Developer portfolios live in long lists sorted A to Z, with no way to find the great ones.',
    solution:
      "3,000+ portfolios, ranked by code checks first and then by people's head-to-head votes, each with a screenshot and Lighthouse scores. It started from Emma Bostian's open list.",
    stack: [
      { name: 'Next.js · React · TypeScript', layer: 'Frontend', detail: 'Face-off voting, leaderboard, and the searchable catalog', tech: ['nextjs', 'react', 'typescript'] },
      { name: 'Tailwind CSS', layer: 'Frontend', detail: 'Browse UI and portfolio cards', tech: ['tailwind'] },
      { name: 'NextAuth', layer: 'Backend', detail: 'Sign-in so each person gets one vote per matchup', tech: ['nextauth'] },
      { name: 'Turso (libSQL)', layer: 'Backend', detail: 'Votes, ratings, and the catalog', tech: ['turso'] },
      { name: 'Playwright · Cloudflare R2', layer: 'Cloud', detail: 'Screenshots of every portfolio, stored in R2', tech: ['playwright', 'r2'] },
      { name: 'Cloudflare Workers · GitHub Actions', layer: 'Cloud', detail: 'Hosting, plus daily jobs that sync the list and refresh it', tech: ['workers', 'actions'] },
    ],
    process: [
      'Open source and community-built - the catalog started from a public list, and anyone can add theirs.',
      "Code checks set the starting order, out of 100: speed, accessibility, the share card, working project links, a resume, GitHub and contact. From a portfolio's fifth vote on, people's face-off votes move its place. No AI model grades a page.",
      'The pipeline runs itself: daily GitHub Actions sync the upstream list and refresh screenshots and scores.',
      'Free, with a Ko-fi support link - stars and contributions welcome.',
    ],
    images: [],
    credits: [
      {
        name: 'Emma Bostian, developer-portfolios',
        href: 'https://github.com/emmabostian/developer-portfolios',
        note: 'The community list Portfolio Rank started from, curated by Emma and thousands of contributors since 2019. Go star it.',
      },
      {
        name: 'Ali Spittel',
        href: 'https://twitter.com/ASpittel/status/1171604728951779328',
        note: 'Her 2019 tweet asking developers to share their portfolios is what started the list.',
      },
    ],
    cta: {
      heading: 'Vote, or add your portfolio',
      body: 'Pick the better of two portfolios in about five seconds, or add yours: paste its link, with no account, to see its Lighthouse scores and what the code checks find. That score sets where it starts in the rankings.',
      label: 'Add yours on Portfolio Rank',
      href: 'https://portfoliorank.dev/add',
    },
    // Recorded with demo-kit (storyboards/portfolio-rank.ts and portfolio-rank-phone.ts).
    clip: {
      webm: '/builds/portfolio-rank/clip.webm',
      mp4: '/builds/portfolio-rank/clip.mp4',
      poster: '/builds/portfolio-rank/clip-poster.webp',
      alt: "A short clip of Portfolio Rank in use: two developers' portfolios side by side, picking the one to hire from, then the next pair and another pick",
      phone: {
        webm: '/builds/portfolio-rank/clip-phone.webm',
        mp4: '/builds/portfolio-rank/clip-phone.mp4',
        poster: '/builds/portfolio-rank/clip-phone-poster.webp',
        alt: 'The same on a phone: picking one of two portfolios, then the next pair and another pick',
      },
    },
    // Try it live: a face-off as a guest.
    tryLive: 'https://portfoliorank.dev/play',
    tryIt: { label: 'Vote in a face-off', href: 'https://portfoliorank.dev/play' },
    github: 'https://github.com/n8watkins/portfolio-rank',
    liveSite: 'https://portfoliorank.dev',
    repo: 'n8watkins/portfolio-rank',
  },
  {
    // release-kit, the tool that writes this site's release notes and build log (round 9 of
    // 2026-11-09: the homepage's release-kit column links here, "how it works"). A dev tool,
    // so not on the homepage's Lab; every claim is from its README and STANDARD.md.
    slug: 'release-kit',
    name: 'release-kit',
    homepage: false,
    tagline: 'Releases that write themselves',
    category: 'Dev tool',
    tags: ['CLI', 'GitHub Actions', 'Open source'],
    highlights: [
      { icon: 'check', title: 'Checked commits', detail: 'As they are written, and again in CI' },
      { icon: 'tag', title: 'Versions from commits', detail: 'SemVer, no guessing' },
      { icon: 'file', title: 'Notes for users', detail: 'New, Fixed, Faster and Safer' },
      { icon: 'package', title: 'GitHub Releases', detail: 'Published when a version tag is pushed' },
      { icon: 'shield', title: 'Checked before the tag', detail: 'A clean install and every check, first' },
      { icon: 'terminal', title: 'Briefs your agents', detail: 'The same rules, in AGENTS.md' },
    ],
    color: 'from-cyan-500/20 to-blue-600/20',
    problem:
      'Release notes get written last, by hand, from a history full of "wip", and where coding agents write most commits, a rule in a doc is not followed unless something checks it.',
    solution:
      'One command sets up checked Conventional Commits, and from that history it picks the version, writes the notes and publishes the release. The apps, extensions and tools on this site release this way.',
    stack: [
      { name: 'Node.js scripts', layer: 'Frontend', detail: 'The CLI and the commit hook: plain Node, with no runtime dependencies', tech: ['node'] },
      { name: 'GitHub Actions', layer: 'Cloud', detail: 'Commit checks on every push and pull request title, the Release workflow and a weekly OSV security scan; every action pinned to a commit', tech: ['actions'] },
      { name: 'Dependabot', layer: 'Cloud', detail: 'One grouped pull request per kit release keeps each repo current' },
    ],
    process: [
      'Install: one command in the repo (npx --allow-git=root github:n8watkins/release-kit .) adds the commit hook, the workflows, RELEASING.md and a short rules block in AGENTS.md, then you review the diff and commit it. A website or an experiment can take the light level (--level light): the commit checks and updates, without releases.',
      'Commit: every message is a Conventional Commit: type(scope): subject. A commit-msg hook rejects a bad one as it is written, and CI checks every pushed commit and every pull request title, since a squash merge commits the title.',
      'Write for users: feat, fix, perf and security subjects are the release notes, so they read as patch notes ("the logo strip no longer stutters"). A Release-note: line rewords a technical subject, or keeps it out; chores, docs and tests never show.',
      'Release: npm run release -- --push reads the commits since the last tag, picks major, minor or patch and writes the CHANGELOG section. GitHub then checks that commit from a clean install, and only when it passes is the vX.Y.Z tag pushed.',
      'Publish: the tag runs the Release workflow, which checks the tag against every version file, runs the checks again, checksums any files it ships and creates the GitHub Release with those notes.',
      'Show it: this site reads every project\'s releases and user-facing commits from GitHub each hour, and that is the build log on the homepage and at /builds.',
    ],
    images: [],
    cta: {
      heading: 'Set it up on your repo',
      body: 'It needs a package.json and a package-lock.json. Run the one command in the repo, review what it added, commit it, and your next release writes its own notes.',
      label: 'Get release-kit on GitHub',
      href: 'https://github.com/n8watkins/release-kit#quick-start',
    },
    tryIt: { label: 'Get release-kit', href: 'https://github.com/n8watkins/release-kit' },
    github: 'https://github.com/n8watkins/release-kit',
    repo: 'n8watkins/release-kit',
  },
  {
    // The developer portfolio, as a template (owner, round 12 of 2026-11-09: it is a
    // different thing from this site, so it gets its own full story). From its README
    // and package.json (n8watkins/dev-portfolio, checked 2026-11-09); the pictures are of
    // portfolio.n8builds.dev, retaken 2026-11-09.
    slug: 'portfolio',
    name: 'Developer portfolio',
    homepage: false,
    tagline: 'A portfolio that gets you hired',
    category: 'Website',
    tags: ['Next.js', 'Cloudflare Workers', 'Open source'],
    highlights: [
      { icon: 'terminal', title: 'Who you are, first', detail: 'A whoami terminal, your portrait and your other sites', shot: '/builds/portfolio/home-2026-11.webp' },
      { icon: 'map', title: 'About you', detail: 'Where you are on a map, and your stack', shot: '/builds/portfolio/about-2026-11.webp' },
      { icon: 'briefcase', title: 'Experience timeline', detail: 'Each role and what you shipped', shot: '/builds/portfolio/experience-2026-11.webp' },
      { icon: 'grid', title: 'Your projects', detail: 'Each with a picture and a link', shot: '/builds/portfolio/workshop-2026-11.webp' },
      { icon: 'mail', title: 'Contact and footer', detail: 'Everything in one place', shot: '/builds/portfolio/contact-2026-11.webp' },
    ],
    color: 'from-teal-500/20 to-cyan-600/20',
    problem:
      'Someone hiring reads a portfolio in a minute, and most start as a template full of placeholder projects that never gets tested.',
    solution:
      'A hire-me page on the same kind of codebase as n8builds.dev, Next.js 16 on Cloudflare Workers, tested in six browsers on every pull request. Fork it and make it yours.',
    stack: [
      { name: 'Next.js 16 · React 19 · TypeScript', layer: 'Frontend', detail: 'App Router, a page per project, and share cards drawn at build time', tech: ['nextjs', 'react', 'typescript'] },
      { name: 'Tailwind CSS 4 · Motion', layer: 'Frontend', detail: 'Dark only; Inter is bundled, so a build never fetches fonts', tech: ['tailwind'] },
      { name: 'Cloudflare Workers', layer: 'Cloud', detail: 'Deployed through OpenNext on every push to main', tech: ['workers'] },
      { name: 'Sentry · analytics', layer: 'Cloud', detail: 'Errors through Sentry, loaded once the page is idle; Google Analytics only after consent, and Cloudflare Web Analytics', tech: ['sentry'] },
      { name: 'Playwright · GitHub Actions', layer: 'Cloud', detail: 'Lint, types and a production build, then Playwright in Chromium, Firefox, WebKit and two phones, on every pull request', tech: ['playwright', 'actions'] },
    ],
    process: [
      'Fork it: the code is MIT licensed. The photos, screenshots, resume and the copy about me are not, so replace them with your own.',
      'Make it yours: your projects, your experience and your links live in data files, and each project gets its own page from them.',
      'Check it: npm test runs the Playwright suite against a production build; CI runs it on every pull request.',
      'Ship it: every push to main deploys to Cloudflare Workers (DEPLOY.md), and release-kit writes the release notes from the commits.',
    ],
    images: [
      { src: '/builds/portfolio/home-2026-11.webp', alt: "The developer portfolio's first screen: Hi, I'm Nathan, a whoami terminal, the portrait and cards for n8builds.dev and techforpros.com" },
      { src: '/builds/portfolio/about-2026-11.webp', alt: 'About me: a few paragraphs, a portrait, a map of Los Angeles and the stack I build with' },
      { src: '/builds/portfolio/experience-2026-11.webp', alt: "Where I've built: a timeline of roles, each with what I shipped" },
      { src: '/builds/portfolio/workshop-2026-11.webp', alt: 'My workshop: techforpros.com and n8builds.dev, each with a picture and what it is' },
      { src: '/builds/portfolio/contact-2026-11.webp', alt: "Let's build something together: the email button, social links and the footer" },
    ],
    tryIt: { label: 'Visit the portfolio', href: 'https://portfolio.n8builds.dev' },
    liveSite: 'https://portfolio.n8builds.dev',
    github: 'https://github.com/n8watkins/dev-portfolio',
    repo: 'n8watkins/dev-portfolio',
  },
  {
    // This site. Every claim here is checked against the repo (tests, CI, headers,
    // Lighthouse runs); refresh the test counts when the suites grow.
    slug: 'n8builds',
    name: 'n8builds.dev',
    tagline: 'This site, tested like a product',
    category: 'Website',
    tags: ['Next.js', 'Playwright', 'Open source'],
    color: 'from-blue-500/20 to-cyan-600/20',
    solution:
      "n8builds.dev holds my builds, the N8's Notions blog and the Loadout, and it is run like a product. Every pull request runs lint, type checks, the unit tests, and the browser tests and Lighthouse budgets for what it changed. Every night the whole Playwright suite, more than 450 tests, runs across six projects (the APIs, plus Chromium, Firefox, WebKit, a Pixel 7 and an iPhone 14). Branch protection holds every merge until it is green (a docs-only change skips the browser suite), and the source is public.",
    stack: [
      { name: 'Next.js 16 · React 19 · TypeScript', layer: 'Frontend', detail: 'App Router in strict mode; build pages and posts refresh every six hours, and publishing a post refreshes the blog at once', tech: ['nextjs', 'react', 'typescript'] },
      { name: 'Tailwind CSS 4 · Motion', layer: 'Frontend', detail: 'Theme tokens in CSS, scroll reveals, and reduced motion honored on every animation', tech: ['tailwind'] },
      { name: 'Sanity', layer: 'Backend', detail: "N8's Notions posts, read through the CDN client, so a new post needs no deploy", tech: ['sanity'] },
      { name: 'Cloudflare Workers · OpenNext', layer: 'Cloud', detail: 'Deploys from main to Cloudflare Workers through OpenNext; DNS, email and Turnstile on Cloudflare too', tech: ['workers', 'cloudflare'] },
      { name: 'Cloudflare D1 · Durable Objects', layer: 'Backend', detail: 'The waitlist and anonymous counts in D1; contact-form rate limits in Durable Objects, shared by every instance and failing closed when unreachable', tech: ['cloudflare'] },
      { name: 'Sentry', layer: 'Cloud', detail: 'Errors and CSP violation reports, through a same-origin tunnel that forwards only this project', tech: ['sentry'] },
      { name: 'Playwright · Vitest', layer: 'Cloud', detail: 'Browser, accessibility (axe), security-header and API tests, plus unit tests, on every pull request', tech: ['playwright', 'vitest'] },
      { name: 'Lighthouse 13', layer: 'Cloud', detail: 'Five runs per page on desktop and three on mobile; CI fails if the median misses a performance, accessibility, FCP, LCP or CLS budget', tech: ['lighthouse'] },
    ],
    process: [
      'The nightly Lighthouse run failed the homepage on layout shift (CLS 0.29). Slowing the CPU 6x reproduced it at 0.91: the browser painted the vertically centered hero before the page finished streaming in, and the hero re-centered as it grew. The hero is now top-aligned and its glows mount after hydration, and CLS measures 0.000 at 1x, 4x and 6x slowdown.',
      'Lighthouse budgets run in CI on the home, blog, build log, loadout and Solara pages on desktop, plus a mobile pass on the home, blog and builds pages. Recent desktop runs scored 0.98 to 1.00 for performance and 1.00 for accessibility, best practices and SEO; the homepage report pictured here has a 0.9s LCP and zero layout shift.',
      'An enforced Content-Security-Policy lists every third-party origin, next to X-Frame-Options, nosniff, a strict referrer policy, COOP and a Permissions-Policy that turns off the camera, microphone and location. An E2E test checks the headers on every page and fails on any CSP violation, including a full contact-form submission through Turnstile.',
      'The contact form checks size, content type, a Zod schema, a honeypot and a Turnstile token issued for this hostname, then allows 5 messages an hour per IP and a daily cap for the whole site. In production, if Turnstile or the rate limits are unreachable, it rejects the message and asks the visitor to email instead.',
      'Every build page and blog post has its own 1200x630 share card, drawn with next/og over the same generated art as the blog covers. An API test walks the sitemap and checks each page for a canonical URL, a unique title and a preview image that loads.',
      'Built with Claude Code as the pair programmer: features are planned in docs in the repo, built in parallel git worktrees, and land as pull requests that branch protection holds until CI is green. This page was one of them.',
    ],
    images: [
      { src: '/builds/n8builds/home-hero-2026-10.webp', alt: 'The n8builds.dev homepage hero at desktop width: the name, the whoami terminal, the prompt, build, ship, repeat chain and the portrait' },
      { src: '/builds/n8builds/lighthouse-2026-10.webp', alt: 'Lighthouse report for the homepage from CI: performance 99, accessibility, best practices and SEO 100, LCP 0.9s, CLS 0' },
      // CI run #169 on main (the #48 merge), retaken 2026-10-26.
      { src: '/builds/n8builds/ci-checks-2026-10.webp', alt: 'A GitHub Actions run on main: lint, types and unit tests, eight E2E jobs, Lighthouse and the CI result, all passing' },
    ],
    github: 'https://github.com/n8watkins/n8builds-web',
    liveSite: 'https://n8builds.dev',
    // The site's own releases (release-kit) and user-facing feat/fix/perf commits.
    repo: 'n8watkins/n8builds-web',
    // CI plumbing and internal history the filters let through: the retired
    // free tools, the split from the old portfolio repo, Sentry config jargon.
    logHide: ['debugging port', 'CanIHost', 'Portfolio 2.0', 'official skill'],
  },
]

/**
 * Builds kept for later but not shown anywhere on the site: no page, no card,
 * no sitemap entry. To bring one back, move it into `builds` above.
 * VibeLog was here (paused 2026-10-22) until 2026-12-02, when the owner decided
 * not to host it on n8builds at all ("i dont want to host vibelog on n8builds"):
 * its entry is gone, and /builds/vibelog still redirects to the Lab.
 */
export const hiddenBuilds: Build[] = [
  // On hold (2026-10-23): the owner is deciding what to do with it; its repo is private.
  {
    slug: 'chrome-extension-kit',
    name: 'Chrome Extension Launch Kit',
    tagline: 'Config-driven Manifest V3 starter',
    category: 'Starter template',
    tags: ['WXT', 'React', 'MV3'],
    color: 'from-blue-500/20 to-cyan-600/20',
    problem:
      'Every new Chrome extension restarts from the same boilerplate: popup and options scaffolding, a settings system, a permissions story, a data inventory, and a release-readiness checklist - rebuilt slightly worse each time.',
    solution:
      'A config-driven Manifest V3 starter built on WXT, React, and TypeScript. Clone it, run setup, and edit one file - extension.config.ts - which controls project metadata, tier, links, permissions, capabilities, data inventory, and developer panels.',
    stack: [
      { name: 'WXT', layer: 'Frontend', detail: 'MV3 build tooling, dev server, and zip packaging' },
      { name: 'React · TypeScript', layer: 'Frontend', detail: 'Structured popup and options pages' },
      { name: 'extension.config.ts', layer: 'Frontend', detail: 'Single config file driving the whole template' },
    ],
    process: [
      'Three deliberate quality tiers - Internal, Public Source, Public Product - so a weekend tool and a Web Store release have different (documented) bars.',
      'V1 is intentionally a template, not a builder: no analytics, no feedback backend, no store automation. Boundaries are written down in the PRD.',
      'A check:extension health command verifies the config and release readiness before shipping.',
      'Born from the patterns repeated across VoiceDock (then Piper TTS), TL;DW, and TubeVault - this kit is those lessons, extracted.',
    ],
    images: [],
  },
]

export function getBuild(slug: string): Build | undefined {
  return builds.find(b => b.slug === slug)
}
