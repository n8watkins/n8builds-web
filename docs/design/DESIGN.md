---
version: "1.0"
name: "n8builds.dev"
description: "A dark navy build-in-public workshop. Cyan-to-blue light on a navy canvas, Inter for everything, a system mono for labels, hairline white borders, soft rounded panels, and a few working icons and wires that move."
extracted: "2026-12-20, from the code and the live site, not designed"
reference: "components/sections/HeroV2.tsx with components/ui/BuildLoop.tsx (the owner likes the hero as it is)"
theme:
  default: "dark"
  supports: ["dark"]
  forced: true
colors:
  canvas: "#050812"
  canvas-hsl: "226 57% 4.5%"
  foreground: "0 0% 98%"
  text:
    heading: "slate-50 (#f8fafc)"
    primary: "slate-100 (#f1f5f9)"
    secondary: "slate-300 (#cad5e2)"
    tertiary: "slate-400 (#90a1b9)"
    quiet: "#8291a7 (slate-450, the site's own)"
    faint: "#768399 (slate-475, the site's own)"
    muted-blue: "#9cadc5 (--color-muted-blue, section intros)"
  accent:
    soft: "cyan-200 (#a2f4fd)"
    text: "cyan-300 (#53eafd)"
    base: "cyan-400 (#00d3f2)"
    deep: "cyan-500 (#00b8db)"
    gradient: "cyan-400 to blue-500 (#00d3f2 to #2b7fff)"
    fill: "blue-600 (#155dfc)"
  border:
    default: "white at 8%"
    soft: "white at 10%"
    control: "white at 12%"
    accent: "cyan-400 at 30%"
  status:
    success: "emerald-400"
    warning: "amber-300"
    danger: "red-400"
typography:
  sans:
    fontFamily: "Inter (one bundled variable file, 400 to 900, Latin)"
    source: "app/layout.tsx, app/fonts/inter-latin-wght-400-900.woff2"
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace"
    source: "Tailwind's default font-mono; no mono file is loaded"
  weights: [400, 500, 600, 700, 800]
  heading-tracking: "tight (-0.025em)"
radius:
  pill: "9999px"
  control: "12px (rounded-xl)"
  small: "8px (rounded-lg)"
  tag: "6px (rounded-md)"
  card: "16px (rounded-2xl)"
  panel: "24px (rounded-3xl)"
motion:
  hover: "150ms to 200ms, ease-out"
  entrance: "0.55s, cubic-bezier(0.25, 0.1, 0.25, 1), 16px rise"
  reveal: "0.9s, cubic-bezier(0.33, 1, 0.68, 1), 40px rise, once"
  reduced-motion: "no animation, no transitions, no smooth scroll"
breakpoints:
  1sm: "320px"
  xs: "360px"
  sm: "40rem"
  md: "48rem"
  lg: "64rem"
  xl: "80rem"
  2xl: "96rem"
  3xl: "120rem"
  4xl: "150rem"
  tight: "under 40rem, only on a page with [data-tight]"
column: "max-w-site, 72rem, between 72rem and 82rem from 1280px up"
---

# n8builds.dev design rules

## What this is

This file is the site's own rulebook, taken from what the code and the live site already do.
It is not a new look and it is not borrowed from another site.
Where the site follows a rule, the rule is here with the file that shows it.
Where the site breaks its own rule, that is in `FINDINGS.md`, with counts.
Exact values are in `tokens.json`, and `tests/unit/design-tokens.test.ts` checks every color and font token in it against `app/globals.css`, Tailwind's `theme.css` and `app/layout.tsx`, so the two files cannot drift.

The shape follows the Manaburn kit (front matter, numbered principles, then laws for spacing, type, radius, motion and components), and only the shape.
None of its values, words, marks or fonts are used here.

The reference is the home page hero: `components/sections/HeroV2.tsx`, `components/sections/HeroV2.module.css` and `components/ui/BuildLoop.tsx`.
The owner likes the hero as it is, so when a rule below and the hero disagree, the hero wins and the rule gets fixed.

