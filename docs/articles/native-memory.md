# Article source: going native to save memory (Pulse, Traybay, Scribe)

Status: fact-checked source material, not a draft for publishing.
Written 2026-11-30 for a future n8 Notions post or X article.
Every number below names where it was read.
Anything that could not be checked against a repo, PR or measurement script is marked "notes only" or "not measured".

## The one-paragraph story

Three small Windows tray apps kept in memory all day: Pulse (a system monitor), Traybay (a tray that manages local apps, formerly N8 Tray) and Scribe (dictation).
Pulse was built native from the start, after a side-by-side with a webview build.
Traybay moved from Tauri (a webview) to a native Slint window in 0.7.0 (2026-12-04), and Scribe's whole interface is being moved the same way on Windows.
The reason is memory: a window that costs 5 MB instead of 66 MB is one you can leave running all day.
Scribe's macOS and Linux builds keep the Tauri version, because writing a native layer per platform is not worth the time; Pulse and Traybay are Windows only (owner, 2026-12-07 and 2026-12-10).

## What changed and why

### Webview versus native, in plain words

- A webview app draws its screens with a hidden copy of a browser engine (WebView2 on Windows).
  The engine runs in extra processes and holds memory whether or not you are looking at the window.
- A native Slint app draws the screens itself, with no browser engine.
  Pulse uses Slint's software renderer (no graphics-card driver), which keeps memory lowest.
- Windows trims the memory of a hidden webview, so the closed or hidden number is not terrible for a webview app.
  The real gap shows when the window is open: the browser engine starts, and the cost jumps by tens of MB.
- Source for the trade-off in Pulse's own words: `docs/reference/panel-preview.html` in the Pulse repo (the comparison page), and the Pulse README "Status" section.

### The decision, with dates

- 2026-11-25: Pulse stays native (Slint, no webview), chosen over a Tauri webview shell "for memory".
  Source: Pulse README, Status section.
