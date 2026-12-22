# Where n8builds.dev breaks its own design rules

Measured on 2026-12-20 against `docs/design/DESIGN.md`, which was itself taken from the site.
Nothing here is a taste call: each finding is a rule the site already follows most of the time, a count of where it does not, why that matters, and the obvious fix.
No page was changed in this lane.

How it was measured:
A counting script (kept outside the repo) read every `.tsx`, `.ts` and `.css` file in `app/` and `components/` (306 files), leaving out `app/preview/` and `components/kit/`, which are being rebuilt.
Computed styles and element sizes come from https://n8builds.dev/ in headless Chromium at 390 and 1366 wide.
"Used Nx in Mf" means N uses in M files.
Findings are ranked by how much of the site they touch, biggest first.

Not checked: pages other than the home page on the live site (counts cover the code of every page, rendered measurements only the home page), light mode (the site is dark only), and contrast ratios of every pairing.

## 1. Colors written inline instead of from the theme

- **Rule:** colors come from the theme: slate and cyan steps, `bg-darkBlue`, white at a set alpha (`DESIGN.md`, Color).
- **Found:**
  - 240 different hex literals, 655 uses, 144 of them used exactly once.
  - About 254 different `rgb()` or `rgba()` strings, 447 uses, about 180 used once.
  - The most repeated literal, `#9cadc5` (section intro copy, 65 uses in 37 files), is a real color of the site with no name in `@theme`.
- **Why it matters:** a color that is used once cannot be changed in one place, and nobody can tell if it was meant to match another.
  The single-use literals are mostly near-duplicates of a theme color (see 2 and 7).
- **Fix:** name the repeated ones in `@theme` (`--color-muted-blue: #9cadc5`), move the single-use ones to the nearest theme color, and add a lint check that new hex in a `.tsx` file fails.
- **Status:** Done 2026-12-21, naming only: `muted-blue`, `scribe-paper`, `scribe-accent`, `scribe-quiet`, `games-amber` and the four `tweet-*` colors are in `@theme` with the same values, and `tests/unit/hex-colors.test.ts` stops a `.tsx` file from gaining a new hex color. Remaining: the other literals, including the single-use ones (moving them would change pixels) and the panel navies (finding 2).

## 2. 88 different dark navy panel colors

- **Rule:** a panel is the canvas navy (`#050812`) or white at low alpha on it.
- **Found:**
  - 88 distinct dark navy or near-black hex values, 233 uses, 49 used once.
  - Dozens differ by one or two steps of one channel: `#0a1428`, `#0a1526`, `#0a1222`, `#0a1122`, `#0a1220`, `#0a1120`, `#07101d`, `#07101f`, `#081427`, `#081224`, `#081120`.
  - The most used are `#18191d` (26x in 5 files, the X-card dark), `#07101d` (19x in 8), `#081427` (15x in 7), `#0a1428` (10x in 9).
- **Why it matters:** these read as "the same panel" but are not, so a panel on one page is faintly bluer than on the next, and a change to the navy never reaches them.
- **Fix:** two panel tokens in `@theme` (`--color-panel`, `--color-panel-raised`), and replace the near-duplicates by whichever is closest.
  Keep the X-card dark (`#18191d` and `#16181c`) as its own brand color on purpose.

## 3. Text sizes outside the scale

- **Rule:** type uses Tailwind's scale (`text-xs` to `text-6xl`), and `DESIGN.md` names the roles.
- **Found:**
  - 322 of 1,010 size classes (32%) are arbitrary: 62 distinct values (`text-[0.95rem]` 40x, `text-[0.7rem]` 37x, `text-[13px]` 35x, `text-[0.8rem]` 22x, `text-[15px]` 22x, `text-[0.68rem]` 15x), 27 used once.
  - Several are within 1px of each other: 0.62, 0.65, 0.66, 0.68, 0.7, 0.72, 0.74, 0.75, 0.78, 0.8rem.
  - The live home page renders 30 distinct font sizes at 390 and 31 at 1366; 7 of them occur only once or twice.
- **Why it matters:** the page has no readable type scale, small labels shift by a pixel between sections, and every new component adds another size.
- **Fix:** a short named scale in `@theme` for the sizes that repeat (label 0.7rem, small 0.8125rem, body 0.95rem, and so on), snap the single-use ones to it, and keep fluid `min()` sizes only for the hero.

## 4. Too many alpha steps for borders, tints and edges