How the numbers were taken (2026-12-20):
Counts are over `app/` and `components/` (306 files), leaving out `app/preview/` and `components/kit/`, which are being rebuilt.
Computed styles are from https://n8builds.dev/ in headless Chromium at 390 and 1366 wide.
"Used Nx in Mf" means N uses in M files.

## Core principles

1. **One dark site.**
   The site is dark only: `ThemeProvider` forces `dark` (`app/layout.tsx`), there is no theme toggle, and the page is `#050812` navy (`--color-darkBlue`, `app/globals.css`).
   `docs/DECISIONS.md` ("Brand and content") says the same: the site is dark-only.
2. **Cyan to blue is the light.**
   Accent is cyan-300 for text and outlines, cyan-400 for edges and tints, and a `cyan-400` to `blue-500` gradient for the one phrase that should glow (the hero tagline, section highlights).
   The hero tagline is `bg-linear-to-r from-cyan-300 via-cyan-400 to-blue-500 bg-clip-text` (`components/sections/HeroV2.tsx`).
   `docs/DECISIONS.md` says blue and cyan accents, no purple (the Twitch brand color in the navbar is the one exception).
3. **Text steps down in slate.**
   Headings are slate-50, body slate-300, supporting copy slate-400, and the two site-made steps `slate-450` and `slate-475` hold small text above 4.5:1 (`app/globals.css`, `@theme`).
4. **Borders are hairlines of white.**
   A panel is a 1px `border-white/8` on a faint white tint, never a solid gray.
   `border-white/8` is the most used border in the code (119 uses in 56 files).
5. **Soft, rounded, quiet.**
   Cards are 16px, buttons 12px, tags 6px, chips and icon buttons full pills.
   Nothing has a hard corner except page bands and the footer.
6. **Mono is for labels.**
   Anything that names, counts or tags (a build's tag pill, the terminal lines in the hero, the build loop's chips, dates) is mono (`font-mono`, 131 uses in 58 files); everything you read is Inter.
7. **Things work, and a little moves on its own.**
   Icons are working drawings that animate (`components/ui/PartIcons.tsx`), the hero's grid carries running lights, and the build loop's wire has a comet.
   Everything that moves stops under `prefers-reduced-motion`, and nothing moves layout.
8. **Plain labels.**
   Buttons say what they do ("Download for Windows", "Find your sun window"), with no arrow glyphs in the text and no shimmer sweeps (`docs/DECISIONS.md`, "Featured pills, button labels and shimmer").
   Page titles use " | " and no visible copy uses the em dash.
   Copy is American English.

## Color

### Roles

| Role | Value | Used for | Where |
| --- | --- | --- | --- |
| Canvas | `#050812` (`bg-darkBlue`, `bg-background`) | Page background, the color every panel sits on | `app/globals.css` (`--color-darkBlue`, `--background` in `.dark`), `app/layout.tsx` |
| Foreground | `0 0% 98%` | Default text | `app/globals.css` (`--foreground`) |
| Heading text | slate-50 | h1 to h3, hero name | `components/ui/SectionMark.tsx`, `HeroV2.tsx` |
| Primary text | slate-100 | Card titles, page text | 166 uses in 68 files |
| Secondary text | slate-300 | Body copy | 130 uses in 67 files |
| Supporting text | slate-400 | Labels, footer links, captions | 167 uses in 74 files |
| Quiet text | `#8291a7` (slate-450), `#768399` (slate-475) | Small muted text that must still pass 4.5:1 | `app/globals.css` `@theme` |
| Section intro | `#9cadc5` (`text-muted-blue`) | The line under a section heading | `app/globals.css` `@theme`, `components/ui/SectionMark.tsx` |
| Wire | `#22d3ee` (`wire`), `#67e8f9` (`wire-light`), `#38bdf8` (`wire-sky`) | Glows, the build loop, the card | `app/globals.css` `@theme inline static`; an alpha is still `rgb(34 211 238 / a)` |
| One page or product | `scribe-paper`, `scribe-accent`, `scribe-quiet`, `games-amber`, `tweet-blue`, `tweet-gray`, `tweet-ink`, `tweet-line` | The Scribe page, the n8games band, the X card | `app/globals.css` `@theme` |
| Accent text | cyan-300 | Links on hover, icons, labels, focus outlines | 321 uses in 88 files |
| Accent edge | cyan-400 at 20 to 40% | Accent chips, highlighted cards | `border-cyan-400/30` (16 uses) |
| Accent tint | cyan-400 at 10% | Icon chips, accent pills | `bg-cyan-400/10` (29 uses) |
| Gradient | cyan-400 to blue-500 | One glowing phrase, progress bars, a thin top bar | `from-cyan-400 to-blue-500` (31 uses) |
| Blue fill | blue-600 | Solid fills with white text (5.2:1) | `components/sections/FeaturedProjects.tsx` |
| Success, warning, danger | emerald-400, amber-300, red-400 | Live, caution, error | `components/ui/RepoButtons.tsx` (amber star), `components/sections/FeaturedProjects.tsx` (emerald) |