- 2026-11-25: Scribe and N8 Tray both go "all Slint", Windows first.
  A throwaway trial came first and said "go, with conditions" (`spikes/slint-trial/RESULTS.md` in the Scribe repo, PR #141).
- 2026-11-29: native Slint on Windows first.
  macOS and Linux use Tauri versions of Scribe, Traybay and Pulse, because the owner does not want to invest in a native Mac and Linux layer.
  Pulse for Mac and Linux was paused until someone asked (superseded on 2026-12-10, see below).
  Source: owner decision, recorded in the owner's project notes (notes only), and written into the repos by Scribe PR #178, Pulse PR #17 and Traybay PR #64.
- 2026-12-10: Pulse is a Windows app for good.
  The macOS and Linux versions are dropped, and nothing is made on request any more.
  Source: owner decision, recorded in `docs/DECISIONS.md`.
- The cost, stated up front: two sets of screens per app.
  Mac and Linux get core fixes at once but window features later, in batches (Traybay `docs/NATIVE-SWITCH.md`, PR #62, still open).

## Metrics

Memory figures are private working set, the number Task Manager shows in its Memory column, unless a row says otherwise.
All were measured on the owner's own Windows 11 PC (two monitors, an RX 7800 XT plus the Ryzen's built-in graphics, 31 GB RAM), not a lab machine.
Several readings were taken while other programs were running on that PC.
Treat every number as "about".

### Pulse (system monitor)

| State | Native Slint (shipping) | Tauri webview build (parked) | How and when |
|---|---|---|---|
| Hidden in the tray | about 7 MB | about 28 MB at best | Native: version 0.4.1, `scripts/measure.ps1` with the real reader, 2026-11-27 (Pulse PR #13: 7.3 MB, hidden). Webview: 2026-11-25 comparison, Pulse README. |
| Panel open | about 12 MB (11.7 to 12.1 MB measured) | about 100 MB | Same sources. |
| CPU, hidden | about 0.3% of one core (0.28% measured) | not measured | Pulse PR #13 and README. |

Corrections worth telling honestly:

- On 2026-11-25 the native build was first reported as "about 1 MB hidden" and "5 to 11 MB open".
  That 1 MB came from a run on sample readings and was the low point right after the panel hides.
  PR #13 (2026-11-27) re-measured with the real reader and corrected it to about 7 MB.
  The webview comparison still holds with the corrected number.
- The same comparison page records a first estimate that went the other way: before measuring, the webview was expected to blow a 60 MB budget.
  Measured, a hidden webview did not (Scribe hidden: 21 MB, N8 Tray closed: 5 MB, same page).
  The page then estimated the native saving as "about 16 MB while hidden and maybe 60 to 80 MB while open".
  The later numbers above (28 versus 7 hidden, 100 versus 12 open) are the better evidence.
- With Slint's GPU renderer (`PULSE_RENDERER=skia`) Pulse measured about 108 MB.
  The software renderer is the reason memory stays low (Pulse README).

### Traybay (formerly N8 Tray)

| State | Native Slint | Tauri webview (installed N8 Tray) | How and when |
|---|---|---|---|
| Closed (tray only) | about 3 MB | 4.7 MB (0.6.0 installed) | Native: release build of main at f07e23b, measured 2026-11-29 (owner notes only; Traybay PR #62 states "about 3 MB closed"). Tauri: same notes. |
| Window open, hub | about 5 MB | about 66 MB | Native 5 MB: PR #62 and README ("about 5 MB native"). Tauri 66 MB: measured 2026-11-25 (owner notes, README, Traybay `docs/DECISIONS.md` D33: "its window costs about 66 MB more in its WebView processes"). |
| Window open, Settings | 6.6 MB | not measured | 2026-11-29, owner notes only; PR #62 gives the range "5 to 6.6 MB open". |
| CPU, idle | about 0.2% of one core | not measured | 2026-11-29, owner notes only. Not found in any repo file. |

Earlier, smaller measurement (placeholder window, 2026-11-25, `native/scripts/measure.ps1`, median of three readings, from D33 in `docs/DECISIONS.md`):

| Run | Closed | Window open |
|---|---|---|
| Native shell, `software` renderer, drop window after hide | 2.39 MB | 4.07 MB |
| Native shell, `software`-only build | 2.41 MB | 3.57 MB |
| Installed Tauri N8 Tray 0.5.0 | 4.9 to 5.3 MB | about 66 MB more in WebView processes |

Notes on these:

- The 2.4 MB figures used a placeholder window, not the real screens, so they are a floor.
  The 2026-11-29 figures use the real screens and are the ones to quote.
- The webview's closed figure is low (about 5 MB) because Windows trims it.
  The honest headline is the open window: about 66 MB against about 5 MB.
- The 66 MB is extra memory in the WebView processes, added to the tray process itself.
  The decision log says the whole tray plus window is about 115 MB by private memory with the window open (D24, owner PC, 2026-11-25); 5 MB native is compared against the 66 MB extra.
  Check this wording before using 66 MB as "total open cost".

### Scribe (dictation)

The owner's call (2026-11-30): Traybay and Pulse are the article's main examples, since both have a measured native "after".
Scribe is the "before" case and what gets converted next.

Measured 2026-11-30 on the owner's PC, installed Scribe (the Tauri app he uses daily), private working set of Scribe and every process under it (WebView2 and the speech engine), sampled every 2 s.
Script and raw samples, next to this file: `scribe-memory-sample.ps1` and `scribe-memory-2026-11-30.csv` (114 samples, 09:58 to 10:03 Pacific; the hidden 42.9 MB reading was a one-off snapshot taken earlier the same day).

| State | Today's Tauri app | Of which WebView2 | Speech engine | Native Slint |
|---|---|---|---|---|
| Hidden, window not opened for a long while (Windows had trimmed it) | 42.9 MB | about 40 MB (8 processes) | 0.3 MB | not measured (not ported yet) |
| Idle, window opened earlier in the session | about 167 MB | about 111 MB | 42 MB | not measured |
| Using the window (History) and dictating, peak | about 192 MB | about 131 MB | 45 MB | not measured |
| 1 to 3.5 minutes after closing the window (flat) | about 185 MB | about 124 MB | 45 MB | not measured |

What this shows:

- Scribe's own process is about 3 MB; the WebView2 processes are most of the rest.
- Once the window has been opened, closing it gives almost nothing back: three and a half minutes later it still held about 185 MB, with no downward trend.
  Only after a long time hidden does Windows trim it back toward 43 MB.
- CPU stayed near zero at idle and peaked at about 6% of the machine while the window was in use.
- Private bytes (commit) were about 1.6 to 1.8 GB throughout, mostly the speech engine's model; that is not what Task Manager's Memory column shows, so quote working set.

Earlier readings from 2026-11-25 (owner notes only): about 81 MB idle, about 200 MB with the window open (about 115 MB of it WebView2), about 270 MB while dictating with the window open.
The 2026-11-30 run is the one to quote: it has a script, raw samples and named states.

What exists for Scribe's native side is a throwaway trial, not the real app.
It measured on 2026-11-25, same PC, with fixture data (Scribe repo `spikes/slint-trial/RESULTS.md`, PR #141; `software` renderer):

| Trial state | Result | Pass mark |
|---|---|---|
| Idle in the tray | 2.0 MB | 15 MB or less |
| Floating pill animating | 2.8 to 3.1 MB | 20 MB or less |
| Main window open on a 2,000-row history | 7.3 MB (11.2 MB with the Skia renderer) | 40 MB or less |
| 10 s after closing the window | 3.8 MB | idle plus 5 MB |

Do not present the trial numbers as Scribe's native memory.
The trial has no dictation engine, no audio and no real screens, and the 2,000-row history is fixture data.
They show what the toolkit costs, not what Scribe will cost.
The article should say Scribe's native numbers are "not yet measured" until the port ships and is measured with the same script.

A second oddity, now explained: a comparison page on 2026-11-25 reads Scribe "with its webview hidden" at 21 MB, while the notes say 81 MB idle the same day.
The 2026-11-30 run shows why: a hidden Scribe ranges from about 43 MB (long untouched, trimmed) to about 185 MB (window opened recently), so "idle" depends on when the window was last opened.

## Context links

- n8builds-web PR #224, "feat: desktop builds with Scribe, Pulse and Traybay, and what runs on your system" (merged 2026-11-30): https://github.com/n8watkins/n8builds-web/pull/224
- Live pages: https://n8builds.dev/builds/scribe, https://n8builds.dev/builds/pulse, https://n8builds.dev/builds/traybay (all checked to return 200 on 2026-11-30).
- What the pages say about systems: Scribe is today's app on Windows with native coming, and Tauri on macOS and Linux.
  Pulse is native on Windows only, with no macOS or Linux version planned (Windows only for good since 2026-12-10).
  Traybay works on Windows today (renamed from N8 Tray with 0.9.0, 2026-12-08), with native coming, and no macOS or Linux version (Windows only since 2026-12-01, confirmed 2026-12-07).
- Pulse repo: https://github.com/n8watkins/pulse (README Status, `scripts/measure.ps1`, PRs #13, #17, #18; webview shell kept on branch `spike/webview`, tag `parked/webview`).
- Traybay repo (renamed from n8tray, 2026-12-08): https://github.com/n8watkins/traybay (README, `docs/DECISIONS.md` D33 for measurements, PRs #42 native skeleton, #62 switch plan (open), #64 platform note).
- Scribe repo: https://github.com/n8watkins/scribe (PR #141 trial and `spikes/slint-trial/RESULTS.md`, PR #176 engine split from Tauri, PR #177 phase 2 plan `docs/NATIVE-PHASE2.md` (open), PR #178 platform note).

## Honest caveats

- One PC, owner's own, not a controlled lab.
  Other programs were running, and during the Scribe trial the WSL side was busy (load average about 28); memory figures do not depend on that, timings do.
- Measures are private working set (Task Manager's Memory column).
  Windows trims hidden webviews, which flatters the "closed" webview number.
  Commit and private bytes are higher for both kinds (Pulse's webview reserved about 250 MB commit on paper).
  Say which number you quote.
- Pulse "before" is a parked prototype build, not a shipped product.
  Traybay and Scribe "before" numbers are the shipped Tauri apps.
- Scribe has no native number yet; its "before" was measured 2026-11-30 (see the Scribe section).
  The port is in progress (engine split from Tauri in PRs up to #176, phase 2 plan in open PR #177).
- Some Traybay 2026-11-29 figures (3 MB closed, 6.6 MB Settings, 0.2% CPU, the 4.7 MB installed 0.6.0 reading) exist in the owner's notes and PR #62's text only, not in a script output file in the repo.
- The look is "indistinguishable at a glance", not pixel-identical: text smoothing differs and there is no backdrop blur (Scribe trial).
- Known toolkit gaps: Chinese typed text can show empty boxes without a per-language font (the owner accepted this as a limit), right-to-left text needs a workaround, and screen readers, input methods and real clicks still need hands-on checks.
- Trade-off: two sets of screens per app.
  Mac and Linux get fixes at once but features later.
  Slint's royalty-free desktop license requires an "About Slint" notice in the apps.
- The Windows installers are not code signed, so SmartScreen warns (Pulse README).

## Possible angles and headlines

- "5 MB or 66 MB: what a webview window costs in a tray app"
- "I measured my own tray apps, and I was wrong twice" (the 1 MB mistake, and the first guess that a hidden webview would be too heavy)
- "Native on Windows, Tauri everywhere else: how I chose not to rewrite three apps three times"
- "A tray app should cost less than the tab you are reading it in"
- "Why 'closed' numbers lie: Windows trims hidden webviews, so measure with the window open"
- A build-log style post: Pulse (native from day one) versus Traybay and Scribe (converted), with the same measuring script and the same PC.
  Wait for Scribe's native number before running this one.

## Source index

- Owner project notes (not in a repo): `scribe-all-slint.md`, `pulse-native-tray.md`, `n8tray-rebuild.md`, `platform-split.md`.
- Pulse repo, `README.md`; `docs/reference/panel-preview.html`; `scripts/measure.ps1`; PRs #13, #17, #18.
- Traybay repo (was n8tray), `README.md`; `docs/DECISIONS.md` D33 (lines 354 to 380); PRs #42, #62, #64.
- Scribe repo, `spikes/slint-trial/RESULTS.md` at origin/main; PRs #141, #142, #176, #177, #178.
- n8builds-web PR #224.