- **Rule:** hairline borders are white at 8% (default), 10% (raised) or 12% (outlined button); tints are white at 4% and 8%.
- **Found:**
  - 16 different border alphas (6, 8, 10, 12, 15, 16, 20, 25, 30, 35, 40, 45, 50, 55, 60, 70); 8, 10 and 12 are 221 of 413 uses.
  - White borders alone use 11 values, including `/[0.07]` and `/[0.06]` next to `/8` and `/6`.
  - 21 different `bg-white/N` values over 250 uses, with pairs that are the same step written two ways: `/3` and `/[0.03]`, `/2` and `/[0.02]`, `/4` and `/[0.04]`, `/6` and `/[0.06]`.
  - 61 different cyan alpha values for borders, fills and rings over 204 uses.
- **Why it matters:** the site's quiet look depends on these steps matching, and they cannot be told apart by eye, so they only add noise.
- **Fix:** three border steps and three surface steps as named utilities, and rewrite `/[0.03]` style values to the nearest step.

## 5. Motion has no shared timings

- **Rule:** hover is 150 to 200ms on `ease-out`, entrances use the two curves in `app/globals.css`.
- **Found:**
  - 27 different `cubic-bezier(...)` curves, 54 uses, 16 used once (for example `0.22,1,0.36,1` 5x, `0.22,0.8,0.3,1` 5x, `0.3,0.7,0.3,1` 4x, `0.2,0.7,0.2,1` 3x, `0.22,0.7,0.25,1` 3x, all within a hair of each other).
  - 9 different `duration-*` classes: 200 (77x), 300 (39x), 150 (29x), 500 (12x), 700 (3x), and 180, 250, 350 and 800 on one or two elements.
  - 91 different duration values in the CSS files, 41 used once (this includes long animation loops such as 9.2s, so the figure overstates hover timing).
- **Why it matters:** hover feel differs from one component to the next, and none of it can be tuned together.
- **Fix:** three durations (fast 150, base 200, slow 300 to 400) and three curves (out, in-out, entrance) as `@theme` variables; leave loop lengths alone.

## 6. Section headings differ from section to section

- **Rule:** a home section opens with `SectionMark`: 36px bold at 390 and 48px at 1366 (`DESIGN.md`, Section headings).
- **Found:**
  - The eight home page h2s render six different size and weight pairs at both widths.
  - At 390: What I'm working on 32px/800, The Lab 48px/700, Join the waitlist 24px/700, Come play what I've been building 28px/800, N8's Notions, People I follow and My Loadout 36px/700, Want to work together 30px/800.
  - At 1366: 41.6, 72, 30, 36.8, 48 and 36px.
  - Three of the eight are weight 800, the other five 700.
- **Why it matters:** the section headings are the page's rhythm; equal-rank headings at 24px and 48px read as different levels.
- **Fix:** put the other four through `SectionMark` or give them the same size classes.
  The Lab's larger heading is already documented as the one exception.
- **Done (2026-12-20, owner approved):** "What I'm working on" and "Want to work together" take the shared heading in a preview at `/preview/headings`, pending the owner's look; `/` is unchanged.
  "Come play what I've been building" (a heading inside the games card) and "Join the waitlist" (inside a dialog) are not section openers and were left alone.

## 7. The accent cyan exists in two versions

- **Rule:** one accent (cyan to blue).
- **Found:**
  - Classes use Tailwind v4's `cyan-300` and `cyan-400` (`#53eafd`, `#00d3f2`).
  - Glows, the build loop, the wire components and the hero's lights write the older v3 values as literals: `#22d3ee` or `rgb(34 211 238 / a)` 133 times in 32 files, `#67e8f9` 31 times in 15 files, `#38bdf8` 12 times in 7 files.
- **Why it matters:** the two cyans sit next to each other in the hero (the text is v4, the loop wire is v3).
  They are close but not equal, and a change to one never reaches the other.