### Rules

- Surfaces on the navy are white at low alpha: `bg-white/4` for a quiet panel, `bg-white/8` for its hover.
  Do not paint a new solid navy hex for a panel (see `FINDINGS.md` for the 88 that exist).
- Product colors belong to one product's main button and nothing else: Scribe blue-600 to sky-700, OpenPing emerald-400, Solara orange-500 to orange-400 (`accents` in `components/sections/FeaturedProjects.tsx`).
- Text on a light fill is slate-950 (OpenPing, Solara); text on a blue fill is white.
- Contrast: `slate-450` and `slate-475` exist because stock slate-500 and slate-600 fall under 4.5:1 on the navy (comment in `app/globals.css`).
- Glows and wires are cyan at low alpha.
  They are drawn with the wire color, the older cyan-400 (`var(--color-wire)` when solid, `rgb(34 211 238 / a)` with an alpha), which is a slightly different cyan from the Tailwind v4 `cyan-400` used in classes.
  Treat them as the same accent.

## Typography

### Families

- **Inter**, one bundled variable file (`app/fonts/inter-latin-wght-400-900.woff2`, weights 400 to 900, no italics, no fraction features) loaded with `next/font/local` in `app/layout.tsx`.
  It is the only face on every page except the games pages.
- **System mono** (Tailwind's default `font-mono`, `ui-monospace, SFMono-Regular, Menlo, ...`).
  No mono font file is loaded, so labels render in the visitor's own mono.
- The games pages own their look: Baloo 2 and Nunito (`components/builds/n8games/fonts.ts`).
  That is a deliberate exception, not drift.

### Sizes and weights (measured on the live home page)

| Role | 390 wide | 1366 wide | Classes |
| --- | --- | --- | --- |
| Hero name | 51.2px, 800, -1.28px | 84px, 800, -2.1px | `font-extrabold tracking-tight text-slate-50`, fluid `text-[min(3.2rem,calc((100vw-2.5rem)/6.6))]`, `lg:text-[5.25rem]` |
| Hero tagline | 24px, 700 | 30px, 700 | `font-bold tracking-tight`, cyan to blue gradient text |
| Section heading (SectionMark) | 36px, 700, -0.9px | 48px, 700, -1.2px | `text-4xl font-bold tracking-tight text-slate-50 sm:text-5xl` |
| The Lab heading | 48px | 72px | the same mark, larger |
| Card or part title (h3) | 24px, 700 | 28px, 700 | `text-2xl font-bold tracking-tight` |
| Body | 14px, 400, 20px line | 14px | `text-sm` (307 uses in 107 files) |
| Button | 14px, 600 | 14px, 600 | `text-sm font-semibold` |
| Label | 11.2px mono | 11.2px mono | `font-mono text-[0.7rem]`, `tracking-label` (0.16em) when uppercase |
| Small label | 12px | 12px | `text-xs` (131 uses) |

- Headings are bold or extrabold with `tracking-tight`; nothing is set lighter than 400 (`app/layout.tsx` comment).
- Weights in use: semibold 259, bold 188, extrabold 39, medium 23, normal 12 (`font-*` classes).
- Small caps labels are uppercase with wide tracking: `uppercase tracking-label text-slate-450` (78 `uppercase` uses in 49 files).
- Hero lines scale with the screen so they stay on one line on a phone (`HeroV2.tsx`).

## Spacing

- The unit is Tailwind's 4px step.
  The steps used most are 2 (384 uses), 3 (366), 4 (306), 5 (208), 1.5 (183), 1 (181), 2.5 (163), 6 (155) and 8 (112).
- Page gutter: `px-5` on phones, `sm:px-8` from 40rem (`HeroV2.tsx`, `components/layout/Navbar.tsx`).
- Content column: `max-w-site` (`--container-site`, `app/globals.css`): 72rem, and from 1280px up it is the screen less 24rem, between 72rem and 82rem.
  Live: 382px wide at 390, 1152px at 1366.
- A section heading has `mb-10` under it on desktop (`SectionMark`).
- Cards pad `p-4` on phones and `sm:p-5` or `sm:p-6` from 40rem (`app/agents/page.tsx`, `components/sections/LoadoutDevTools.tsx`).
- The fixed navbar is 68px high; `html` has `scroll-padding-top: 80px` so anchors clear it (`app/globals.css`).
- The phone home page can be set tighter with the `tight:` variant, only on a page marked `data-tight` (`app/globals.css`, `components/sections/tight.ts`).

## Radius

- `rounded-full`: chips, tags with a count, icon buttons, the hero's portfolio link and portrait.
- `rounded-xl` (12px): every button and input.
  Live: the Lab buttons compute to 12px.
- `rounded-lg` (8px): small buttons, icon tiles, menu items.
- `rounded-md` (6px): tag pills (`components/ui/TagPill.tsx`).
- `rounded-2xl` (16px): cards and panels.
  Live: the build log card computes to 16px.
- `rounded-3xl` (24px): large feature panels and the section icon chip on desktop.
- Most used: full 153, xl 147, lg 115, 2xl 98 (616 `rounded` uses; 44 are arbitrary).

## Borders and glows

- Borders are 1px.
  Default `border-white/8`, raised panels `border-white/10`, outlined buttons `border-white/12`, accent cards `border-cyan-400/30`, and `hover:border-cyan-300/50` for an outlined control on hover.
- The base layer sets every border to the theme border color (`*, ::before, ::after { border-color: var(--color-border) }`, `app/globals.css`).
- A glow is a soft cyan box-shadow or radial gradient and is never used for text.
  The still pool of light behind the hero name is `radial-gradient(closest-side, rgb(34 211 238 / 0.075), rgb(37 99 235 / 0.035) 55%, transparent)` (`components/sections/HeroV2.module.css`, `.glow`).
- The hero grid fades out evenly on every side (a radial mask) and its lines are `rgb(148 163 184 / 0.085)` (`HeroV2.module.css`; `docs/DECISIONS.md`, "The hero grid fades out on every side").
- Hover glow on tiles is the shared lift: up 3px, a tint and a glow in the tile's `--accent` (default cyan), 200ms (`components/ui/hoverLift.ts`).

## Buttons and links

Kinds that exist, and when each is used:

| Kind | Look | Use | Where |
| --- | --- | --- | --- |
| Primary | `rounded-xl px-4 py-2 text-sm font-semibold`, solid or gradient fill in the product's color, white or slate-950 label | One per Lab row, to the live thing | `PrimaryButton`, `components/sections/FeaturedProjects.tsx` |
| Outline | `rounded-xl border border-white/12 bg-white/4 text-slate-200 hover:bg-white/8 hover:text-slate-50` | Full story, secondary actions | `outline` in `FeaturedProjects.tsx` |
| Split | Star and GitHub joined, amber star half | Repo actions | `components/ui/RepoButtons.tsx` |
| Pill link | `rounded-full`, a light running round its edge, cyan label on dark | The hero's portfolio link | `.hire` in `HeroV2.module.css` |
| Icon button | `h-12 w-12` (`size-10` tight), `rounded-lg`, slate-400 to slate-200 on hover | Social icons | `HeroV2.tsx` |
| Nav link | `px-3 py-2 text-sm text-slate-400 hover:text-slate-100 hover:bg-white/5 rounded-lg` | Navbar | `components/layout/Navbar.tsx` |
| Text link | slate-400 to cyan-300 on hover | Footer, in-copy | `components/layout/SiteFooter.tsx` |

- One button rule for every Lab and Loadout row: one primary, then Full story, then the Star and GitHub split (`docs/DECISIONS.md`, "Brand and content").
- No shimmer sweep on any call to action, and no arrow glyphs in labels (`docs/DECISIONS.md`).
- A button shows its icon at 16px (`h-4 w-4`, 119 uses) or 14px (`h-3.5 w-3.5`, 77) left of the label; an outside link adds a 14px external-link icon and a screen-reader "(opens in a new tab)".
- Buttons do not grow on hover; the row's buttons stay level (`buttonBase` comment).
  Hover changes color or background, not size.
- Brand marks (Windows, Chrome, YouTube) sit before the word that names them (`components/ui/ActionLabel.tsx`, `components/ui/TagPill.tsx`).

## Cards

- A card is `rounded-2xl border border-white/8` on `bg-white/[0.02]` to `bg-white/4`, or on a very dark navy panel with 70% opacity.
  Live: the build log card is 16px radius, a 1px border at white 8%, and a 70% navy fill, 342px wide at 390 and 1088px at 1366.
- Cards with a link get `hover:border-cyan-300/30` and the `focus-visible:focus-ring` ring (`transition-colors duration-200`).
- Tile hover is the shared lift (`components/ui/hoverLift.ts`): `hoverLift` for display tiles, `hoverLiftFocusable` for ones that take focus.
- Tag pills: `rounded-md border border-white/8 bg-white/3 px-2 py-0.5 font-mono text-[0.68rem] text-slate-400`, 14px mark left of the text (`components/ui/TagPill.tsx`).
- Accent pills: `rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2 text-[0.62rem] font-bold text-cyan-300`.

## Section headings

- Every home section opens with `SectionMark` (`components/ui/SectionMark.tsx`): a rounded icon chip (`h-11 w-11`, `rounded-2xl bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-300/30`) beside the name, centered, then one line of intro in `text-muted-blue`, then an optional action.
- Part headings carry their part's color bar (`docs/DECISIONS.md`, "Brand and content").
- Small uppercase eyebrows exist in some places (`text-xs font-bold uppercase tracking-label`), but the part headings have no eyebrow by decision.

## Icons

- Icons are `react-icons` (Feather `fi` for UI, Simple Icons and Font Awesome for brands), 16px or 14px in buttons, always `aria-hidden` (`app/provider.tsx` sets that for all of them).
- Section marks and the navbar menu use the site's own working drawings, which animate on hover and on a shared beat (`components/ui/PartIcons.tsx`, `components/ui/PartIconClock.tsx`, `.part-icon` rules in `app/globals.css`).
- A brand's mark is shown in the brand's own color; a mark that is black is shown white; a thing with no public mark gets a plain slate glyph (`docs/DECISIONS.md`, "Brand and content").

## Motion

### What moves on its own

- The hero grid's running lights (`components/card/CardLights.tsx`), the prompt, build, ship, repeat chain with its comet and loop-back wire on a 9.2s loop (`n8cometSweep` and friends in `app/globals.css`, `components/ui/BuildLoop.tsx`), and the whoami lines typing out (`whoami-type`).
- Part icons (the flask's bubbles, the pot's steam), the live dots, the marquees.
- These are infinite: 19 animations are running on the home page at 390 and 39 at 1366 (live count with `document.getAnimations()`).

### What moves because of the visitor

- Hover: color, background and border over 150 to 200ms, `ease-out` (`duration-200` 77 uses, `duration-150` 29, `duration-300` 39).
- Scroll into view: blocks below the fold rise 40px over 0.9s on `cubic-bezier(0.33, 1, 0.68, 1)`, once (`.reveal`, `components/ui/Reveal.tsx`).
- Load: above the fold, content fades up 16px over 0.55s on `cubic-bezier(0.25, 0.1, 0.25, 1)` (`fade-up`, `components/ui/FadeIn.tsx`); the hero portrait settles in over 0.6s after 0.18s.
- Exit: the consent banner leaves in 0.22s (`consent-out`).

### Rules

- Animate opacity and transform only, so nothing shifts layout, and end on `transform: none` so no containing block is left behind (comments in `app/globals.css`).
- Start a fade at 1% opacity, not 0, so the largest paint is not held back (`fade-up`, `hero-portrait-in`).
- Above-the-fold motion is CSS from the server HTML, not script (`HeroV2.tsx` header comment).
- Reduced motion: every animation runs one near-instant iteration, transitions are removed, smooth scrolling is off, and the hero grid and lights stand still (`@media (prefers-reduced-motion: reduce)`, `app/globals.css`).
  Live check: with reduced motion on, 0 animations run (against 20 and 42 with it off) and `scroll-behavior` is `auto`.
- No shimmer on any call to action (`docs/DECISIONS.md`).

## Focus rings

- The default is `focus-visible:focus-ring` (`@utility focus-ring` in `app/globals.css`: `outline-2 outline-offset-2 outline-cyan-300`).
  A control with another offset writes the outline classes out, still in cyan-300.
  Amber controls keep their orange ring.
- A ring is `focus-visible`, never `focus`, so a mouse click does not flash it.
- Form controls use `focus-visible:ring-2` (21 uses in 17 files).
- `focus:outline-none` is used on the page `main` (the skip link's target) and on headings that take programmatic focus after a form finishes, where a ring would look wrong; it is not used to hide the ring from a control a visitor tabs to.
- The skip link shows on focus (`app/layout.tsx`).

## Tap targets and phone rules

- A button or tab is 44px high: `min-h-11` or `h-11` (29 and 33 uses); social icon buttons are `h-12 w-12` (48px).
- The Lab's three buttons tighten padding and label size (13px) in narrow columns so every label stays on one line (`lab-tight` variant, `app/globals.css`).
- No horizontal overflow at 390: the content column is 382px wide at 390, and the live page was not wider than the window (`scrollbar-gutter: stable` keeps the scrollbar's room).
- Inline text links inside copy are exempt from the 44px size; footer and navbar links are not (see `FINDINGS.md`).

## Breakpoints

- Tailwind's: `sm` 40rem, `md` 48rem, `lg` 64rem, `xl` 80rem, `2xl` 96rem.
- The site's own: `1sm` 320px, `xs` 360px, `3xl` 120rem, `4xl` 150rem (`@theme`, `app/globals.css`).
- The `tight:` variant (under 40rem, only on a `[data-tight]` page) and the `lab-tight` container variant.
- Phones are mobile-first: base classes are the phone and `sm:` and up are the additions.
  Most used: `sm:` 510 uses, `tight:` 395, `lg:` 293, `md:` 151, `xl:` 69.

## The site's writing rules that touch the look

From `docs/DECISIONS.md`:

- Blue and cyan accents, no purple (the Twitch hover in the navbar is the exception); indigo is allowed in two places.
- The site is dark only.
- No visible copy uses the em dash; page titles use " | ".
- One button rule per row; no shimmer; no arrow glyphs in button labels.
- Buttons name the action ("Host your own", "Find your sun window"), not "Check it out".
- Brand marks beside names are the brand's own color and 16px.
- American spelling in all visible text.

## Where things live

| Thing | File |
| --- | --- |
| Theme, breakpoints, keyframes, the `fade-up`, `reveal`, `tight` and `lab-tight` rules, reduced motion | `app/globals.css` |
| The font | `app/layout.tsx`, `app/fonts/` |
| Hero | `components/sections/HeroV2.tsx`, `HeroV2.module.css`, `components/ui/BuildLoop.tsx` |
| Section marks | `components/ui/SectionMark.tsx` |
| Working icons | `components/ui/PartIcons.tsx` |
| Buttons in the Lab | `components/sections/FeaturedProjects.tsx`, `components/ui/RepoButtons.tsx` |
| Tag pill | `components/ui/TagPill.tsx` |
| Tile hover | `components/ui/hoverLift.ts` |
| Wire and light pieces | `components/wire/` |
| Build log card styles | `components/build-log/build-log-card.css` |
| Case study diagrams | `components/case-study/FlowDiagram.module.css` |
| The games' own look | `components/builds/n8games/` |