- **Fix:** `--color-wire: #22d3ee` in `@theme` (or move the glows to `cyan-400`) and use that name in the CSS files.
- **Status:** Done 2026-12-21, naming only: `wire`, `wire-light` and `wire-sky` in `@theme`. Remaining: the alpha forms (`rgb(34 211 238 / a)` and the light one), which the build rounds to a hex that a `var()` cannot reproduce on screen; canvas and script-drawn colors (`CardLights.tsx`, `DinoGame.tsx`, `Navbar.tsx` SVG stop), the generated images (`app/og.png`), the demo packs, the card shared with the portfolio (`components/build-log/`), `components/wire/` (pull request #394), and the two cyans are still two.

## 8. Label letter-spacing has seven values

- **Rule:** small uppercase labels are `tracking-widest` (`DESIGN.md`, Typography).
- **Found:** 44 arbitrary tracking values in 7 distinct values: `0.16em` 23x, `0.22em` 8x, `0.18em` 4x, `0.14em` 4x, `0.2em` 2x, `0.12em` 1x, `-0.02em` 2x, next to 45 uses of the named `wide`, `wider` and `widest`.
- **Why it matters:** six near-identical label trackings that cannot be seen to differ.
- **Fix:** one `tracking-label` (0.16em, the most used) in `@theme`.
- **Status:** Done 2026-12-21: `tracking-label` (0.16em). Remaining: the other six values, which would move letters.

## 9. Corner radius: 18 one-off values

- **Rule:** pill, 12px, 8px, 6px, 16px, 24px (`DESIGN.md`, Radius).
- **Found:**
  - 616 `rounded` uses; 44 are arbitrary, in 18 distinct values (`1.1rem` 5x, `3px` 5x, `4px` 5x, `14px` 4x, `1.5rem` 4x, `10px` 3x, `5px` 3x, `2.25rem`, `1.75rem`, `1.25rem`, `0.5625rem`, `0.7rem`, `11px` and more).
  - The live page computes 16 distinct radii; 17.6px (3 elements) and 11.2px (1) sit between the scale's steps.
- **Why it matters:** `1.1rem` and `14px` next to the 12px and 16px steps are visibly neither.
- **Fix:** snap to the nearest of the six steps; keep 2 to 4px only on small bars and wires.

## 10. Box shadows: 25 different arbitrary glows

- **Rule:** a glow is cyan at low alpha, one family (`DESIGN.md`, Borders and glows).
- **Found:** 28 arbitrary `shadow-[...]` uses in 25 distinct values, 22 of them used once; also `shadow-lg` 21, `shadow-2xl` 18, `shadow-xl` 5.
- **Why it matters:** the glow strength differs per component and cannot be set together.
- **Fix:** three named shadows (soft glow, lift, ring) as `@theme` variables.

## 11. Tap targets and footer link height

- **Rule:** a button or tab is 44px high (`min-h-11` or `h-11`, 62 uses); the phone page has no cramped controls.
- **Found (live, 390 wide):**
  - 305 links and buttons are on the home page; 214 are under 44px high (many are in-copy links and chips, which is allowed).
  - 12 of the 21 footer links are 17px tall, 3 are 24px, 5 are 44px; at 1366 it is 13, 3 and 5.
  - Two stand-alone controls are 20px tall: "See all upcoming" (141px wide) and "See my dev setup" (140px).
  - Under WCAG 2.2 AA (2.5.8) 24px is the floor for a target without enough space around it, so the 17px footer links are the ones to fix.
- **Why it matters:** the footer is how a visitor on a phone reaches every page, and 17px is a hard tap.
- **Fix:** `inline-flex min-h-11 items-center` on footer links, and the same on the two 20px controls.
- **Done (2026-12-20, owner approved, live):** every footer link and the two stand-alone links are 44px tall on a phone (`min-h-11`, under 640px only; desktop spacing is unchanged).

## 12. Focus rings in three colors and two triggers

- **Rule:** `focus-visible:outline-2 outline-offset-2 outline-cyan-300` (116 uses in 71 files).
- **Found:**
  - Outline color: cyan-300 68x, cyan-400 26x, orange-300 5x, cyan-400 at 60% 2x.
  - 29 `focus-visible:ring` and 21 `focus-visible:ring-2` uses beside the outline form; ring colors across the site include cyan-400 (12x), cyan-500, sky-400, blue-500 and red-500.
  - 16 `focus:ring` / `focus:ring-2` uses (not `focus-visible`) that also show the ring on a mouse click.
  - `focus:outline-none` appears 51 times; most are on a page `main` or a heading that takes programmatic focus, which is fine, and the X-card links use `focus-within` (checked).
    Two overlay hit areas (`components/build-log/BuildLogCard.tsx`, `components/sections/FeaturedProjectIslands.tsx`) also hide the outline; whether they show another focus style was not checked.
- **Why it matters:** the ring is the keyboard user's whole map; one control looks cyan-300 and the next cyan-400, and some show on click.
- **Fix:** one `focus-ring` utility (the default above) and use it everywhere, with `focus-visible` only.
- **Status:** Done 2026-12-21: `focus-ring` utility where that exact ring was written, the cyan-400 outlines are cyan-300, and the `focus:ring` uses are `focus-visible:`. The two overlay hit areas already show focus (the day column in the build log card, a cyan-300 ring on the arrow in the featured screenshots), so neither changed. Remaining: the `ring` form controls and their colors, the orange rings (on purpose), outlines with another offset or none, and `components/kit/`.

## 13. Arbitrary breakpoints and an unused one

- **Rule:** breakpoints are Tailwind's plus `1sm` 320px, `3xl` and `4xl` (`@theme`).
- **Found:**
  - 13 distinct arbitrary `min-[...]` and `max-[...]` breakpoints, 69 uses (`min-[90rem]` 18x, `min-[360px]` 14x, `max-[340px]` 10x, `max-[20rem]` 7x, `min-[110rem]` 6x, `max-[400px]` 3x and others).
  - `--breakpoint-1sm` (320px) is defined and has 0 uses; `max-[20rem]` (the same 320px) is used 7x, all in `components/features/dino/DinoGame.tsx`.
  - `min-[360px]` 14x and `max-[359px]` 2x are the same cut written two ways; `max-[340px]` and `max-[400px]` are two more phone cuts.
- **Why it matters:** each phone cut is another layout to test, and the named one is never used.
- **Fix:** decide the phone cuts (320, 360 and 400 look like the real ones), name them in `@theme`, and replace the rest.
- **Status:** Done 2026-12-21: `min-[360px]` is `xs:`. Correction: `max-[20rem]` in `DinoGame.tsx` is a container query (`@max-[20rem]`), not the 320px screen cut, so it stays. `max-[359px]` is not the same query as below `xs` (it is `width < 359px`), so it stays, as do `max-[340px]` and `max-[400px]`. `1sm` still has 0 uses.

## 14. Section spacing has no rhythm

- **Rule:** none written down today; `DESIGN.md` records only the heading margin.
- **Found (live):** the home sections' top and bottom padding is 56/16 (now), 8/48 (build log), 40/40 (featured), 48/48 (extensions) and 40/40 (upcoming) at 390; 16/24, 16/48, 40/40, 48/48 and 40/40 at 1366.
  Of 69 `<section className="...">` elements in the code, 56 set no vertical padding at all; the space comes from wrappers.
- **Why it matters:** the gap between bands changes from section to section without an obvious reason.
- **Fix:** one section wrapper with 48px (phone) and 64px (desktop) and the exceptions listed.
  This one needs the owner's eye on the home page, because some of the tightness is deliberate (`docs/DECISIONS.md`, the `tight` phone page).

## 15. Light-mode code in a dark-only site

- **Rule:** the site is dark only; `ThemeProvider` forces `dark`.
- **Found:**
  - 38 `dark:` class uses in 10 files (`components/ContactForm/`, `components/ui/ContactInput.tsx`, `ContactTextarea.tsx`, `FieldWrapper.tsx`, `components/ErrorBoundary.tsx`, `SectionErrorBoundary.tsx`, `ContactFormErrorBoundary.tsx`, `components/sections/HeroPortraitPhoto.tsx`), for example `text-slate-800 dark:text-slate-200`.
  - `app/globals.css` still defines a light `:root` set (`--background: 0 0% 100%`) beside `.dark`.
- **Why it matters:** the light half can never show, and it implies a mode that does not exist; it will confuse the next person editing the form.
- **Fix:** delete the light classes and keep the `dark:` value as the plain class; keep `:root` only if something reads it.
- **Status:** Done 2026-12-21: all 38 pairs keep the dark value as a plain class. `focus:border-transparent` (contact inputs) and `hover:text-cyan-300` (error page link) never showed, because the dark rule won, and went with them. `:root` stays: it paints the page before the theme script runs.

## 16. Violet and pink outside the Twitch exception

- **Rule:** blue and cyan accents, no purple except the Twitch brand color in the navbar (`docs/DECISIONS.md`).
- **Found:** 14 violet, purple or pink class uses in 6 files.
  8 are Twitch-related (`app/live/page.tsx`, `components/live/LivePlayer.tsx`, `components/layout/Navbar.tsx`).
  6 are not: `app/games/page.tsx` (`from-violet-500/6`, `from-violet-400`), `components/upcoming/WaitlistDialog.tsx` (`to-pink-400`), `components/log/LogEntryItem.tsx` (a violet "Safer" badge, 3 classes).
- **Why it matters:** it is a written rule, small as the count is.
- **Fix:** ask the owner; if the games band is meant to be violet, write the exception into `DECISIONS.md`, otherwise move all three to indigo (allowed) or cyan.

## 17. Mono has no font file

- **Rule:** labels are mono (131 uses in 58 files).
- **Found:** no mono font is loaded; `font-mono` falls to Tailwind's stack, so the hero's whoami lines and the build loop's chips draw in Consolas on Windows, Menlo or SF Mono on a Mac and DejaVu on Linux.
- **Why it matters:** the hero is the reference piece, and its text width changes by system.
  This is not a break of a rule, it is something the rules depend on without saying so.
- **Fix:** none needed; if the owner wants the hero identical everywhere, bundle one mono file the way Inter is bundled (`app/layout.tsx`).
