# Owner decisions

The standing rules for n8builds.dev, decided by the owner.
This is the one place they are kept: HANDOFF, NEXT_STEPS and OWNER_TODO link here instead of repeating them.
Agents read this before changing content, design or workflow, follow it, and never re-ask a settled question.
When the owner decides something new, add it here (with the date) in the same change.

## Brand and content

- Blue/cyan accents, **no purple** (except the Twitch brand hover in the navbar).
  Indigo (between blue and violet) is allowed and stays: the Loadout "indigo" group and the Chrome extensions part's wash and bar.
- The site is a **build-in-public workshop, not a portfolio**.
  The hire-me lane is portfolio.n8builds.dev; the owner's company is Tech for Pros (techforpros.com).
- **Tech for Pros replaces Appturnity** (owner, 2026-11-01).
  Tech for Pros is the owner's SaaS for service businesses: it turns a few details about a business into a launch-ready website, then takes the follow-up off their plate (lead capture, reviews, reminders, missed-call text-back).
  Appturnity was his consulting firm, and ended in June 2026; the site no longer links to it.
  It takes Appturnity's place in "What I'm working on", the Work with me card, the contact card, the footer and the structured data.
  **The site treats it as live** (owner, 2026-11-01, before the domain is registered): no "Coming soon", "Launching soon" or "will soon" for it anywhere, and the `live` flag is gone from `lib/techForPros.ts`.
  Every on-site link goes through the counted short link (`/techforpros?from=navbar|hero|card|footer`); the structured data's `sameAs` lists https://techforpros.com.
  The navbar's top right is its icon and "techforpros.com" in place of the gradient button, at every width: a bordered pill like Portfolio (and Ko-fi, until it left the header on 2026-11-08) (same height, radius and border, a faint cyan tint), with a hand-drawn cyan-to-blue swoosh under the text instead of a straight underline. The swoosh draws itself in on load and again on hover or focus, and shows fully drawn under reduced motion (owner, 2026-11-01).
  "What I'm working on" is headed by its icon and "techforpros.com", with no badge (its buttons and picture changed on 2026-11-02, see "Round 2 of 2026-11-02").
  The Work with me card lists its planned features under "Next up", never "Coming soon".
  The footer sitemap has "techforpros.com" with the icon under Work with me, and the contact card says it "puts your business online", linked. _The Work with me section is gone (2026-11-08), and the contact card says "Need technical help with your business? Tech for Pros can help."_
  Its icon (a worker in a cap holding a blue gear) is `public/brands/techforpros.png`, 256px, made from the owner's 1254px master by `scripts/gen-techforpros-icon.mjs` (the master stays out of the repo). On the site's dark navy it always sits on a light rounded tile (`components/ui/TechForProsMark.tsx`), because its navy outlines vanish on dark.
  The contact auto-reply's "While you wait" cards add Tech for Pros (its icon on a light tile, `n8builds.dev/techforpros?from=email`) after the Lab and the portfolio.
  The cards still reuse the Appturnity-era template screenshots.
  It never claims "free websites" or AI voice agents, which were Appturnity's offer. _Free websites are Tech for Pros' own offer now: see "The card claims a free site" (2026-12-23)._
  `n8builds.dev/appturnity` still counts and redirects for links already out there (sent emails); the admin's `ref:appturnity` counter keeps working.
  The Appturnity entries below are history.
- **Projects and Lab are one.**
  The Lab (`#lab`) is one homepage section in parts: "Featured builds" (`#featured`: OpenPing and Solara since 2026-11-08; Portfolio Rank until then), the template offer, Chrome Extensions (`#extensions`) and, since 2026-11-01, "What's cookin'" (`#upcoming`, see /upcoming below). No "The bench" eyebrow; no "Featured" eyebrow over "Featured builds".
  **The Lab has no tools part** (owner, 2026-11-01: "for the featured builds OpenPing should be part of it, and my tools like Scribe should be part of my loadout").
  OpenPing is the first featured build; Scribe moved to the Loadout's "Tools I built and use" (see My Loadout below; still marked `mine: true` in `data/builds.tsx`).
  From 2026-10-25 until then, "My daily drivers" (`#my-tools`, Scribe and OpenPing) was the Lab's first part.
  The empty Tools grid (`#tools`, the `tool` shelf) is gone too: every build that is not a daily driver or an extension is a featured row, whatever its category (`data/shelves.ts`).
  Old links to `/#my-tools` are sent on to `/loadout#tools-i-built` by a tiny inline script at the top of the homepage (`components/HomePage.tsx`; a hash never reaches the server), and `/tools` redirects there too (`next.config.mjs`).
  The part headings have no eyebrow (the "Browser tools" label is gone, 2026-10-26), each with its part's colour bar. The claims every row shares (free, open source, no sign-up to start) are one short line under "Featured builds", never repeated in the rows; Chrome Extensions has no subtext. The intro says everything is public and mostly MIT open source.
  **Featured rows say what the build is and invite you to try it, nothing more** (owner, 2026-11-08; supersedes the row anatomy, the Details dialog, the features and the ad links below):
  a row is the app's icon, its name, its tagline, one or two sentences, and three buttons.
  The stack pills and the checked features left the rows for the build's full story page (`/builds/<slug>`).
  **One button rule for every row** (the Lab's and Scribe's in the Loadout): one primary button to the live thing, in the product's colour (`tryIt` in `data/builds.tsx`), then "Full story" (a link to `/builds/<slug>`), then the Star | GitHub split button (`components/ui/RepoButtons.tsx`).
  One line where the row's text column fits all three (a size container from 31rem, tightened to 13px labels under 33rem); below that the primary takes its own line and the other two share the next.
  Scribe's row follows its OS rule (owner, 2026-11-08): on Windows "Download for Windows" leads in Scribe's blue with the installer's facts under it; anywhere else "Full story" takes that blue, the download turns quiet, and the line reads "Windows app. Mac and Linux coming." The browser checks its platform after hydration, in one place for both Scribe rows (`useOnWindows` in `hooks/useOnWindows.ts`, used by the homepage's `ScribeActions` and /loadout's `PlatformGroup`; the server renders the Windows version), and only colours and words change, so nothing moves.
  Scribe's primary is "Download for Windows" (its caption close under it); OpenPing's is "Check it out", to its landing page, which is the product; Solara's is "Find your sun window", the planner itself.
  Every other way in moves to the build page (`moreActions`): OpenPing's "Try the free tools" and "Deploy your own", Scribe's "Want it on Mac or Linux? Ask for it" and its landing page; Solara's separate "Landing page" button is gone from the row as redundant.
  **There is no Details dialog** (owner, 2026-11-08): "Details" became "Full story".
  **Portfolio Rank left the homepage** (owner, 2026-11-08): it moves to the developer portfolio. Its page at `/builds/portfolio-rank` stays, and so does its entry in the /builds index; the page leads "Back to all builds" (`homepage: false` in `data/builds.tsx`).
  **Portfolio Rank lives at https://portfoliorank.n8builds.dev** (2026-11-08): portfoliorank.vercel.app returns 404, so every link here uses the subdomain.
  _Until 2026-11-08:_   Each row: the app's icon left of its name, the subtitle under the name (never above), a two-line description, its tech as pills with the product's main action (Download for Windows, Try the free tools, Find your sun window, Vote in a face-off) on the same line, the project's real features as checks in its colour, then one row of buttons spanning the column in even thirds (never narrower than a button: when a star count makes Star | GitHub wider than a third, it takes what it needs and Live Site and Details share the rest evenly, so the buttons keep their 8px gap and never touch, 2026-11-01): Live Site, the joined Star | GitHub split button (`components/ui/RepoButtons.tsx`) and Details (2026-10-26; on phones, and on tablets where the row's text column is narrow, the split button takes its own line under Live Site and Details, 2026-11-01). There are no coloured ad boxes: the coloured checks carry each product's colour. The full tech stack and the build-log link live in the Details dialog, so rows stay short.
  Descriptions are about features, short and not salesy (2026-10-26); the tech (whisper.cpp, Tauri, Workers, D1, Next.js...) goes in the pills, never the prose.
  _Until 2026-11-08:_ the Details dialog (2026-10-26) showed the project's screenshots on its left from md up (hidden on phones), with larger type, tabs and tech icons, each icon centred over its name.
  Portfolio Rank's title writes "Rank" in its own gold (#fbbf24, as its wordmark does). Scribe's icon is its real app icon (the microphone, from the Scribe repo).
  Rows are compact (2026-10-26): a row's screenshots are one image you step through by clicking or tapping its left or right half (arrows show on hover and focus, the arrow keys and a swipe work too, small dots just under the image show the position, never over the screenshot); there are no thumbnails under it.
  No two buttons in a row go to the same place (2026-10-26): an ad link never repeats the row's Live Site or GitHub link (Scribe's "How it works" was dropped; OpenPing's "Deploy your own" goes to its install guide; Solara's ad opens the planner at /app/; Portfolio Rank's "Add your portfolio" goes to the leaderboard's Browse section, where its submit button is). Star and GitHub both open the repo on purpose: starring happens there.
  Each row's features (2026-10-26) come from its README and site (Scribe sky, OpenPing green, Solara orange, Portfolio Rank gold #fbbf24), two by two from small screens up (one per line on tablets, 768-1023px, so none wraps, 2026-11-01); Portfolio Rank's "Add your portfolio and see how you compare" is a linked check, not a button. Scribe's download button is near-solid blue, holds still on hover, carries the Windows logo by "Windows", and its caption reads "Windows 10 and 11, 64-bit · version · size" (the only platforms Scribe supports). Every Lab button passes WCAG AA, gradients included (white on blue-600 or darker).
  Rows alternate sides starting with the first row's screenshot on the right, and each row's colour glows in from the page edge on its screenshot's side.
  **The build log is the Lab's first part** (owner, 2026-11-02: "Build log should be at the top of the lab"): the compact build log strip (`#build-log`, `components/sections/BuildLogStrip.tsx`) sits right after the Lab's intro, before Featured, as a Lab part with its own green-to-teal wash and a Lab subheader ("Build log · every project", "Shipped this month"), no longer as its own band above the Lab. _Superseded 2026-11-08: see "Homepage trim" below._
  The navbar's Lab menu lists "Build log" first and scrolls to `/#build-log`; the Lab's pills and rail list it first too. The full log at /builds stays one click away: the part's "See the full build log" and the footer sitemap. _Superseded 2026-11-08: see "Homepage trim" below._
  When the log can't load the part is left out, its pill with it, the rail drops it, and the menu item opens /builds instead.
  **The Lab heading has a flask mark** (picked by the owner, 2026-10-26): Lucide's flask-conical in a cyan chip beside "The Lab", sized like the rows' app icons.
  **The Lab has a floating side nav** (owner's request, 2026-10-26): on desktop (from 1280px) a sticky rail in the left gutter lists Featured, Chrome extensions and What's cookin' (since 2026-11-01; My tools left it the same day), marks the part on screen and jumps to it; it shows only while the Lab is on screen, never overlaps the content and never wraps a label (vertical labels from 1280px, side by side from 1440px, "Extensions" on screen at 1440-1535px). Hidden on phones and tablets, where the pill links under the heading do the job (`components/sections/LabSectionNav.tsx`, `tests/e2e/lab-section-nav.spec.ts`). _Since 2026-11-08 the rail lists Featured, Chrome extensions and What's cookin' (no Build log) with animated icons, and the Lab has no pills._
  **One repo control sitewide** (2026-10-26): `components/ui/RepoButtons.tsx`, a star icon with the repo's live star count (amber-tinted; the count is cached hourly on the server and omitted when GitHub can't say or it is 0, leaving the icon) and "GitHub", joined as one split button, both opening the repo, with full accessible names ("Star <name> on GitHub"); used by the Lab rows and the Chrome extensions.
  There is no "web apps and experiments" shelf (removed 2026-10-22); web apps are featured rows.
  There are no standalone shelf pages; `/lab`, `/extensions` and `/tools` redirect to the anchors, and the retired `/resources` redirects to `#lab` (`next.config.mjs`).
  The navbar "Lab" dropdown scrolls to them.
- **"What I'm working on" is the Appturnity ad** (2026-10-25), right under the hero: Appturnity is a platform for local service businesses (pool, HVAC, landscaping): a free, done-for-you website (the way in), then paid plans (Care, Pro) with systems like Google review requests, and booking coming. Not generic consulting. Copy comes from Appturnity's own repo (`~/appturnity/monorepo-app`, docs/COMPANY_STRATEGY.md) and its recent commits; buttons go to appturnity.com/#free-website and /examples. Its mark is the real one (`public/brands/appturnity.png`), never an invented logo. The "Check out the lab" button is gone.
  It reads like a real ad (2026-10-26): headline, pitch, selling points and the two buttons, with Appturnity's own template screenshots (copied from its `apps/hub/public/example-shots` into `public/now/`) in a browser and phone frame. Recent activity, the goal and the stack are not on the card face; they live in the "What's new" dialog.
  Since 2026-10-26 (hero round 3): the phone shows the full-length HVAC page scrolling slowly inside its frame (down, a pause, back up, 30s each way, as on Appturnity's own site), in CSS; it pauses while the card is off screen and holds still under reduced motion.
  There is no "Building now" line; the "What's new" button sits at the far right of the buttons' row (full width under them on phones).
- **"Two ways to put me to work":** the project card is Appturnity by name and mark, offering the free website.
  Since 2026-10-26 the two cards are large and stacked, with the screenshot alternating sides (right, then left).
  "Need a developer?" is the second hiring ad (the first is the portfolio band after the Lab) and must not repeat it: it closes the page as the next step ("Like the builds? I can build yours."), with what the owner brings instead of the project list, and the portfolio's Projects section instead of its hero.
  The cards stay compact; each shows a browser and a phone mostly side by side with a small overlap, and full-length shots scroll slowly inside their frames (down, pause, up; CSS transform only, paused off screen, still under reduced motion), as on Appturnity's own site.
  Appturnity's brand is white to light blue, never green: its eyebrow is a white-to-light-blue gradient and its button is Appturnity's blue (#1066f4). "Need a developer?" takes green to cyan.
  The Appturnity card says what it offers today and lists the planned features as "Coming soon" (from Appturnity's catalog), never leading with review requests.
- **Hero grid:** it starts dark, warms up as cells fade in one by one over about 7 seconds, then the cells wander at random (fade out, jump to a free cell, fade in, each on its own clock) so no pattern repeats; it stays still under reduced motion.
  Keep it dim: the owner found a brighter version too dramatic.
  Since 2026-10-26: lit cells never touch (no shared edge or corner, even mid-fade), never sit behind the portrait, and fill the part of the grid on screen; a steady number is lit at every moment (at most a quarter dark or fading at once); they cycle at a pace between the original and a livelier one, fade on a soft ease in and out with no pop, and hold still while the hero is off screen. A dark wash over the grid keeps the hero text pronounced.
  Since 2026-10-26 (hero round 3): noticeably fewer lit cells (about one per 12 cells of the visible band, at most 36), spread across the grid's full width, and the grid fades out toward its left and right edges as well as top and bottom.
- **Blog covers:** each post has its own topic illustration uploaded as its Sanity cover (2026-10-23); the generated "signal" cover is the fallback for posts without one.
  Hero copy (2026-10-23, whoami reworked 2026-10-26, tagline changed 2026-11-01 and 2026-11-08): heading "n8builds" ("n8builds.dev" since 2026-11-08), subheader "Think big. Ship fast." (2026-11-08; "Think bigger. Ship sooner." from 2026-11-01, "Spending tokens, shipping features." before; the same cyan-to-blue gradient runs across both sentences) (one line on every phone, down to 320px), and the whoami terminal titled "~/whoami :: Nathan 'N8' Watkins" with the body "AI-first software developer." then "I build apps and tools I wish existed." (no "in LA", no "AI agents doing the heavy lifting").
  The terminal's third line, "Shipping with Claude Opus 5.5." (added in round 13), was removed on 2026-11-01: the body is those two lines again, here and on /loadout. No pill above the heading.
  The body has no "$ whoami" line (the title bar says it); its two lines type out on load, terminal-style, then the prompt returns with a blinking cursor (2026-10-26). The typing is CSS only, the text is in the server HTML, and reduced motion shows it at once.
  Say "in public" sparingly; the owner felt the old hero overused it.
  The homepage's title is the one place that gets it, and the hero has a second button, "See what I'm building" (both 2026-12-24, see the last section).
- **/upcoming: projects I'm outlining, with a real waitlist** (owner, 2026-11-01).
  `n8builds.dev/upcoming` lists Relink (working name; fallbacks Rewire and deadlink; renamed from Rewire on 2026-11-01), Strollz and VibeLog, each with status "Outlining", and since 2026-11-01 (owner's request) KeysReady, status "Concept" (a working single-shop prototype), and since 2026-11-02 Asset Arsenal (page skins, status "Outlining", #125), from `data/upcoming.ts`.
  The cards are two by two from 960px up and one column below; the homepage items are two by two from 768px up (beside the waitlist from 1024px since 2026-11-02, see below).
  With five projects the odd last card spans both columns wherever cards are two by two (on the homepage it lays itself out as a row: name and tagline left, summary and buttons right), and the waitlist's odd last pick spans its row too, so nothing sits alone beside a gap.
  Its anchors and `?interest=` values (`relink`, `strollz`, `vibelog`, `keysready`, `asset-arsenal`) are a public contract: the projects' landing pages link to `/upcoming?interest=<slug>#<slug>`, and the old `rewire` value and `#rewire` anchor still land on Relink.
  The page itself is linked from the footer's Lab column and from the homepage part below.
  **Upcoming gets a small homepage section; full detail stays on /upcoming** (owner, 2026-11-01): it is the Lab's last part, "What's cookin'" (eyebrow "Upcoming", after Chrome Extensions, so the portfolio ad still comes right after the Lab), with one line on what it is and each project as a compact item (icon, name, tagline, "Let 'em cook: join the waitlist" to `/upcoming?interest=<slug>#<slug>`, "Visit the landing page"), plus "See all upcoming". No statuses, points or audiences there (`components/sections/UpcomingStrip.tsx`, server-rendered, in a rose-to-orange part wash). It is in the Lab's pill links, the Lab rail (`LabSectionNav`, "Upcoming" where the gutter is narrow) and the navbar's Lab menu (to `/#upcoming`); the footer's "Upcoming" goes to `/upcoming`, whose heading also reads "What's cookin'". _Superseded 2026-11-08: see "Homepage trim" below._
  **The landing page is the main button** (owner, 2026-11-02): on the homepage cards and the /upcoming cards the first action is "Check out the landing page" (solid, in the project's colour, new tab; "See the landing page" where the homepage cards sit beside the waitlist), then "Join the waitlist" (on /upcoming only since 2026-11-02, see below), then "View the code" on GitHub only for a public repository (`repo` in `data/upcoming.ts`; today only VibeLog, n8watkins/vibelog).
  Each homepage card shows a one-sentence plain summary under its tagline (`summary`), and Relink's tagline is "Turns broken links into the right page" (was "The open-source 404 safety net", which didn't say what it does).
  **Feelium joins /upcoming** (owner, 2026-11-03): status "Concept" (the app runs at feelium.n8builds.dev, opening to the waitlist first), interest value `feelium`, accent `#ededed` (its brand is black and white; `#a3a3a3` until 2026-12-22, when the grey button was found to look disabled), repo n8watkins/feelium; its landing page's waitlist button links to `/upcoming?interest=feelium#feelium`. It is on /upcoming, in both waitlist forms and in the build log, but not in the homepage grid (`homepage: false`), which fits five projects beside the waitlist on a laptop screen; the owner can swap it in for another project.
  The landing pages: Relink https://relink.n8builds.dev, Strollz https://strollz.n8builds.dev, VibeLog https://vibelogs.dev, KeysReady https://keysready.n8builds.dev (signal red #ff5a4e on this dark site, #c81e1e on light backgrounds), Asset Arsenal https://assetarsenal.n8builds.dev, linked from the homepage items and the /upcoming cards.
  VibeLog stays hidden as a build (`hiddenBuilds`, no Lab row or build page) while it is listed here as an upcoming project.
  _Note (2026-12-03): later decisions reversed the list above. Relink was retired on 2026-11-11, Strollz, VibeLog and Asset Arsenal were unlisted, and on 2026-12-02 the owner dropped VibeLog and Strollz hosting for good (`strollz.n8builds.dev` and `vibelogs.dev` are gone, and the repos are archived). /upcoming now lists Feelium, Pivot, Cutely Ask Me, Tend and KeysReady (`data/upcoming.ts`)._
  Sign-ups are stored for real, in the analytics database (keys `waitlist:*`, `lib/waitlist/store.ts`), with double opt-in: joining emails a confirm link (Gmail SMTP, like the contact form), nothing is kept unconfirmed past 7 days, every email carries a leave link that deletes the entry, and `/upcoming/leave` emails that link to anyone who asks.
  The form has a honeypot and Turnstile, and its own rate limits (5 an hour per IP, 3 emails a day per address, `WAITLIST_DAILY_LIMIT` emails a day site-wide, default 100).
  The owner reads the list on the admin dashboard's Waitlist page.
- **Page titles use " | " as the separator** ("Speed Beats Mastery | n8builds"), and no visible copy uses the em dash (swept 2026-10-23).
- **Streaming:** the owner plans to start streaming on Twitch in the coming weeks.
  The navbar has a Ko-fi link (https://ko-fi.com/n8watkins, the same as Portfolio Rank's) left of Portfolio, and in the mobile menu (2026-10-26). _Superseded 2026-11-08: see "Homepage trim" below._
  The navbar keeps Twitch; **YouTube was removed on 2026-10-23** (its `@n8watkins` handle was a 404) and goes back in the same spot, after Twitch, once the channel is live (also add it back to `sameAs` in `lib/seo.ts`).
  The live player is built (see "Live streams"); Twitch and YouTube detection switch on once their credentials are in Vercel.
  _The contact card's socials row is gone since 2026-12-16 (the card became the contact panel); the footer keeps them._
  The contact card and footer socials come from one list, `data/socials.ts`, each with an `enabled` flag (2026-10-26), always in this order: GitHub, LinkedIn, Email, X, Twitch, YouTube, Ko-fi (ko-fi.com/n8watkins). Twitch and YouTube are hidden until the owner starts streaming, then switched on by flipping the flag (YouTube's URL there is a placeholder until the channel exists).
- **n8builds.dev has its own build page** (`/builds/n8builds`, added 2026-10-24): the site as a case study.
  It is not a featured row (since 2026-10-25): the "Building your own site?" part of the Lab (`#template`, right after the featured builds since 2026-10-26) offers n8builds-web and dev-portfolio as public templates with their licenses and linking to the case study.
  Every number on it was checked against the repo or a CI run: the test counts (stated as "more than 200" unit and "more than 450" Playwright tests, so they don't go stale with every new test; recheck them if the suites shrink), the desktop Lighthouse scores (0.98-1.00 performance, 1.00 elsewhere; the mobile pass is named without a score), the CLS story (0.29 nightly, 0.91 at 6x CPU, 0.000 after), and the contact-form limits.
  Refresh the test counts in its `solution` (and the template section's summary in `components/sections/UseAsTemplate.tsx`) when the suites grow.
  Its screenshots in `public/builds/n8builds/` are real: the homepage hero, the CI Lighthouse report for `/` (summary only, cropped so no localhost URL shows) and a GitHub Actions run on main (run #169, the #48 merge, retaken 2026-10-26; a retaken screenshot gets a new dated file name so image caches can't serve the old one); `tests/e2e/n8builds-build.spec.ts` and `tests/e2e/api/n8builds-build.spec.ts` guard them.
  Since 2026-10-26 it has its own layout (`components/builds/n8builds/`), written for developers deciding whether to fork the site: hero with the homepage screenshot, what a fork gets, the CI pipeline lighting up stage by stage, the speed numbers before and after (only numbers from the done log in NEXT_STEPS, mobile ones labelled as local runs), how it is built, and a fork call to action with RepoButtons.
  It has no "problem" section (`problem` is optional on builds) and no share-card screenshot. Its animations are CSS, started by the shared scroll reveal, and its numbers live in `components/builds/n8builds/content.ts` with their sources.
- **Private repos get no GitHub link:** a build links its repo only while the repo is public (the build log also links commits and releases only then). Solara went public on 2026-10-24 and has its link; its live site moved to https://solara-uv.web.app (the old uv-activity-planner.web.app redirects there).
- **The hero chain is prompt -> build -> ship -> repeat** (2026-10-26): "idea" was dropped. The first chip keeps idea's old box, single comet and wire landing; only its label changed.
  Its comet starts exactly where the loop-back wire lands (near its bottom-left corner, measured at runtime by `HeroChainMeter`) and has almost no trail (2026-10-26).
- **Hero chips at 320px:** below 360px the prompt -> repeat chain shrinks so it fits an iPhone SE (1st gen); `tests/e2e/hero.spec.ts` guards it.
  The loop-back light measures its wire at runtime (`components/sections/HeroChainMeter.tsx`), so chip size changes need no manual re-measuring.
- **Appturnity has no build page:** `/builds/appturnity` redirects to appturnity.com, and the site never links Appturnity's GitHub repo.
- **Hidden builds:** `hiddenBuilds` in `data/builds.tsx` keeps builds that are paused but not dead, with no page, card, sitemap entry or nav link; their old URLs redirect temporarily (307) so they can come back at the same address.
  **The Chrome Extension Launch Kit is on hold** (2026-10-23): the owner is deciding what to do with it (its repo is private, and the homepage banner's claim that the extensions are built on it wasn't accurate). Banner removed; `/builds/chrome-extension-kit` redirects to `/#extensions`.
  **VibeLog is on hiatus** (hidden 2026-10-22, also removed from the loadout, the navbar and the Welcome post on 2026-10-23).
  Keep its record (it has no images yet); the owner wants it back once it's ready, by moving its record from `hiddenBuilds` into `builds` (backlog item 4).
- **`data/builds.tsx` is the single source of truth** for every build; `data/shelves.ts` routes each one to its section by `category`.
  Never create a parallel dataset.
- **Don't list the same build twice.**
  Chrome extensions appear only in the extensions showcase; featured web apps appear only as featured rows.
- Extensions and featured projects **auto-cycle with hover-to-expand** on desktop, tap or stacked on mobile.
  Not click-only.
- If the Chrome Extension Launch Kit comes back, it is a banner under the extensions, not a main card.
- Open-source builds (VoiceDock, TubeVault, TL;DW, Portfolio Rank, Scribe) get prominent Star-on-GitHub CTAs.
- CanIHost, FreeStack and APIScout (the "free tools trio") were dropped from the site on 2026-10-21 and retired on 2026-11-01 (owner's call: live sites and Vercel projects deleted, GitHub repos archived; `/builds/<slug>` still redirects to the Lab for old links), and Suggestion Box, Repo Steward, Sprite Arsenal and Quizmatic on 2026-10-22 (Solara took Quizmatic's featured slot).
  Their repos and Vercel projects still exist; do not re-add them unless asked.
- The **Loadout** is the identity device ("who I am without a resume"); PC hardware lives there as "The Rig".
  /loadout has no whoami terminal (2026-10-26); the whoami lives in the homepage hero only.
- **My Loadout has the dev tools** (owner, 2026-11-01; the people moved to the homepage the same day, see below): the page opens with "My dev setup", then "How I work with AI", "Tools I built and use" (`#tools-i-built`, before "Tools I use"; owner, 2026-11-01: "Tools I built should be more so tools I use that I built myself, and that's where Scribe should be"), "Tools I use", "Tools I use" and "Honorable mentions", then "Inside the apps I build" and "The gear" (the rig, desk and stream kit; renamed from "The setup" with the owner's approval on 2026-11-01 so it doesn't clash with "My dev setup", "gear" rather than "hardware" because the stream kit includes OBS and Scribe; its id is `gear`, and the old `#setup` anchor still lands there), with pills under the header jumping to each part (`components/sections/LoadoutDevTools.tsx`, lists in `data/loadout.tsx`).
  **/loadout has the Lab's floating side nav** (owner's request, 2026-11-01): the same rail (`components/ui/SectionRail.tsx`, shared with the Lab) lists the seven parts (`loadoutParts` in `data/loadout.tsx`, the pills' list too), shows once Dev setup's heading reaches the middle of the window, marks the part on screen and jumps to it.
  "Honorable mentions" reads "Mentions" on screen at 1440-1535px so no label wraps.
  The header pills stay; on phones and tablets they are the only contents nav.
  The parts land 80px from the top like the Lab's (no extra scroll margin), and a part just jumped to stays marked even when the short part after it passes the middle (`components/sections/LoadoutSectionNav.tsx`, `tests/e2e/loadout-section-nav.spec.ts`).
  "My dev setup" (`devSetup`) groups the machine (Ryzen 7 9700X, 31 GB RAM, Windows 11 Pro), WSL2 (Ubuntu 24.04, capped at 20 GB RAM and 16 GB swap, 8 processors, mirrored networking, dropcache memory reclaim, sparse VHD, with the `.wslconfig` shown), the terminal (Windows Terminal, zsh and oh-my-zsh with zsh-autosuggestions, tmux, herdr), editors (Neovim, VS Code; Cursor removed, owner, 2026-11-01), agents (Claude Code, Codex), agent tooling (linking the Tools I use cards, not repeating them), runtimes (Node 24 with nvm, pnpm, Bun, Python 3.12 with uv, Rust), the owner's own tools in daily use (T-Hub, Scribe linking its build page, devguard, pass-env, release-kit, and N8 Tray, which is private and unlinked) and shipping (Vercel, Cloudflare with Wrangler, Turso).
  Every item carries its own mark (owner, 2026-11-01): the tool's or product's real icon at 16px, in its brand colour (white for a black mark such as OpenAI, Vercel, Rust or AMD's wordmark, which is drawn wider so it reads), from Simple Icons, Microsoft's codicons for VS Code, react-icons' Windows logo, or a file (Windows Terminal's own `Terminal.svg` from microsoft/terminal as `public/brands/windows-terminal.svg`, herdr's and Scribe's app icons). Plain slate glyphs only for what has no mark (RAM, processors, networking, memory reclaim, sparse VHD), no public icon (T-Hub, N8 Tray), or carries this site's own glyph on its card (devguard, pass-env, release-kit, the agent tooling).
  The setup's tiles have an entrance (owner, 2026-11-01): each rises in and fades up one after another (80ms apart), then its chips in turn, and a tile lifts 4px (its border tinting cyan) on hover or while a chip in it has keyboard focus. It is CSS from the server HTML, like FadeIn, so it plays and ends fully shown without JavaScript; once hydrated, a script holds the tiles still wholly below the window and plays them as they scroll in (`components/sections/SetupTilesMotion.tsx`, `.setup-tile` in `app/globals.css`). Opacity and transform only, no layout shift; reduced motion shows everything at once with no lift (`tests/e2e/loadout-setup-motion.spec.ts`).
  The WSL2 tile's `.wslconfig` sits beside its items where the tile is wide (phones, and two columns from lg) and under them on a tablet's half-width tile, where beside them it was clipped.
  "Honorable mentions" (`honorableMentions`) are other people's tools the owner recommends, not already in Tools I use: herdr (by Can Celik, in daily use), firstmate and treehouse (Kun Chen) and ccusage (ryoppippi). gnhf stays off (no code changes since 3 October 2026).
  Kun Chen's card says how he works (macOS with nix-darwin, WezTerm, Neovim and tmux or herdr; Claude Code interactive, Codex for background runs) and links his workflow video.
  The homepage's My Loadout band ends with a one-line "My setup" teaser (Windows 11 + WSL2 · Claude Code + Codex · herdr + T-Hub) linking to `/loadout#dev-setup`.
  "Tools I use" lists only agent tools with evidence of real use (installed, wired in as skills, used by the agents): no-mistakes, chrome-devtools-axi and gh-axi, each credited inline to its maker ("no-mistakes, by Kun Chen", the name linking to the maker's card). Claude Code, Codex and Pi stay in the workflow and harnesses, not repeated there.
  Lavish left Tools I use on 2026-11-02 (#127): Claude's own artifacts now cover what it did.
  **People I follow and Tools I built and use are on the homepage** (owner, 2026-11-01): after N8's Notions come "People I follow" (`components/sections/HomePeople.tsx`, `#people`, no longer on /loadout), with a project card for "The Pull Request Post" directly beneath it (the newspaper pr-post prints from the public GitHub activity of the people I follow; a Live demo button to https://n8watkins.github.io/pr-post/, the Star | GitHub button for https://github.com/n8watkins/pr-post, and a front page from the demo beside the copy, `public/projects/pr-post-edition.webp`), then My Loadout (`#loadout`), which holds "Tools I built and use" (owner, 2026-11-01: "Tools I built should be in the Loadout on the main page"; `components/sections/HomeToolsIBuilt.tsx`, inside `HomeStack.tsx`): the AI kit marquee, the default stack, then Tools I built and use (Scribe's row, in the Loadout's column without the Lab's wash, then every card, pr-post included since the Pull Request Post card is a section above now), and last the one-line dev setup teaser, the Loadout's way out to /loadout. The tools on /loadout credit a maker in People I follow with a link to their homepage card (`/#kun-chen`), and the footer sitemap links both sections. The sentence under the cards about pr-post is gone: the card says it.
  "People I follow" is exactly Kun Chen, Phaedrus Raznikov, Nate Herk and Nick Saraev, in that order (Nick added by the owner, 2026-11-12): who they are, one or two plain sentences on what they work on in public, and only their own links (Nate Herk and Nick Saraev have no public GitHub; each links his Skool community). Each card shows the person's own avatar (owner, 2026-11-01), self-hosted as a 256x256 WebP in `public/people/` (never hotlinked, so no new image host), with their initials behind it as the fallback; Phaedrus's is the artwork he uses on GitHub, as he has no public photo. The cards are static for now; each person's `activity` (recent public pull requests, releases and new repos, never private counts) will come from the `feed.json` of pr-post (https://github.com/n8watkins/pr-post), the owner's open-source tool for following what builders ship.
  herdr (in Honorable mentions) shows its own app icon, the ram on its light tile from herdr.dev, self-hosted as `public/brands/herdr.png` (2026-11-01).
  "Tools I built and use" holds the tools the owner made for himself and uses every day, all MIT-licensed: Scribe first, as the Lab's row (full-bleed on /loadout), then his small public tools (pass-env, release-kit, devguard, pr-post) as cards. It merged the one-day "My daily drivers" part (whose `#daily-drivers` anchor still lands on it) and the old "Tools I built"; `/tools`, `/#my-tools` and Scribe's "Back to" link go to `/loadout#tools-i-built`. On the rail it reads "My tools" where the gutter is narrow (1440-1535px). The cards: each gets the Star | GitHub button, and a tool with a live demo (pr-post) links it beside the button. pass-env always carries "Created by Phaedrus Raznikov at Misty Step; my fork adds import, generate, doctor and more." Adding a tool or a person is one entry in `data/loadout.tsx`.
- **The Loadout, round of 2026-11-02** (owner's asks; on the `feat/loadout-rail` preview branch until the owner approves it). These supersede the lines above where they differ.
  The page order is Dev setup, How I work with AI, Inside the apps I build (right after the workflow: it is about AI too), Stacks I build with, Tools I built and use, Tools I use, The gear; the pills, the rail and `loadoutParts` follow it.
  "Honorable mentions" is gone as a part: herdr (first), firstmate, treehouse and ccusage are in "Tools I use", and `#honorable-mentions` lands on Tools I use.
  Everything has a GitHub: every card in Tools I built and use and in Tools I use shows the Star | GitHub button (`RepoButtons`), each repo checked with `gh repo view`; herdr's repo is https://github.com/herdrdev/herdr and it also links herdr.dev.
  "Stacks I build with" is back (`components/sections/BuildStacks.tsx`, `data/buildStacks.tsx`): the Turso, Firebase, Local-First and Extension stacks, each tool as a chip with its own mark; no AI marquee on /loadout (the homepage has it).
  Each part is its own full-width band (`.loadout-part` in `app/globals.css`): a hairline above it, a wash in the part's colour (`accent` in `loadoutParts`), every other part on the raised tone, and a heading led by the part's icon, the same icon as its pill and its rail row.
  My dev setup's bento is rebalanced (a preview, revertible): Machine and WSL2 share one full-width tile with `.wslconfig` beside them, Editors and Agents share a tile, three tiles to a row from 1280px and two below, ordered so tiles in a row hold about as much.
  The homepage Loadout band has its own side rail (`components/sections/HomeLoadoutNav.tsx`, on `SectionRail`): AI kit, Default stack, Tools I built and use, Dev setup; desktop only, in its own band, so it never shows with the Lab's rail.
- **Round 2 of 2026-11-02** (owner's asks; on the `preview/all-together` branch until the owner approves it). These supersede the lines above where they differ.
  **What's cookin' is one screen:** on the homepage the project cards sit two by two on the left (the fifth, Asset Arsenal, as a full-width row under them) and "Join the waitlist" on the right, side by side from 1024px (the panel tightens there: one column of picks with icon, name and tagline), fitting a 1440x900 screen whole, and the cards and panel together at 1280x800 (with five projects the eyebrow and heading no longer fit above them there; a decision for the owner if that matters); tablets put the panel under the 2x2 cards, phones stack everything. _Superseded 2026-11-08: see "Homepage trim" below._
  The homepage cards have no per-card "Join the waitlist" button (the visitor picks projects in the form): the landing page is the one button, with "View the code" above it where the repo is public. `?interest=` still ticks a project in either form, and /upcoming keeps its per-card Join (its form is far below). _Superseded 2026-11-08: see "Homepage trim" below._
  The waitlist form has no note field, on the homepage or /upcoming; the API still accepts an entry with or without a note, and stored entries keep their `note` fields for the admin.
  **The Lab's "Check out" is larger and tighter:** the eyebrow is sized from the title row's width (about 40px on desktop, 28px on phones, was 24px and 18px) with about 0.4em between letters (was about 2em), and still spans the flask and "The Lab" exactly. _Superseded 2026-11-08: see "Homepage trim" below._
  **Side rails appear at the middle of the window:** the Lab's rail shows once the build log's "Shipped this month" heading (the Lab's first part) reaches the middle of the window, and the homepage Loadout's once its AI kit (the band's first part) does; each appears level with that heading, rides up with it and then holds at its centred spot. Before, they waited for the rail's own higher centred spot. /loadout's rail follows the same rule (shared `SectionRail`). _Superseded 2026-11-08: see "Homepage trim" below._
  **The build log's card is livelier:** the month, its changes as a big number that counts up the first time the card comes into view, a bar per day of the month (days still to come as faint slots; hover a bar for its count), then the other figures one at a time, the busiest build with its icon first, then the streak, releases, builds touched and active days. All server-rendered with final values; the count-up and the bars' rise play only if the card was off screen when the page hydrated, never under reduced motion.
  **Piper TTS is now VoiceDock** (its repo is `n8watkins/voicedock`; it reads text aloud with the browser's voice or a local Piper or Kokoro server): renamed everywhere, its page is `/builds/voicedock`, and `/builds/piper-tts` redirects there permanently. Its screenshots are the repo's current ones.
  **Build copy says what each one does for a visitor**, matched to each repo's README as of 2026-11-02: TL;DW now summarises a video from its transcript on the page (Gemini with the visitor's own key, or opening ChatGPT, Claude, Gemini or NotebookLM; tagline "Short summaries of YouTube videos"); VoiceDock "Read any page aloud, locally"; OpenPing alerts to Slack, Teams, Discord, Telegram, email or phone, and six monitor types (SSL added); Solara's calendar feed and push alerts are built but not live, so they left its features (now "Sun windows per activity", "Fits your skin and sunscreen", "A week calendar", "No account needed"), and Pro is a waitlist.
  **The gear's marks have no box:** each item's icon sits alone beside its name, as in My dev setup's chips; wordmark brands (AMD, Samsung, Acer) are drawn wider so they read.
  **One icon per tool of mine, everywhere:** devguard, pass-env, release-kit, pr-post, N8 Tray and T-Hub each have one mark, defined once (`OWN_TOOL_ICONS` in `data/loadout.tsx`) and used by My dev setup's chips and the Tools I built and use cards (on /loadout and the homepage). devguard's is a gauge now: its old processor chip was also "8 processors" in the WSL2 tile. None of these tools has a logo of its own.
  **Stacks I build with say why, and each tool's role:** the "+" chain is gone; each stack lists its tools with their role ("Framework", "Database", "Hosting") and mark, and ends with one short line of why, in the owner's reasons: Turso for its generous free tier and Vercel because it gets new Next.js releases first (the Turso Stack); a new Cloudflare Stack (Next.js, Hono, Workers, D1: OpenPing and the upcoming projects' landing pages), because Cloudflare rebuilt Next.js on Vite as vinext to run on Workers; Firebase when the project already lives in Google Cloud and uses Google APIs (the Supabase sentence kept as it was); the Local-First Stack adds the local speech models really in use (whisper.cpp in Scribe; Piper and Kokoro in VoiceDock and T-Hub); the Extension Stack is what the extensions are really built with (Chrome MV3, React, TypeScript, Vite + CRXJS for TL;DW, esbuild for VoiceDock and TubeVault), not WXT. The two widest stacks share the first row from 1024px, the other three the second. The homepage's default stack uses the same Turso and Vercel reasons.
  **The Tech for Pros ad ("What I'm working on") is reworked:** the headline is "Websites built for pros."; the pitch is about the service, never a list of trades ("A few details about your business become a launch-ready website. Then Tech for Pros takes the follow-up off your plate."); the checklist became four compact features with icons ("A pro site, fast", "Every lead captured", "Review requests", "Reminders, next up").
  Its picture is an endless carousel of Tech for Pros' four trade templates (pool, HVAC, landscaping, roofing: the hub's example shots, `public/now/template-*.webp`) in a browser frame: the current one slides out left as the next comes in from the right every 4.5s, only while on screen and the tab is shown, holding while hovered or focused; small icons under it (named from 640px) jump to a template; under reduced motion it never moves by itself. The scrolling HVAC phone is gone. _Superseded 2026-11-08: see "Homepage trim" below._
  Its buttons: "Request a quote" (to this site's contact form, `/?inquiry=techforpros-quote#contact`, which picks "New project" and starts the message, never overwriting one already typed; in place, without a reload, on the homepage; _since 2026-12-16 it opens the contact panel in place on any page_), then "Book an intro call" and "Visit techforpros.com" (through the counted `/techforpros?from=hero`), each only once its link is set in `TECH_FOR_PROS_LINKS` (`lib/techForPros.ts`): techforpros.com has no site and there is no booking page yet. No email collector until techforpros.com has its own form.
- **Round 3 of 2026-11-02** (owner's asks; on the `preview/all-together` branch until the owner approves it). These supersede round 2 and the lines above where they differ.
  **The Tech for Pros ad is back to its original layout:** copy on the left (icon and techforpros.com, "Websites built for pros.", the pitch "A few details about your business become a launch-ready website. Then Tech for Pros takes the follow-up off your plate.", the buttons), and on the right a larger browser window with the scrolling HVAC phone in front of it (restored, `public/now/hvac-phone-full.webp`).
  Inside the window the four templates (Pool, HVAC, Landscaping, Roofing) slide side to side without end, every 5 seconds; a thin line along the window's bottom fills up as the timer, and the slide moves on when that line's animation ends, so pausing the line pauses the carousel exactly where it is.
  It runs only while on screen and the tab is shown, holds while hovered or focused, and under reduced motion never moves by itself and the line is hidden.
  The picker is four small icons in the window's title bar; "More templates coming soon" sits under the window. _Superseded 2026-11-08: see "Homepage trim" below._
  Round 2's feature list ("A pro site, fast", "Every lead captured", "Review requests", "Reminders, next up") is gone. "Request a quote" still goes to this site's contact form, and the booking and site buttons still wait for their links.
  **No What's new:** the button and its dialog are gone from the ad (hand-written, it went stale; it may come back fed from techforpros.com's releases), with `NowDetails` and the What's new fields of `data/now.tsx`.
  **The navbar's techforpros.com underline** is one clean, static arc in the old Appturnity hero's style (its "free website" underline), in place of the hand-drawn swoosh that drew itself in; it brightens on hover or focus. The bordered button stays.
  **The Lab's "Check out" is heavier:** a clear stroke round each letter (the monospace font has no weight past bold), at round 2's size and spacing. _Superseded 2026-11-08: see "Homepage trim" below._
  **Every build log page shows four updates:** four rows a page at every width (phones had three); when the month runs out partway through the last page it fills up with the newest updates again (`lib/full-pages.ts`); four or fewer show once, without paging.
  **What's cookin':** all four projects are public, so every card (and /upcoming) shows View the code (Relink's repo is `n8watkins/deadlink`).
  On the homepage cards "Live site" and "View the code" share one row, and the cards are tighter.
  Beside the cards the waitlist's picks show only icon and name (the cards carry the taglines), two by two from 1280px, so the whole part, heading included, fits a 1280x800 screen as well as 1440x900. _Superseded 2026-11-08: see "Homepage trim" below._
  **N8's Notions features the newest note:** a larger card (cover beside the text from 1024px, a "Featured" label, the whole excerpt), then the three before it as before; the homepage fetches four.
  **People I follow:** each person's links fill two columns, top to bottom (YouTube over X, then nateherk.com over AI Automation Society), so they never take more than two rows; a long name wraps inside its button on narrow cards.
  **The homepage Loadout starts with My dev setup** (the one-line teaser, now in a quiet bar), then the AI kit, the default stack and Tools I built and use; its side rail follows that order and appears when the dev setup line reaches the middle of the window.
  **/loadout's parts read as chapters:** each opens on a rule in the part's colour that fades at both ends over a soft glow (no full-width hairline), its wash and every other part's raised tone ease in and out as the Lab's part washes do, the heading is larger with the part's number large and faint behind it, and each part has more room above and below.
  **Stacks I build with explain themselves:** no roles and no per-tool notes; each stack has a paragraph on why its pieces fit together and when I pick it (the owner's reasons: Turso's generous free tier and Vercel getting new Next.js releases first; vinext on Workers, where OpenPing and the landing pages live; Firebase for projects already in Google Cloud using Google APIs, "I prefer Firebase here - I avoid Supabase."; Tauri with whisper.cpp, Piper and Kokoro running locally; MV3, React and TypeScript with Vite + CRXJS or esbuild), and its tools as plain chips with their marks.
  **The gear is the rig and the desk:** the Stream kit (OBS, Scribe) is gone for now (Scribe is in Tools I built and use), the marks are a size larger, and `/loadout#stream` lands on The gear.
  **Tools I built and use is two groups:** "Dev tools I built" (Scribe's row, then pass-env, release-kit and devguard) and "Other things I built" (pr-post), each under a small subheading, with more room between them.
  The cards are Tools I use's in size and style (padding, corners, icon, type: the name, one line on what it does, the fork's credit, the buttons), three to a row from 1024px; Scribe keeps its Lab row, which leads the dev tools. The homepage Loadout mirrors the grouping.
- **Round 4 of 2026-11-02** (owner's asks; on the `preview/all-together` branch until the owner approves it). These supersede the rounds above where they differ.
  **Scribe's row shows the app, not its landing page:** "a picture of the landing page isn't useful"; Scribe is a desktop app, so its row (on /loadout and in the homepage Loadout) and its Details dialog show a short tour of the app itself, like a GIF.
  The tour is ten of the app's real screens (Home, Home while dictating with live text, History, Dictation, Words, Models & language, Hotkeys, Local AI, Appearance, and the switch to the Emerald theme), each held 2.4 seconds with a half-second crossfade, looping back to the first: 24.5 seconds.
  Nothing is drawn by hand: the screens are Scribe's own React UI in a browser with its Tauri backend mocked and sample data, in its Windows fonts, at a 16:10 window (`scripts/scribe-tour/`, which rebuilds it).
  It is a silent video (VP9 WebM first, H.264 MP4 fallback, no audio track at all), muted, inline and looping, with its first frame as the poster so nothing jumps; it loads nothing until it is on screen, plays only while it is (and the tab is in front), has a pause button in its corner, and under reduced motion stays on the poster and never loads.
  The landing-page screenshots are gone (the row, its Details and Scribe's build page, which shows four stills of the app instead); the row kept a "Landing page" button to scribe.n8builds.dev beside its download and GitHub until 2026-11-08, when it moved to Scribe's build page.
  **Buttons that open a landing page say "Landing page":** What's cookin' cards ("Live site" before), the Lab rows of Scribe, OpenPing and Solara ("Live Site" before), and their build pages ("Visit the landing page"). Portfolio Rank's site is the app itself, so it keeps "Live Site", as does n8builds' own page (`liveSiteIsLanding` in `data/builds.tsx`).
  On What's cookin' "Landing page" and "View the code" stay side by side at every width: the buttons' padding is tighter and their labels 13px, the cards' side padding is 16px beside the waitlist, and below 360px the code button drops its GitHub mark, rather than wrapping.
  **A Lab row's three buttons stay even at every width** (round 5; the buttons changed on 2026-11-08, see "Featured rows say what the build is" above): from 1024px to about 1150px the thirds were too narrow for "Landing page" (about 148px against Details' 110px at 1024px).
  The row's grid is now a size container (`lab-actions`), and where its columns are narrow (three across under 30.5rem from 1024px, two across under 19rem: the narrowest phones and 768px) the live site, both Star | GitHub halves and Details tighten together (10px side padding, 6px gap, 13px labels; the `lab-tight` variant in `app/globals.css`), so the columns stay even and every label stays on one line.
  A long star count can still make Star | GitHub wider than a third; then the other two share the rest evenly, as before.
  **A build page's live site sits with its other actions, never on the screenshot** (round 5): on Scribe's page "Visit the landing page" covered the app's Start button and window controls in the new stills, so on every build page it now joins the header's actions (supersedes round 13's "the live site sits on the right of the screenshot").
  It is the solid main action, before View source, unless the build has a download (Scribe); then it follows the download in outline, like View source, at the same 40px height.
- **Round 5 of 2026-11-02** (owner's asks; on the `preview/all-together` branch until the owner approves it). These supersede the rounds above where they differ.
  **The navbar's techforpros.com underline is a shallow, symmetric arch:** it starts and ends 4 units in from the label's edges at the same height and rises only about a pixel to its highest point under the label's centre, sitting close under the letters (raised 2px on the owner's ask) (round 3's arc swept down to the right, "too much space on the bottom right side"; a first symmetric version dipped in the middle, and the owner asked for the vertex at the top).
  **The logo goes back to the top:** on the homepage, clicking n8builds.dev scrolls smoothly to the top (instantly under reduced motion) and drops any #part from the address; on other pages it still goes home.
  **The Lab menu's "Build log" lands on the top of the Lab,** with "Check out / The Lab" and the intro in view, since the build log is the Lab's first part (also on arrival from another page); the Lab's own pills and rail still go to the part itself, and a missing log still sends the item to /builds. _Superseded 2026-11-08: see "Homepage trim" below._
  **The template window's caption is "Pick a template, or we'll build one for your business."** (was "More templates coming soon"). _Superseded 2026-11-08: see "Homepage trim" below._
  **The Lab's "Check out" is a bit larger with its letters closer:** 13cqw of the title row (about 46px on desktop, 32px on phones; round 2's 11.5cqw), about 0.3em between letters, still spanning the flask and title exactly, still bold with its stroke. _Superseded 2026-11-08: see "Homepage trim" below._
  **The homepage build log steps back through the months:** arrows beside the card's month ("‹ ›", named "Previous month: October 2026") show each earlier month with something shipped, back to the /builds feed's 12-month window, each with its own figures (no streak for a past month), day bars and rows, four to a page; forward returns to the newest.
  Every month's rows are rendered on the server and arrive with the page's component payload (about a hundred rows a year); only the month on screen is in the markup and mounted. A new month fades in, and is announced.
  **The build log says what writes it:** under the log, a small card: "This log writes itself, with release-kit. Write Conventional Commits and it cuts the versions, release notes and every update above. No changelog to keep by hand: one command adds it to any repo." and a "Get release-kit" button to github.com/n8watkins/release-kit.
  **The log follows more projects** (`data/logBuilds.ts`): the upcoming projects Relink (`n8watkins/deadlink`), Strollz, KeysReady and VibeLog, their names linking their /upcoming cards and filed under a new "Upcoming" filter; and the tools I built that the site features, release-kit, pass-env and devguard (linking their /loadout cards) and PR Post (linking The Pull Request Post's card on the homepage), with tiles made from their one mark (`scripts/gen-tool-tiles.mjs`).
  A repo with no commits or releases yet shows a quiet "Nothing logged yet" card and breaks nothing; one GitHub can't read is left out, as before. dev-portfolio (featured as a template) and T-Hub were considered and left out: the portfolio is its own brand and site, and T-Hub has no public page here.
  **The build log is headed "Build log":** no "Build log · every project" eyebrow; under the heading, in the part's green, "Shipped this month", which follows the month switcher ("Shipped in October", "Shipped in December 2025").
  **What's cookin' has a pot of food beside it** (🍲, aria-hidden; there is no crockpot emoji) in the Lab's heading; the pill and the rail keep their cooking-pot icon. _Superseded 2026-11-08: see "Homepage trim" below._
  **The Lab's intro pills carry their parts' icons,** the same as the rail's (scroll, star, Chrome, cooking pot). _Superseded 2026-11-08: see "Homepage trim" below._
  **The Lab's flask percolates:** the flask's outline holds liquid whose surface sways, bubbles of a few sizes rise through it and pop at the surface, and now and then one escapes up the neck (inline SVG and CSS transforms; still and bubble-free under reduced motion).
  **Side rail clicks move at once and light only their target** (the Lab's, /loadout's and the homepage Loadout's, shared `SectionRail`): the browser's own smooth scroll eased in slowly (the delay the owner saw on "Build log") and the scroll-spy lit every part it passed; a click now drives an eased scroll from the next frame at about the browser's pace, aimed at the part every frame, keeps the clicked row lit until it settles, then hands back to the scroll-spy. A wheel, touch or key stops it; reduced motion jumps.
  **A rail's first item lands on its band's top,** its title in view, as the navbar's Lab menu does: Build log on the Lab's rail shows "Check out / The Lab", Dev setup on the homepage Loadout's shows "My Loadout" (that band now lands flush under the navbar, as the Lab does), and Dev setup on /loadout goes to the page's top. The rail stays shown there, its first row lit, until the visitor scrolls on. _Superseded 2026-11-08: see "Homepage trim" below._
  **The scrolling phone and page shots are snappier:** the top section's phone (and the Work with me card's) takes 20s a pass (was 30s), the portfolio shot 15s (was 24s), with a gentler ease at the ends and about a second between passes (was nearly five).
  **/upcoming keeps the waitlist in reach:** from 1024px it is a sticky column beside the project cards (one card to a row there); a card's Join ticks the project in it and makes it glow once instead of scrolling. Below 1024px it stays after the cards. One form either way, so `?interest=` and Join still tick it.
  **No console errors moving around the site:** the old /#my-tools redirect script lived in the homepage, and React logged "Encountered a script tag" whenever the homepage rendered on a client navigation; it runs from the root layout's head now (before paint, as before), with HomeEffects covering client arrivals. /, /loadout, /upcoming and /builds are otherwise clean in the console.
  **Scribe's tour is a real screen recording:** a cursor clicks Start, the words appear live as you talk, Stop saves them as the newest transcript ("Transcript ready."), then History, the Dictation, Words, Models & language and Hotkeys settings, Appearance and a switch to Emerald, and back to Home, about 30 seconds, its end fading into its start.
  Recorded from Scribe's own UI in Vite with its backend mocked (`scripts/scribe-tour/record.mjs`, Chrome's screencast at 2x, then `build-video.sh`); the cursor is an overlay, every click a real one. Silent (no audio track), WebM and MP4, same playback rules as round 4.
  **PR Post shows once:** it left "Other things I built" on /loadout and the homepage Loadout (that heading went with it, as the group is empty); The Pull Request Post's card under People I follow is its one place, and its picture is a silent looping recording of the live paper scrolling from the masthead to the box scores and back (`scripts/pr-post-tour/`), with the tours' playback rules.
  **Work with me:** the "Need a developer?" card has no phone. _Superseded 2026-11-08: see "Homepage trim" below._
  The Tech for Pros card mirrors the top section: the same template window with its timer line and phone (the old landscaping shots scrolled slowly and unevenly), headed by its icon and techforpros.com, "Run a service business? Websites built for pros." and the top's pitch; its "Visit Tech for Pros" button, feature list and "Next up" chips are gone. _Superseded 2026-11-08: see "Homepage trim" below._
  techforpros.com in its header becomes a link only once `TECH_FOR_PROS_LINKS.siteLive` is set; plain text until then.
  **Tech for Pros quotes by email** (owner confirmed, 2026-11-02): under that card's copy, "Where should the quote go?", an email field and "Get my quote". It goes through this site's contact backend (`/api/contact` with `kind: 'techforpros-quote'`: Turnstile, honeypot, per-IP and site-wide limits, test mode) and emails only the owner, "🔧 Tech for Pros quote: <email>", with the visitor as the reply-to. No auto-reply, nothing stored. Success reads "Got it. Your quote is on its way." It moves to techforpros.com once that site has its own form.
  The top section's "Request a quote" is now "Get a quote" and lands on that field, focused (`/#quote`); old `/?inquiry=techforpros-quote` links still fill the contact form.
  **My dev setup:** the Sentry CLI (github.com/getsentry/cli, with its agent skill) is in Agent tooling, a chip linking its repo, not a Tools I use card; gnhf stays off, Pi stays. Google Workspace (Gmail, Calendar, Drive and Docs) is one chip in a "Workspace" group on the Terminal tile, the placement that keeps every row of the bento even from 820 to 1440px (measured).
  **Stacks I build with show where they run:** each stack card lists its code, then "Runs on" (Turso: Turso, Cloudflare R2, Vercel; Cloudflare: Workers, D1; Firebase: Firestore, Vercel; Local-First: your PC, GitHub Releases; Extension: your browser). The homepage's default stack shows both.
  Under the stacks, "Where it runs" names every host in use with what lives there, and "Across every stack" the layers the projects share, from a scan of `~/projects` and `~/n8builds` (package.json files and deploy configs, names only, 2026-11-02):
  Vercel (`vercel.json` in n8builds-web, dev-portfolio, n8builds-admin, portfolio-rank, scribe-web, net-trailers and more); Cloudflare Workers (`wrangler.jsonc` in open-ping, pr-post, strollz and the deadlink, vibelog and keysready landing pages); Firebase (Solara's `firebase.json`: hosting, functions, Firestore); Render (`render.yaml` in the portfolio's Echo, Scout and GeminiGPT demos, until they were retired on 2026-11-08); Turso (`@libsql/client` in portfolio-rank and the portfolio's demos; Portfolio Rank and Net Trailers since 2026-11-08); Upstash (this site and the admin); GitHub Pages (PR Post's editions). No Railway, Netlify or Fly config anywhere, so none is listed.
  The layers: UI Tailwind CSS, shadcn/ui (`components.json` in n8builds-web, dev-portfolio, feelium), Radix, Motion, Lucide; validation Zod; sign-in Auth.js (next-auth in deadlink, feelium, pivot, portfolio-rank and the portfolio demos), Better Auth (KeysReady), Firebase Auth; payments Stripe (KeysReady, Solara's functions); email Nodemailer (this site), Brevo (KeysReady's preferred sender), Resend (cutelyaskme, net-trailers); testing Playwright, axe, Vitest; monitoring Sentry; CI GitHub Actions, release-kit and its workflow guards (actionlint, gitleaks, zizmor).
  Left out: Clerk (one project, cutelyaskme), Supabase (only Strollz's archived prototype; the owner avoids it), Prisma, Convex and Astro (single experiments), Jest (older projects; Vitest is current).
- **The AI kit lists only tools in real use** (2026-10-26): LangChain and Ollama were removed (not really used); Perplexity stays. whisper.cpp powers Scribe and Piper (with Kokoro) powers the VoiceDock extension.
- **The homepage AI kit has a dino easter egg** (2026-10-26): a pixel dino (our own art, not Google's sprite) hops the gaps along the marquee rows; pausing the row it is on (hover, focus or tap; never another row) makes it miss and fall to the next row, walking the other way, and off the last row it drops back in at the top left. Homepage only, never on /loadout; hidden under reduced motion (`components/features/dino/`, `tests/e2e/ai-kit.spec.ts`).
  It moves briskly (about 1.5x the first version) and the AI kit tiles sit 2.5rem apart across and between the rows, so every gap is clearly wider than the dino (the reduced-motion grid keeps 1rem).
  Clicking or tapping it makes it roar (2026-10-26, "I love the dinosaur change"): a pixel "RAWR!" bubble, a backflip on the spot and a new body colour each time. Only its own small box takes the pointer; it stays aria-hidden.
  Now and then it stops to say a line in a small pixel bubble, each once per visit, in this order (picked by the owner): "Psst... click me" (a few seconds in, skipped once it has been clicked), "Can't catch me!", "Hop hop", "RAWR!!!", one every 15-25 seconds; the list is `DINO_LINES` in `DinoGame.tsx`.
- **AI kit marks are the real brand marks** (2026-10-26): Simple Icons where they exist (Cursor's cube, Claude, Gemini, Perplexity, Hugging Face), OpenAI's blossom, Piper's jester-cap "P" from its logo and, for whisper.cpp (no icon of its own), the ggml-org "GG" badge; black-and-white marks show light grey on the dark tiles.
- **The homepage default stack says why** (2026-10-26): under the AI kit, "My default stack" (no "TL;DR") shows The Turso Stack in the Lab's style, each tool with its icon and one line on why it is in the stack, kept true to the loadout (`components/sections/HomeStack.tsx`).
- Blog name: **N8's Notions** (renamed from "N8 Notions" on 2026-10-25; Sanity project `abgyc32w`, dataset `production`, nav label "Notions").
  Every full mention says "N8's Notions" (capital N, the digit 8, apostrophe s; not "Nate's Notions"); short nav and footer labels stay "Notions".
  URLs and slugs keep their old names (`/blog/welcome-to-n8-notions` stays).
- Stack preference: **Firebase over Supabase** (reflected in `data/buildStacks.tsx`).
- **No Resend**: Nodemailer + Gmail SMTP (rationale was in the retired `~/docs/faq/email-and-domains.md`; its history is in `~/archive/docs-2026-11-23.bundle`).
- contact@n8builds.dev is the public address (Cloudflare Email Routing forwards it to Gmail).
- Email template structure and copy are owner-approved; change only on request.
- **The contact emails' redesign** (owner's ask, 2026-10-28): both emails in the site's dark navy and cyan (`lib/email/templates.ts`). The notification leads with the topic, the sender and a "Reply to {name}" button; the auto-reply greets by first name, says what happens next (a reply within 24 hours, the promise the old copy made) and links the Lab, the portfolio and Appturnity. The auto-reply never repeats the visitor's message: it goes to whatever address was typed, so echoing it would let anyone send their own text from contact@n8builds.dev. Images are inline attachments, never remote.
- **appturnity.com** is the canonical Appturnity URL (history: the site no longer links to it, 2026-11-01).
- Keep the three brands on separate sites.
  Footer, navbar and redirect links to the portfolio and Tech for Pros are intentional bridges.
- **The brand mark is the lowercase "n8"** (owner, 2026-11-01): a white "n" flowing into a blue "8", replacing the N8 neon icon on n8builds and the portfolio.
  The master is `public/brand/n8-mark.png` (transparent, trimmed); `scripts/gen-brand-icons.mjs` makes the tab, app and Apple icons from it (the mark on a dark navy rounded tile with a faint sky edge), and `scripts/gen-email-icons.mjs` the emails' logo.
  The navbar and footer show the mark on its own, without a tile.
  The admin dashboard still has the old N8 mark.
- One GA4 property (`G-JZQGKY9Q37`) covers the whole n8builds.dev domain, subdomains included.
- **Cloudflare Web Analytics** (2026-11-03, replacing Vercel Web Analytics and Speed Insights from 2026-10-27): loaded on every page outside the consent banner, because it sets no cookies and keeps no visitor identifier.
  GA4 stays as it is and remains the main analytics; Cloudflare's is a cookie-free count (with page speed) that also covers visitors who decline.
  The privacy page's "Hosting" item names Cloudflare and its Web Analytics.
- **Analytics consent** (2026-10-26): Google Consent Mode v2 with region defaults (analytics denied for the EEA, UK, Switzerland and Quebec `CA-QC`, granted elsewhere; ad signals denied everywhere, as the site runs no ads).
  Visitors whose time zone is in Europe or covers Quebec (`America/Toronto` and friends, so Ontario is asked too) get the banner, and GA doesn't load at all until they accept (basic mode); everyone else gets analytics by default, with "Cookie settings" in the footer.
  Global Privacy Control counts as a decline everywhere until the visitor chooses.
  The choice is the `n8-consent` cookie on `.n8builds.dev` (12 months), shared with portfolio.n8builds.dev, which runs a copy of `lib/consent.ts`.
  The banner is a centred bottom bar (up to 62rem) titled "Cookies", with a cookie icon inline with the title (no icon chip), and it links to `/privacy#cookies`, which names Google Analytics.
  **Accept is the more inviting button** (owner's call, 2026-10-26, knowing EU regulators can read a much stronger Accept as a nudge): larger, brand gradient with a check icon, on the right; Decline is a smaller secondary button on its left but stays a real, solid, readable (AA) button at least 40px tall.
  Choosing plays a short exit (the bar fades and slides down for about 220ms, then unmounts; instant under reduced motion), and focus returns to "Cookie settings" or moves to the page's main content.
- The site is dark-only (`defaultTheme="dark"`, no theme toggle).
  Muted text uses `text-slate-450` / `text-slate-475`, not stock slate-500/600, which fail WCAG AA contrast on the dark backgrounds.
- react-icons are decorative by default (`aria-hidden` via `IconContext` in `app/provider.tsx`).
  An icon-only control needs its own `aria-label`.
- **Round 10 (2026-10-27, owner's calls):**
  - The Loadout (`/loadout`) is about the tools, not a tech stack: how I work with AI (decide with ChatGPT, build with Claude Code on Claude Opus 5.5, fix with Codex and Gemini), the harnesses (Claude Code, Pi), the AI inside my apps, then the stream kit, rig and desk.
    The homepage keeps the AI kit marquee and the dino.
  - The AI kit tiles show what each tool is for on hover (owner, 2026-10-28; calm tiles from round 10 dropped), and on focus or a tap on touch screens.
    A mouse click on a tile does nothing: only hovering pauses its row (each tile is still one tab stop, so a row can be paused from the keyboard).
    **Since 2026-11-25 (owner):** each tile says how I use the tool, in first person, not what the tool is ("anyone could just look that up"), and names the project that uses it as a link ("Local text to speech. My VoiceDock extension reads pages aloud with it.").
    Builds link to their page here; NetTrailers to its page on portfolio.n8builds.dev, in a new tab (`stackLinkHref` in `data/stack.tsx`).
    The tiles are shared with the portfolio, so no line names Wren (it left this site on 2026-11-11, below): Gemini names Portfolio Rank, NetTrailers and TL;DW.
    The link is the tile's second tab stop and opens nothing until the tile does: the first tap shows the description, a second on the link follows it.
    Every line is backed by the owner's repos.
    **The owner's picks (2026-11-25):** Cursor, OpenAI and Upstash are dropped; PostgreSQL stays with no project named ("Object-relational, for when an app outgrows SQLite."); AWS, Figma and Pi stay as they are.
    **Claude Fable 5.2 joins the agents and models row** beside Claude Opus 5.5, with the same Anthropic mark: "My orchestrator. It plans the work and directs the other agents."
    **The small things (owner, 2026-11-25, "address the small things", after hearing AWS and Figma had no backing):** Figma is dropped (nothing in his repos or resume backs it), and AWS says what does: "S3, Lambda and Amplify. Portfolio Rank's screenshots use the S3 API." (shortened from "go through the S3 API" to fit n8builds.dev's tile in three lines) (his resume's "AWS (S3, Lambda, Amplify)"; Portfolio Rank's pipeline uploads its screenshots through the S3 SDK, to Cloudflare R2), linking Portfolio Rank.
    The AWS wording and the Figma removal were the coordinating agent's call on his behalf; he can change either.
    On the portfolio a project link now lands on the project's card on its home page (`/#project-<slug>`); from here it still opens the project's page there, and builds still open their page here.
    The rows are now 7 agents and models, 3 local AI tools and 25 in the dev stack (35 tiles); `rowDuration` keeps every row at the same pace.
    The Loadout's "How I work with AI" and harnesses are separate copy, not tied to this list, and do not name Fable yet: a change there is the owner's call.
  - The AI kit has three rows (owner, 2026-10-29): agents and models (Claude Code, Claude Opus 5.5, ChatGPT, Codex, Pi, Cursor, OpenAI, Gemini), AI tools (whisper.cpp, Piper, Hugging Face), and the dev stack.
    **One list for both sites** (owner, 2026-10-29): `data/stack.tsx` is shared with the portfolio byte for byte (its `npm run check:sync`), which shows the same tiles in two rows (the AI kit, then the dev stack).
    The dev stack is Next.js, React, TypeScript, Tailwind CSS, Zod, ShadCN, Vite, PostgreSQL, Turso, Drizzle, Firebase, AWS, Google Cloud, Vercel, Cloudflare, Sanity, Upstash, Clerk, NextAuth, Sentry, Google Analytics, Playwright, GitHub Actions, ESLint, Prettier, Git and Figma.
    Dropped as filler or dated: HTML5, CSS3, ES6+, React-Icons, Context API, Recoil, Material-UI, PayPal, Postman, Jest, MySQL, Stripe, GraphQL, AWS Amplify, Prisma and REST APIs.
    Row durations come from the tile count (`rowDuration`), so every row moves at the old speed (about 22px/s) on both sites.
    Purple marks (Clerk, ESLint, Vite) show light or in another brand colour.
    Its intro reads "The AI kit and stack I build with, in daily use right now." (owner, 2026-10-29).
    Pi shows a π (it has no mark of its own), ChatGPT and Codex use OpenAI's mark, and Playwright's logo is `public/projectIcons/playwright.svg`, from playwright.dev.
  - The dino is a game: the first click starts a 30-second catch round with a scoreboard and a best score (kept in the browser); every click is a random colour and one of several reactions and roar lines; the rainbow comes on the 5th click, every 10th catch and 1 in 12 at random.
    The portfolio runs byte-identical dino files.
  - Copy says "service businesses", never "local".
  - Twitch shows in the navbar only while live; streaming will be on YouTube and X.
  - Ko-fi appears in its own blue with the red cup (replaced in round 12: outlined like Portfolio, white cup).
  - The build log drops the six-month view; "Shipped this month" cycles real figures from the log.
- **Round 11 (2026-10-27, owner's calls):**
  - The navbar's Ko-fi, Portfolio and Appturnity buttons share one text style (semibold, same size and padding); Appturnity's has no "A" icon.
  - Appturnity's card shows Appturnity's own wordmark (from appturnity.com, its navy letters lightened for the dark card), not a font guess.
  - "Shipped this month": the figures card is on the left and clicking a figure moves to the next; the month heading sits above its rows.
  - The Lab opens with "Check out the Lab": spaced capitals in the cyan-to-blue gradient with a shimmer.
    Its side rail's heading is "The Lab", and the dot riding the rail is brighter.
  - More room between My tools and Featured.
  - Each Lab row's colour wash swells in as the row scrolls into view and fades as it leaves (steady where the browser can't animate on scroll, and under reduced motion).
  - The Lab rows' main buttons (Download for Windows, Try the free tools, Find your sun window, Vote in a face-off) have a light sweeping across them now and then, only while on screen and each on its own rhythm (round 12).
- **Round 12 (2026-10-27, owner's calls):**
  - Ko-fi is outlined like Portfolio with a plain white cup, everywhere (navbar, footer, contact); Portfolio gets a briefcase icon.
  - Appturnity's badge says "Free websites", not a status; its Work with me door shows the wordmark (no gradient text) and says "We help!".
  - Appturnity today: a free website, online booking, appointment reminders, lead and quote follow-up; coming soon: AI phone receptionist, missed-call text-back, online payments.
  - "Shipped this month" names the month once, large, on the figures card.
  - "Check out the Lab" spans the width of the flask and title.
  - The Lab rail's light locks onto the current part, which changes when the next part reaches the middle of the screen; it never runs past the last part. Rows are further apart.
  - Taglines: Scribe "Speech-to-text for Windows"; Portfolio Rank "The developer portfolio leaderboard".
  - The portfolio ad reads "The developer behind the build" on one line and links each AI project to its portfolio page (until 2026-11-08, when those projects were retired; it now names none).
  - Work with me points stay on one line each; "QA" replaces "Quality built in".
  - The hero's whoami terminal adds "Shipping with Claude Opus 5.5."
  - The Loadout is "My Loadout", and its rig, desk and stream kit are one "The setup" section (renamed "The gear" on 2026-11-01).
  - Every Lab project is MIT-licensed (Solara and TubeVault got the license); the Lab says "MIT-licensed".
  - The "Use mine as a template" wash is quieter.
- **Round 13 (2026-10-27, owner's calls): build pages and the build log:**
  - A build page opens with the app icon, the title and tagline, then the kind pill and the tech pills (each with its real mark) under them, then the actions; the live site sits on the right of the screenshot.
  - Scribe's page offers "Download for Windows" at the top (/download/scribe); a download replaces the lower invitation box, so it isn't offered twice.
  - Each build page has a checklist of what it does, the "How it's built" explainer, and Stack cards with each technology's mark.
  - The explainer says what each part does in that app (not what it is), one icon per technology. (It lived in the Details dialog too until 2026-11-08.)
  - /builds opens with three figures (builds tracked, updates and releases in the last 12 months); build cards carry their colour and newest version; months count their updates and releases; a release with release-kit notes shows them as patch notes (New, Fixed, Faster, Safer).
- **Build pages are the full story** (owner, 2026-11-08): `/builds/<slug>` carries what the row and the Details dialog used to.
  The header's actions: the build's primary (the same as its row's), every other way in (OpenPing's free tools and install guide; the landing page beside an app or a download, never twice), then the Star | GitHub split button; Scribe's "Want it on Mac or Linux?" is a quiet link under them. The lower invitation box shows only for a door the header doesn't open (Portfolio Rank's "Add yours", to the leaderboard's Browse section).
  "Recent activity" became a **Build log** for that build: its latest 10 entries from the same data as the homepage strip and /builds (`lib/build-log.ts`), in the strip's rows and green log colours (`components/log/BuildPageLog.tsx`, rows shared with the strip in `components/log/LogRow.tsx`), each opening its commit or release on GitHub, with "See the full build log" to `/builds?build=<slug>#activity`. n8builds' case study has it too.
  **"How it's built" holds its height and is centred** (owner, 2026-11-08): the tabs, the description and the icons are centred in the column, the description and icons centred vertically in their space, and the explainer is as tall as that build's own tallest category at the window's width (its categories are laid out invisibly in the same grid cell), so it never changes height as it cycles between Frontend, Backend and Cloud, at desktop and phone widths alike. It is sized per build, not to the tallest of every build, which left short builds mostly empty.
- **The build log hides internal codes and jargon** (owner, 2026-11-08): review and phase codes ("(REVIEW4 M2 M3 M4 L1-L3)", "Review fix:", "(Phase 4a)", "the G4 front door") and code in a title (a function call like "now()", a snake_case name like "last_stop") are dropped by the filters (`INTERNAL` and `CODE` in `lib/build-log.ts`); Solara's and n8builds' remaining jargon entries are in their `logHide`.
- **Build pages, round 4 (owner, 2026-11-09): use the product, not photos.** These supersede round 3 where they differ.
  - The header is one centred column with everything about the build: the kind (and status), the icon and name, the tagline, the main action on a line of its own, the other ways in and Star | GitHub. No second column: the product sits full width under it.
  - The product stage (`components/builds/ProductStage.tsx`) plays the clip, with **Try it live** beside it: a plain link to the real product in a new tab (`rel="noopener noreferrer"`), on a page that needs no sign-up (`tryLive` in `data/builds.tsx`: OpenPing's Is it down? tool, Solara's guest planner), never the public status page. **Nothing is embedded** (owner, same day, superseding a first version that framed the live product in an iframe): no iframe, no framing check, no frame-src allowance; the OpenPing and Solara framing PRs were closed.
  - A **Desktop | Phone** switch from 1024px shows the desktop take in a browser window or the phone take in a phone at 390px. On a real phone the phone take plays, with no switch, and Try it live sits under it.
  - The clips are bigger (1280x800, full width) and show real use: OpenPing's adds a check for n8builds.dev and watches its status page pick it up, recorded on a local, throwaway OpenPing with demo data (its admin needs a sign-in); Solara's plans a run as a guest. Each has a phone take (`clip-phone.*`, 390x760). `scripts/product-clips/record.mjs` and `encode.sh` record and encode both.
  - From 1024px a sticky **sidebar** beside the story (`components/builds/BuildSidebar.tsx`), in the spirit of the Lab's section nav: what it is, where it's live, its stack's marks, its license (GitHub's), its newest version and last ship (its build log), its source, and links to each part of the page, the one being read lit. On phones the same basics fold into one "At a glance" panel under the product.
  - "What it does" now has a visible, centred heading and opens the story right under the product, its screenshots and lightbox unchanged. Choosing a screenshot needs the pointer to move: scrolling a feature under a still pointer no longer swaps it.
- **Build pages, round 3 (owner, 2026-11-08):** these supersede round 2 where they differ.
  - "The problem" and "The build" are two or three short sentences each: what hurt, and what was made (`problem`, `solution` in `data/builds.tsx`).
  - OpenPing's and Solara's headers show a short silent clip of the product in use instead of a still: recorded from the live public pages with Playwright (`scripts/product-clips/record.mjs`, encoded by `encode.sh`: 960x600, about 10 seconds, VP9 WebM and H.264 MP4, each under 350 KB, the seam crossfaded), lazy, paused off screen, with a still poster under reduced motion (the same `ProjectTour` as Scribe's row). OpenPing's clip shows its landing page and the free Is it down? tool, not its status page, which still lists the retired demos.
  - Screenshots are tied to the checklist (`components/builds/FeatureShots.tsx`): from 1024px the features are a list beside a screenshot panel, and hovering, focusing or clicking a feature shows its screenshot; narrower, each feature with a screenshot carries a thumbnail. Every screenshot still opens in the lightbox. A feature names its screenshot with `shot` in `highlights`; OpenPing's and Solara's screenshots are fresh captures of their live pages (`scripts/product-clips/shots.mjs`). The loose gallery under the header is gone.
  - "How it's built" and "Stack & choices" are one section: one heading, a tab per layer (Frontend, Backend, Cloud, only those the build has; `layer` on each stack item), each with its stack cards and their one-line choices; as tall as its fullest tab, so it never jumps (`components/builds/StackTabs.tsx`). The animated explainer and its data (`TechStackCycle`, `data/projects.tsx`) are gone, and so are the stack pills.
  - The build log shows the build's whole log, by month, newest first: the two newest months open, the rest under "Earlier" (a native details). Its link goes to every build's log at /builds ("See the log for every build"), since the page already has this build's.
- **Build pages, round 2 (owner, 2026-11-08, after reviewing the full story pages):**
  - The header has a clearer hierarchy: the kind (and status) is one quiet mono line over the name, the main action sits on a line of its own, larger, and the other ways in and Star | GitHub share the next line. The tech pills moved down into Stack & choices, centred under its heading (supersedes round 13's "kind pill and tech pills under the title").
  - The section headings (How it's built, Stack & choices, Process notes, Build log, More builds) are centred and a size larger (1.875rem); the text in the sections keeps its alignment, with Process notes in a centred column. How it's built's Frontend / Backend / Cloud tabs are larger. The build log's "See the full build log" sits centred under its rows.
  - Every screenshot, the header picture included, opens in a lightbox (`components/builds/Lightbox.tsx`): a native modal dialog, arrow keys, side buttons and a swipe step between images, Escape or the close button close it, and focus goes back to the screenshot that opened it.
  - Every build page (and the n8builds case study) ends with **More builds**: three other builds as small cards (icon, name, tagline), the homepage's featured builds first, then Scribe, then the rest, never the page's own (`components/builds/MoreBuilds.tsx`).
  - Motion: the header fades in on load with CSS (FadeIn, above the fold); the checklist, screenshots, sections and More builds cards rise in as they scroll into view (Reveal, staggered); stack cards, More builds cards, tech pills and screenshots answer hover. Reduced motion shows everything at once and still.
  - The Featured builds heading carries the open-source checks (Public on GitHub, MIT-licensed, Star, fork or open an issue) in the old Lab intro's style, cyan checks (`FeaturedProjects.tsx`; PR #161 moves them out of the Lab intro).
- **Round 13 (2026-10-27, owner's calls): the homepage and My Loadout:**
  - "Shipped this month" names the month once, at the top of the figures card; the figure and dots sit centred below it.
  - "Check out the Lab" is one line of plain text, larger, justified to the width of the flask and title.
  - (2026-11-01) The eyebrow is just "Check out", a size larger (1.125rem, 1.5rem from sm), its letters spaced so it still spans exactly the flask and title (container units, `components/HomePage.tsx`).
  - The Lab rail's line stops at Chrome Extensions; the comet around the current icon turns a little faster.
  - The portfolio ad's heading is "The developer behind the build".
  - My Loadout: each setup item shows its brand's mark (AMD, Samsung, Acer, Razer, OBS, Scribe's own) or a plain icon; no "daily driver" badge; the cards animate in.
  - whisper.cpp is listed on its own with its real (ggml) mark; Piper isn't in the Loadout's in-app AI.
  - Codex is listed as a harness: OpenAI's coding agent, which comes with its own harness.
  - Perplexity is off the AI kit (not used).
- **Dino fixes (2026-10-27, owner's calls):** the dino never teleports.
  Its click reactions are a backflip, a fall, a leap up and a dash, all in plain sight (the "blink" to another spot is gone), and a resize or relayout no longer carries it or flings it across the panel.
  A catch round's scoreboard and its best score (lit when this round beats it) sit in a band across the top of the kit panel that the dino never enters: the panel has twice the room above its rows, the dino is clipped below the band, and its jumps and bubbles stay under it.
  The AI kit's tiles can't be selected (not even by a triple click) or highlighted.
  A click on the dino is always a catch, so its roars react to being caught (RAWR!, OUCH!, GOT ME!, NO FAIR!, AGAIN?!, HEY!); none claims a miss.
  The round's countdown has its own pill in the band: bigger digits over a bar that drains with the round, red and pulsing for the last 5 seconds.
- **Dino game stats (2026-10-27, owner's call):** rounds and scores from n8builds.dev and the portfolio go to `/api/game` here and land in the admin dashboard's analytics database (aggregates only).
  Privacy first, no consent banner needed: no cookies, nothing stored in the browser, no IP or user agent stored; a player is a hash of IP and browser with a random salt that rotates daily and is deleted after two days.
  Only the listed origins are answered, each player is rate limited, a score counts only for a round that player started at least 29 seconds earlier and is capped at 60, and the privacy page says all of this.
  The best pill shows the all-time record next to the player's own best.
- **Dino game music (2026-11-01, owner's call):** "Desert Run" (picked from a sampler of four loops), a 4-bar chiptune at 148 bpm played by a tiny Web Audio synth (`components/features/dino/music.ts`, no audio files), on n8builds.dev and the portfolio.
  A music toggle sits in the top right corner of the game panel (`DinoMusic.tsx`), under reduced motion too (music isn't motion; the toggle never animates there); it is off by default and plays at about 35% volume with a short fade in and out.
  The choice is remembered in the browser, but a visit never starts the music by itself: remembered as on, the toggle shows a cyan dot and the music starts with the visitor's next catch of the dino or press of the toggle.
  It fades out while the panel is off screen or the tab is hidden, and back in when it returns.
  On narrow panels the scoreboards centre in the room left of the toggle and leave out the extras (" · New best!" and the all-time record), so they never overflow the panel.
  Tests never play it out loud: Chromium runs muted, and the sound is checked offline by the numbers (`tests/e2e/dino-music.spec.ts`).

## Homepage trim (owner, 2026-11-08)

The owner approved a pass to cut the homepage's vertical clutter.
Where these conflict with an older entry above, these win; the older entries are marked.

- **The Lab opens with just the flask chip and "The Lab".**
  No "Check out" eyebrow, no subtitle ("What I've built and still use..."), no checked points and no pill nav.
  The desktop side rail (`components/sections/LabSectionNav.tsx`) stays: Featured, Chrome extensions, What's cookin'.
- **Hero tagline: "Think big. Ship fast."** (was "Think bigger. Ship sooner."), also in the homepage and site descriptions.
- **Ko-fi leaves the header** (desktop and mobile menu); it stays in the footer and the contact card's socials.
- **Animated part icons**, in the BubblingFlask's style (`components/ui/PartIcons.tsx`, CSS only, no motion library): Build log a scroll unrolling, Featured a star twinkling, Chrome extensions a puzzle piece snapping in (the Chrome logo is never animated: brand rules), What's cookin' a cooking pot with rising steam.
  They sit in a chip in the part's colour before each part's heading (`LabSubheader`'s `icon`) and in the Lab rail.
  Each plays once when its part scrolls into view (in the rail, when its part becomes the current one); only the pot's steam keeps a soft loop.
  Under reduced motion they are still.
  The pot replaces the 🍲 beside "What's cookin'".
- **The build log sits under "What I'm working on",** above the Lab, as its own full-width band (`#build-log`), no longer a Lab part.
  No "What changed across my builds lately, pulled from GitHub." line.
  The navbar's Lab menu still lists "Build log" first (page order) and lands on the log itself; the footer sitemap lists it under "Read and watch".
- **The Tech for Pros card in "What I'm working on" asks for the quote in place:** the quote email field ("Where should the quote go?", the email input, "Get my quote", `components/sections/QuoteForm.tsx`) replaces its "Get a quote" button; `/#quote` lands on the field.
  The template window's caption is "Don't see yours? We'll build it."
  The trade picker is larger labelled chips (Pool, HVAC, Landscaping, Roofing) under the window's bottom right, beside the phone's foot (under the phone on phones), instead of small icons in the title bar.
- **"Two ways to put me to work" (Work with me) is off the homepage** for now; the component is deleted and stays in git history.
  The quote email's "From the Tech for Pros card" link goes to `/#now`.
- **Template cards:** "This site" is "My personal site"; no stack pills.
  Each card has its name, site link and one sentence; the n8builds card then has "Full story" (`/builds/n8builds`) and Star | GitHub, the portfolio card just Star | GitHub.
- **What's cookin' is compact:** one row per project (icon, name, one-line tagline, "Landing page"), and a single "Join the waitlist" button that opens the same form as /upcoming under it (`components/upcoming/WaitlistDisclosure.tsx`; it opens by itself for `#waitlist` and `?interest=` arrivals).
  No "View the code" on the homepage; the full cards stay on /upcoming.
- **N8's Notions on phones** (below 640px) lists all four notes as compact rows: a small cover thumbnail beside the date, title and a two-line excerpt. Wider screens keep the featured card and three cards.
- **Scribe in the homepage's "Tools I built and use"** is a compact row (`components/sections/ScribeToolRow.tsx`): the tour, name, tagline and one sentence, no stack pills or feature checks.
  On Windows "Download for Windows" leads with the installer's facts under it; anywhere else (Mac, Linux, phones) "Full story" (`/builds/scribe`) leads and the line under it says "Windows app. Mac and Linux coming." (releases are Windows only; Mac and Linux builds are experimental CI artifacts).
  The browser checks its platform after hydration (`navigator.userAgentData.platform`, else the user agent); the server renders the Windows version, and both are the same size.
  /loadout keeps the full Lab row for now.
- **Contact card copy:** "Shoot me a message." (the form's "Prefer email? contact@n8builds.dev" keeps the address in view), then "Need technical help with your business? Tech for Pros can help." (linked, not limited to service businesses).
  The "Everything I ship lands in the build log..." line is gone.
  The card clips with `overflow: clip`, not `hidden`, so nothing inside it can scroll it (a jump to its form scrolled it 53px and cut off the avatar and name).
  _Superseded 2026-12-16: the card is now the contact panel, which keeps this copy; see "The contact form slides in as a panel"._

- **Round 2 of the trim (owner, 2026-11-08):**
  The hero heading is "n8builds.dev" (was "n8builds"), on one line at every width (it scales on phones and steps down to 3rem on tablets, beside the portrait).
  The whoami terminal's blinking cursor stays at the end of its last line once typing is done; the "$" prompt line is gone.
  The Lab heading's glow is its own soft layer that fades out inside its edges, not a background on the short intro (that ended in hard edges between the build log and Featured builds).
  Featured builds gets the three checked points back under its heading and subtitle, in the old Lab intro's style: "Public on GitHub", "MIT-licensed", "Star, fork or open an issue" (they are added in `components/sections/FeaturedProjects.tsx` with PR #162).
  The scroll reveal is clearer: a 40px fade-up over 0.9s on a gentle ease-out (was 24px over 0.55s, which read as no animation).
  Clickable cards and rows have hover states: What's cookin' rows, the template cards and the phone Notions rows lift or tint, and Scribe's row brightens its tour frame and title.
  The flask, puzzle, star and pot icons stay.
  **The hero's prompt, build, ship, repeat chain stays a decorative animation** (owner, round 3 of 2026-11-08: "there definitely shouldn't be a hover, a chip effect... this is just a cool little animation"): no buttons, popovers or copy on the chips; a short-lived version with step popovers was reverted.

- **Round 3 of the trim (owner, 2026-11-08):**
  The whoami cursor is a block one character wide and cap height, on the last line's baseline right after the text (the typing caret is the same block).
  The Tech for Pros card links techforpros.com twice: its mark and name at the top, and a "Visit techforpros.com" button under the quote field (both new tab, through `/techforpros?from=hero`).
  The quote field shows no label or privacy note (the label stays for screen readers); "Don't see yours? We'll build it." is larger, a small call to action of its own that goes to the quote field.
  The homepage build log shows the month's two latest updates beside the month card (no paging); the card's figures move on every 7 seconds (was 4); the release-kit ad is one line, and "Get release-kit" carries GitHub's mark. It sits close under "What I'm working on", with no hairline between them.
  /builds shows the same month card beside its intro, and the page fades in on load a step at a time (CSS, still under reduced motion), its sections fading up as they scroll in.
  **Links behave the same everywhere** (link map review): every Portfolio link (navbar, phone menu, hero, template card, footer) goes through the counted `/portfolio?from=...` link in a new tab; each Chrome extension's screenshot opens its build page (`<name>: full story`), not GitHub a second time; the footer's link to /builds reads "Full build log"; LinkedIn is one URL everywhere, https://linkedin.com/in/n8watkins (`lib/links.ts`).

- **Round 4 of the trim (owner, 2026-11-08):**
  The Tech for Pros card: "Don't see yours? We'll build it." goes to Tech for Pros' templates (`/techforpros?from=hero&to=templates`, techforpros.com/#templates; new tab), and there is no "Visit techforpros.com" button (the logo and name link the site). The window has macOS traffic lights, it is a little smaller, the phone sits higher on it, and the quote form sits at the foot of the left column, level with the chips and "Don't see yours?" on the right.
  The homepage build log names the month once, on the card, with its year ("October 2026"); no "Shipped in ..." line under the heading. The card is three columns from 1024px (month card, its updates, the release-kit note), stacked on phones. The updates show two at a time and move on one by one every 6.5 seconds while on screen (held while hovered or focused, still under reduced motion), with arrows to step.
  The month arrows go round, here and on /builds: on from the newest month is the oldest, back from the oldest is the newest.
  A cyan line with a soft glow under it cuts from the build log into the Lab.
  Every build log entry (homepage, /builds, build pages) has the same icon frame; a release says so with a "Release" badge (it had a cyan ring before).
  /builds: the feed is one continuous list (newest first, month headers sticking under the navbar), 30 entries at first and more as you scroll or with "Load more", no 12-month cut-off; its build chips show their counts. Plain entries light up under the pointer, cards brighten their border; the release-kit link carries GitHub's mark.

- **Round 5 of the trim (owner, 2026-11-08):**
  The Tech for Pros card is balanced: from 1024px its window is narrower (at most 28rem) and shows the top of each template a little wider than the shot, the phone sits higher, and the headline keeps its two lines, so the quote form sits close under the copy and level with the chips and "Don't see yours?".
  No lines between "What I'm working on", the build log and the Lab: each band's tone fades in and out, and the cyan line into the Lab is gone.
  The build log's middle column is "Some of the latest changes I've made": three updates at a time, each with a line of what's in it (a release's note, or the day's other changes; two lines at most), moving on one by one with a thin line along the foot filling up to the next step (no step arrows).
  Its release-kit column says what it does: Conventional Commits in; versions, release notes and this log out; one command adds it to any repo.
  /builds: each build card is the feed's filter (lift, brighter border and pointer on hover; picked, it is ringed and says "Showing"; a second click or "All" clears it), with "Full story" on the card for its page. The chips stay as the compact filter.

- **Round 6 of the trim (owner, 2026-11-09):**
  The hero's portfolio link is just "Check out my portfolio" behind a briefcase (no "Hiring?"), still counted and in a new tab.
  Each of the build log's three latest updates is exactly two lines under its build's name, so every entry is the same height and the column never jumps: the title and one line of what's in it, or a title alone over both lines (a short one leaves the second empty).
  The release-kit column is a product ad, not a note: its mark and name ("Open source · MIT"), "Releases that write themselves", In and Out as a commit (`feat: dark mode`) turning into a release (`v1.4.0`, notes, this log), "One command adds it to any repo", and "Get release-kit" with its live GitHub star count beside it (the Lab's hourly count; just the star while it has none).
  The build log's scroll icon keeps a subtle loop after it unrolls: now and then its two lines are written again, one after the other (CSS only, nothing under reduced motion).
  The Lab's open-source checks sit once, centred under "The Lab": Public on GitHub, MIT-licensed, Tested on every pull request (true of every Lab repo: each is MIT and runs CI on pull requests), Star, fork or open an issue; one line from 1024px. Not under Featured, and the template part has no checks of its own any more.
  The template part's heading is "Don't have a site? Use mine!" (was "Use mine as a template!"), one line on phones too.
  What's cookin' lists every upcoming project: Feelium is back in the homepage list (it was left off when the list was a five-card grid), and **Cutely Ask Me joins the upcoming projects** (owner, 2026-11-09): a two-sided date invite ("Send a cute ask, they pick the vibe, you plan the date"), status "Concept" (a working app at https://cutelyaskme.n8builds.dev, not open to sign-ups yet), accent `#ff7aaa` (its theme pink), a heart mark (`public/upcoming/cutelyaskme.svg`), repo n8watkins/cutelyaskme, interest value `cutelyaskme` (a public contract like the others), on /upcoming, in both waitlist forms and in the build log's Upcoming filter.
  New flat icons for the Chrome extensions, in the site's tile style and crisp at 24px (`public/builds/<slug>/icon.svg`, everywhere the site shows them): VoiceDock is sound bars rising off a dock (its old "P" was from its Piper days), TubeVault a vault door with a red play button at its heart (the old one was a detailed metal render that blurred at small sizes), and TL;DW a play button turning into summary lines (its "TL;DW" wordmark was unreadable at row size). The extensions' own store icons are unchanged.
  The portfolio ad shows a short muted loop of the portfolio's homepage in use (its hero, the n8builds.dev and Tech for Pros cards under the pointer, a scroll through About to the tech stack), recorded from the live site with Playwright (`public/ads/dev-portfolio-clip.*`), in a 16:10 frame; it plays only on screen, has a pause button, and stays on its poster under reduced motion.
  The content column is a little wider on big screens (an experiment the owner asked for): `max-w-site` (`--container-site` in `app/globals.css`) is 72rem up to 1536px, then the screen less a 24rem frame, up to 82rem (1312px from about 1700px, so at 1920px), on every page that used the 72rem column and the navbar; phones and tablets are unchanged. It stays 72rem at 1440px and 1536px because the Lab's and the Loadout's side rails need their gutter there.
  The Lab's first part is headed just "Featured" (was "Featured builds"), with no blurb ("Free to use and open source, with no sign-up to start." is gone) and no checks of its own: they sit once under "The Lab".
  **Scribe downloads for the visitor's OS** (owner, 2026-11-09: Scribe ships Mac and Linux builds, in beta): on a computer the homepage's Scribe row (and /loadout's) leads with the download for its OS: Windows (the .exe, as before), macOS (one universal .dmg, with "Not notarized by Apple: right-click Scribe and choose Open the first time." under it) or Linux (the AppImage, with "Also as a .deb" beside its facts); Mac and Linux carry a "Beta" badge. Phones and tablets lead with Full story, the Windows download beside it, and say "Desktop app for Windows, with macOS and Linux in beta." The files are found by type in the newest release (`lib/downloads.ts`), behind stable links `/download/scribe`, `/download/scribe-mac`, `/download/scribe-linux` and `/download/scribe-deb` (each falls back to the releases page until its file is there). The OS check is one hook, `hooks/usePlatform.ts`. The homepage row's subtitle reads "Speech-to-text for Windows, Mac and Linux".
  The Chrome extensions show a short muted loop of each in use where one could be recorded for real, each the real extension loaded unpacked (`public/builds/<slug>/clip.*`): VoiceDock reading two paragraphs of an n8builds.dev post with a local Piper voice, its player bar in the corner; TL;DW summarizing Stanford's upload of Steve Jobs' 2005 commencement address right under the video, with no key (Gemini's wait is cut). TubeVault keeps its still until it can be recorded for real (its native helper has to be registered in the recording browser, and it downloads from YouTube), never with a faked UI.
- **Round 7 (owner, 2026-11-09):** These supersede the rounds above where they differ.
  The hero's portfolio line is "Hiring? Check out my portfolio" again: "Hiring?" in grey leads in, and the briefcase sits inside the link, before its words, so it marks what to click; still counted and in a new tab.
  Screen readers hear "(opens in a new tab)" on exactly the links that open one: every `target="_blank"` link says so (in its text or its aria-label), a link that opens one only for outside addresses says so only then, and no same-tab link claims it. `tests/unit/newTabHints.test.ts` reads every link in `app/` and `components/` and fails on a mismatch; `ContactPresetLink` adds the hint itself.
  **Who Am I?, Pivot and FitFlow 7 join What's cookin'** (whoami.n8builds.dev, pivot.n8builds.dev/welcome and fitflow7.n8builds.dev, public repos n8watkins/who-am-i, n8watkins/pivot and n8watkins/fitflow7): on /upcoming, in both waitlist forms, with their own marks (`public/upcoming/{whoami,pivot,fitflow7}.svg`, from each repo) and interest values `whoami`, `pivot` and `fitflow7` (a public contract like the others). Their copy comes from each repo's README and landing page. Like every upcoming project with a public repo, the build log follows them (`data/logBuilds.ts`, its Upcoming filter).
  What's cookin' on the homepage is grouped by who each project is for, each a single line (its mark, its name over a few words, `short` in `data/upcoming.ts`, and "Landing page"; on phones the landing page is a square arrow button so the words get the width): **For businesses** (Relink, KeysReady), **For everyday life** (Strollz, Feelium, Cutely Ask Me, FitFlow 7, Pivot, Who Am I?) and **For developers & creators** (VibeLog, Asset Arsenal). From 1024px the everyday group runs down the right and the other two stack on the left, both columns ending level. `data/upcoming.ts` lists the projects in that group order, so /upcoming and the waitlist's picks read the same way.
  **No status labels:** every project has a live landing page, so /upcoming's cards lose their "Status: Outlining/Concept" line and its stage (the `status` and `stage` fields are gone), and /upcoming's intro says "Things I'm building in public, each with its own landing page: some are plans, some you can already try."
  **"Join the waitlist" opens a modal** (`components/upcoming/WaitlistDialog.tsx`, a native `<dialog>`; replaces the inline dropdown, `WaitlistDisclosure`): the same form as /upcoming, its picks just mark and name (two to a row from 640px), closed by its X, Escape or a click outside, the page behind held still, and what was typed kept when it closes. It still opens by itself for `#waitlist` and `?interest=` arrivals. /upcoming keeps its form beside the cards: it never used the dropdown.
  The build log's release-kit column is as wide as the month card (17rem each from 1024px), so the card is symmetric.
  No box shows when the build log's controls are clicked or tapped: no tap highlight on the card, no background behind the figure on hover (its label turns cyan), and no text selection on a quick double click; the keyboard keeps its rings, and a month arrow keeps focus when the card remounts for the new month.
  Visitors step through "Some of the latest changes I've made" themselves: arrows either side of the progress bar along its foot, and a click on the bar jumps there; the bar shows where the three on show sit in the month and fills its current step until the next. It holds while hovered or focused by keyboard and carries on after, and under reduced motion only the visitor moves it. A visitor's step is announced ("Updates 4 to 6 of 14").
  Switching months fills the month's day bars in from left to right, a day at a time (16ms apart, `.log-bar-fill`), CSS only and not under reduced motion.
  The build log's entrance is smoother: the count-up writes the number straight into its text (no React render each frame), and the number and bars start when the card is 80px into view, as the scroll reveal around it does, so they play as it fades up rather than unseen before it.
  **Product clips get a camera** (owner, 2026-11-09): a zoom in the video itself, like Screen Studio, never the browser's zoom (that only reflows the page). Takes are recorded at 1280x800 with deviceScaleFactor 2, the recording logs each focus target's box and time (getBoundingClientRect), and `scripts/product-clips/camera.mjs` turns that log into an ffmpeg `zoompan` path that eases onto each target, holds while it is read and pulls back (at most 2.2x, so it stays sharp). OpenPing's and Solara's clips can use it next.
  **Clips are pre-programmed demos with nothing live that can make a take flaky** (owner, 2026-11-09), recorded by `scripts/product-clips/record-extensions.mjs` with each real extension loaded unpacked into a throwaway profile: TL;DW uses its own-key path with "demo-key" (masked, entered before the take) and every Gemini call answered in the browser from `scripts/product-clips/fixtures/tldw-gemini.json`, a real summary of the same video captured once; VoiceDock uses its local Piper and Kokoro voices. TubeVault keeps its still for now (owner, 2026-11-09: wrap up); its take works (helper registered only in the throwaway profile, a real download of Blender's CC BY Big Buck Bunny), but needs a yt-dlp newer than the installed 2026.03.17, which YouTube refuses with HTTP 403.
  The Lab's extension clips: TL;DW summarizes Stanford's upload of Steve Jobs' 2005 commencement address with a key, then the camera closes in on the summary and reads along it, left to right (recorded from TL;DW's new-icon branch, so its new mark shows). VoiceDock keeps its round 6 clip for now (owner, 2026-11-09: the new take used an outdated VoiceDock build, with the old "P" mark, and the recording approach is being redesigned).
  A tab with a clip in the Extensions carousel holds for one whole loop of it (`durationMs`; at 5 seconds a visitor only saw part of a clip, which looked paused), a clip in a hidden tab is paused, and a clip starts from the beginning when its tab is shown.
  **Scribe's build page downloads for the visitor's OS**, like its homepage row (`hooks/usePlatform.ts`, `components/builds/PlatformDownload.tsx`): the main button is Windows (.exe), macOS (.dmg, "Beta", with the not-notarized note under it, worded for macOS 15 since round 8) or Linux (AppImage, "Beta", "Also as a .deb"), and the other two are the quiet links under it ("Windows", "Mac (beta, not notarized)", "Linux (beta)"). Phones and tablets get the Windows download with Mac and Linux quiet. The server renders the Windows version.
  OpenPing's and Solara's featured rows on the homepage show their usage clips (`clip` in `data/builds.tsx`, the same as their build pages) instead of screenshots, so every featured row now shows its product in use.
  **The live site never shows the test fixtures' values** (the 3102 preview showed Scribe with 1.2k stars from the fixture's made-up 1,234; it has 1): `BUILD_LOG_FIXTURE=1` is honoured only through `usesFixtures()` (`lib/fixtures.ts`), which ignores it on any deployed site (APP_ENV on Workers, VERCEL_ENV on Vercel), like CONTACT_TEST_MODE. Owner previews are built with real data (no BUILD_LOG_FIXTURE, a GitHub token).

- **Round 8 (owner, 2026-11-09):** These supersede the rounds above where they differ.
  **T-Hub is gone everywhere** (the owner no longer uses it): no chip in My dev setup, no mark in `OWN_TOOL_ICONS`, no word in the stacks or the homepage's setup line. Scribe's build log hides it too (`logHide: ['T-Hub']` in `data/builds.tsx`; `logHide` now also drops a release's note that names a hidden word, while the release itself still shows).
  **Two default stacks, no stack paragraphs** (`data/buildStacks.tsx`): the **Quick stack** (Next.js, TypeScript, Tailwind CSS and Firebase Auth, on Vercel with Firestore: up fast, sign-in and data from one console on a free plan, no schema or migrations, what Solara runs on) and the **Production stack** (Next.js through OpenNext and Hono, on Workers with D1, R2, Durable Objects, Images and Email Service: what the live apps run on, read from their `wrangler.jsonc` files). They replace the Turso, Cloudflare and Firebase stacks; the Local-first and Extension stacks stay. No stack has its paragraph any more, on /loadout or the homepage, whose "My default stacks" shows the two side by side, each piece with a few words on what it does.
  **No Turso stack:** the owner believed Turso was acquired by Supabase, and it is being: Supabase announced on 2026-10-02 that it is acquiring Turso (with a $150M round led by GIC; terms and a close date not disclosed; Turso keeps running, and "for existing users, nothing changes", supabase.com/blog/supabase-is-acquiring-turso). The owner avoids Supabase. Turso stays in "Where it runs" for the apps still on it (Portfolio Rank, Net Trailers, a few upcoming apps); nothing says more about the deal on the site.
  "Where it runs" is up to date: every site that was on Vercel answers from Cloudflare now (checked 2026-11-09), so Vercel is the Quick stack's host only and leaves the list; My dev setup's Shipping tile lists Cloudflare first and Vercel "for quick ones".
  **Dev setup on the homepage** is a condensed card with marks (Windows 11, WSL2 Ubuntu, Windows Terminal, zsh, tmux, herdr, Neovim, VS Code, Claude Code, Codex, from `devSetup`), "See my dev setup", and "Setting up your own? Watch Kun Chen build his from scratch". /loadout's My dev setup says how it fits together in its intro and ends with a card for that video (`devSetupVideo` in `data/loadout.tsx`: "Kun's Agentic Dev Environment From Scratch", youtube.com/watch?v=5N-okeDdIuI, on his own channel, 2026-07-05; chapters on Nix, dotfiles, WezTerm, Neovim, herdr and a global AGENTS.md; its thumbnail self-hosted at `public/loadout/kun-dev-environment.webp`). His card keeps its how-he-works video.
  **Tools I built and use** has no "Built by me" eyebrow, no accent bar beside its heading (nor beside the default stacks), and no rule after "Dev tools I built"; its hammer (`HammerIcon` in `components/ui/PartIcons.tsx`, also on /loadout's part head and both side rails) swings and strikes twice with a spark, then rests, for as long as it shows (CSS only, still under reduced motion).
  **What's cookin'** keeps its three groups; "For everyday life" has a coffee mug (Feather's) instead of the sun (Solara owns the sun on the page). No "Landing page" buttons: each project's name is the link to its landing page (with a small arrow), and a GitHub button ends the row when the repo is public (all but Asset Arsenal, checked 2026-11-09; `repo` in `data/upcoming.ts`). The few words under a name stay on one line and end in an ellipsis when they don't fit, so every row is the same height.
  **The build log's latest changes** move on every 4 seconds (6.5 before), and keep their shuffle as a change moves in. Every change is the same height, so switching months or stepping through never changes the card's height: the title on one line and the line of what's in it under it, that line's room kept when there is nothing to say, and the mono line never wrapping; a month with three changes or fewer keeps the missing rows' and the controls' room. `tests/e2e/build-log-strip.spec.ts` measures every month at 1280, 820 and 390px.
  **The release-kit column sells it:** under "Releases that write themselves", what it sets up as four checks (Checks every commit message, Picks each version for you, Writes the notes, and this log, Briefs your coding agents too), then "Set it up with one command:" with the install from its README (`npx --allow-git=root github:n8watkins/release-kit .`), then Get release-kit and its stars. The In and Out panel is gone.
  **Featured is its own, bigger design** (owner, 2026-11-09, item 21): no left and right rows. Each featured build is a card across the Lab's full content width: its usage clip large on top (like the portfolio's project cards), and under it its icon, name, tagline in its colour, a sentence or two, and the same buttons as before (the primary action, Full story, Star | GitHub), on the right from 1024px. OpenPing first, Solara under it, each in its product's colour wash from behind its centre. Scribe's row on /loadout keeps the row layout. Phones get the same desktop clip at full width (the phone takes stay on the build pages).
  **RSS on N8's Notions** (`/blog`) is a bordered "Subscribe with RSS" button in RSS orange under the intro, not a small grey mono link; the feed (`/blog/rss.xml`) and its `link rel=alternate` are unchanged.
  **People I follow cards all look alike** (items 7 and 19): under the role, a two-line note and a second short paragraph a line apart (`more` in `data/loadout.tsx`; Kun's second is still his how-he-works link), so every description is four lines at most on a laptop and five on a phone. The notes were shortened (Kun's names no-mistakes, gnhf and treehouse; Phaedrus's mistystack, his software factory; Nate Herk's comes from his channel's about page: teaching AI automation on YouTube after leaving Goldman Sachs, and he founded the AI Automation Society). The cards are Kun Chen, Phaedrus Raznikov and Nate Herk; the asks' "Theo" has no card here.
  **The header's hovers** (CSS only, reduced motion respected): techforpros.com's curved underline shows nothing at rest and draws in from the left on hover or keyboard focus (under reduced motion it just appears); the Portfolio button's briefcase gives a small shake on hover or focus (`.tfp-underline` and `.nav-briefcase` in `app/globals.css`).
  **The Lab's checks** are Public on GitHub, MIT-licensed, and Star, fork or open an issue: "Tested on every pull request" is gone. Featured still has no "Free to use and open source" line.
  **Scribe's Mac note** says "Not notarized by Apple: open it once, then allow it in System Settings > Privacy & Security > Open Anyway." (`lib/downloads.ts`), as Scribe's `docs/install/macos.md` says for macOS 15 and later, where right-click > Open no longer works.
  **The TL;DW and VoiceDock privacy pages** (#165, #166) ship in this batch, both in the sitemap, and their outside links tell screen readers they open a new tab, as every link must since round 7. "AI kit" stays the name of the little game; the footer stays as it is.
- **Round 9 (owner, 2026-11-09):** These supersede the rounds above where they differ.
  **Featured is two cards side by side** from 1024px (stacked on phones and tablets), OpenPing then Solara, in the same card style: clip on top, then icon, name, tagline, a sentence or two and the three buttons. The big full-width cards were too big.
  **Only one clip plays at a time** (`ClipTurns` and `ClipSlot` in `components/sections/FeaturedProjectIslands.tsx`): the card hovered or focused plays; otherwise the one last picked with its play button, else the first. The other rests on its poster frame with a round play button in the middle. Two moving clips at once was too much.
  **Asset Arsenal** keeps its card with no GitHub button (its repo is private). Checked 2026-11-09: assetarsenal.n8builds.dev is a landing page and waitlist ("A concept in development"). The product is not deployed: `web/` in the repo has never been deployed, and assetarsenal.app does not resolve. Nothing changed on the site.
  **My tech stacks** (was "My default stacks") is headed by a server icon. The **Quick stack** is what the quick apps really use, from their repos (Pivot, Feelium, Portfolio Rank and Net Trailers): Next.js, TypeScript, Tailwind CSS, Auth.js with GitHub sign-in, Vercel and a Turso database. There is no Firebase Auth. Turso is back on the card only because those apps use it, not as a Turso stack.
  The **Production stack** reads as the Cloudflare stack it is ("All on Cloudflare"). Each service says what it does: Workers runs the app (Next.js, through OpenNext), D1 is the database, R2 stores files and the page cache, Durable Objects hold per-user state and live counters, Images resizes images, and Email Service sends the email. A last line names the code: Next.js, TypeScript, OpenNext and Hono. The email really is Cloudflare Email Service (the `send_email` binding in n8builds.dev and Wren). OpenPing's alerts go through Resend.
  **The homepage Loadout's four parts share one heading** (`components/sections/LoadoutPartHeading.tsx`): Dev setup (terminal), AI kit (sparkles), My tech stacks (server) and Tools I've built (hammer). Each has its own icon in a tile in its colour, the title, and a line under it. "Tools I built and use" is "Tools I've built" everywhere (rails, footer, /loadout).
  **The hammers swing in sync:** the heading's hammer and the side rail's hammer run on one clock (`components/ui/PartIconClock.tsx` sets every repeating part-icon animation to the document's time origin).
  **Dev setup shares:** a "Take it with you" list under the setup chips: my dotfiles (n8watkins/dotfiles) and Kun Chen's (kunchenguid/dotfiles, public, MIT-0), each with Browse on GitHub and a .zip of its main branch. Scribe gets a download for the visitor's OS right in its row (`ScribeDownloadButton`, using `usePlatform` and `lib/downloads`), beside "Its page" (/builds/scribe).
  **N8's Notions** has nothing above its title: the "The Build Log" label is gone.
  **The release-kit column:** three plain bullets, not check boxes. "Releases that write themselves" fits on one line at desktop width. "How it works" links to **/builds/release-kit**, a new build page (`homepage: false`) that explains it step by step, from install to commit to release to publish, using its README. It is in the /builds index. The log links release-kit there instead of /loadout#release-kit. A build page no longer calls a GitHub repo its "Live at" site.
  **How rounds 4 to 8 landed (owner: "go ahead and merge what is here"):** as one squash, #167, after its CI went green. The stack (#161, #163, #164 and round 8) had been merged forward, and its branches never passed CI alone, so it landed in one piece rather than as three untested states in production. #161, #163 and #164 were closed with a link to it; the privacy pages had landed first as #165 and #166.
  **The build log's latest changes are the 2026-11-02 version again** (`components/sections/BuildLogPages.tsx`, restored from main at 5eaa861, from #121, #136 and #144; rounds 7 and 8 had replaced it with `LatestUpdates`). It shows a page of updates at a time. On each page change, the old rows fade out to the right one after another, and the new ones fade in from the left, staggered. The bar along the foot is the countdown: it fills over the page's time and starts over when the next page arrives. Its pause button and arrows stay, and so do the arrow keys and swipes. Only two things changed. The size: three rows a page, in the round 8 card, with every month the same height. The speed: 4 seconds a page instead of 5. Under reduced motion it never moves by itself.
- **Round 10 (owner, 2026-11-09):** These supersede the rounds above where they differ.
  **What's cookin' is more compact:** "Join the waitlist" sits top right, beside "See all upcoming" (under the heading on a phone), instead of alone under the groups. Top right beat centred under the groups: it saves a whole row and puts the two "more" actions together.
  **The template part is one panel** (`components/sections/UseAsTemplate.tsx`): one full-width component comparing my personal site and my developer portfolio side by side (one over the other on a phone). Each column has its name and live site, what it is for, what you get (four short points), then Full story (only n8builds.dev has one) and Star | GitHub.
  **People I follow show handles:** a profile link is its platform's icon and the @handle from its address ("@kunchenguid" beside the X mark, not "X" beside it); a website or a community keeps its name. Where a card is too narrow for two handles side by side (a 320px phone, three cards across at 1024px), a profile shows its icon alone, the handle on hover; the platform and handle stay in the link's accessible name. Kun Chen's YouTube link is his @kunchenguid address.
  **The dino's rainbow mode moves:** its rainbow bands flow across its body, and five small stars twinkle around it while it is rainbow. SVG and CSS transforms and opacity only; none of it under reduced motion (the dino doesn't run then).
  **The Production stack reads as Cloudflare:** under its name, the Cloudflare mark and "Cloudflare", then "everything runs here, Next.js included". Each service still says what it does (Workers runs Next.js, through OpenNext). The last line about the code is gone, with no footnote of any kind. The Quick stack is unchanged.
  **Part icons and the side rails keep time:** a heading's icon starts when the icon itself comes into view (`PartIconClock`, `data-seen`), no longer when its whole band reveals. A rail lights a part when that part's heading icon is halfway up the window (its middle on the window's middle line), on the Lab rail and the Loadout rail (and /loadout's, whose part heads have icons too), so the rail's icon starts as the heading's plays beside it.
  **No Simple Icons script on first load:** the homepage's phone LCP had crept to the 4.2s budget (4.14s to 4.23s in CI). Any client import from `react-icons/si` (the navbar's Twitch mark, the AI kit marquee) pulled in one shared 31 KB chunk with every Simple Icons mark the client code uses. The navbar draws its Twitch mark inline and the AI kit (`components/features/AITechStack.tsx`) renders its marks on the server, so the homepage loads 35 KB less script before its LCP (264 KB, was 299 KB; locally the phone LCP went from 3.85s to 3.69s). The budget stays as it was: it is right, the page had drifted. Keep `react-icons/si` out of client components.
- **Round 11 (owner, 2026-11-09):** These supersede the rounds above where they differ.
  **/upcoming is a teaser:** each project is its landing page's picture (`public/upcoming/shots/`, captured from the live landing pages), its mark, name, status and one line, then "Check it out" and "Waitlist". The long pitch, who it's for and the points live on each landing page.
  **Statuses are back** (round 7 had dropped them), read off each landing page: Try it now (Feelium, Cutely Ask Me, FitFlow 7, Pivot, Who Am I?), Early access (VibeLog), In development (Relink, KeysReady, Strollz) and Concept (Asset Arsenal).
  **The two templates are two tight cards side by side**, no divider: the site, who it's for in a line, a short "what you get" list with an icon for each thing, then Full story and Star | GitHub.
  **n8builds.dev's own page shows its features with real screenshots** of each on this site, never stock or generated art, and its build log shows only the newest six updates, with a link to the rest at /builds.
  **The dino's rainbow mode is brief:** six seconds, running 1.8x faster, and a catch while it is rainbow counts three; then it takes a colour again. Its escape from a click is slower (2.4x its walk, was 3x). The most a round can score is 100 (was 60), in the game and in `lib/game/stats.ts`.
  **The Cloudflare stack** (was the Production stack) lists its front end too; both stacks sign in with Better Auth.
  **A part's heading icon runs only while the side rail marks that part:** the icon in the heading and the one in the rail start and stop together, the moment the part's heading icon reaches the middle of the window. A heading no rail lists still plays once it comes into view.
- **Round 12 (owner, 2026-11-09):** These supersede the rounds above where they differ.
  **The developer portfolio has its own full story** (`/builds/dev-portfolio`, `homepage: false`), linked from its template card. Its pictures leave out the Projects section, which still lists the retired Echo, Scout and GeminiGPT.
  **n8builds.dev's own page sells the template:** each feature has pictures of it on this site (a share card for the homepage, a post and a build page; the blog and a post; the build log on the homepage and at /builds; the live player; the contact form; release-kit and a GitHub Release) and a short "How it works". The stack states exact versions, read from the installed packages when the site is built (`lib/versions.ts`), so they never go stale.
  **Build pages get the homepage rail's pattern** for their sections (`components/ui/RailRows.tsx`, shared with `SectionRail`): an icon per section, the wire, the halo and the comet on the current one.
  **Each tech stack lists its code first** (Next.js, TypeScript, Tailwind CSS, Better Auth), then a small header with its host's pieces: Vercel (Vercel, Turso) or Cloudflare (Workers, D1, R2, Durable Objects). Better Auth is what Wren, the Cloudflare app with accounts, uses (checked 2026-11-09: n8builds-admin has its own GitHub OAuth, OpenPing its own sessions and passkeys, Solara Firebase). No Docker for Vercel.
  **Featured's clips alternate by themselves, forever:** OpenPing plays once through, then Solara, and round again. A bar under the playing clip fills as it plays. Pointing at or focusing a card makes it the playing one, and the round goes on from there. Nothing plays under reduced motion, off screen or in a hidden tab.
  **Review rounds run tests locally only;** the branch is pushed, and the CI the change needs runs, once, at the merge.
- **The developer portfolio's page is `/builds/portfolio`** (owner, 2026-11-10; was `/builds/dev-portfolio`, which now redirects there permanently); its repo keeps the name `n8watkins/dev-portfolio`.
- **Wren joins Featured** (owner, 2026-11-10, its launch; the placement is the agent's, keeping OpenPing first and the cards two across, for the owner to confirm): a third featured card after OpenPing and Solara, centred under the pair from 1024px at the same width, in Wren's ember (#ff7d4d, its dark theme's), with "Ask Wren" to the app (its first screen; guests chat with no sign-up), and a build page at `/builds/wren`.
  Its page says plainly that it is a free demo on Gemini's free tier: don't share anything private with it, and bring your own Gemini key for real use (the owner's AI policy of 2026-11-10).
  Its clip and chat screenshot use one genuine answer of Wren's, replayed (`scripts/product-clips/wren-replay.mjs`, the demo-kit's fixture): a guest's first message runs a Turnstile human check, which a recording must not get around. The rest are fresh captures of the live app as a guest (`shots.mjs wren`).
  Featured's clips now take turns in three: OpenPing, Solara, Wren, and round again.
  Public copy presents Wren as its own product.

## Publishing and releases (2026-10-25)

- **Articles are always site first.** Every article is written and published on n8builds.dev (N8's Notions, in Sanity); posting or reposting it on X is a separate, later step, never the primary copy.
- **This site cuts no versioned releases** (owner, 2026-12-22): it is on release-kit's light level, which keeps the commit checks, the pre-push guard and dependency updates.
  The one exception is v1.4.0 (owner, 2026-12-24), a one-off that names everything since v1.3.0 of November 2.
  It is the last version until the owner asks for another; past tags, GitHub Releases and `CHANGELOG.md` stay.
  This replaces releases cut by hand (2026-12-21), which replaced the Monday release train (2026-10-25).
- **release-kit is a dev dependency in every project** (2026-10-27, the owner's call, replacing "the owner applies it later"): each repo pins `github:n8watkins/release-kit` at a tag, Dependabot opens an update PR on every kit release, and notes default to the plain style (New, Fixed, Faster, Safer).
- **portfolio.n8builds.dev stays a separate site and a separate repo:** it is the developer-portfolio (hire-me) segment, a repo the owner can share on its own (renamed from Portfolio2.0 to `dev-portfolio` on 2026-10-25); n8builds.dev is the build-in-public workshop. Not a page of n8builds.dev.
- **The portfolio features Echo, Scout, GeminiGPT and Net-Trailer, not Scribe or Solara** (2026-10-25; Echo, Scout and GeminiGPT retired on 2026-11-08, see below). It shows more builds as links to their n8builds.dev pages, and the Render demos' live status from OpenPing (until those demos came down).
- **Echo, Scout and GeminiGPT are retired** (owner, 2026-11-08): their repos are private and archived and their Render demos are coming down; one new AI app, not named yet, will take their place later.
  Nothing on this site describes or links to them: OpenPing's page says it watches the owner's own sites and apps (its status-page screenshot, `public/builds/openping/status.webp`, is to be recaptured once the live status page changes), the portfolio ad on the homepage names no AI project, and the Loadout's "Where it runs" drops Render (nothing else runs there) and lists Turso for Portfolio Rank and Net Trailers.
- **OpenPing and Scribe are featured rows** (2026-10-25): the owner uses both daily.
- **Featured rows sell as well as show** (2026-10-25; narrowed on 2026-11-08): a row invites you to try the build with one primary button, and its technical substance (the stack, the features, the other links out) lives on the build's full story page. Scribe and OpenPing say the owner uses them every day.
- **Each featured row carries an ad** (2026-10-25; since 2026-11-08 the "ad" is the row's one primary button, `tryIt` in `data/builds.tsx`). Scribe's primary button downloads the installer through `n8builds.dev/download/scribe`, a stable link that always resolves to the newest release (`lib/downloads.ts`). It shows a download mark and the Windows logo, says under the buttons (and under the download on its build page) what it downloads ("Windows installer (.exe) · v0.8.0 · 12 MB"), read from the newest GitHub release; when GitHub can't say, only "Windows installer (.exe)".
- **The homepage advertises the developer portfolio** right after the Lab (`components/sections/PortfolioAd.tsx`, image `public/ads/dev-portfolio.webp`; recapture it when the portfolio's hero changes). The portfolio mirrors it with a card selling how n8builds is built.
- **Portfolio Rank credits its origins and invites submissions** (2026-10-25): its build page (and its featured row, until it left the homepage on 2026-11-08) links Emma Bostian's developer-portfolios list (and, on the page, Ali Spittel's tweet that started it), and invite visitors to add their portfolio by sending them to the Portfolio Rank site. n8builds only links there; submissions are Portfolio Rank's business, not this site's. Builds can carry `credits` and a `cta` in `data/builds.tsx`.
- **Footer copyright** reads "© 2026 n8builds.dev. All rights reserved." (2026-10-26).
- **The build log has no top-level navbar link** (2026-10-25): it lives in the Lab menu ("Build log", to the Lab's build log part since 2026-11-02) and in the site-wide footer sitemap (`components/layout/SiteFooter.tsx`, on every page). The homepage's contact card sits above that footer. _Superseded 2026-11-08: see "Homepage trim" below._
- **Visitor-facing email is contact@n8builds.dev** everywhere (footer, form errors, privacy page); the Gmail address only appears as the SMTP delivery fallback.
- **Contact form fields:** short labels (Name, Email, Topic, Message) with example placeholders, never repeating each other.
- **Speed first** (2026-10-25): the browser Sentry SDK (and Session Replay, a further chunk) loads once the page is idle (`lib/sentry/lazy.ts`); client code reports errors with `captureError()`, never by importing `@sentry/nextjs`, and errors before the SDK loads are queued and sent. Animations are CSS (2026-10-26): the scroll reveal (`components/ui/Reveal.tsx`), the hero, the navbar menus, the carousels and the contact form's fields; motion (`motion/react`) loads only inside lazily loaded parts (the form's sending and success screens, the live player), each wrapped in `components/MotionProvider.tsx`, so no page ships it up front. The homepage is server-rendered, with client islands only for its interactive parts. Big ambient glows are radial gradients, not blur filters. CI's Lighthouse budgets include a mobile pass on `/`, `/blog` and `/builds`.
- **A direct route to the portfolio:** "Hiring? Check out my dev portfolio" (was "See my developer portfolio" until 2026-11-01) in the hero, above the social icons (moved there 2026-10-26, when the "See what I'm building" button was removed; that button is back beside it since 2026-12-24, as the quieter of the two), and `n8builds.dev/portfolio` redirects to portfolio.n8builds.dev (2026-10-25).
- **The hero portrait fades in with the rest of the hero** (2026-10-25), not "just there" at the start. It is the page's LCP element, so the fade is CSS from first paint (not after hydration), starts at 1% opacity so LCP timing is unchanged, and is skipped under reduced motion. It settles down from a touch larger (scale 1.03), never up from smaller: from smaller, the full-size watercolor swap became a late LCP entry.
- **On phones the portrait sits above the "n8builds" heading** (2026-10-26), smaller (10-11rem), so the face is on the first screen; from tablet width up it stays to the right of the text. The "What I'm working on" peek applies to laptops and tablets only.
- **The first screen on laptops and tablets** (2026-10-26): the hero content sits a little low in its space (60% of the spare height above it, 2026-10-26, so the gap down to the next section stays small on big screens), and "What I'm working on" sits close enough under it that its heading and the top of its card (gradient edge, and the logo row from 800px tall) show as a sneak peek.
- **The hero portrait swaps with its watercolor version** (2026-10-26), borrowed from the dev portfolio: each look holds 3s, then they cross-fade over 0.8s. The photo stays the first paint and LCP; the watercolor (`public/hero/portrait-watercolor-*.webp`) loads after the page is idle, pauses off screen or in a hidden tab, and never runs under reduced motion.
- **"Don't have a site? Use mine as a template!"** (2026-11-02, both sentences on one line, "Need help building your own?" removed; 2026-10-26 to 2026-11-02 "Don't have a site? Need help building your own? Use mine as a template.", was "Use this as a template"; the answer in the tagline's gradient, underlined, with checks under it: Open source, MIT-licensed, Tested on every pull request): a part of the Lab right after the featured builds (before the Chrome extensions), with two template cards side by side and no screenshots: "This site" (n8builds.dev, the N8 icon) and "My developer portfolio" (portfolio.n8builds.dev, a briefcase chip: the N8 mark belongs to n8builds.dev). Each card links its site under the title, says what you get if you fork it and what it is built with (pills; no testing tools or OpenPing as pills), then, on the n8builds card only, "How it is built and tested" (`/builds/n8builds`; the portfolio has no build page and its repo is already the GitHub half) and the shared Star | GitHub split button (`components/ui/RepoButtons.tsx`). No checked-points box in the cards, no release-kit line, no licence sentence. Hiring stays the PortfolioAd section's job, right after the Lab. The repo names (`n8builds-web`, `dev-portfolio`) are never shown as site names. _Superseded 2026-11-08: see "Homepage trim" below._

## Videos and X posts in blog posts (owner, 2026-11-30)

- **X posts are shown in X's own current dark look**, drawn by our own card (`components/blog/tweet-card.tsx`): black, `#2f3336` borders, `#e7e9ea` text, `#71767b` muted, `#1d9bf0` blue.
  Never the old embed widget (no X script), and never a screenshot.
  The owner: "lets be sure to make a note of this x art style".
- **A video autoplays only while it is in view**: it starts when about half of it is on screen, pauses when it leaves and resumes when it returns, always muted, inline and looping.
  It does not autoplay at all under reduced motion.
  It is driven by YouTube's postMessage commands (`enablejsapi=1`), never a YouTube script tag, so the CSP is unchanged.
  The owner: "it should only start playing when its in view".
- **Posts cited as reactions use the comment variant.**
  When posts react to something above them (a video, say), the `tweet` block's `variant` is `comment`: only the author's avatar, name, badge, handle and own words with likes and replies, no quoted post, no media, no date, no caption.
  Consecutive comments render as one tight thread under a small "Comments from X" label, like the comment section of the block above.
  (Since 2026-12-22 no likes or replies are shown: the posts are saved copies, and a saved count goes stale. The owner has not confirmed this yet.)
  The owner: "lets remove the added context since we know what these people are talking about lets just treat these as comments kinda to the video".
- **A post that X's public data cuts off** (it ends a long post mid-sentence) ends with an ellipsis, so it does not read as a finished sentence.

- **Share image shown as it is** (owner, 2026-11-30): a share image that already carries its own text can be shown as it is, with no title drawn over it.
  It is the post's "Use the share image as it is" switch (off by default) and applies only to the uploaded share image, never the cover.

## Blog interface, round 2 (owner, 2026-12-01)

- **A slim title bar follows the reader** (`components/blog/PostTitleBar.tsx`): once the post's title has scrolled away, a bar under the navbar shows it on one line, with a copy-link button, and carries the reading-progress line (on every screen size).
  Clicking the title goes back to the top.
  The bar is 44px tall, so headings clear it (`scroll-mt-12`) and the rails stick at `top-32`.
  The owner: "I wanna be able to see the title ... at the top. It's basically like a secondary nav bar that's just there, as I scroll down enough."
- **The Follow on X card mirrors his real profile**: X's dark look, his own illustrated avatar (`public/brand/n8-x-avatar.jpg`, from his X profile), name `n8`, `@n8watkins`, the bio "using AI to making things I wish existed" in his exact wording, and the Following and Followers counts.
  X has no free count API, so the counts are typed in `lib/x-profile.ts` with an "as of" date; update them there.
  The owner: "you didn't really make it like similar to my profile."
- **His avatar sits beside the byline** (the same X avatar): "I'd like to be able to see my avatar on Nate Watkins."
- **Dates are more prominent** on the post byline and on every blog card: larger, brighter and semibold, no longer small uppercase grey.
  The owner: "Those dates need to be a little bit more prominent."
- **The top of a post has a breadcrumb, not "All notes"**: the n8 mark, "N8's Notions" (links to /blog), then the first topic as plain text (the index filters in the page, not by address).
  The owner: "The all notes section is just a little bit weak."
- **No chip on a cover image.** A card's topic is in its text, beside the date.
  The owner first read the "ai" chip as an "AI-generated" label and disliked it.
- **Links to known sources carry their icon** (`lib/source-icons.ts`, one map, tested): GitHub, X, Anthropic, Claude, YouTube, Tauri, Slint, Rust, and the n8 mark for this site.
  Brand color where it has 3:1 contrast on the page, white otherwise (GitHub, X, Rust); decorative, with the underline on the text only.
  The owner: "if these are GitHub links, we should have the GitHub icons there ... the appropriate icon associated with it, preferably with the same color."
- **A tall image keeps its shape in the post**: a picture taller than wide is capped at 70% of the window height (640px at most) and centered; landscape pictures are unchanged, so a phone screenshot needs no padded backdrop in the file.

## Networking card (owner, 2026-12-02)

- **n8builds.dev/card is the owner's digital networking card**: the page someone reaches from the QR on his printed card, from his phone in person, or from a shared link.
  Its job is connection (save his contact, reach him, send him yours), not a second portfolio.
  One config, `lib/card.ts`, feeds the page, the contact file (`/card/nathan-watkins.vcf`) and the QR codes on `/card/show`.
- **The card uses `nate@n8builds.dev`**, on the page, in the contact file and in the contact QR code.
- **Phone and text stay hidden until a professional number exists.**
  The config's `phone` is unset; Call, Text and the vCard's TEL line appear only once it is set.
  No personal number or personal address goes anywhere in the repo, the pages or the contact file.
- **The printed card's QR points at `/card` (as `/card?src=card`), never at embedded contact data**, so the details can change without reprinting.
  Only `/card/show`, on the owner's own screen, also offers a code with the contact itself.
- **Unlisted for now**: both pages are `noindex`, out of the sitemap and out of every menu, and nothing else on the site links to them.
- **Owner's review on his phone, 2026-12-08:**
  - The card has its own job title, "Full Stack Software Developer" (the words of his LinkedIn headline), on the page and as the contact file's TITLE.
    It no longer copies the homepage hero's "AI-first software developer."; the hero is unchanged.
    Changed to "Applied AI Software Developer" (owner, 2026-12-16), after a look at current titles: "Applied" says he builds products with AI, not models.
  - "I build apps and tools I wish existed." sits on its own line under the title, and is the contact file's NOTE.
  - The LinkedIn row opens his LinkedIn business card (the `linkedin.com/qr/...` link from the code in the LinkedIn app), so someone with the app can connect and keep his card; in a browser LinkedIn sends it to his profile.
    The contact file keeps the plain profile address.
  - "Save my contact" has two levels (owner's third pass the same day, replacing the one-line "(.vcf)" version): the contact icon with "Save my contact", and under it a small download icon with "Download .vcf file".
  - The portrait cycles like the homepage hero's: the watercolor version fades in and out over the photo (the same component).
  - The page moves: soft lights drift behind it, the grid slides, a band of light passes now and then, and the portrait's ring turns (owner: "some animations happening in the background ... a little bit more exciting").
    CSS only, and still under reduced motion.  - Every row is an action in his own, more personable words (owner, later the same day): "Let's connect" (LinkedIn), "Check out the code" (GitHub), "Follow me" (X) and "Check out my site"; the lines under them stay.
    The icon and the handle say which network a row is.
  - "Check out my site" is a bigger tile of its own above the profile rows, with the n8 mark, "n8builds.dev" and a solid arrow (owner, the same day: "a little bit more pronounced ... I kind of want people to check it out").
  - "Send me yours" has separate email and phone fields, so a phone's autofill can fill both; at least one is required, and the form says it emails the details to him.
  - Fourth pass, the same day:
    - The whole card fits one phone screen with no scrolling (owner: "I shouldn't have to scroll on a phone").
      Two sets of sizes picked by the screen's height in em, so a phone with a larger text size gets the compact set, and one gap that takes up the height left over (`components/card/CardLayout.module.css`).
    - The background is the homepage hero's grid of wandering blocks, in brighter blues, over two drifting lights.
      It replaces the sliding grid and the passing band of light (owner: "the animation you have in the background sucks ... maybe we can bring the blocks from the portfolio").
      Replaced the same night: he did not like the squares ("not really digging the squares in the background ... kill that").
      The background is now a faint grid whose own lines carry lights that race along them and turn at the corners (his words: "the lines that make up the squares ... light up ... kind of like Tron"), over the same two drifting lights (`components/card/CardBackdrop.tsx`).
      The homepage hero's grid is untouched and no longer shared with the card.
      Then toned down (owner: "a little more subdued and it should be behind the components not in front"): the lights are thin, dim and slower, and the buttons, tiles and form have solid backgrounds, so a light passes behind them and never shows through.
      Then each light got a wider glow and a gradient at both ends (owner: "a little more box shadow, more gradient from the light to the normal, with a gradient at the end as well"): it fades in at its front and out along a long tail into the grid's line. It is drawn as stacked strokes (`LIGHT` in `CardBackdrop.tsx`).
      Then redrawn on a canvas (`components/card/CardLights.tsx`), because the stacked strokes showed as bands (owner: "the gradients are not very precise ... I don't particularly want the box shadow to have a gradient ... a little faster and a little more sporadic and also it shouldn't just disappear behind a block").
      Each light is one smooth fade with an even glow, starts at a random place and moment, runs at a random speed and turns at random corners.
      It only travels on grid lines that are in the open (never under a button, a tile, the form, the portrait or a QR code) and fades where it is when it runs out of open line.
      On a phone that keeps most lights in the top of the card and the gaps; on a wide screen, outside the card panel.
    - `/card/show` (the page he holds up to be scanned) matches the card (owner: "more on brand ... closer to the actual card design"): the n8 mark and "n8builds.dev" on the left, an "Open my card" pill on the right, his portrait in its ring with the name and title, the card's backdrop, and the code in a cyan-to-blue frame.
      The tabs read "My card" and "My contact". The code itself stays plain black on white with its quiet zone, so it scans as before.
      Later the same night the codes themselves were styled (owner: "put an image inside them that's n8builds themed, maybe the n8 icon ... build it in both"): dark navy modules on white, rounded corner eyes, and the n8 mark on a dark tile in a hole in the middle of both codes.
      The link code keeps level Q and a 9-module hole (7% of it). The contact code went from level L to M to pay for a 15-module hole (3.4% of it), so it has 81 modules a side, up from 69.
      No colored or inverted modules: those are what make phone cameras fail.
    - Owner's pass of 2026-12-09:
      - `/card/show`: a tap on the switch brings the other code in in 170ms (the browser's own smooth scroll felt slow); the tapped button no longer flashes (no color transition, no tap highlight); the small line under each caption is gone ("we don't need that little text"); and the name, the switch and the code share the height under the header evenly.
      - No light runs behind his name, on either page: the name block counts as a block for the lights ("the lines behind the name are a little bit distracting").
      - The four link tiles' icons are cyan on a cyan-tinted tile ("the icons themselves should be blue").
      - Left as it is, his call: the site tile's three lines and "The apps and tools I've built".
    - The site tile has a light running round its border, a neon frame round the n8 mark and an arrow that nudges (owner: "something moving around, check out my site").
    - The profiles and the newsletter are a two by two grid of tiles (owner: "maybe we could just do two by two grid with, check out my newsletter").
      The newsletter tile reads "Read my newsletter" (shortened from his "check out my newsletter" so it fits half a phone's width on one line) and goes to `/blog`, where the signup is; it is not in the contact file.
    - Opening "Send me yours" scrolls the row with that button to the top of the screen, so the form's heading and first fields show above the phone's keyboard.

## The card PDF (owner, 2026-12-13)

- **The owner wants to give out phone numbers by QR code without putting them on the web.**
  His words: "the share card page being a pdf that has the qr code" and "switching between 2 contact qrcodes, one that has my personal and one that has my n8builds number".
- **The PDF is made locally by `scripts/card-pdf.mjs`**, never by the site.
  Run `pass-env run -- node scripts/card-pdf.mjs --out <path>` (the default path is `/mnt/c/Users/natha/Downloads/n8-card.pdf`), then keep the file on his phone.
- **It has one phone-shaped page per code, so a swipe switches codes.**
  Page 1 is the code to `/card?src=pdf`, "Open my card".
  Page 2 is a contact code (vCard) with the n8builds number, "n8builds contact".
  Page 3 is a contact code with the personal number, "Personal contact".
  The codes are drawn like the ones on `/card/show` (same `qrSvg` and `buildVCard`, with the n8 mark in the middle).
- **The numbers live only in the secrets store.**
  They come from `CARD_PHONE_BUSINESS` and `CARD_PHONE_PERSONAL` (E.164), listed by name in `.env.pass`.
  A page whose number is not set is left out, and the script says so; it never prints a number.
- **The PDF can never be committed.**
  The script refuses an `--out` inside the repository or any git checkout, and `.gitignore` lists `n8-card.pdf` and `*.card.pdf` as a second guard.
- The config's `phone` stays unset, so `/card`, `/card/show` and the `.vcf` are unchanged.
  _Superseded the same day: see "The card behind a token" below._

## The card behind a token (owner, 2026-12-13)

- **The card carries his number, and he picks which one per person.**
  His words: "if I have people save my contact, either with the contact QR code, or if they go to my card and download my contact, I want to have my number there, either my personal or my Telnyx number. And I want to be able to pick which one depending on who I talk to."
- **Neither number is public, and /card opens only from his code or a share link.**
  His words: "I don't want to expose the Telnyx number either, I don't want that to get scraped. We shouldn't be able to go to /card unless we have the token created by the QR code. It should have a limited life and get updated often automatically. I can select business or personal and I get a different QR code for either, and if you go to /card it just redirects you, because you can only access it from my QR code, or maybe if I give you a temporary share link."
  `/card` and its contact file need `?k=<token>`: a signed token (HMAC with the `CARD_TOKEN_KEY` secret, `lib/card-token.ts`) that says its kind and expiry, good for 7 days (`CARD_TOKEN_TTL_SECONDS`).
  No token, a bad one or an expired one goes to `/` with nothing said about the card.
  A business token shows the n8builds number (`CARD_PHONE_BUSINESS`), a personal token his cell (`CARD_PHONE_PERSONAL`), each read per request and never in the build.
  Rotating `CARD_TOKEN_KEY` voids every link at once.
- **`/card/show` is his app, installable on Android and locked by a passkey.**
  His words: "is there a way to set it up as an app that I can log in with a passkey on Android."
  It has a web app manifest (standalone, the n8 icons) and a passkey lock (WebAuthn, `@simplewebauthn`); passkeys live in the waitlist database (`card_passkeys`).
  A passkey can only be added with the one-time enrollment code (`CARD_ENROLL_CODE`), and the code alone adds only the first; once one exists, another needs the code and an unlocked session, and anything else gets the same refusal as a wrong code.
  An unlock starts a 30-day session cookie (HttpOnly, Secure, SameSite=Strict, signed with `CARD_SESSION_KEY`).
  The Worker setting `CARD_SESSION_TTL_SECONDS` (60 up to 30 days) shortens it without a deploy, and also ends longer sessions already given out; the owner set 120 seconds to test the lock, and it went back to 30 days on 2026-12-16 (owner).
  The lock screen says it works on a computer too, with the phone's passkey (owner asked, 2026-12-16).
  Unlocked, it shows a switch and a QR code to a link of that kind, made when the app opens, every five minutes while it is on screen and when it comes back on screen, plus "Copy share link" for texting.
  Links are made only on the server, for a valid session.
  _Changed (owner, 2026-12-16): a third option added; the switch reads Personal | n8builds | Tech for Pros, each with a small icon (a person, the n8 mark, the Tech for Pros mark), and the app opens on Personal. "n8builds" is the business kind (the API and tokens still say business). Tech for Pros shows a fixed QR to exactly https://techforpros.com/card (no query parameters, nothing signed, never refreshed). One link is kept per kind, so a switch shows it again without asking; the code on screen is made again every five minutes and on return. A line under "Scan to open my card" says "This code works for 7 days" (read from the token lifetime) or, for Tech for Pros, "Always works"._
- **The printed card keeps working, with no number.**
  The printed QR encodes `/card?src=card` and the PDF's first page `/card?src=pdf`; those exact two open the card as the "printed" kind (email and links, no phone), so nothing needs reprinting.
  A future reprint can use a printed-kind token instead (`pass-env run -- node scripts/card-link.mjs`, five years).
  He confirmed it the same day: the printed kind shows the card with no phone number, email and links only.
  His future printed cards will be Tech for Pros cards with the public Tech for Pros business number, so the n8builds printed card never needs a number.
- **One config per brand, so a Tech for Pros version is a new config, not a fork.**
  He wants a Tech for Pros-branded version of this same app later, once this one works.
  So the brand (name, mark, colors, the app's manifest, the secret names of its numbers) lives in one object, `CARD.brand` in `lib/card.ts`, and the components take it from there.
  The Tech for Pros version is not built yet.
- The PDF keeps its contact codes with the numbers inside (they never touch the web); its first page is the printed kind.

## Contact mail goes to contact@n8builds.dev (owner, 2026-12-03)

- **Form notifications (contact, quote, card, announcements) are sent to `contact@n8builds.dev`**, which Cloudflare Email Routing forwards to the owner's inbox.
  His personal address is out of `wrangler.jsonc` and `lib/email/config.ts` (owner: "remove my personal email address in the public file and use contact@n8builds.dev").
  It remains in the repository's git history.
- This reverses the older rule that notifications must skip `contact@`.
  That rule existed because the site once sent through Gmail SMTP, and Gmail hid mail it already had in Sent; mail now goes through mailroom on Cloudflare.

## Traybay is Windows only, with no macOS or Linux version planned (owner, 2026-12-07)

- **Owner, 2026-12-07:** "i say we just keep it as a windows project so update documentation accordingly".
  The Traybay page says plainly that Traybay is a Windows app and that no macOS or Linux version is planned.
  The macOS and Linux rows no longer say the versions are made on request, and Traybay's "Request a Mac or Linux version on GitHub" link is gone (the component renders a system with no download and no request link as the line alone).
- Unchanged: Scribe's and Pulse's entries, and the rename wording ("still say N8 Tray until the rename release", "native app coming", the n8watkins/n8tray links), which stays true until 0.8.0 is the stable download and is updated in a later change.
- Older entries in this file that describe Traybay's request link or "Mac and Linux on request" are history; this entry overrides them.

## Pulse is Windows only, with no macOS or Linux version planned (owner, 2026-12-10)

- **Owner, 2026-12-10:** Pulse is a Windows app for good; the macOS and Linux versions are dropped and are no longer "made on request".
  The Pulse page now reads exactly like Traybay's: the macOS and Linux rows say "Not available. Pulse is a Windows app, and no version for this system is planned.", the line for a visitor on those systems says there is no version and none is planned, and the "Request a Mac or Linux version on GitHub" link is gone.
- With Pulse's request link gone, no build uses it, so the `request` field of `availableOn` and its rendering in `components/builds/PlatformDownload.tsx` are removed.
  A system with no download shows the line alone.
- Older entries in this file that describe Pulse's request link, "Mac and Linux on request" or Pulse for Mac and Linux being paused are history; this entry overrides them.

## Tighter build pages (owner, 2026-12-10)

- **Owner, 2026-12-10, on the Pulse page:** "i think we can make this a little tighter ... i'm not the biggest fan of the problem / the build paradigm, it's too wordy. i think we should have more icons and tighter descriptions instead of the checkmarks. just say windows only ... this needs to be tighter vertically."
- **Windows only:** an app that runs only on Windows (derived from `availableOn` with `isWindowsOnly` in `data/builds.tsx`, never set per slug) shows one "Windows only" chip beside Star | GitHub on its page and one "Windows only" line on its /builds card, in place of a row per system.
  The line for a visitor on macOS or Linux is short: "You're on macOS. Pulse is Windows only."
  Scribe, which runs on all three, keeps per-system information as one compact line (each system's mark and a few words, from `short`); the long per-system `text` is gone.
  This overrides the wording of the two entries above; the decisions themselves (Windows only, no request link) stand.
- **Highlights:** no checkmarks. Each highlight is a mark (`lib/highlight-icons.tsx`, from the icon sets the site already uses), a label of a few words and at most one short line, in a compact grid (or beside its screenshot where it has one).
- **Why and the build:** one sentence each, in one card labeled "Why" and "The build"; the sidebar link says "Why I built it".
  Pulse's why is the owner's own reason: coding agents all day were eating his RAM, and a monitor that costs about 100 MB open defeats the point.
- **Process notes:** the first two show; the rest fold under "N more notes".
- Section gaps, headings and card padding on build pages are smaller throughout.
- **Owner, later on 2026-12-10, on Scribe's page:** "for scribe we should just say there's a tauri build for mac and linux. for windows it's native. this line seems unnecessary ... scribe should be on the left side not at the top. and the picture of scribe should preferably be a video".
  - Scribe's Windows download (v0.20.0, the latest stable) still installs the Tauri app; its README says "The app you install today is still the Tauri app on Windows, macOS and Linux". So the line says "Windows: Tauri build, native coming; macOS and Linux: Tauri build (beta)" until a stable release ships the native Windows app, then Windows says native.
  - "You're on <system>. <App> works here." is gone on every desktop app: where it runs, the "Download for <system>" button says so. The line stays only where the app does not run ("You're on macOS. Pulse is Windows only.") and for phones and crawlers ("<App> is a desktop app for ...").
  - From 1024px a build page with a picture or clip puts its header on the left, left-aligned, and the picture or clip on the right; narrower, and for a build with no picture, the header stays centered above.
  - Scribe's picture is its tour video (the one on its Loadout row), through the same stage as OpenPing's and Solara's clips.
- **Owner, 2026-12-10:** "we aren't using tauri with traybay anymore right? so update the tech stack for traybay." Traybay is a native Slint app since 0.7.0 (its README and CHANGELOG): its tags, stack, build line and process notes say so, and it credits Slint like Pulse.
- **Owner, 2026-12-10:** "i'd like some screenshots and images of traybay on the build page", and the same for Pulse. Only real pictures: Traybay's from its CI's native end-to-end job (stand-in test apps), Pulse's from its CI's 0.8.0 pictures (sample data), never from the owner's PC or with real readings. They are lossless WebP in `public/builds/<slug>/`.

## A build's features drive its live demo (owner, 2026-12-12)

- **Owner, 2026-12-12, on the Pulse page:** "right now we're associating images of screenshots when we have a live demo working ... if I hover over [a feature] ... it literally does it on the side panel." And: "stars is stupid. It should just be like prioritize drives you want or something."
- On a build with a live demo, hovering (mouse), focusing (keyboard) or tapping a feature plays that feature's scene in the demo; a build names the scene per feature (`scene` in `data/builds.tsx`), and the template never branches on the slug.
- The demo takes a typed scene request (`components/builds/demos/scene.tsx`, a prop on the demo), and Pulse puts its reducer in a named state (`sceneState` in `components/builds/demos/pulse/state.ts`); nothing clicks the demo's controls.
- A scene always starts from the demo's starting state, keeping only its clock and the theme the visitor picked.
- Those features no longer carry screenshots (builds without a demo keep theirs); the picture files stay for the still and the lightbox.
- The feature list moves up beside the demo: under the header from 1024px with the demo sticky beside it, and under the demo on a phone, where a tap also scrolls the demo into view.
- A feature with no scene (Pulse's "Tray only", which has no panel state) is plain text and does not look clickable.
- Pulse's "Stars" feature is now "Pin the drives you want": starred drives and graphics cards take turns on their tile.
- Compact only previews: it goes back to the expanded panel when the pointer leaves, unless the feature was clicked.

## Scribe's build page runs its window as a live demo (owner, 2026-12-12)

- **Owner, 2026-12-12:** "look at the recent things we've done with n8builds and Pulse where we made a working web app version ... I want to have that on the build page for n8builds/builds/scribe".
- Scribe's window, on invented sample data, takes the place of its tour video beside the header (`components/builds/demos/scribe/`), as Pulse's panel does; the tour stays for the home page.
  It copies the native app (`native/ui` in the Scribe repo, which copies the React app value for value): the sidebar and its search, Home, History, Words, Models and language, Appearance and Hotkeys work on the sample data; the other pages say what they do and that they work with the PC.
- Start plays a scripted dictation through the floating pill (level bars, the words as heard, Transcribing, Transcribed with Copy), and the text, with the replacements applied, lands in History and on Home.
  There is no microphone or audio, nothing is read from the visitor or saved, and nothing goes to the network; Copy writes to the visitor's clipboard.
- Controls that would act on a PC (window buttons, downloads, files, playback, hotkey capture, window size) are there and say "Demo: on a real PC this ..." when used.
- **Owner, 2026-12-12, on phones:** "the purpose of the demo here is for people who visit the page to be able to see Scribe in action before they download it on Windows".
  Scribe is never reshaped into a phone app: under 640px it is the same desktop window, scaled to the screen's full width, to watch.
  It is driven from outside the window by full-size tap targets: a "Play a dictation" button under it (`watch` on `demo`) and the feature list.
  Tablets and desktops use it directly, and have no such button.
- Scribe's six features play scenes in it (Seven themes previews Emerald and goes back when the pointer leaves).

## Homepage cleanups (owner, 2026-12-12)

- **No "Hiring?" ad below the games ad.**
  The owner: "I want to remove the hiring section below the game ... come play what I've been building."
  `components/sections/PortfolioAd.tsx` and its clip (`public/ads/dev-portfolio-clip.*`) are gone; the games ad sits alone in its band.
  This ends the portfolio ad described in "The homepage advertises the developer portfolio" above; the hero's own "Hiring? Check out my portfolio" link stays.
- **The release-kit ad left the homepage's build log.**
  The owner: "I don't like this on the right side. It just doesn't fit. Maybe that's better when you go to the actual build log."
  The log's month card and updates now use the full width.
  The ad (`components/sections/ReleaseKitAd.tsx`) now sits on /builds, right under the overview card, as a full-width strip.
- **Tech for Pros uses its own logo on the blue background.**
  The owner: "we're not using the actual Tech for Pros icon ... There is a Tech for Pros icon."
  The icon is the owner's "logo -blue background" artwork (a man at a laptop with a cyan arrow): `public/brands/techforpros.webp`, 256px, made from his 1254px master by `scripts/gen-techforpros-icon.mjs` (the master stays out of the repo).
  Its corners are rounded in CSS, not baked in, and it sits on no light tile (`components/ui/TechForProsMark.tsx`).
  It is the same full square in the navbar, the footer, the "What I'm working on" card and the auto-reply email's tile (`scripts/gen-email-icons.mjs`, which cuts the tile's corners itself).
  A tighter crop on the head and arrow was tried for the 18-20px slots and read worse (the blue washed out), so it was dropped.
  This replaces the "TP" tile from earlier on 2026-12-12, and the icon described under Tech for Pros in "Brand and content".
- **The contact form is name, email, an optional typed topic and message.**
  The owner: "get rid of this clicking and let people type what they want to type ... so we can just have one default email to reply to people with."
  Then: "there should still be a topics input for the form on the bottom."
  There is no topic chooser and no preset cards; "Topic (optional)" is one typed line (up to 120 characters, trimmed, no line breaks) between the Name and Email row and the message.
  The API ignores a `subject` an older cached page still sends (it is not mapped to the topic, because its values were preset ids).
  The owner notification shows a "Topic" row and its subject is "New message from <name>: <topic>" when a topic was typed; with none, it has no topic row and the subject is "New message from <name>".
  The visitor's auto-reply is one default version, with no topic pill, row, emoji or "about a new project" wording, and its subject is "Got your message, <first name>".
  The Tech for Pros quote request and the card's message path are unchanged.

## People I follow, N8's Notions and the dev tools, tightened (owner, 2026-12-12)

- **Owner:** "people I follow should be its own thing", "there should be some animations on hover for the people", and the People grid should be responsive.
  On N8's Notions: "vertically tighter".
  On the dev tools: "descriptions much tighter".
- **People I follow:** a card lights up on hover and on keyboard focus, in the card page's language (`components/sections/PersonCard.module.css`).
  Its edge turns cyan with a soft glow, a running light travels round it, a faint cyan wash rises behind the avatar, the avatar lifts inside a neon ring, and the name brightens.
  Only transforms, colours, opacity and shadows change, so no card around it moves.
  Touch screens keep the resting card, which already shows every link and line.
  With reduced motion the edge and ring still light, without the running light or the lift.
  The Pull Request Post's card sits further below the people (3rem), so the people read as their own section under their own heading.
  The grid stays one column on phones and two from 768px (two rows of two, no lone card).
  A person's links show their @handles from a 360px phone up; only under 17rem (a 320px phone) are they icons alone, now centred in their buttons.
- **N8's Notions:** the band is about 15% shorter (1096px to 928px at 1440x900; 859px to 789px at 390x844).
  The band's padding is smaller, the featured note's cover sits beside its text from 768px at a 15rem minimum height (a 2:1 strip above it below that), and its title and excerpt are a step smaller.
  The three cards under it use a compact `PostCard` (a 2:1 cover, less padding, no "read" foot; the whole card is the link and its title lights on hover); /blog keeps the full card.
  From 640px to 767px only two cards show, so the third never sits alone on a row.
  The phone rows have a little less padding and gap.
- **Dev tools I rely on daily:** each tool's line is one short sentence, and so is each part of the dotfiles card; the old and new lines are in pull request history.
  Every tool card, mine and other people's on /loadout, has less padding and a 40px mark, and they still match each other.

## A new hero and a closer sidebar, as a preview (owner, 2026-12-12)

- **A preview only:** both live on the unlisted `/preview/sidebar` (the home page with `sidebar` on); `/` and `/card` look exactly as before.
- **Owner, on the hero:** "I think I want to dramatically change how the hero looks. I want to keep the prompt build ship repeat."
  On the whoami card: "I don't mind that copy. I just don't like to duplicate what we're doing on the portfolio page. So I almost feel like what I'd like to do is do what we did with the card ... have that line animation on our hero section."
  And: "I'm okay with redoing the hero section. I just want to be able to keep the copy. We can retrofit it."
- The preview hero (`components/sections/HeroV2.tsx`) keeps every line and link of the live one and sets them as one centered nameplate on the card's grid, whose lights race along the lines around the copy and never under it (`CardLights`, quieter here).
  The portrait wears the card's turning ring, the whoami lines lose the terminal window the portfolio's hero also has, and the portfolio link carries the card's running light.
- **Owner, on the sidebar:** "it's a little bit too far to the side. I want it to be closer."
  "If we scroll down to the lab, it kind of just abruptly gets larger. I feel like that should be smoother."
  "I feel like the icons on the left side should be ... I don't know if the icon necessarily should be bigger, but this should be better."
  And: "I think the sidebar could be available in the hero section."
- The preview sidebar shows from the first paint and sits 1.5rem left of the content column's text, not at the screen's edge.
  A section's parts open and close smoothly, and the rail is placed from its closed height, so the rows above an opening section never move.
  Every icon sits in a chip on one wire that fills down to where you are, with the section headings' own icons where they have one.
- The live home page keeps its hero and its two side rails until the owner chooses.
  _Superseded for the sidebar the same day, see "The sidebar is the home page's default" below; for the hero on 2026-12-13, see "The new hero is the home page's hero" below._
- _Superseded 2026-12-13: the "preview only" note above no longer holds, the new hero is on `/`._

## The sidebar is the home page's default (owner, 2026-12-12)

- **Owner, after trying the preview:** "I like the sidebar. But I think the lab section ... the featured, templates, Chrome extensions, what's cooking could be indented slightly. And same thing with loadout."
  The parts of The Lab and of Loadout sit slightly indented from their section's row, in the open rail, the hover rail and the phone sheet.
- The sidebar is on `/` and replaces the Lab's and the Loadout's own rails, which are deleted.
  It shows from the first paint over the live hero too: checked at 1280, 1440, 1536 and 1920px wide, it clears the hero's text and its terminal.
  The new hero (`HeroV2`) stayed on `/preview/sidebar` only until the owner had judged it.
  _Superseded 2026-12-13: the new hero is on `/`, see "The new hero is the home page's hero" below._
- **Owner, earlier the same day:** "Don't have a site? Use mine as a template" moves to the footer, and the navbar's Lab menu gets icons.
  The template part left the Lab (and the sidebar and its colour wash); the site footer has one compact row with both sites' repos and the build page of this site.
  The two cards (what each template is for, what you get) are gone with the part.
  Each Lab menu item, on desktop and in the phone menu, wears the icon its heading and the sidebar use, and the Lab link wears the flask.

## The section links are the sidebar again (owner, 2026-12-23)

- **On `/` (owner, 2026-12-23):** "why are we not on it in the sidebar?", then a yes to bringing the sidebar back in place of the row on top.
  From 1280px the section links are the sidebar in the left gutter, with the parts of The Lab and Loadout under their rows; below that the "Sections" button opens the same list as a sheet.
- **For one day (2026-12-22) they were a centered row under the navbar**, after "Maybe it should also be centered" (2026-12-21) and "i liked it better when it was more of a centered vs side bar".
  The row (`HomeSectionRow.tsx`, #445) listed the sections only, so nothing in it led to the desktop apps.
  The rest of #445, its buttons and contact form, stays.

## Stars on the extension tabs, and a new games band as a preview (owner, 2026-12-12)

- **Owner, on the Chrome extensions:** "GitHub stars in the Chrome extensions tab view", with the starring in "the little dock, that little preview section".
- Each extension tab on the home page now carries a small star control with the repo's star count (just "Star" while GitHub gives none), beside the timer bar.
  It reads the same cached star count as the detail panel's Star button and opens the repo on GitHub, like every Star button here.
  It is a link of its own laid over the tab, not inside it, so the tab stays a plain button; pointing at it or focusing it shows its extension.
  This is live on `/`.
- **Owner, on the games band:** "come and play what I've been building", the games should not be just inside "What's cooking", and the games ad should be "dramatically improved".
- **A preview only:** the redesigned band (`components/sections/GamesBandV2.tsx`) shows on the unlisted `/preview/sidebar` (the home page with `gamesV2` on); `/` keeps the current n8games ad until the owner chooses.
- The preview band names the games: a tile per playable n8games game with its poster, its line, who plays and on what, and where it is played (in the room, at the table, one phone), plus a sixth tile for the party room.
  Each tile is one link to where that game is played, and pointing at it switches on a lamp over it, after the room where you pick the next game by standing in its light.
- **2026-12-13, owner, on that preview:** "i want a party room ad that takes us to n8games to see the games, i just like the idea of having some video of the real room in our ad".
  The preview band is now a party room ad: the looping clip of the real room from the n8games page's hero is its centerpiece, set into the band like a window.
  Beside it are the headline, one line on what the room is, one action ("See the games", to the games site) and "How it's made" as the quiet second link.
  The six poster tiles are gone; each playable game is a small poster under the action that links to it, and pointing at one stands it in a pool of light.
  It is still a preview only, and `/` keeps the current n8games ad.
- **2026-12-13, owner, on the real home page:** "yes move the party room ad to the real home page".
  The party room ad (`GamesBandV2`) is now the games band on `/` for everyone, and `HomePage` has no `gamesV2` prop any more.
  The home page no longer renders `N8gamesAd`; the component stays only because the top of `/games` still uses it.
  The band keeps the section anchor `#games`, which the sidebar links to.

## The new hero is the home page's hero (owner, 2026-12-13)

- **Owner, after trying the preview:** "i like the new hero" and "yes make the new hero the real home page hero now".
- `HeroV2` is the hero of `/` and the old hero is retired: `components/sections/Hero.tsx` (the split with the terminal window) and `HeroGrid.tsx` (the lit squares), the grid's fade in `app/globals.css`, and the terminal component in `WhoamiTerminal.tsx` are deleted.
  The old notes above that the hero stays as it was, or is preview only, are superseded.
  `HomePage` has no `heroV2` prop any more, and `/preview/sidebar` is kept for trying the games band and the slimmer Lab.
- The copy, the prompt -> build -> ship -> repeat chain, the portfolio link and the portrait swap are unchanged.
  `tests/e2e/hero.spec.ts` now tests the new layout: the lit-squares and terminal-window tests are gone.

## A slimmer Lab, as a preview (owner, 2026-12-13)

- **A preview only:** it shows on the unlisted `/preview/sidebar` (the home page with `labSlim` on); the Lab on `/` is unchanged.
- **Owner:** "yes build the slimmer lab on the preview", to a proposal for less scrolling on the home page, where the Lab is the longest stretch.
- Featured (`components/sections/FeaturedSlim.tsx`) shows OpenPing and Solara as cards about half the height of the full ones.
  Each has a cropped still of the app beside its name and tagline, and keeps the main action, Full story and Star | GitHub.
  A still, not the clip: at that size the clips' screens are too small to read, and a still costs no video download.
  _Superseded the same day: the cards show their clips again and open a detail view, see "Featured clip cards with a detail view, and stars on the title's line" below._
- What's cookin' (`components/sections/UpcomingSlim.tsx`) shows the first three listed projects as one row each, every row a link to its landing page.
  "Join the waitlist" (the same modal form) and "See all" to `/upcoming` sit beside the heading.
- Chrome extensions and the template part are unchanged.

## Even dev tool cards, slim extensions on a phone, and the portrait size (owner, 2026-12-13)

- **Owner:** asked about three layout items ("address is this not started?"): the dev tool cards' uneven heights, the long Chrome extensions part on a phone, and one portrait size on phones across the portfolio and n8builds.
- **Dev tool cards, live on `/` and `/loadout`:** pass-env's credit made its card taller than release-kit, devguard and demo-kit, which left an empty band inside the shorter cards.
  The fix is the layout, not the copy: pass-env and dotfiles, the two cards with an extra part, now share the first row, and the three plain cards fill the second.
  pass-env's credit sits in an inset tile like dotfiles' parts, and both take up any height the row adds, so the two cards end level with no gap above their buttons.
  `tests/e2e/loadout-tools-i-built.spec.ts` checks that no card holds an empty band, on both pages at 1440, 1024 and 390 wide.
- **Slim Chrome extensions on a phone, a preview only:** `/preview/sidebar` passes `extensionsSlim`, and below 768px each extension is a compact card like the slim Featured ones.
  Each card has a still beside the name and tagline, the blurb, Star | GitHub and Read more.
  The clip, the icon and the tags fold away; the still opens the extension's page, where the clip plays.
  The part goes from 1600px to 866px tall at 390x844.
  `/` is unchanged at every width, and the preview's desktop tabs, their stars and the detail panel are unchanged.
  _Changed the same day: on the preview every Star | GitHub sits on the right of its name's line, see "Featured clip cards with a detail view, and stars on the title's line" below._
- **Portrait size, measured and not changed:** on 2026-12-13 the hero portrait's photo is 122px across (128px with its border) on n8builds.dev and 272px on portfolio.n8builds.dev, at both 390x844 and 360x740.
  Matching would more than double n8builds' portrait and push the name and chain down a phone's first screen, which is a design change, not a one-line fix, so it waits for the owner's pick of one size.

## Headroom under the phone LCP budget on the home page (2026-12-13)

- CI's Lighthouse job caps the home page's mobile LCP at 4200 ms, and `main` measured 3914 to 4187 ms there, so pull requests failed on noise (4213 and 4224 ms).
  The budget stays as it is.
- The LCP element on phones is the hero portrait (`img.hero-portrait-photo`), and its own phases are tiny: in the unthrottled trace it loads at about 75 ms and paints with the first frame at about 150 ms.
- Lighthouse's mobile number is Lantern's simulation, not that trace: it counts every request that finished before the portrait painted, and nearly everything had (the 140 KB HTML, the 48 KB of CSS, the 50 KB font and about 200 KB of scripts).
  The scripts count because each one's evaluation task is under the 10 ms Lantern keeps, so it cannot prove they were not needed; only React DOM (a longer task, after the paint) drops out.
  On slow 4G every gzipped KB in that set is about 5 ms, so the phone LCP is set by bytes, not by the portrait's priority, size or entrance (all already right).
- Two cuts, none visible:
  Inter is trimmed to the weights the site uses (400 to 900) and without the fraction features no page turns on, 48 KB to 34 KB (fontTools: `instancer` with `wght=400:900`, then `pyftsubset` keeping calt, ccmp, locl, kern, mark, mkmk, tnum, pnum and liga), and renders pixel for pixel the same at every weight;
  and the AI kit's 34 brand marks are files in `public/stack-icons/`, loaded lazily, instead of inline SVG in the HTML and again in the React payload (the HTML went from 140 KB to 111 KB gzipped).
- A third cut, `HomePage` taking its hero from the page as a prop, was dropped because the old hero was deleted (#324) and HeroV2 is the only hero, so there is nothing left to leave out of `/`.
- The numbers below were measured before that merge, with all three cuts, so the home page's gain from the first two alone is not measured yet.
- Measured locally the CI way (`npm run build` with CI's env, `next start`, `scripts/lighthouse.mjs`'s mobile settings), median of five runs against `main`: `/` went from 4066 ms to 3559 ms with the CPU slowdown calibrated as CI does it, and from 3775 ms to 3500 ms at a fixed 4x slowdown (the steadier comparison on a busy PC).
  `/preview/sidebar` (HeroV2, whose LCP is its heading) went from 1957 ms to 1806 ms; desktop LCP is no worse on either page (`/` 832 to 712 ms, the preview 487 to 446 ms).
- Keep it that way: anything fetched before the hero paints on `/` (a font, a stylesheet, a client component's script, inline SVG in the HTML) costs phone LCP at about 5 ms per gzipped KB.
  Large static marks belong in files; a component that `/` does not render should not be imported by `HomePage`.

## Featured clip cards with a detail view, and stars on the title's line (owner, 2026-12-13)

- **Owner, on the slim Featured:** "im not a fan of the feature section being as small as it is with non video copy. i feel like we should be able to get a detailed modal view of the featured content or have something that matches the quality we get from the chrome extensions when we click on a specific instance also id like to have the star count be kinda level with the header with the github button but on the right side".
- **A preview only:** it shows on `/preview/sidebar` (`labSlim` and `extensionsSlim`); `/` is unchanged, pixel for pixel, at 1440x900 and 390x844.
- **The cards:** each featured build's card shows its clip across the top again, muted and looping, loaded and played only in view, on its poster under reduced motion.
  The two clips take turns, as on the full Featured.
  Under the clip are the icon, the name and tagline, Star | GitHub, the main action and Details.
  The section is 603px tall at 1440 wide and 854px at 390, against 783px and 1250px for the full Featured on `/` (the still cards were 322px and 542px).
- **The detail view is a modal, not an inline panel like the extensions' tabs.**
  The two cards sit side by side on desktop and stack on a phone, so a panel under them would open far from the card tapped on a phone; a modal opens where the visitor is on both.
  It is a native dialog: focus stays inside, Escape, its close button and a click on the backdrop close it, the page behind does not scroll, and focus goes back to the card.
  It shows the clip large and looping, the build's sentence, up to five of its highlights with their icons, its tags, the main action, Full story and the build's other actions (OpenPing's "Try the free tools" and "Deploy your own").
  Details or a click on the card's clip opens it; a link to `#featured-<slug>` (`#featured-openping`, `#featured-solara`) opens it too, and opening one puts that address in the address bar.
- **Star | GitHub on the right of the title's line:** in the featured cards and their detail, in the slim extension cards on a phone, in the extensions' desktop tabs (the star count) and in their detail panel, where it no longer sits beside Read more.
  On a phone the GitHub half shows only its mark in the featured cards and detail, so the name keeps its room.
  The slim extension cards now read name and stars, then the blurb, then the still beside Read more: 926px tall at 390 wide, up from 866px.
- **Second pass on the detail view (owner, 2026-12-13: "improve the ux ui of the detailed view"), still a preview only:**
  The clip is the stage: the wide left column from 1024px, top-aligned, 16:10 and uncropped, narrowing only on a short screen so the whole clip fits.
  The build's features drive the stage: picking one shows its screenshot there, and "Watch it in use" brings the clip back.
  The clips are single takes with no marked scenes, so a feature shows its screenshot, not a point in the clip; a feature with no screenshot (OpenPing's alerts) is plain text.
  One primary action sits in a bar pinned to the foot, with Full story and the build's other links as quiet links beside it (in the body on a phone).
  On a phone it is a sheet nearly the screen's height that rises from the bottom, scrolls on its own, and has close in the pinned bar at thumb reach.
  Back closes it: opening pushes one history entry and closing steps back off it, so none is left behind; a link to `#featured-<slug>` gets the same.
  Previous and next move between the builds by button, arrow key or swipe, replacing the entry.
  Tags sit under the name, the star control says "Star" while a repo has no count, and the page behind does not shift when the scroll locks.

## The Loadout's order, and a dev setup picker as a preview (owner, 2026-12-13)

- **Owner:** "i also feel like the loadout setup should start with the ai kit. then the tech stack then what ive built and then the dev setup as a kinda round off. and make the dev setup a little more interactive."
- **The order, live:** the homepage's Loadout runs AI kit, My tech stacks, Apps and tools I've built, then Dev setup, and its parts in the sidebar follow it.
  `/loadout` runs How I work with AI and Inside the apps I build (its AI kit), Stacks I build with, Apps and tools I've built, then My dev setup, with Tools I use and The gear after it, as the rest of the setup.
  Its pills and side rail follow `loadoutParts` in `data/loadout.tsx`, so they match.
- **The dev setup picker, a preview only:** `/preview/sidebar` passes `setupPicker` to the home page, and its Dev setup turns the chips into a picker (`components/sections/DevSetupPicker.tsx`).
  Pick a piece (the PC, Windows, WSL, the terminal tools, the editors, the agents, the monitor, keyboard, mouse or mic) by a click, a tap or the arrow keys, and a panel under the chips says what it is and what it is for, with a link to read more on `/loadout`.
  It uses only what `data/loadout.tsx` already says: The gear's lines for the hardware, Tools I use's for herdr, the harnesses' for Claude Code and Codex, and for the rest what the piece sits with in My dev setup.
  On a phone the chips are one row that scrolls sideways, so the part is no taller than the chips it replaced at 360, 390 and 412 wide.
  `/` keeps the plain chips.

## Three equal desktop apps as a preview, all of What's cookin', shorter dev tool copy (owner, 2026-12-13)

- **Desktop apps, a preview only** (owner: "the amount of emphasis we put on Scribe, it just being at the top. I feel like Traybay and Pulse also should have a similar kind of emphasis. Maybe make Scribe a little bit smaller. We can just have Scribe, Pulse and Traybay all kind of being there together.").
  `/preview/sidebar` passes `appsEven` to the home page, and the Loadout's "Desktop apps I've built" shows Scribe, Pulse and Traybay as three equal cards (`components/sections/DesktopAppsEven.tsx`): three across from 1024px, stacked below that.
  Each card has a picture of the app's window, its name, tagline and one line, "Windows only", its download, Full story, and Star | GitHub.
  Scribe keeps its system-aware buttons (`ScribeActions`); Pulse's and Traybay's download leads for everyone, with what it fetches under it.
  `/` and `/loadout` keep Scribe's row over the two smaller cards.
- **What's cookin' shows every project, on the preview** (owner: "What's cooking can display all of what we're working on. I think what's cooking is a little bit short.").
  The slim part lists every project the live part and `/upcoming` list, still one row each: two across from 640px, three from 1024px, a short last line centred.
  Its link to `/upcoming` says "More on each", since nothing is left out any more.
- **Shorter dev tools copy, live** (owner: "The dev tools description is too long.").
  The "How I build" line over the dev tools is one sentence, and the cards' lines and the dotfiles parts are a few words each.
  pass-env's credit line is unchanged (a standing decision above).

## The hero grid fades out on every side, and ambient movement as a preview (owner, 2026-12-13)

- **Owner:** "the hero section has like a clear end on the left, but a kind of a fade out on the right. I kind of want like a gradient fade out that's clear on all sides."
  "the animation lines are going far left than what I want the gradient to be."
- **The fade, live:** the hero's grid fills the whole hero at any width (it was a fixed 2080px grid that ended in a hard edge on wider screens) and fades out through one soft ellipse that reaches its sides, top and foot, with no hard edge anywhere.
  The racing lights run only well inside that ellipse, where the grid is clearly visible, so no light shows past the faded grid; `components/sections/HeroField.ts` holds the one set of numbers both use.
- **Owner:** "I'd like just there to be some general, more ambient movement in the page."
- **Ambient movement, a preview only:** `/preview/sidebar` passes `ambient` to the home page, and the page's soft colored glows (`components/HomeEffects.tsx`) drift slowly, each on its own 46 to 64 second loop, and breathe a little.
  They move by translate and opacity only, hold still while off screen and under reduced motion, and `/` keeps them still.

## N8's Notions: search, the newsletter in view, and a required topic (owner, 2026-12-13)

- **Owner:** "N8's Notions should have searching. I feel like there's a lot of issues with that. N8's Notions itself as a blog seems like it's not really working. I don't really see the newsletter on the side, I have to go to the bottom to see the newsletter. And I'm not really seeing any call to actions to join the newsletter."
- **Search, live:** `/blog` has a search box above the topic chips that filters the notes by title, excerpt, topics and tags as you type, every word must match, with a no-results state and a "Show all notes" button.
  It runs in the browser: the card data is already in the page and there are a handful of notes, so a server query would only add a round trip per keystroke.
  The query and topic stay in the address (`?q=`, `?topic=`); without JavaScript the full list shows.
  A post's topic chips link to `/blog?topic=<topic>`.
- **The newsletter in view, live:** from 1024px `/blog` has a sticky side column with the sign-up; a post keeps its subscribe rail from 1280px.
  Narrower than that, `/blog` and each post show one line under the header (on a post, under the cover and summary) that takes the reader to the sign-up at the end and puts the cursor in its email field.
  Every one of them hides while the newsletter switch is off, and all use the same Kit list and form.
- **The home page's N8's Notions band, a preview only:** `/preview/sidebar` passes `notionsCta`, which ends the band with a one-line sign-up (email and Subscribe, for Everything).
- **Owner:** "The topic should not be optional in sending a message."
  The contact form's Topic is required: an empty or blank one shows an inline error on the field and stops the send, and the API rejects a message without one.
- **Reading time:** a card's "min read" now counts words per block, the same way the post page does (a card said 11 min for a post whose page said 12).

## The contact form slides in as a panel (owner, 2026-12-16)

- **Owner:** "i also love his contact form animation rather than having a contact form thats in view on the bottom of n8builds" and "I want the contact form to be applied to my n8builds.dev, so go ahead".
  Approved for the live site, with no preview switch.
- **The homepage's inline contact card is gone.**
  Every link to `#contact`, on any page, opens the form in a panel over the dimmed page instead: the navbar's and the mobile menu's Contact, the sidebar's Contact, the footer's "Contact form", the Tech for Pros "Request a quote" presets and links in emails.
  It opens in place on the page you are on; the address gains `#contact` while it is open.
- **The homepage ends with a way in:** a short band above the footer (`#get-in-touch`) with the card's old heading, "Want to work together or follow the build?", a "Shoot me a message" button that opens the panel, and "Prefer email? contact@n8builds.dev".
  No new copy.
- **The panel keeps the card's words and the real form:** the portrait, name and "building software in public" in a header that stays put, the heading, "Shoot me a message.", the Tech for Pros line, the streaming line when streaming is on, then the same form (fields, required topic, Turnstile, honeypot, inline errors, success with confetti, fallbacks, `/api/contact`).
  The card's row of socials did not move into the panel; the footer keeps them.
  It is in the site's own navy and cyan, not the reference's colors.
- **Layout:** from 640px it slid in from the right until 2026-12-27; it is now in the middle of the page (see "The contact form is a modal in the middle of the page" below).
  On a phone it rises from the bottom as a sheet the window's width.
  On a phone the panel sits above the on-screen keyboard (the visual viewport sets its bottom and height) and scrolls the focused field into view.
  It is a native `<dialog>` opened with `showModal()`: focus moves into it (Name on a desktop, the heading on a phone so no keyboard pops up), stays inside it, and goes back to the link that opened it; Escape, the close button and a press on the dimmed page close it; the page behind does not scroll; Turnstile runs inside it.
  Reduced motion turns the slide off.
- **History:** opening it adds one history entry, so Back closes it and stays on the page; closing it steps back off that entry.
  `/#contact` and `/?inquiry=<preset>#contact` from outside open it on arrival (the preset is read once and dropped from the address, and never overwrites a message already typed), and Back then closes it.
  What you typed stays when you close and reopen it, until the page is left.
  A link opened in a new tab or window is left to the browser.
- **Speed:** the root layout holds only a small loader (`components/ContactForm/ContactPanelLoader.tsx`) that listens for clicks on `#contact` links.
  The panel, the form and its validation load on the first hover or focus of such a link, or on arrival at `#contact`, never before the hero paints; Turnstile still waits for the first focus or input in the form.
  See "Headroom under the phone LCP budget on the home page" above.
- This replaces the contact card parts of "Homepage trim" (the card's copy and its `overflow: clip`), the contact card socials in "Brand and content", and "in place, without a reload, on the homepage" for the Tech for Pros preset, which now opens in place on any page.

## The site's own design kit (owner, 2026-12-20)

- **The owner chose "my own kit in Manaburn's shape".**
  His earlier words on design work: "you've been way too opinionated" and "reverse engineer a style from what we already had on n8builds".
  So the kit is taken from what the site already does, in the shape of Manaburn's `DESIGN.md` and `tokens.json` (front matter, numbered principles, laws for color, type, spacing, radius, motion and components), and uses none of its values, words, marks or fonts.
- **Where it lives:** `docs/design/DESIGN.md` (the rules, each with the file that shows it), `docs/design/tokens.json` (the same values as data) and `docs/design/FINDINGS.md` (where the site breaks its own rules, with counts, biggest first).
  The hero (`components/sections/HeroV2.tsx`, `components/ui/BuildLoop.tsx`) is the reference: where a rule and the hero disagree, the rule gets fixed.
- **It cannot drift quietly:** `tests/unit/design-tokens.test.ts` checks every color and font token against `app/globals.css`, Tailwind's `theme.css` and `app/layout.tsx`, or against a count in the code.
  A change to the theme means changing `tokens.json` in the same pull request.
- **No page changed with it.** The findings are a list of fixes to choose from, not applied.
- **2026-12-21, the fixes that change nothing on screen:** repeated colors, the label letter-spacing, the focus ring and the 360px phone cut have one name each, and the light-mode halves of the dark-only site are gone.
  No value moved to a nearer one.
  The one approved difference is for keyboard use: every outline ring is the same cyan, and a mouse click no longer flashes a ring.
  `tests/unit/hex-colors.test.ts` fails when a `.tsx` file gains a new hex color.
  Each finding's status is in `docs/design/FINDINGS.md`.

- **First two fixes approved (owner, 2026-12-20: "yes, add the footer links and headings").**
  Footer tap heights (finding 11) are live: every footer link and the two stand-alone links are 44px tall under 640px.
  The unified home headings (finding 6) are at the unlisted preview `/preview/headings`, pending the owner's look; `/` is unchanged.
  Two of the four odd headings stay as they are because they are not section openers: the games card's and the waitlist dialog's.

### The kit's cover (owner, 2026-12-21; public at /kit since 2026-12-27)

- **The owner wants the library to have a front door in the form of Manaburn's.**
  His words: "ManaBurn has this cool image in the background", the page links in a bar "on the top left", and privacy, terms and the maker's name "on the right side".
  He approved it with "yes, start on the cover with that layout".
- **The layout:** one screen with no navbar, footer or floating buttons.
  Page links at the top left, the name with one line and two buttons (Components, Motion) in the upper half, Privacy, Terms and "By n8builds" at the bottom right, over one picture that fades into the navy.
  Only the form is Manaburn's: no art, mark, type, color or wording of theirs.
- **No picture for now:** the drawn stand-in (dark water with a cyan line) is gone, in the owner's words "a terrible image"; the words are centered over living dots (next point) until the owner's own art comes; `components/kit-cover/cover.ts` holds the two files (wide and tall), the part to keep when the sides are cropped, and the kit's working name, "n8builds kit".
- **Living dots behind it** (owner, 2026-12-22: "I kind of wish there was something going on in the background"; pending his look).
  The footer's dots fill the screen, nearly all in dim blue: the loose light runs through them, and by turns they gather into the n8 mark and the dino, stay a while and blow away.
  They answer the pointer, a finger and a tap, but never take a link or a scroll; the middle stays calm behind the words.
  Reduced motion gets one still picture, and a hidden tab stops it.
  When `COVER_ART` is set, the owner's picture replaces them.
- **The terms** at `/kit/terms` only restate the repo's MIT license and name the Manaburn dot field's own.
- Public since 2026-12-27, when the owner said yes to moving the kit to its own address: listed in the sitemap, and linked from "Recent updates" on the homepage.
  `/preview/kit` and `/preview/kit/terms` lead there.
  "Page example" now opens the homepage, since `/preview/wire` is a preview he has not approved.

## A clearer way to reach me (owner, 2026-12-21)

- **Owner:** "shoot me a message is a little bit not really clear", "this contact email should just be available in the footer more clearly", and Tech for Pros "shouldn't have a picture in the text".
- The home page's closing button says "Send me a message", and the line under it says where it goes: "It goes straight to my inbox. Or email me at contact@n8builds.dev".
  The contact panel says the same: "This goes straight to my inbox."
- The footer has a "Contact" column with the email address first, in cyan, then "Send me a message".
  The portfolio and techforpros.com moved to the last column, now "More", with the source, privacy and cookie links.
- techforpros.com is words only in the footer.
  The navbar button keeps its icon, since that is a button and not a line of text.
- This replaces "Shoot me a message", "Prefer email?", "Work with me" and the footer icon in the entries above.

## Operations

- **A site update that breaks the live site is undone by itself** (owner, 2026-12-24: yes to "Automatically undo a site update if it breaks the live site").
  The owner was told that it checks twice before undoing, that it goes back to the previous version by itself, and that it can't undo database changes.
  It undoes only for a page that a real browser can't open properly, twice, two minutes apart, because of something the site itself served; anything else changes nothing on the site.
  A page that is fine again the second time leaves a warning, and everything else turns the run red.
  The rule is that narrow because none of the ten failed deploys before it needed an undo, and three of them were our own check being wrong.
  How it works and how to rehearse it: `DEPLOY.md`, "Roll back".
- **The portfolio's contact form uses this site's** (owner, 2026-12-23: every contact button on both sites "should open a modal where you have a contact form"): it posts to `/api/contact` here, with the same checks, limits and emails (`lib/security/contactSite.ts`).
  Only `https://portfolio.n8builds.dev` is answered across sites, and its messages carry "[Portfolio]" in the subject.
- **Ordinary visits are not recorded** (owner, 2026-12-23): Sentry's session replay was on for 1 in 10 visits; now only a visit that hits an error sends one.
  The privacy page says exactly that, so change both together.
- **No repeated checks after a merge** (owner, 2026-12-23): a push to `main` skips Lighthouse and the Cloudflare build, because the pull request just ran them.
  Pull requests and the nightly run keep both.
- **The flood rule counts pages and forms, not pictures** (owner, 2026-12-23, "Ease the flood guard"; live in Cloudflare).
  The zone's one rate limiting rule, "Slow down floods", still blocks an address for 10 seconds after 100 requests in 10 seconds.
  It no longer counts paths ending in `.webp`, `.png`, `.jpg`, `.svg`, `.ico`, `.mp4`, `.webm` or `.woff2`, except under `/api/`; `/_next/` was already left out.
  Cloudflare's Free plan counts cached files too, so caching alone did not help a first visit.
  To undo it, remove the last `and (...)` group from the rule's expression.
- **Data moves to Cloudflare D1** (owner, 2026-11-04; Upstash is dropped and its database deleted, nothing imported): three databases, one owner each.
  `n8builds-waitlist` (the waitlist's personal data) and `n8builds-analytics` (anonymous counts and the dino game) belong to this site; `n8builds-admin` (the daily snapshot) to the admin dashboard, which reads the other two only.
  The waitlist is apart from the counters for its own point-in-time restore, export, deletion and retention, and because it serves the products (Feelium, KeysReady and those after them), not just this site.
  Link tokens are stored hashed, a confirm link works once, and leaving deletes everything at once.
  The reasoning and the tables: `docs/DATABASE.md`.
- **Actions minutes: early warning, not billing** (owner, 2026-11-09): the private repos' Actions allowance (GitHub Free, 2,000 Linux minutes a month) ran out, and billing stays off.
  The daily Actions minutes workflow here (this repo is public, so it costs nothing) emails the owner through an issue assigned to him when the month runs ahead of pace, a week beats its budget, or the total crosses 50/75/90/100%; `docs/ACTIONS_USAGE.md`.
- **Daily cap:** stays at the default 50 verified submissions/day (100 emails). Change with `CONTACT_DAILY_LIMIT` (a `wrangler.jsonc` var) if ever needed.
- **HSTS preload:** not adding it. The site sends `max-age=63072000` (as Vercel did), from `lib/security/headers.mjs` and `public/_headers`; preload would force HTTPS on every subdomain and is slow to undo.
- **Branch protection:** reversed (with #20): `main` now requires CI through pull requests (see HANDOFF, "Branch protection on `main`"). Docs-only changes skip the browser suite.
- **Pull requests test only the areas they change** (owner, 2026-11-09): a pull request runs `@smoke` plus the Playwright specs of the areas it changes (`tests/e2e/areas.json`), and their `@cross-browser` tests on the other browsers; a shared file (layout, global CSS, config, `package.json`) still runs the whole suite.
  The `full-e2e` label runs everything on a pull request; nightly stays full.
  Lighthouse too (owner, 2026-11-09): a pull request audits only the pages its change can affect (their routes and components, the layout and global CSS, config, dependencies, images), and skips it for tests, docs, data and areas no audited page uses.
  Agents run only the affected specs locally (`npm run test:affected`) and leave the full run to CI.
- **Indigo accents:** kept. Tailwind 4 kept the original (approved) hue; it is only slightly more saturated.
- **Counted short links** (2026-10-28): n8builds.dev/appturnity and /portfolio are route handlers (`lib/referrals.ts`, `lib/refRedirect.ts`), not plain redirects. Each click adds one to `ref:<target>:<date>` (placement: email, lab, navbar, footer, card, hero or other) in the analytics database (now `analytics_daily` in D1, at most 20 counted clicks an hour per IP), after the redirect is sent, and lands only on a named page (`to=free-website`, `pricing`, `examples`) with UTM tags; bots and link previews aren't counted, and nothing about the visitor is kept. The site's Appturnity links use them, so the admin's referral card counts real clicks; the portfolio links on the site don't yet (only the auto-reply's card), and the admin doesn't show `ref:portfolio` yet. Delivered contact messages count in `contact:sent:<date>`.
- **Turbopack everywhere** (2026-11-01): every `next dev`, every test run and the production build run on Turbopack, here, on the portfolio and on the admin. `--webpack` comes back only where something genuinely needs it, with the reason in AGENTS.md; never cap the Node heap instead. Webpack dev held three times the memory of Turbopack in the Appturnity monorepo (8.9 GB vs 2.9 GB), and heap caps made Next restart and fail requests.
- **Hosting moves to Cloudflare Workers** (owner, 2026-11-03: Vercel is dropped entirely): the site runs as the `n8builds-web` Worker through OpenNext (`DEPLOY.md`).
  Images resize through Cloudflare Images, ISR lives in R2 with a Durable Object queue, the contact and waitlist rate limits are Durable Object counters (the Upstash database they used came from the Vercel Marketplace and goes away with Vercel; the analytics database is the owner's own Upstash account and stays), email goes through Cloudflare Email Service from contact@n8builds.dev (it needs no key and n8builds.dev's DNS is already on Cloudflare, so it replaced the planned move to Resend), and `APP_ENV` replaces `VERCEL_ENV`.
  `vercel.json` turns off every Vercel deploy, so n8builds.dev serves the last Vercel deployment until its DNS records move to the Worker; the Vercel project stays a week after that as a rollback, then is deleted.
- **Vercel deploys `main` only** (2026-10-28, superseded by the move to Cloudflare on 2026-11-03): `git.deploymentEnabled` in `vercel.json` turns off automatic preview deployments on every other branch, here, on the portfolio and on the admin. Previews used about half of the Hobby plan's 100 deployments a day, shared by every project on the account, and CI already builds and tests each pull request. For a preview by hand: `vercel deploy` from the branch.
- **Scroll anchoring and the reveal** (2026-11-03): in Safari only, a `.reveal` block is not a scroll anchor while it rises (`app/globals.css`, `components/ui/Reveal.tsx`).
  WebKit anchors to content inside the rising, transformed block and scrolls the page 24px when the rise ends, about a second after any jump to a section, which made a press on the Scribe tour's pause button land on the video.
  Chromium and Firefox handle the transform correctly and need those anchors right after a jump, so the rule is gated with `@supports (hanging-punctuation: first)`, a feature-detection proxy that only WebKit passes today.
  If Chromium or Firefox ship `hanging-punctuation`, the rule starts applying to them: re-check the Pull Request Post's recording test (`tests/e2e/loadout-dev-tools.spec.ts`) in those browsers and narrow the gate if it regresses.
- **Every email goes through mailroom** (2026-11-11): Cloudflare Email bills past 3,000 a month and the owner never pays, so the site has no `send_email` binding of its own.
  Contact, quote and waitlist email go through the shared mailroom Worker as the app `n8builds-web` (`MAILROOM`), from contact@n8builds.dev. (The blog newsletter went through mailroom as `n8builds-news` until 2026-11-13; it runs on Kit now.)
  mailroom caps every send and fails closed: a refused send is a failure, never retried.
- **The blog newsletter** (2026-11-11; _superseded 2026-11-13: it runs on Kit, see "The newsletter runs on Kit" below_): N8's Notions by email, signed up for on /blog and at the end of every post (email only, Turnstile and a honeypot), on its own list apart from the waitlist.
  Double opt-in with a single-use confirm link that expires in 7 days; unconfirmed addresses are deleted after that, and new and existing addresses get the same answer.
  Every email has a one-click unsubscribe link and List-Unsubscribe headers; unsubscribing needs no login and deletes the address.
  One weekly digest, only in weeks with a new post, inside mailroom's slice (40 a day, 150 a month, 3 per address a day): a week that would pass it is skipped with a note for the owner (`docs/DATABASE.md`).
- **Relink is retired** (owner, 2026-11-11): the project is killed, so it is gone from /upcoming, the homepage, both waitlist forms, the build log and the tests, with its mark and screenshot removed.
  Nobody was on its waitlist.
  `?interest=relink` and `?interest=rewire` are now unknown values: the page shows normally and ignores them, and the waitlist API stores no interest.
  Earlier entries above that mention Relink are history.
- **The waitlist emails' refresh** (owner feedback, 2026-11-11): the header's N8 mark and each project's icon are absolute https PNGs on the site (`public/email/`, 2x, width and height set), never SVG or data: images; the contact emails keep their inline attachments.
  Each email lists its projects as small cards (icon, name, the tagline from `data/upcoming.ts`), the footer is short muted lines, and there is more room throughout; the newsletter emails share the header and spacing.
  The leave link opens a manage page: a checkbox per project, Save, and Leave the waitlist. No login: the leave token identifies the address, does nothing else, and still expires after a year. A mail client's one-click unsubscribe (List-Unsubscribe-Post) leaves the whole waitlist.
- **/games** (owner, 2026-11-11): one page listing the playable games, each card linking to the game's own site (`data/games.ts`, `app/games/page.tsx`).
  A card is the game's screenshot (`media/games/`, taken with GET requests only), its mark, a kind pill, one line, tags (players, device, free) and a Play button.
  The games: Who Am I? (whoami.n8builds.dev), PortfolioRank Play (the face-off only; "guess the percentile" waits behind GAMES_V2, so the card says more modes are coming), and the homepage dino catch (`/#ai-kit`).
  Terminal Invaders was listed at first and removed the same day (owner, 2026-11-11): its repo is archived and it has nothing to play in a browser.
  Only playable games belong here; the page is static, linked from the footer's Lab column and in the sitemap, with its own share card (`/games/og.png`).
- **n8games on n8builds.dev** (owner, 2026-11-16): the party games site is called n8games, at https://games.n8builds.dev (partygames.n8builds.dev until 2026-12-28; see "The games site is at games.n8builds.dev" below); its address, build page and ad live in one file, `data/n8games/index.ts`.
  The owner's render of the party room (the red pawn punching the robot with a boxing glove on a spring, from `landing/public/img/hero-2000.webp` in the public n8watkins/n8-party-games) is its picture everywhere here: "I wanted that image to be on n8builds.dev."
  **The /games card** leads the list and says what plays today (Cork & Bell in the room, Paper Masks at the table, Hot Potato on one phone, Who Am I? on its own site) and what is coming (Tin Derby in the room); it links the build page ("Learn more"). Who Am I? keeps its own card.
  Its picture is a still from the real room (the n8games page's hero), not the render: on a phone the ad's crop of the render sits right above it, and the same picture twice in a row looked like a mistake (review of #204).
  **The ad** ("this should just be trying to sell people the idea to just explore ... the game stuff that I've been playing around with"): the render wide, one casual line, "Play" to the games site and "Learn more" to the build page, on the homepage (in the ads band after the Lab, before the portfolio ad; the placement is the agent's, for the owner to confirm) and at the top of /games. `N8GAMES_AD.show` switches both off.
  _The first build page (a developer page on the build template, with `guides`) was replaced the same day; see below._
- **The n8games page and its games' pages** (owner, 2026-11-16, after approving the round-two preview: "go ahead with changes").
  `/builds/n8games` (a stable address: the games site links back to it) is its own page, not the build template ("I don't think everything needs a problem and the build"): fun and light, on brand to the games, on a blue ground (navy `#0a1230`; "I don't mind some brown").
  It follows the approved preview in content, order, colours and motion: an animated hero from the real room (a taller crop on phones) with the pieces under it, one Go play, the shelf of five games (each card to its own page), the pieces, where it is going, "Want to make a game?" with a README link instead of setup steps, and thanks with real links (Nick Saraev as the party games README credits him, and the room's sounds).
  The real site's header and footer frame it; the preview's picks panel, stars, phone stills and mock bar are not on it.
  **The pieces are one stage** (owner: "the four pieces on the bottom with the carousel going through each piece. If you hover over the piece, it shows that piece moving around"): a clip of the selected piece in the real room, the four in a row under it, cycling by itself with a progress mark; hover, focus or a tap holds a piece; arrow keys move along the row; reduced motion shows stills and plays on Play.
  All four can be picked in the room; the robot and the slime kick like the pawn until their own moves land, and say so.
  **Each game has a page** at `/builds/n8games/<game>` (Cork & Bell, Hot Potato, Who Am I?, Tin Derby, Paper Masks), one layout driven by one data file per game (`data/n8games/games/`), in the sitemap with its own share card.
  Each has a real clip of the game being played (muted, looping, a poster, paused off screen, Play under reduced motion; WebM and MP4 under 2.5 MB), two to four pictures, two short lines on what it is, "How a round goes" in three to five steps, "How it's made" as short items with icons ("there's a little bit too much text ... we should have some icons"), Go play, Get the code where the code is public, and credits.
  Each adds a touch of its own game's style on the shared look ("I'm not saying go crazy"): Cork & Bell's fat face, bunting and gilt; Hot Potato's lab navy, condensed capitals and hazard stripes; Who Am I?'s purple; Tin Derby's poster face and checked cloth; Paper Masks' playbill capitals, plum and a curtain's swag.
  Every text pair on these pages is at least 4.5:1 (`data/n8games/themes.ts`, checked by `tests/unit/n8games.test.ts`).
  **Each data file's `live` flag decides what its card and page say**: "Playable" and Go play to the game while it is live; "Coming soon" and "See the games site" while it is not, so no page sends anyone to a game that is not there (review of #204).
  Tin Derby is the one not live yet (its room version is in review); flipping it is one edit in its own data file.
  **Review of 2026-11-30** (owner): "The real room" clip has no Play or Pause ("it should just be automatically just playing on a loop"); under reduced motion it shows its still. _It has Pause since 2026-12-23: see "Four small phone changes"._
  The robot's and the slime's own moves are live, so they are shown as live ("New in the room", with the seven live rooms, each named with a picture), and "Where this is going" keeps only what is planned.
  Nick's credit is one card everywhere ("Inspired by Nick Saraev", his picture, his channel, both videos by title, and "His prompt packs are free in Maker Zero, his community on Skool"; `data/n8games/nick.ts`).
  Every game links both its code (its folder in the party games repo; Cork & Bell its own repo until it moves) and its own page.
- **Wren leaves the site, and four upcoming projects go unlisted** (owner, 2026-11-11).
  **Wren is removed from n8builds.dev** at the owner's request ("Wren should not be in my n8builds"): its Featured card, its build page, its row in the build log and its assets are gone, and the Wren entries above are history.
  Wren stays a featured project on the portfolio, so `/builds/wren` redirects permanently (308) to `https://portfolio.n8builds.dev/projects/wren` (`next.config.mjs`).
  Featured is two cards again, OpenPing and Solara, side by side from 1024px. _Portfolio Rank has Solara's place since 2026-12-30, see below._
  **KeysReady, Strollz, VibeLog and Asset Arsenal are unlisted**: in the owner's words "it's not a priority right now" and "it's just not advertised".
  Unlisted is one value per project (`unlisted: true` in `data/upcoming.ts`); deleting that line lists the project again.
  An unlisted project is not on the homepage, not in the /upcoming list, not among the waitlist form's picks, and not named in page titles, descriptions, share text, the sitemap or structured data.
  Everything behind it keeps working: its landing page on its own subdomain, its waitlist, its email image, and announcements to the people on its waitlist.
  A direct link such as `/upcoming?interest=keysready` shows that project in the form, ticked, and brings the form into view; the waitlist API accepts its slug, and the manage page lists it for people who are on it.
  A visitor who did not arrive with that interest never sees it.
  /upcoming and What's cookin' show the five that are listed: Feelium, FitFlow 7 and Pivot under "For your habits & health", Cutely Ask Me and Who Am I? under "For two" (the group names are the agent's, for the owner to confirm).
  On /upcoming an odd last card spans the row, its picture beside its words.
  `/builds/vibelog` keeps its temporary redirect to `/#lab`, as before.
  **The build log still counts the unlisted projects' work** in its totals (changes shipped, releases, days and the streak, on the homepage card, on /builds and in `/builds/months.json`), since it is real shipped work.
  It never names them: no card in the builds index, no filter chip, no row in the feed, no link to `/upcoming#<slug>`, and they are left out of "builds touched" and "busiest build" (`unlisted` in `data/logBuilds.ts`, `counted` in `lib/build-log.ts`).
  Wren's work no longer counts, so the month's total drops by Wren's share only: about 24 of November 2026's 412 changes when this was written.
  **A project taken out of `data/upcoming.ts` altogether** (none of these four) is refused by the waitlist like any unknown project, its stored rows are left in place and never read, and an announcement still going for it waits without sending and without holding the others up.
- **The newsletter runs on Kit** (owner-approved design, 2026-11-13; replaces the self-sent blog newsletter of 2026-11-11).
  One Kit list for n8builds, sent as "Nate from n8builds" <updates@n8builds.dev>.
  Kit sends the double opt-in confirm email and every broadcast, and handles unsubscribes, bounces and complaints; the site stores no address beyond the rate limits' hashed keys.
  Readers pick topics at sign-up, each a Kit tag: "Everything" (the default), "n8 Notions posts" (shown as "n8 Notions"; `lib/newsletter/topics.ts` holds both, the one place they are defined) and "New launches"; picking Everything clears the others and the other way round (`lib/newsletter/topics.ts`).
  Each upcoming project's waitlist is a Kit tag too ("Waitlist: Feelium"); the site creates a missing tag by its exact name, so a tag renamed in Kit must be renamed in `topics.ts` as well.
  **An admin switch, "Turn newsletter on/off", off by default** (stored in `newsletter_settings`, every change logged with the owner's login; set over the `NewsletterAdmin` entrypoint).
  Off: no newsletter form anywhere, the newsletter API answers "closed", and the waitlist keeps its own double opt-in and mailroom emails, as before.
  On (and `KIT_API_KEY` set): the forms show on /blog and at the end of every post, and waitlist sign-ups go to Kit with their project tags instead of the waitlist database and mailroom; the waitlist form says Kit sends the email.
  Both forms keep Turnstile, the honeypot and their rate limits; past the per-address limit the answer is the same and Kit isn't called.
  Only a sign-up Kit accepted counts toward that limit; failed tries have their own (five a day per address), past which the form says it isn't working and to try tomorrow (2026-12-22).
  The site creates one kind of broadcast only, the per-post draft below; the owner writes any other broadcast in Kit.
  The old `/newsletter/confirm` and `/newsletter/unsubscribe` pages redirect to /blog, without their token.
  _Note (2026-12-03): the owner turned the switch on on 2026-12-03, so the newsletter is live. The form in use is Kit form id 10272595 ("n8builds", double opt-in), set as the `KIT_FORM_ID` var in `wrangler.jsonc`._
- **A new post is drafted, the owner sends it** (owner, 2026-12-23: "newsletters should be disabled atm and it should be something that we have to approve... I want to make sure that we don't issue new newsletters if I make an update to an old article.").
  Sign-ups stay open: the admin's off switch is not the way, as it hides every form.
  Each newly published N8's Notions post becomes one Kit broadcast **draft** with no send time, off Kit's public feed (`send_at` null, `public` false; `lib/newsletter/posts.ts`).
  The owner gets one email saying it is ready to review, with the post's title and a link to Kit's Broadcasts page; he sends or deletes it there.
  Nothing is ever scheduled or sent by code.
  Editing an old article, or unpublishing and publishing it again, makes nothing: one row per post forever, and only posts that newly go live get one.
  It is addressed only to subscribers tagged "Everything" or "n8 Notions posts"; while neither tag exists in Kit, a post is skipped for good rather than drafted to the whole list.
  At most one draft per cron run and two claimed in any 24 hours; a post that went live more than three days before its turn is skipped, and a skipped post raises an alert.
  A notice that can't be sent never loses the draft or makes a second one, and raises a Sentry warning.
- **New posts use the digest with the moving header** (owner, 2026-12-23, on the test email: "i thought it was dope").
  It is the design at `/preview/newsletter-email-3` (`lib/newsletter/digestEmail.ts`; `POST_EMAIL` in `lib/newsletter/posts.ts`).
  Kit has no API to add an email template, so the owner pastes it in once, from that page, and names it "n8 Notions"; the cron finds it by that name.
  Until it is there, or when Kit or Sanity can't be read, a post is drafted as the plain email.
  A post lists its sections under "In this post"; "What you'll learn" stays for lines written and approved for one post.
- **The homepage's N8's Notions band ends with the sign-up** (2026-12-23, approved design): the one-line form, hidden while the newsletter switch is off.
- _Superseded 2026-12-23 by "A new post is drafted, the owner sends it" above; kept for the record._
  **Every new post is emailed** (owner, 2026-12-01: "im thinking per post"; send time set by the owner the same day: weekdays at 7 AM Pacific, from his Kit default sending time).
  Each newly published N8's Notions post becomes one Kit broadcast, with nothing for the owner to do per email (`lib/newsletter/posts.ts`).
  Kit's own RSS campaigns and sequences are paid, so the site's 15-minute cron creates the broadcast through Kit's V4 API, scheduled rather than sent at once.
  It goes at the first 7:00 AM Pacific on a weekday, Monday to Friday (`America/Los_Angeles`, daylight saving included), at least an hour after the post was published and found, so there is time to fix a typo or cancel it in Kit.
  A post from Friday after 6:00 AM or from the weekend goes on Monday.
  The hour, the zone and the weekdays are constants in `lib/newsletter/posts.ts`; going back to "an hour after publishing" is one of them (`SEND_LOCAL_HOUR = null`).
  It goes only to subscribers tagged "Everything" or "n8 Notions posts"; while neither tag exists in Kit, a post is skipped for good rather than sent to the whole list.
  The email is the post's title as the subject, then its cover, title, excerpt and a link to it, in Kit's default template, which adds the unsubscribe link and postal address.
  Only posts published after the feature first runs with the newsletter on are ever emailed: posts already live then, and posts published while the newsletter is off, never are.
  Each post is emailed at most once, ever: it is claimed in D1 by its Sanity id before Kit is called, so editing or republishing it sends nothing, and a failed or interrupted attempt is never retried on its own.
  At most one broadcast per cron run, two claimed in any 24 hours and two sent on any one day, so a bulk publish or a bug cannot flood subscribers.
  Posts held over a weekend share Monday: two at most, and a third moves on to Tuesday.
  A post that waited more than three days before the cron could take it is skipped; the three days count to when it is taken, not to when it is sent, so Monday's posts from Friday still go.
  _Note (2026-12-22): the three days now count from when a post went live, not from the date typed in it, and a skipped post raises an alert.
  The first run after that change marks every post already on the site as settled, so none of them is ever emailed, also after an edit or a republish.
  When the site can't tell a new post from an old one that came back, it doesn't email it._
- **The per-post email, redesigned: waiting for the owner's pick** (owner, 2026-12-21, on the email preview: "These emails and the newsletters suck. Make them better.").
  Three designs of the same post are at the unlisted `/preview/newsletter-email-2` (`lib/newsletter/issue.ts`): `/a` an issue in the site's navy (recommended), `/b` a letter that opens with the post's own first paragraphs, `/c` a short digest with the post before it.
  What they say comes from the post in Sanity (opening paragraphs, TL;DR or excerpt, sections, reading time, date); the few fixed words are `COPY` in that file.
  The preview text is the excerpt without any sentence the email already opens with.
  Subscribers still get the plain email above.
  Turning a design on takes two steps: paste its template (shown on the preview page) into a new HTML template in Kit, then set `POST_EMAIL` in `lib/newsletter/posts.ts` to the design and that template's id.
  Kit's default template stays as it is, and a post that can't be read in full still goes out as the plain email.
- **The per-post email, third round: the digest, with a moving header (preview, pending his look)** (owner, 2026-12-21: "i think the digest is best. but also not really clear", the button's blue "is not really n8 notion brand", the image "should be larger on mobile", "i want some animations potentially", then "yes, build the new digest preview with the animated header").
  It is at the unlisted `/preview/newsletter-email-3` (`lib/newsletter/digestEmail.ts`): the blog's navy and cyan, the whole cover from edge to edge, the TL;DR in the blog's box, then a cyan "Read the full post".
  The only thing that moves by itself is a light along the wire under "N8's Notions", a GIF drawn by `scripts/gen-email-wire.mjs`; the cover and the text never do.
  "What you'll learn" is for lines written for that post, three at most; the drafts for "Beyond Prompting" are preview data until he approves them, and other posts list their sections under "In this post".
  _Picked on 2026-12-23: see "New posts use the digest with the moving header"._
- **The portfolio's build log card comes to n8builds.dev** (owner, 2026-11-25: "the updated build log component we have in portfolio should also be available to n8builds, both on the main page on n8builds and also on the build logs page").
  The card is one file shared byte for byte with the portfolio: `components/build-log/BuildLogCard.tsx`, its styles `components/build-log/build-log-card.css` (imported by `app/globals.css`, every class `logcard-`) and its maths `lib/monthFacts.ts`; the portfolio's `npm run check:sync` fails when the copies differ, so change them in both repos together.
  What differs per site is passed in: where the months come from (here the same months `/builds/months.json` is built from, `getLogMonths` and `lib/log-card-months.ts`, never a fetch of the site's own feed), the links along its foot, its size, and what a picked day does.
  It replaces the old month card (`ShippedStats`, with its cycling figures and count-up), which is gone.
  **On the homepage** it is the build log's first column, beside "Some of the latest changes I've made" and the release-kit ad, the same 17rem; its arrows pick the month for the updates beside it too.
  Its one link is "Full build log" (to /builds, same tab); no "I post everything here" or n8builds.dev link, which only make sense on the portfolio.
  Its months do not move on by themselves here (the agent's call, for the owner to confirm): the updates beside it already move every 4 seconds, and two things moving side by side was too much before (round 9 of 2026-11-09).
  **On /builds** it leads the page under the intro, across the content width, at its wide size: from 1024px the readout on the left and a taller chart (14 levels of larger blocks) on the right; stacked on phones.
  Its months move on by themselves every 5 seconds as on the portfolio (held while hovered or focused, while a day is picked, 15 seconds after an arrow, off screen, in a hidden tab and always under reduced motion).
  A day clicked (or Enter on it) brings that day's entries in the feed below into view and lights them, loading more of the feed if needed and clearing a build or kind filter that hides them; focus moves to the first entry.
  A tap only looks (a phone taps to read a day), so after a tap the card's foot offers "See Oct 22 in the log"; with no day picked it links "Every update" to `#activity`.
  A day whose work is all an unlisted project's counts in the chart but has nothing in the feed, so it offers nothing.
  The card's links' underline draws in on hover and focus, here and on the portfolio (it never showed there: a missing space joined two class names).
  **The same day, after trying it** (owner: "i want the n8builds icon next to n8builds.dev in the build log component we created in all the spots we use it. also the animation that loads the changes in month could be a little smoother and more aligned, it kinda just appears but i kinda want it to be a little more flowy and also i realized i like it softer not stronger for sure"):
  the day highlight is the soft one everywhere (the portfolio's `?log=3` stronger variant is gone);
  wherever the card names "n8builds.dev" its square Flow N8 Blue Monogram sits beside the name inside the link (`public/brand/n8-monogram.webp`, 48px, decorative), which on this site is nowhere: here the card's links are "Full build log", "The whole log" and "<n> entries on <day>", so only the portfolio's card shows it;
  and a new month flows in on one timeline of about 540 ms: every bar eases from its old height to its new one in a wave (from the right going back a month, from the left going on), the name and readout slide in from the same side and the number rolls, and the first time the card is seen its bars rise the same way. Paint only, ending on a timer rather than a frame, instant under reduced motion.
  **Then, after looking at both sites** (owner, 2026-11-25, dictated: "You got some interesting pills in the build log ... maybe we can make that a little bit more exciting. With some icons that are relevant? ... I don't even know if these numbers are accurate. One thing that would be interesting would be that if I hover over the changes in the month, the stuff that's being displayed on the build log in n8builds.dev, that adjusts. ... I can't tell if this is correct with some of the build log that we got going on here."):
  **What a "change" is:** a commit of the owner's (GitHub author n8watkins) on the default branch of a tracked repo (every build with a `repo` in `data/builds.tsx`, and the projects in `data/logBuilds.ts`, unlisted ones included) that reads as news: a feat, fix, perf or security commit, or a plain sentence starting with a verb like "Add" or "Show" (`classifyCommit` in `lib/build-log.ts`); never docs, tests, chore, ci, refactor, style or deps, bots, merge commits, version bumps, or upkeep and internal codes. A day with a release adds one more, however many versions it took; a Sanity note counts one. Days run on Los Angeles time (`LOG_TIME_ZONE`). Repos the site does not track are not counted.
  **NetTrailers and n8games join the log** (owner, 2026-11-26: "we should add n8games and nettrailers"): n8games through its build (`repo: 'n8watkins/n8-party-games'` in `data/builds.tsx`, its page /builds/n8games, its lamp-and-pawn icon), NetTrailers as a followed project (`data/logBuilds.ts`, `n8watkins/net_trailers`, named "NetTrailers", its app icon at `public/log/net-trailers.png`, linking its page on the portfolio as the site already does). The private `n8-party-games-old-history` archive is not followed.
  Their commit styles are like the others': in the 12 months to 2026-11-26, 64 of n8games' 104 commits and 133 of NetTrailers' 203 read as news. With the site's own counting on live GitHub data, November 2026 goes from 546 to 652 changes (n8games 64, NetTrailers 42) and October from 237 to 238.
  The test fixture gains the two repos as they stood at its capture (`node scripts/build-log-fixture.mjs --add`): n8games had nothing then; NetTrailers adds its 2025 and 2026 work (November and December 2025 join the months, June 2026 goes from 217 to 240).
  **A cut month is never shown as whole** (owner, 2026-11-26, on the preview: "why does November not have anything in the entirety of the month"): November 2025 showed 63 changes on two days, while NetTrailers alone made 1,111 commits that month. Two causes, both fixed. The log read at most 10 pages (1,000 commits) of a repo and silently dropped the rest (`truncated` was only logged as a warning); and the fixture's first `--add` read NetTrailers back to today's window (from December 2025) instead of the capture's (from November 2025).
  Now every page of the window is read (`since=` the window's first day, so GitHub filters), with a safety cap of 100 pages (10,000 commits a repo); a repo cut by it is marked (`truncatedBefore`), logged as an error, the month cards leave out the month it stopped in and every older one (`isWholeMonth`), and /builds says "History incomplete before <month>". A full refresh is about a hundred GitHub requests every six hours (two per repo and one per hundred of its commits in the window), against 5,000 an hour.
  The live site was not affected: its window starts a month later (December 2025), and its busiest repo, this one, needs 6 pages. The window always starts on the first of a month (`historyCutoff`), so every month shown is whole.
  The fixture now holds NetTrailers' whole window (1,290 commits; November 2025 has 692 changes on 27 days). The other repos in the fixture were captured before the log read more than one page, so its months before about June 2026 hold only their newest 100 commits each; a full recapture needs a GitHub token (`GITHUB_TOKEN=... node scripts/build-log-fixture.mjs`) and moves every test pinned to the capture.
  Checked against GitHub on 2026-11-25: November 22 to 25 rebuilt from the tracked repos' commits matched the live feed exactly once release notes were counted the same way (11, 14, 5 and 25 changes); raw commits for those days were 19, 20, 18 and 50, most of them upkeep.
  **One rule fixed:** a release day used to count its release only when the release had notes (`more` was meant for "and N more changes", not counting); it now always counts its news commits plus one (`count` on an entry, `weight` in `lib/log-stats.ts`).
  **/builds says what it counts:** its figures are "builds tracked" (the builds and projects in its index), "changes in 12 months" (the card's unit, so a month on the card is a part of it) and "releases in 12 months" (every version published, no longer days with a release). The feed's rows are "entries" (one build's day, a release or a note), never "updates", in its chips and month headers.
  **The tags have icons** (Lucide through react-icons, decorative): a trophy for the peak and the busiest day (lit when it is the busiest), a medal for a day's rank, a pie for its share, a calendar check for active days, a flame for a streak (warm from 5 days), a moon for a quiet day. They settle in one after another when they change, not under reduced motion; one that does not fit still drops out whole.
  **Hovering a day changes the page.** On the homepage a day picked on the card (hover, tap or keys) shows that day's entries in place of "Some of the latest changes I've made", headed "Thu, Oct 22 · 33 changes", at most three with a count of the rest, or "Nothing shipped that day." / "N changes that day; none have a write-up here." (a day whose work was all in an unlisted project). The list's pages hold meanwhile; it follows after the pointer rests 160 ms and returns 320 ms after no day is picked, keeps its height (the pages stay in place, hidden) and announces itself politely. The rows were already on the page for the month (`rowDays` added), so it costs no request. On /builds a hovered day says "3 entries on Oct 23" at the card's foot and lights its entries softly in the feed where they are, without moving the page; a click still goes there. The card's readout drops the weekday where the card is narrower than 20rem.

- **Desktop builds: Scribe, Pulse and Traybay** (owner, 2026-11-29: "pulse scribe and traybay to all be available on n8builds under desktop builds; make sure we have clear articulation of what is supported or not and we are aware of that per the system that is on the page").
  /builds has a "Desktop builds" group (`components/builds/DesktopBuilds.tsx`) above the log's index, and Pulse and Traybay have build pages (`/builds/pulse`, `/builds/traybay`) shaped like Scribe's; their back link goes to the group (`desktop` shelf, `data/shelves.ts`).
  Every desktop page has an "Available on" table (`availableOn` in `data/builds.tsx`: Windows, macOS, Linux) and, above its download, a line for the visitor's own system: "You're on macOS." and whether the app runs there. "Planned" means not available.
  The system is read before the first paint: a script in the root layout's head puts it on `<html>` (`data-visitor-os`, `lib/platform.ts`), the page renders a version of the block for every system, and CSS shows the visitor's, so a Mac never sees "You're on Windows." while the page hydrates.
  A phone, a tablet, ChromeOS, a crawler or a browser without script gets the neutral line ("Pulse is a desktop app for Windows.") and the Windows download.
  A system with no download gets that line in place of the button, never a download for another system and never a disabled-looking button; the systems that do have one stay linked, quiet.
  Pulse and Traybay are x64 builds: their facts say "Windows 10 and 11, x64" (Windows on Arm runs them through emulation; a browser cannot tell Arm apart before paint).
  Support as of this decision: Scribe works on all three (Windows native app coming, Mac and Linux betas). Pulse is Windows only, native; Mac and Linux versions are made on request (the owner adds the request form; until `request.href` is set in Pulse's data nothing links to one). Traybay works on Windows, with released builds still installing as N8 Tray until the rename release; macOS and Linux were planned (Tauri); on 2026-12-01 the owner made Traybay Windows-only, so the page now says so and links a GitHub issue request like Pulse's (n8watkins/n8tray).
  Downloads are the newest GitHub release's real file (`/download/scribe`, `/download/pulse`, `/download/traybay`, `lib/downloads.ts`), falling back to the repo's releases page.
  The site calls it Traybay ("n8 tray is dead"). Its icon is a neutral placeholder, a plain slate tile with a T (`public/builds/traybay/icon.svg`, set in `BUILD_ICONS` in `lib/build-meta.ts`), until the redesign; the owner rejected the socket-strip drafts, so the placeholder must not look like a chosen design. Swapping it is that one file. Pulse and Scribe use their real app icons.
  Pulse's page describes the latest release (v0.5.0), not unreleased work on its main branch (hiding tiles is 0.6.0).
  2026-11-30: the owner removed Wren from the portfolio too, so `/builds/wren` now redirects (308) to `https://portfolio.n8builds.dev/projects`, not to the Wren page.
  The /loadout dev setup lists Traybay as a public tool linking its build page (it was "N8 Tray, private").
  Pulse and Traybay joined the build log on 2026-11-30 (see below).

- **No separate Scribe website; Pulse and Traybay in the log; Traybay's icon; request link; Linux wording** (owner, 2026-11-30):
  **No Scribe website:** "I don't think we need a dedicated Scribe website outside of the Scribe build page."
  Nothing on n8builds.dev links to scribe.n8builds.dev any more (the Lab row's "Landing page" button and `liveSite` on Scribe's build page are gone); Scribe's page here, /builds/scribe, is its home.
  Retiring the scribe.n8builds.dev site itself (the scribe-web repo and its Cloudflare project) is a separate decision.
  _Note (2026-12-03): that decision was made. `scribe.n8builds.dev` is retired for good, and Scribe lives at `n8builds.dev/builds/scribe`._
  **Pulse and Traybay are in the build log** (`repo: 'n8watkins/pulse'` and `repo: 'n8watkins/n8tray'`; Traybay's repo keeps its old name until the rename release).
  The test fixture got both through `node scripts/build-log-fixture.mjs --add`: they had no commits by the fixture's capture (2026-10-26), like n8games, so no pinned test moved.
  **Traybay's icon** is the owner's chosen art (a blue U-shaped tray with a light square docking into it, on a near-black tile), traced to a vector in `public/builds/traybay/icon.svg`; it replaces the placeholder T.
  **Pulse's request link:** "it's just gonna be a GitHub, we're just gonna link to GitHub issues."
  Pulse's "Request a Mac or Linux version on GitHub" opens a new issue in n8watkins/pulse, titled "Request: Pulse for macOS/Linux".
  **Scribe's Linux download is x86_64 only** (AppImage and .deb, no Arm build); a browser can't reliably tell Arm Linux apart, so the facts and the Linux line say "x64 (Intel or AMD, not Arm)" in words.

- **Post pages ship with contents and subscribe rails** (owner, 2026-11-30: "ship the layout", after reviewing the unlisted preview).
  Every post at `/blog/<slug>` now has the contents rail from 1024px, the subscribe and follow rail from 1280px, the contents list inline and closed on a phone, copy-link on headings, a reading-progress bar, and previous and next notes at the end.
  The preview route `/blog/preview-layout/<slug>` is gone (it now 404s).
  The real page kept its metadata, Open Graph and canonical, JSON-LD, reading time, and draft-preview banner.
  The cover on a post page hides its topic chip (the topics are listed right above it); blog cards still show it.

- **The homepage build log loads an earlier month's updates when asked** (owner asked for the build log to be made more efficient, 2026-12-01).
  The homepage's component payload carried every month's rows, rendered (about 250 rows, most of its weight in production), and every other page prefetched that payload through the logo, although the card shows only the current month until the visitor goes back.
  Now the page carries each month's card (its figures and a bar per day, so the arrows know which months exist) and only the first month's rows, as compact data drawn by the same row (`components/log/LogRowView.tsx`, from `lib/log-row.ts`).
  An earlier month's rows come from `/api/build-log/<month>` (`YYYY-MM`, or `recent`), a static answer regenerated every six hours like the page (`lib/log-months.ts`).
  They are fetched ahead so a switch still feels instant: when a month arrow is pointed at, touched or focused, and after each move the next month the same way.
  While a month loads the list keeps its height, with placeholders after a quarter second; if it fails it says so with a Try again (going to the month again also tries again).
  The older months' rows were never links in the server HTML (only the month on screen was mounted), so crawlers lose nothing: /builds has the whole feed, every build's page is linked there and in the sitemap.

- **Blog comments are GitHub Discussions through giscus** (owner, 2026-11-30: "let's do the comments").
  The owner chose this over building our own sign-in and a comments database: readers are developers, they already have GitHub, and the threads live in the repo n8watkins/n8builds-comments, so they can be exported later.
  Readers sign in with GitHub inside the post and never leave it.
  The category is the announcement type, so only giscus and the owner can start a thread; giscus opens one per post, matched by path.
  giscus's script and frame load only when the comments are near the viewport (no third-party request on page load); `https://giscus.app` is allowed in `script-src` and `frame-src` only.
  Comments are on every post (owner, 2026-12-01: "turn on comments for all posts").
  The giscus GitHub app must be installed on the comments repo, or the widget shows giscus's own "not installed" message.
  Until giscus's frame has loaded, the reserved space shows a quiet placeholder in the shape of giscus's own layout (reactions, the comment box with "Loading comments…", the count), laid over the space so nothing moves (owner, 2026-12-20); if giscus's script can't load, it says comments couldn't load.

- **Pages loaded before a deploy keep working after it** (owner, 2026-12-20).
  On 2026-12-17 a reader on a post during a deploy got "Refused to apply style": the page's own scripts asked for its build's stylesheet, and the new Worker version no longer had it (each version serves only its own static files).
  Every deploy now carries the earlier builds' `/_next/static` files, for a week after the last build that used them (`scripts/carry-static-assets.mjs`, `DEPLOY.md`), as Cloudflare advises for version skew.
  OpenNext's own skew protection was the first choice and was turned down: it sends old pages to old versions through preview URLs, which Cloudflare does not make for a Worker with Durable Objects (this one has three), so it would need the Durable Objects moved to a second Worker, preview URLs switched on, the Worker run before every static file, and a new API token; it is also marked experimental.
  It is worth another look if the Durable Objects ever move out or Cloudflare offers preview URLs for Workers that have them.

- **Desktop apps and dev tools I built; Tend cooking; no VibeLog, Strollz or Scribe sites** (owner, 2026-12-02: "add tend to the list on n8builds.dev for whats cooking and i want to add pulse and the traybay to n8builds also and have scribe be not just tools i build but desktop applications ive built and then the other tools that ive built, my dev environment tools ive built that i rely on daily ... and then maybe some articulation of what my philosophy on coding is with these tools ... i dont want to host vibelog on n8builds neither scribe with scribe.n8builds we can keep the builds page for scribe and i dont want to see a strollz page").
  These supersede round 9's "Tools I've built everywhere" where they differ.
  **"Apps and tools I've built"** is the Loadout part's heading on /loadout and the homepage Loadout, and its footer link; its anchor stays `#tools-i-built` for old links.
  The /loadout pill and both side rails say the shorter **"What I've built"** ("My builds" where the gutter is tight): the full name did not fit the rail's gutter at 1536px.
  It has two groups: **"Desktop apps I've built"** (`#desktop-apps`): Scribe's row, then Pulse and Traybay as the same cards /builds shows (`DesktopAppCard` in `components/builds/DesktopBuilds.tsx`, with what runs on each system), so both are on the homepage; and **"Dev tools I rely on daily"**: pass-env, release-kit, devguard, demo-kit and my dotfiles (one wide card holding the command guard and trash, each linked into the repo; agent-lock was a third until the owner retired it on 2026-12-23, so don't list it again).
  Only tools with public source are listed (checked with `gh repo view` on 2026-12-02); each card's line is from its README.
  Left out: gpu-run (in the dotfiles too, but not a daily tool) and the Homebrew tap (how pass-env and devguard install, not a tool of its own).
  demo-kit and the dotfiles joined the build log (`data/logBuilds.ts`, tiles from `scripts/gen-tool-tiles.mjs`).
  **How I build** (`buildPhilosophy` in `data/loadout.tsx`) sits over the dev tools: a few first-person sentences drafted from the native-first and build-in-public posts and the tools' READMEs, **a draft waiting for the owner's approval**.
  /builds's group is "Desktop apps I've built" (was "Desktop builds"; `#desktop-builds` stays), and every build page's back link says so; Scribe's goes to `/loadout#desktop-apps`.
  The build log's filter has a **Desktop apps** chip (Scribe, Pulse, Traybay), before Tools.
  **Tend** is on What's cookin' (`/upcoming` and the homepage) under a new group, "For the people you love", with waitlist slug `tend` (no migration: slugs are checked by the app), its landing page https://tend.n8builds.dev, its public repo, and a picture of its landing page; the build log follows its repo.
  Tend's landing page does not link back to `/upcoming?interest=tend#tend` yet; that is a change in the tend repo.
  **VibeLog** is no longer kept in `hiddenBuilds`: it is not hosted here at all (`/builds/vibelog` still redirects to the Lab). Nothing on the site links to vibelogs.dev, strollz.n8builds.dev or scribe.n8builds.dev (checked in the code and on the live homepage, blog posts and sitemap); Strollz and VibeLog stay followed in the log for the totals only, never named, as since 2026-11-26.

- 2026-12-08: Traybay 0.9.0, the rename release, is out from n8watkins/traybay (renamed from n8tray; GitHub redirects the old address). Its installer is `Traybay_0.9.0_x64-setup.exe`, so the "installs as N8 Tray until the rename release" wording, the old-name download note and the n8tray links are gone: the build page and its download now use `n8watkins/traybay`, and the page says Traybay was called N8 Tray until 0.9.0. Earlier entries above describe the state before this and are left as written. The "Tauri 2 · Preact" stack row and "native app coming" are unchanged: 0.9.0 is still the Tauri app.

- **Slint attribution badge on the Pulse and Traybay build pages, and on Scribe's** (owner, 2026-12-08): the apps use Slint under its Royalty-free Desktop, Mobile, and Web Applications License 2.0, whose section 2(b) asks for the Slint attribution badge on a public webpage, preferably where the binaries can be downloaded.
  Each build page shows a quiet "Built with" row (`components/builds/BuiltWith.tsx`), set per build with `builtWith: ['slint']` in `data/builds.tsx`.
  Scribe's page shows it too, although its native Windows interface is not shipped yet: the page already says so ("Native app coming (built with Slint)"), and the app people install is still the Tauri one.
  The image is Slint's own `MadeWithSlint-logo-dark.svg` (the variant for dark backgrounds: a white pill with dark text; this site is dark-only), copied byte for byte to `public/third-party/` from https://github.com/slint-ui/slint/tree/master/logo and shown unoptimized (Slint's logo README: "All logos are licensed under CC-BY-ND-4.0", so no changes; the license text itself links the whitebg PNG, the same artwork on a fixed pill).
  It links to https://slint.dev. This is the place that records third-party image assets: add any new one here with its source and license.

- **Scribe is Windows only** (owner, 2026-12-13: "change the scribe page to say windows only now").
  Scribe's build page, cards and homepage rows say "Windows only" the way Pulse's and Traybay's do (`availableOn` in `data/builds.tsx`): the tagline reads "Speech-to-text for Windows", the page shows one "Windows only" chip, and a Mac or Linux visitor is told "You're on macOS. Scribe is Windows only." with only the Windows download linked.
  There are no Mac or Linux downloads: `/download/scribe-mac`, `/download/scribe-linux` and `/download/scribe-deb` are gone (they answer 404), and the Mac and Linux wording in the entries above is superseded.
  The homepage and Lab rows lead with "Download for Windows" on Windows and with "Full story" anywhere else, with the line "Scribe is a desktop app for Windows."; the Windows download stays offered to every visitor.
  Windows still installs the Tauri app, and "native coming" is not claimed until a stable release ships it.

- **Hero portrait is 190px across on phones, on both sites** (owner, 2026-12-13: "190px"): n8builds.dev and portfolio.n8builds.dev now show the same portrait size on a phone.
  Here the ring box is 196px (the photo is 190px inside its 3px border) from 360px wide to below `md`; it was 128px.
  Below 360px the box is 176px (photo 170px) so the hero does not crowd a 320px screen.
  From `md` up nothing changed (144px, 160px from `lg`), and `PORTRAIT_SIZES` in `components/sections/HeroV2.tsx` matches so the served image stays sharp.

## Featured pills, button labels and shimmer (owner, 2026-12-13)

- **Tag pills carry marks for OpenPing and Solara too.**
  His words: "just like how we have the icons for the pills inside the Chrome stuff, I think we should have the same thing for OpenPing and Solara."
  `lib/tagIcons.ts` holds the lookup; a tag with no official mark on the site stays text-only (Kokoro: neither its Hugging Face page nor its repo ships a logo file).
- **The yt-dlp pill shows the YouTube mark in YouTube red, and the Local AI tag is gone from VoiceDock.**
  His words: "yt-dlp should be a YouTube icon" and "remove Local AI".
- **OpenPing's main action says "Host your own" and goes to its install guide; Solara's says "Find your sun window".**
  His words: "Check it out for OpenPing should just be like 'Host your own', and Solara should be like 'Find your sun window'."
  The old "Deploy your own" link is that same guide, so it is no longer listed twice, and OpenPing's landing page is now its "Visit the landing page" link on its build page.
- **No shimmer anywhere.**
  His words: "the shimmer effect is a little bit too common, it's a little bit much."
  The sweep on the three Featured primary buttons and on the release-kit ad's button is removed, and no call to action earns one.

## Loadout hover and the dev setup lists (owner, 2026-12-13)

- **The tech stack items lift and glow on hover and keyboard focus** (owner, 2026-12-13: "there should be some hover effects for hovering over my tech stack").
  This is live on the home Loadout's stacks and on `/loadout`'s stack chips.
  The effect is a 2px lift and a glow in the stack's accent color, using transform and opacity only, so nothing moves around it.
  It is off under reduced motion and does nothing on touch-only screens.
  The shared classes are in `components/ui/hoverLift.ts`.
- **The dev setup picker stays, and each pick can list everything behind it** (owner, 2026-12-13: "if I click on monitor, I want to see everything listed. If I click Claude Code, I'd want to see all of the agents that I use").
  Monitor lists every piece of hardware (The rig and The desk), and Claude Code lists every agent, model and AI tool in the AI kit plus the agent tooling in My dev setup.
  The lists come from `data/loadout.tsx` and `data/stack.tsx`, never typed by hand.
  The chips have the same hover effect, so they also work as a plain hover grid.
  The picker is still preview only (`/preview/sidebar`).

## The games band: a tighter line, and the games' characters as a preview (owner, 2026-12-13)

- **Owner, on the band's line:** "the description could be tighter, a better sell."
  Live on `/`: "Party games on your friends' phones, nothing to install. Share a code, walk into the room and stand in a game's light to play it."
- **Owner, on the characters:** "the n8games section, I'd like to see some of the little [character] icons that we can see when we're trying to play."
  **Owner, on decoration:** "random little assets like the checkers or the robot, as decoration over this part of the section."
  A preview only, on `/preview/sidebar` (`HomePage`'s `gamesDecor`): each game's chip carries the little character that perches on its card on the games site (the cork, the wind-up key, the potato, the card, the fox mask), and the robot and the checkered flag sit by the words.
  They bob gently only while the band is on screen, never under reduced motion, and never cover words, links or the room's clip.
  The cork and the potato are copies of `site/art/fl-cork.svg` and `site/art/fl-potato.svg` from n8watkins/n8-games (MIT, the owner's own art) in `public/games/n8games/props/`; the key, card, fox mask, robot and flag are the n8games page's own pictures in `media/games/n8games/page/`.
- **Owner, on the games site:** the character "is disappearing when we hover over" a game under "Games to play solo", and "Same thing with Who Am I"; the party games "should also have their corresponding icons in the open source section on the bottom."
  Both are on the games site (partygames.n8builds.dev), so they are fixed in n8watkins/n8-games, not here (n8watkins/n8-games#156).
  The cause: a pointed-at card is lifted and tilted, and when the props were placed again meanwhile, its words were measured where they hovered, over the prop, so the prop was hidden until the next placing.

## A desktop app's demo is its real window, built for the browser (owner, 2026-12-12)

- **Owner, 2026-12-12:** "if I make a change to Pulse, how can we keep the web app demo updated? ... this is like a standard. If I'm going to have the same thing with Traybay and Scribe, then it should be able to update accordingly."
  A desktop app's build page demo is the app's own Slint window compiled to WebAssembly at each release and published to `demos.n8builds.dev/<app>/`, not a hand-written React copy.
- The site loads it with one generic loader (`components/builds/demos/wasm/`), driven by the app's `latest.json`; a new release updates the demo with no site change.
  The release's poster shows first.
  On a large screen with a mouse the window loads by itself once on screen and the browser is idle; on a phone, a tablet or with Data Saver it waits for a tap on it or on a feature (about 1.6 MB to download and 6 MB to compile).
  If it fails, the poster stays with a note.
- Traybay is first, on `/preview/builds/traybay` only (the build's `previewDemo`), until the Slint license question is settled; the live Traybay page is unchanged.
  The Pulse and Scribe React demos stay until their packs exist.
- **Traybay's real window is live on its build page** (owner, 2026-12-16, "go public now", relayed by the Traybay session): he relies on reading Slint's Royalty-free 2.0 as covering a Web Application, without asking Slint first.
  The demo moved from `previewDemo` to `demo`; Slint's badge (unmodified) and the Inter credit (SIL Open Font License 1.1, text in `public/third-party/Inter-OFL.txt`) sit right under the demo (`components/builds/DemoNotices.tsx`), and the "Built with" row stays at the bottom.
  Pulse's demo goes live the same way once its pack is published.
- **Pulse's real window is live on its build page** (owner, 2026-12-16, relayed by the Pulse/Traybay session), the same way, from its 0.9.1 pack.
  It replaces Pulse's React copy, whose code, state tests and picture script are gone; the build's features still play the pack's scenes.
  Each app credits only the typefaces its own pack embeds, with that pack's own license texts: a build's `demo.notices.fonts` lists them, Traybay's Inter (`public/third-party/Inter-OFL.txt`) and Pulse's Inter and Space Grotesk (`public/third-party/pulse/`), and a unit test checks every linked file exists.
  Pulse's manifest names the canvas width (380) and no height, so the loader takes the 620 px the page already reserves; the pack should add its height.

## A desktop app's page: identity in the sidebar, a short story and log (owner, 2026-12-16; preview, pending his look)

- **Owner, 2026-12-16:** "the left side of what it is (stack, license, version, source) should all be on the left side, no matter what. As I scroll down I should see Traybay with the icon in a sticky bar ... with a simple download button. Currently the hero is cannibalizing what should be sidebar-only."
  On `/preview/builds/traybay` and `/pulse` only, since Scribe has its own page below (the `desktopLayout` prop of `BuildPageView`), the app's icon, name, one line and a plain Download sit at the top of the sticky sidebar with its stack, license, version and source; below 1024px they head the page and a slim sticky bar (icon, name, Download) takes over once they scroll away.
- "The why and the build should be simpler and on brand": the why is two sentences in his words, the build one line and a few measured figures (the build's `pitch`).
- "The build log is way too long; it should be way shorter, closer to the build.log on the n8builds.dev home page": the homepage's build log card for the one build, beside that month's days (what shipped, how many changes, any release), in a list that scrolls on its own and follows the day picked on the card.
- This is a preview: `/builds/traybay` and `/builds/pulse` are unchanged until he approves it.

## Scribe's page in Cantrip's spirit (owner, 2026-12-16; live since 2026-12-21)

- **Owner, 2026-12-16:** "I just don't like our build page. I like the aesthetics and the delivery of Cantrip's information." Cantrip (cantrip.mistystep.io, a friend's MIT dictation app) is the reference for its calm look and the way it delivers information; nothing of its brand, words, art or assets is used.
- `/preview/builds/scribe` replaces the desktop app layout above for Scribe only (`components/builds/scribe/`, words in `data/scribe-page.ts`): a promise under the name, Download beside Play sample, a "What you said / What Scribe pastes" block with a labelled synthetic sample voice, the live window beside what it does, captioned screens, Ships / Coming / Paused cards, one privacy sentence, a short build log and one closing call to action. Pulse and Traybay keep the layout above.
- **Owner's feedback on it, 2026-12-16:** much wider on large screens (88rem from 1280px, 104rem from 1536px, prose held to a readable measure); the live demo side by side with "What Scribe does", sticky; the feature rows narrower and lighter with no "Show me" buttons: hovering a feature drives the demo ("just hover over it and you'll see what happens"), keyboard focus does the same, and a tap does it on touch, where the demo sits above the list.
- **Owner, 2026-12-16, later:** the page should look like Cantrip "aesthetic-wise". So the preview is warm paper under the site's dark bar, with a serif for headings (Newsreader, OFL, bundled in `components/builds/scribe/fonts/`) and one italic phrase each in a cobalt accent, the site's sans for the rest, hairlines instead of boxes, pill buttons, the demo in a dark panel, and a dark closing band that runs into the footer. Cantrip's own fonts, vermilion and art are not used.
- **Owner, 2026-12-20:** "the redesign is improved but its light themed." The preview is now dark, in the spirit of Cantrip's dark mode, and keeps everything else he liked (the serif headline with its italic accent, the roomy layout and hairlines, the pill buttons, the said/pasted block, the wide layout, the sticky demo beside hover-driven features).
  The page is a cool near-black (#0A0D14) that runs up under the site's bar, the live window's section a shade lighter (#10141C), and the closing band the site's own darker blue with a hairline above it.
  Text is warm off-white (#ECE8DE), body #BDB9AF, small print #9C988E, and the accent a periwinkle (#8EA2FF); all pass WCAG AA on both grounds (the lowest, small print on the band, is 6.4:1). Buttons are light pills; the live window sits in a panel darker than its band with a hairline edge and a faint accent glow.
  The colors live in `components/builds/scribe/theme.ts`.
- **Owner's review of the dark preview, 2026-12-20:**
  - No other background around the live demo: the section and panel colors are gone, and the window sits on the page's color, set apart by its own hairline edge, deep shadow and faint accent glow (`--sd-shadow` on the demo).
  - "What Scribe does" fits on one line from 1024px.
  - The "Inside the app" screenshots section is removed.
  - The demo says it is usable: a small "Try it: this is Scribe, click around." line over it, and the first time it comes into view the window points at its Start button (no focus taken).
  - Every feature row is hands-on: resting the mouse on it (or keyboard focus) still previews it, and a click, tap or Enter sets it up for the visitor to do, with a short prompt beside the control to use and the focus moved there (`components/builds/demos/scribe/coach.ts`). Dictations wait for the visitor's own Start. On a phone the prompt shows in the line over the window, which is scaled down to watch. Export (GitHub backup, Markdown, CSV, JSON) is not hands-on, since the demo writes no files and reaches no service; Notes and export opens Notes.
  - "How it's built" shows each part's mark: Slint and Rust, Rust, whisper.cpp, NVIDIA, SQLite, GitHub Actions (`lib/tech-icons.tsx`, which gains Slint).
  - Voice paste (add Shift to send your voice as an audio file into AI chats and terminals) is listed under "What Scribe does" as "Coming soon", with nothing to try and no demo (`SCRIBE_COMING` in `data/scribe-page.ts`).
- **Owner's third round, 2026-12-20:** the preview is to become the real page "eventually, it's still not there yet"; the live page stays as it is meanwhile.
  - The headline stays "Talk in any app. *It types for you.*" until voice paste ships, as one constant (`SCRIBE_HEADLINE`); Scribe is moving beyond typing, but the page doesn't promise voice before it ships.
  - The live page's facts are back, just under the hero, as one calm strip: what it is, the stack's marks (Slint's first), license, version and last shipped, source. They come from the live sidebar's own source, `lib/build-facts.ts`, so the two can't disagree.
  - Built with: Slint's #MadeWithSlint badge, unchanged, under How it's built.
  - More builds leads with Scribe's sibling desktop apps, Pulse and Traybay, then OpenPing, each card saying why you'd open it (`SCRIBE_MORE`).
  - The build log is the site's own (`components/log/BuildPageLog.tsx`: month cards, the app icon, RELEASE, "Shipped v…"), the newest four, then "See all" on /builds; only published releases count as shipped.
  - What you said / What Scribe pastes is to play with: press play, the words light up as spoken, and the clean text lands in a mock message box when the clip ends. The only text around it is the sample's label ("Sample voice, made by a computer.").
  - "Where it runs" became "How it runs": Windows is the main build (the native app in Slint and Rust; today's download is the Tauri build until 0.22); Mac and Linux get the earlier Tauri build, which every release still ships (.dmg, .deb, AppImage), less tested and not the focus. GitHub notes backup gets no section of its own.
- **Owner's fourth round, 2026-12-21** (he approved the list; preview only, `/builds/scribe` unchanged):
  - The demo is called "a working copy of Scribe": it is a React copy, not the app's own window.
  - The page says the installer is not code signed (SmartScreen warns; More info, then Run anyway), that only copies from the regular Windows setup update themselves, that Mac and Linux are paused, and that dictations are kept 30 days by default.
  - "How it runs" is part of "How it's built", and the Tauri-to-native line appears once.
  - The page's column, the header and the footer share their edges, on this page only: `components/builds/scribe/page.css` widens `--container-site` to 100vw less 7rem, up to 100rem.
  - "More that runs on your PC" replaces More builds: Pulse, Traybay and VoiceDock (no OpenPing), each led by the app itself filling the frame. Pulse and Traybay show stills until they have clips of the app in use; a card takes one through `clip` in `SCRIBE_MORE`.
- No "Voice" tab in the sample block until voice paste ships.
- **The voice paste line, corrected** (2026-12-27; owner, same day: "did you update the build page for scribe as well? explaining how astra is multi modal").
  The "Coming soon" row said the voice goes "into AI chats and terminals".
  That was wrong: a terminal always gets the words, and so does an app that doesn't take files.
  It now says how it works (tap Shift while you talk, and Scribe pastes the recording as a .wav file instead of text) and why it matters (an AI that can listen, like GPT-6.3 Astra, hears how you said it).
  This replaces the wording in the voice paste line of 2026-12-20 above.
  It stays "Coming soon", because the version people download (v0.21.2) can't do it yet.
- **The page for the day 0.22.0 ships, as a preview** (owner, 2026-12-27: "did you update the build page for scribe as well? explaining how astra is multi modal"; pending his look).
  It is at `/preview/builds/scribe-voice`: unlisted, `noindex`, and the page only, with no notes about the preview on it.
  Its address is new because `/preview/builds/scribe` redirects to the live page for good, and browsers remember that.
  It is the live page's own component with one switch on (`voicePaste` on `ScribePage`), so the two can't drift apart.
  - **It waits for two things:** his look, then Scribe 0.22.0 as the stable release (the first one with voice paste, and the first native one).
  - "What you said / What Scribe pastes" can be played both ways: a tap of Shift, on the page's own key or the keyboard's, turns Scribe's pill green, and the recording lands in the message box as a sound file to play instead of the text.
    The keyboard's Shift counts as Scribe counts it (up again within 0.4 seconds, with no other key or mouse button), and only while the sample plays or the focus is in that block; the page only listens, so typing and Shift+Tab are untouched.
    The file is named as Scribe names it, after the first six words: "Okay, note for tomorrow. Email the.wav".
    No AI's answer is shown, because it would be made up.
  - A new section, "Let the AI *hear you.*", says what text leaves out, what multimodal means, that GPT-6.3 Astra is such a model, the three steps, and where it works.
    What it says about a model comes from that model's maker, with the pages listed at `SCRIBE_VOICE` in `data/scribe-page.ts`; it never says or implies that Claude can listen, promises no better answers, and shows no maker's logo.
  - The headline covers both: "Talk in any app. *As text, or as your voice.*"
  - The privacy sentence is no longer absolute: "The audio stays on your PC, unless you paste your recording somewhere yourself."
  - Voice paste is a feature like the others; its row goes up to the sample, since the working copy of the window has no voice paste to show.
  - **On release day:** set `SCRIBE_VOICE_PASTE_SHIPPED` to true, delete the preview's route and redirect its address to `/builds/scribe`, and move the checks of `scribe-voice-preview.spec.ts` into `scribe-page.spec.ts`.
    These lines elsewhere are true only until then and change in the same pull request: in Scribe's entry in `data/builds.tsx`, the solution ("No audio leaves the machine", also the page's description in search), the Privacy note ("the audio is never uploaded"), `stackNote`, "Tauri build, native coming" and the highlights, which need voice paste; and "your audio never leaves your PC" on the homepage and in the Loadout (`FeaturedProjects`, `ScribeToolRow`, `DevSetupShare`).
- **Live** (owner, 2026-12-21): "yes make the preview the real Scribe page".
  `/builds/scribe` is this page now (`components/builds/scribe/ScribePage.tsx`), and `/preview/builds/scribe` redirects to it for good (`next.config.mjs`).
  The look and the words are the ones he approved; the Pulse and Traybay previews are unchanged.
  - Its facts have one source: the preview's own copies of the reason, the stack details and the v0.21.2 log line moved into Scribe's entry in `data/builds.tsx`, so the page, its Markdown version, the build log and the cards say the same.
  - Corrected on the way: the Windows installer is not code signed (only updates are signed), history is kept 30 days by default, and many dictation tools, not all, stream your voice to the cloud.
  - The Markdown version, metadata and structured data (`SoftwareApplication`, `windowsAppJsonLd` in `lib/seo.ts`) describe the app people download today, and announce neither the native beta nor voice paste.
  - Every anchor of the old layout still lands somewhere; `#process`, whose notes are gone, lands on the parts under How it's built.
  - The old layout's Scribe-only pieces (the wide demo stage, the four app stills and their capture script) are removed.
- **Live with voice paste, from the day Scribe 0.22.0 is the stable release** (owner, 2026-12-28, after seeing the preview): "yes make it the real page once 0.22.0 is out".
  `/builds/scribe` is the page of the preview above, and `/preview/builds/scribe-voice` redirects to it for good.
  - One page and one set of words: `SCRIBE_VOICE_PASTE_SHIPPED`, the `voicePaste` switch and the "Coming soon" row are gone.
    Voice paste is one of Scribe's features in `data/builds.tsx`, with an `href` to the sample it is tried on, so the page and its Markdown version list the same seven.
    What the download is has one source too: `stackNote` in the same entry.
  - What the site says about privacy: Scribe never uploads audio, and a recording leaves the PC only when you paste it somewhere yourself.
    Nothing says any more that the audio "never leaves" the PC; the short places (the homepage, the Loadout) say that it runs, or that speech becomes text, on your own PC.
  - The Windows app is called native, and the Loadout no longer names Tauri in the Local-first stack or Scribe's dashboard under Vite: both were there for the earlier Tauri app.
  - The unlisted case study (`/preview/case-study/scribe`) is true of 0.22.0 as well, and its code links point at that version.
    What changed there: a phrase that reaches 25 seconds is cut at its quietest moment, the clipboard is held at least 400 ms, another program's read no longer counts as the paste, and text that no app reads stays on the clipboard.

## Case studies for some builds, Scribe's first, as a preview (owner, 2026-12-16; pending his look)

- **Owner, 2026-12-16:** he wants "for some of the projects for n8builds to have this explanation of what we did in this project that was interesting ... a true case study ... this level of thought", after a page that tells one real problem well with a small flow diagram in the middle (the idea only: that site's code, layout, styling and wording are not used).
- Scribe's is at `/preview/case-study/scribe`: unlisted (`noindex`, linked from nowhere), in the site's own look, and it reads as the real page, with no preview notes on it.
  It says what Scribe is in two lines, runs Scribe's live demo (the same one as `/builds/scribe`), then tells two problems from Scribe's own code and history: having the text ready when you let go (phrases cut at pauses while you talk, and why the pause went from 350 ms to 3 s), and putting your clipboard back only once the app has read the paste (delayed rendering, issue #105 and pull request #108).
  Each has why it's hard, what was tried first, what was built, a diagram and what it costs; every number is from Scribe's repository and true of its latest stable release (0.20.0), with the sources listed in `data/caseStudies/scribe.ts`.
- The diagrams are drawn by our own code from data (`components/case-study/`): left to right from 1024px, top to bottom as an indented outline below it, readable untouched; a yes or no at a question lights that path and says what happens at its end.
  Colors mean something: cyan is a question and the reader's path, green an end that goes as planned, amber a fallback.
- A second case study is a data file in `data/caseStudies/` and a line in its `index.ts`; no new code.

## Pages for coding agents (2026-12-16; /agents unlisted, pending the owner's look)

- **A page and plain-text files so people can point a coding agent at his open-source tools** (owner's brief, 2026-12-16, after Misty Step's llms.txt and "Build with an agent" card).
- `/llms.txt` is a plain-text map of the site in the llms.txt form: the three dev tools with agent guides first (pass-env, devguard, release-kit), then every build, his other open-source tools, the notes and the contact.
  It is generated from the same data as the pages (`lib/agents/llms.ts`), never kept by hand, and revalidates like /blog.
- Each of the three tools has a Markdown setup guide for coding agents at `/agents/<tool>.md` (`lib/agents/guides.ts`): what it is for, when to use it and not, requirements, install, first use, how to check it worked, the rules an agent must follow, and links.
  Every command in a guide comes from the tool's README or its `--help`, checked on 2026-12-16; a guide says the README wins when they disagree.
  pass-env keeps its credit: his fork of a tool created by Phaedrus Raznikov at Misty Step.
- Every build page has a Markdown copy at `/builds/<slug>.md`, from the same `data/builds.tsx` entry (`lib/agents/build-markdown.ts`), with the page as its canonical link.
  `worker/missing-file.js` lets these dotted addresses through to Next.
- `/agents` is for people: one prompt per tool with a Copy button, a link to the guide, and a small Copy menu (Copy link, Copy as Markdown, View as Markdown, Open in ChatGPT, Open in Claude).
  "Open in" links pass only the guide's public address and a short prompt.
  It is **not linked** from the navbar, the homepage or the footer, and is `noindex`, until he has seen it; the guides and llms.txt are public at once.
- The Copy menu is ready for the build pages behind `BuildPageView`'s `copyMenu` prop, which stays off.

## The hero's light goes down the page, and dots stay in the footer (owner, 2026-12-16; preview, pending his look)

- **Owner, 2026-12-16**, on a homepage redone in moving dots (pull request 359, held back): "you went too far", "I kinda like the hero section we had but we could move this idea to other parts", and "reverse engineer a style from what we already had on n8builds and maybe enhance some of what we have that is generic".
- So `/preview/wire` is the live homepage, hero untouched, with two additions.
  Each main section's heading (The Lab, N8's Notions, People I follow, My Loadout) gets the hero loop's wire under it, and the same light runs round the icon and along the wire once, when the heading is scrolled to.
  The footer ends in slow, dim currents of dots, drawn by Misty Step's Manaburn field (MIT, `lib/manaburn/`).
- The sub headers had it too at first; the owner found the underline and shimmer overapplied there (2026-12-16), so they are as they were.
- **Hover effects, picked by the owner over two rounds (2026-12-16):** links to a full list lift off a lit edge (`LitButton`); the Tech for Pros template tabs have a frame that springs to the picked one and icons that play (`PlayTabs`); a tool card's light goes round it once and sets off its icon (`ToolCardLights`; on a touch screen, once when it is scrolled to).
  The footer's dots have something alive in them, and a small switch for who: the dino (first), the n8 logo or a loose light (`LiveDots`).
  Dropped: the school of fish, the rocket, dots alone, and pictures that break into dots.
- The moving dots are credited in view, beside the switch, to Manaburn and Misty Step with links to both (the owner asked for the credit).
- **`/preview/components`** shows the site's own components running, each with a link to its code (see the next section).
- Under reduced motion the wires, icons and dots are still and no light runs.
- This is a preview, at unlisted addresses: `/` is unchanged until the owner approves it.

## The component library, delivered like Manaburn's (owner, 2026-12-20; public at /kit/components since 2026-12-27)

- **Owner, 2026-12-20:** "the /preview compoentns has decent components but i think we need to have it delivered ina similar way" (as Manaburn's library, `manaburn.mistystep.io/library/`), and "my own kit in Manaburn's shape".
  Earlier feedback still holds: "you've been way too opinionated" and "you went too far".
- So the library copies how Manaburn delivers a library, not how it looks.
  It keeps the site's navy, its cyan-to-blue accent, its fonts and its own components; nothing of Misty Step's paper, serif, colors or wording is used.
- One stage stays in view, with the examples listed beside it (since 2026-12-22 one side at a time, see "Its own full screen" below).
- Each example has labeled variations (segmented choices, or a slider where a number matters) that change the real component at once, plus Replay and Reset.
- The address holds what is on screen (`#tabs?tab=Roofing&spring=Loose`), so Copy link shares exactly that view; Back and Forward step through it, a bad value falls back to its default, and an unknown example falls back to the first.
- Keep, Refine or Drop and a note per example are kept in this browser only; the Notes view copies them all as text that says what each vote means and lists each example's settings and link.
- Add to mix pins examples, with their settings, onto one board with its own link.
- Every stage imports the component the site itself uses; prop additions for the variations keep their defaults, so `/`, the hero and `/preview/wire` look the same.
- **Public without the notes (owner, 2026-12-27):** visitors get `/kit/components`, which has no Notes button and no "Your take" panel.
  `/preview/components` is the same library with them, unlisted, for the owner.
  Notes only ever lived in the browser they were written in, so no visitor could see his, and his are still there.

### Its own full screen (owner, 2026-12-22)

- **Owner, 2026-12-22:** "give the library its own full screen next".
- The library is a tool that fills the screen: no site navbar, footer or corner live player (`app/kit/components/layout.tsx`), and the page itself never scrolls, only its panels do.
- Its header has the kit's name (back to the cover), a Components / Motion switch, Previous and Next, and Mix and Notes with their counts.
  The list shows one side at a time; switching sides opens the example last looked at there, else its first.
- From 1024px: the list at the left, the stage in all the room between, the settings and "Your take" at the right.
  On a stage wider than 70rem the example is magnified, as browser zoom would, so a button is not a speck on a very wide screen; a pixel setting is then bigger on screen than its number.
- An upright phone has the stage at the top, the settings scrolling under it, and Browse, Previous, Next, Mix and Notes in a bar at the bottom.
  A sideways phone has the stage at the left and the settings at the right.
- An example taller than its stage (a flow diagram on a phone) scrolls inside the stage, so the stage always stays in view.
- Addresses, notes and the mix keep their format and storage keys, so old links and saved votes still work.

### Buttons, waits and errors (owner, 2026-12-21; in the library, pending his picks)

- **Owner, 2026-12-21**, after a comparison with Manaburn's list of components: "yes, start with the buttons and the loading and error states".
- Seven new examples: Main button, Empty result, Not found, Press, Sending, Wait and recovery, Block progress (`components/kit-parts/`).
  No real page uses them until he marks them Keep; each one kept then replaces what the site has today in its own change.
- **Not found is live (owner, 2026-12-22: "I like the 404 page"):** `app/not-found.tsx` shows it with the zero missing, on every missing address of the site.
- Each uses one thing only this site has: the lit edge, the build loop's light, the dino, or the build log's blocks.
- Hover lifts a control off its lit edge, for a mouse only; a press goes down and lights the rim, for a finger, a mouse and the keyboard alike.
- A wait of unknown length (Sending) loops and never shows a percentage; a known amount (Block progress) shows one block per percent.

#### On the real site (owner, 2026-12-22)

- **Owner, 2026-12-22:** "have we applied these buttons to our n8builds", then "can i get a pr to update them".
- **The Main button** is "Get my quote" and the closing "Send me a message"; its secondary kind is "See the full build log", "Read all notes" and "See the full loadout" (`components/ui/SectionButton.tsx`).
  The hero, the product-colored buttons and the cards' own small buttons keep theirs.
- **The contact form, on every page:** one button that sends, waits, and says Sent or Try again, with the build loop's light in the fields' place meanwhile (`components/ContactForm/index.tsx`).
  What was typed stays, and Edit message goes back to it.
  It replaces the bouncing dots, the rocket screen and the confetti, so `lottie-react` is gone too.
- Sending itself is unchanged: the same `/api/contact`, Turnstile check, rate limits and analytics.
- `/preview/new-buttons` is deleted, since the real site has its buttons now.

## A much tighter home page on phones (owner, 2026-12-16; preview at /preview/tight, pending his look)

- **Owner, 2026-12-16**, after johnrush.me: "I like a little bit of a tighter experience for mobile", the home page "dramatically tighter" on phones.
  So `/preview/tight` is the live home page with a `tight:` variant (`app/globals.css`) that applies under 640px only on that page: smaller headings and gaps, card stacks as sideways rails, rows instead of cards (pull request 371).
  From 640px up it is the live page exactly.
- **Round 2, the owner's phone notes (2026-12-17):**
  - The "What I'm working on" Tech for Pros card was clipped on the right at 360px ("become a", "Tech for Pros ta", the Roofing chip, "Get my quote"): "This was better before". The card is back to the live page's phone layout (chips two by two, the form stacked); only the section's heading stays tighter.
  - He likes the Featured rail and the Chrome extensions rows. Each extension row is tighter: a bigger name, and a few words under the whole row instead of the cut-off tagline and the long blurb. His words: VoiceDock "Read any page aloud", TubeVault "Local YouTube downloader", TL;DW "YouTube summaries".
  - What's cookin': one line per app, just a subtitle each (`subtitle` in `data/upcoming.ts`): Feelium "Mood and habit tracker", Pivot "Help when an urge hits", Cutely Ask Me "Cute date invites", Tend "Stay in touch on Signal", KeysReady "Auto shop repair status". Read as each app's name over its subtitle, which fits in full on a 360px phone; the name and subtitle side by side did not fit.
  - The games card wears the n8games site's badge (its title plate, rust red with "n8" in cream and "games" in yellow) in its top left corner, with a pawn, the ghost and the slime climbing on it; "The real room" moves to the top right.
  - People I follow: each person's links on one line as icons alone, all one size (Nick Saraev's YouTube button was wider than the rest), their names still read out; The Pull Request Post's card much smaller (the name, its one line and the buttons).
  - Kun Chen's "Check out how he works" goes to https://www.youtube.com/watch?v=qAfbI1Y8hzk, on the live page too.

## The build log, made short (owner, 2026-12-17; live since 2026-12-22)

- **Live (owner, 2026-12-22: "yes, put the homepage videos and new build log live").**
  `/builds` is round 5 below, and shares `components/log/BuildLogView.tsx` with `/preview/build-log-5`.
  When GitHub can't be read, `/builds` keeps its last good page; only the preview ever shows sample data.
  The list of every build is gone, so the footer links the two build pages nothing else links: "How I built this site" and "How I built my portfolio".

- **Owner, 2026-12-17**, after the heatmap preview at `/preview/build-log-stats`: "the build log is too long for a normal visit"; it needs to be "vertically truncated dramatically".
- He asked for four changes, previewed at `/preview/build-log` (unlisted, `noindex`, linked from nowhere) on the real data and parts.
  `/builds` and `/preview/build-log-stats` are unchanged.
- The build log card's chart and the commit heatmap sit side by side, half and half, from 1024px, and stack below it.
- The stat tiles are gone: one pill under the heading cycles through the figures with a split-flap (departure board) animation, two figures a view.
  It holds still on hover, on focus, in a background tab, off screen and after its pause button; under reduced motion the views cross-fade; screen readers get every figure as a list.
  The live page's three figures (builds tracked, changes and releases in 12 months) joined the pill, so the tile row under the heading is gone too.
- "Builds by latest activity" and "Activity by month" are one list: a search, the kind and build chips as shortcuts (one sideways row each on a phone, builds in latest-activity order), six one-line entries newest first (build, what changed, day), and "Show more" adding ten at a time.
  A day picked on the build log card shows that day's entries in the list.
- Desktop apps and the release-kit ad follow the list, using the shared tighter phone layout (`data-tight`).
- At 390px the page is about 3,400px tall with the footer, against about 15,500px for the live `/builds`.

### Round 3 (owner, 2026-12-20; preview, pending his look)

- **The list:** "we truncated the build log entries. I think it could be wider or centered or something, maybe giving you a little more information about what happened in there."
  Each entry now has the build and day on one line, what changed in up to two lines, and one more line of what happened: the release's note or first patch note, else the day's next strongest changes ("Also: ..."), then how many are left.
  The list is one centered column about 800px wide (heading, search, chips and entries share its left edge), still six entries and "Show more"; a two-column version was dropped for the ragged gaps beside short entries.
  The day's next changes come from the build log itself (`LogEntry.also`, at most two), never for unlisted projects.
- **The split-flap pill:** "the tiles are too small. I want a tile to represent a character ... once it's all there, it's just seamless."
  One character is one bigger tile; on a phone the two figures sit on two rows so the tiles stay readable.
  A settled tile is one solid piece: the split and the darker top flap show only while a letter flips, then fade.
  The hold rules (hover, focus, background tab, off screen, pause button, reduced-motion cross-fade, screen-reader list) are unchanged.
- **The newsletter email, previewed:** the unlisted `/preview/newsletter-email` (`noindex`) shows the email the cron would hand Kit for the latest post, or any post picked from a list.
  It runs the cron's own builder (`renderPostEmail`) on the same Sanity fields, shows the subject, preview text and audience above, and frames the HTML like Kit's Classic template (a 600px white column and Kit's footer, approximated).
  Nothing is sent and Kit is never called.

### Round 4 (owner, 2026-12-21; preview, pending his look)

- **Owner, 2026-12-21**, on round 3: "The build log should be wider. The latest activity is not taking up the full width that I want."
  "I like the idea of this two day streak best ... I don't really like the style. I want something that's like this, but more on point for the design. And maybe there could be some visual indicator for it going to be moving to the next thing."
  "This should be a replication of commits; there should be commits that are private versus commits that I've been working on that are available for projects on the build log, so there's a distinction between private and public. I don't want all this empty space on the commits day by day."
- Previewed at `/preview/build-log-4` (unlisted, `noindex`); `/builds` and round 3 are unchanged.
- **The list** runs the page's full width, on the same edges as the charts.
  From 1024px an entry reads across in columns: build, what changed, what else that day, date; a phone stacks them.
  The builds' chips are one row, with "All N builds" for the rest.
- **The pill** still moves through the figures and holds as before, in the site's own type with an icon a figure.
  Its indicator is its clock: a fill that ends as the next figure arrives and stops when the pill holds.
  Three styles to pick from: a ring of arcs round the icon (`/a`, recommended and at the main address), a panel with bars along its top (`/b`), and a rail of every figure's icon that can be tapped (`/c`).
- **The commit card** counts every commit GitHub credits to him on a main branch in the last 12 months, in two groups by GitHub visibility.
  A day's shade is its private commits; a bright square inside it, bigger with more, is its public ones, so the two differ in shape as well as color.
  The year is two rows of six months, so the days are big enough to fill the card and fit a phone whole.
- **Privacy rule:** only numbers per day leave the server.
  A private repo's name, description, commit messages, or how many there are never reach the page, the logs or a fixture; the GitHub query asks only whether a repo is private (`tests/unit/commit-split.test.ts` guards it).
- **The token:** the numbers depend on what the Worker's `GITHUB_TOKEN` may read.
  When it sees no private commits the card says it counts public repos only; `data-commit-scope` on the card says which reading it is (`all`, `partial`, `public`, `followed`).

### Round 5 (owner, 2026-12-21; live since 2026-12-22)

- **Owner, 2026-12-21**, on round 4: "I don't like the changes you've made to the commits. What I want to do is display my activity on private commits, and I want there to just be a color differentiation between private commits and public commits. So I don't mind the legend on the bottom."
  "I think that it being as tall as it is for the year is a bit much. Maybe we could just do it for six months, and then we can make it so that the other one on the left is not as tall."
- Previewed at `/preview/build-log-5` (unlisted, `noindex`).
  The width of "Latest activity" is undecided and stays as in round 4; the pill is round 4's ring until he picks.
- **Color:** green (`#10b981`) is public, blue (`#3b82f6`) is private, and a day with both is split, green over blue, by how much of each it had.
  Brighter is busier, in three steps; a dimmer fourth made the two too alike.
- **Six months** to the day, in one row of weeks, and both cards the same height (about 300px beside each other).
- **What is counted:** GitHub contributions, so the card says contributions, not commits: commits on a main branch, pull requests, issues, reviews and new repos.
  His GitHub profile shares private work as an anonymous daily count, so private is the day's total less its public rows, and the token needs no wider access.
  The private part can't be split into commits and the rest, so it is never called commits.
- **Sources:** GitHub's API first, checked against his public contributions page, which stands in when the API's totals leave private work out.
  When GitHub's counts can't be read, the card is the log's own public commits and says so.
  `data-activity-counts` (`all`, `public`, `commits`) and `data-activity-totals` (`api`, `page`) on the card say which reading it is.
  Turning off "Include private contributions on my profile" on GitHub would end the private counts here too.
- Round 4's privacy rule stands: only numbers per day leave the server (`tests/unit/contributions.test.ts`).

## N8's Notions: posts open fast, and the band becomes a newsletter (owner, 2026-12-17)

- **Owner, 2026-12-17**, on the homepage's N8's Notions band and the blog: "we can't see how many articles we have, it doesn't feel like a true upsell. I want it to be a newsletter people can be engaged with. 'Read all notes' makes it feel not like a blog. I want to be able to go to the blog instances much quicker; assess if they are loading quickly, they seem to not be."
- **Speed (a fix):** opening a post from `/` or `/blog` reloaded the whole page on most taps.
  Sentry's wrapper round the Worker's cached entrypoint dropped every browser header once OpenNext had swapped the global `Request`, so Next answered client navigations and prefetches with full HTML (`worker/edge-cache.js`, `forCache`).
  Fixed in pull request perf/blog-speed, with the before and after numbers in its body.
- **Newsletter band (taste, preview only):** the redesign is at the unlisted `/preview/notions`; `/` keeps the live band until the owner picks.
  The newsletter itself (Kit, double opt-in, one email per new post) is already live since 2026-12-03 and is reused as it is.
- **Leaving the homepage (a fix, 2026-12-17):** on a throttled phone a tap from `/` took 3-6 s to show the next page, against about 0.6 s from `/blog`.
  The cause was the main thread: looping animations (most of them SVG, off screen or in the closed mobile menu) restyled the long page every frame, and Sentry's SDK downloaded and started up right as the visitor tapped.
  Rules from now on: a looping animation holds still when it is off screen, in the closed menu, or once a link to another page is tapped (`lib/offscreenAnimations.ts`); Sentry loads only after 5 s without input (`lib/sentry/lazy.ts`); a page-specific font is not preloaded on a shared dynamic route.
  The before and after numbers are in the pull request perf/home-leave-quick, and `tests/e2e/home-leave.spec.ts` guards the animation rules.

## The Loadout on a phone, round 2 (owner, 2026-12-17; /preview/tight, pending his look)

- **Owner's phone notes, 2026-12-17**, on the Loadout at `/preview/tight`:
  the AI kit's dino game needs sound that can play, with a visible control (off by default, a clear on/off switch, remembered);
  the dino walked across empty space where it should jump onto the tiles, and on a phone its head was cut off with no room to jump;
  on a phone the AI kit is two rows high, with the extra tools spread over them;
  less description under the tech stacks and "Apps and tools I've built", and Scribe in one line;
  Pulse and Traybay get what Scribe has: the app at work and "Try it out" / "Preview before you download";
  "Dev tools I rely on daily" tighter, the dotfiles card's benefits as short points instead of its three parts, and every dev tool card the height of dotfiles;
  "Take it with you" tighter.
- **Everywhere (live too):** the dino only stands on a tile, and every gap is crossed in a hop that leaves the row (`components/features/dino/physics.ts`).
  The game's toggle is a labelled switch ("Game sound": a speaker, the word Sound where the panel has room, and a switch that slides and lights up), still off by default and remembered; on an iPhone it plays even with the ring/silent switch on (`navigator.audioSession`).
- **Under 640px on `/preview/tight` only:** the AI kit is two rows (AI agents and tools, then the dev stack) with 92px over the top row, room for the dino's highest hop under the scoreboards.
  The Loadout parts' lines are shorter, the tech stacks show names only, Scribe is one line with an icon-only download, Pulse and Traybay show a picture of their window and "Try it out" (their page, where the live demo runs), and the dotfiles card lists what it does as three checked points.
- **Still to do:** a clip of Pulse and of Traybay at work, like Scribe's tour; until then their cards show a still of the real window.

## The contact sheet fits a phone, and the template offer is gone (owner, 2026-12-17)

- **Owner, 2026-12-17**, on the contact panel: "I like the pop up on the contact button, but on mobile it should fit the full height without me having to scroll to send it, so take away some of the filler text or make it smaller so that it fits."
- On a phone (under 640px) the sheet, from its heading to Send, fits without scrolling, with the keyboard down, at 390x844, 360x740 and 375x667.
  To get there the intro lines (the Tech for Pros and streaming links) are left out on a phone, the heading is smaller, the message box is shorter, and the spacing is tighter.
  Text stays at 14px or more and every field and button at 44px or more.
  The wide panel is unchanged.
- **Owner, 2026-12-17:** "honestly I kinda want to just remove that; if they want it they can find it, it's open source."
  The footer's template offer ("Don't have a site? Use mine as a template", with Personal site, Developer portfolio and "How the site is built") is removed from every page.
  This replaces the 2026-12-12 decision that moved it from the Lab to the footer.
  The footer's "Source on GitHub" and "Developer portfolio" links stay.

## Pulse and Traybay show their tours on the homepage (owner, 2026-12-20; preview at /preview/app-tours, pending his look)

- **Owner, 2026-12-20**, on the live homepage: "I see the video for Scribe, I don't see the video for Pulse and Traybay", then "yes put pulse and traybay videos on the homepage in a preview".
- `/preview/app-tours` (unlisted, `noindex`) is the live homepage with Pulse's and Traybay's cards showing their tour clips above their names at every width, the way Scribe's row shows Scribe: the full 16:10 clip, muted, looping and inline, loading nothing but its poster until it is on screen, pausing off screen, with its pause button, and only the poster under reduced motion.
  `/` is unchanged; making it live is HomePage's `appTours` prop on `app/page.tsx`.

### Round 2: only the app, filling the frame (owner, 2026-12-21; live since 2026-12-22)

- **Owner, 2026-12-21**, on Scribe's homepage video: "the entire component is the video and it's full screen. I like that ... I'm previewing the app", and "I don't want extra space."
  Then, on new Pulse and Traybay clips that show only their windows: "yes, build the homepage preview with these videos".
- **The rule for app videos:** the video is the app's own window, edge to edge at its own shape, with no bars, stage, padding, caption or feature list.
- `/preview/app-tours-2` (unlisted, `noindex`) is the live homepage with the three desktop apps as one block (`components/sections/DesktopAppsClips.tsx`).
  From 1024px, Scribe sits over Traybay on the left and Pulse's tall window fills the right, both sides ending level; from 640px Scribe runs across the top with the other two at one height under it; a phone stacks them.
- **Live (owner, 2026-12-22: "yes, put the homepage videos and new build log live"):** the three videos are the homepage's own desktop apps.
  `/preview/tight`, `/preview/app-tours` and `/preview/sidebar` keep theirs.

### Round 3: more room, one video at a time (owner, 2026-12-22; preview at /preview/app-turns, pending his look)

- **Owner, 2026-12-22**, on the live section: "its a little cramped with 3 mouses moving around in the same way", then, on the proposal: "I like the idea of extra room and then having the video play one at a time for a starting point".
- `/preview/app-turns` (unlisted, `noindex`) is the live homepage with only this section changed (`components/sections/AppTurns.tsx`); `/` is unchanged.
- **One at a time:** Scribe, Pulse, Traybay, then round again.
  Each plays through once, rests on its still for 1.2 seconds, then hands over; the two that rest show their stills, slightly dimmed.
  Pointing at an app, tapping its video or moving keyboard focus to it gives it the turn, and the round goes on from there.
  On a phone the app in the middle of the screen has the turn.
  One "Pause videos" button holds the whole round.
- **More room:** each app keeps its video, name, one line, its download and a "Full story" text link; Star and GitHub are left to the app's own page.
  All three sit in one block from 1280px, where Scribe and Traybay are wide enough to read; under that Scribe takes the full width with the other two level beneath it.

### Round 4: a row for each app, and its demo up front (owner, 2026-12-22; preview at /preview/app-turns-2, pending his look)

- **Owner, 2026-12-22**, on round 3's `/preview/app-turns`: "there's not enough space between them and I feel like the Pulse one is too big. I want more commentary on it, and the full build also has full preview you can interact [with], which we should be advertising for each of these."
- `/preview/app-turns-2` (unlisted, `noindex`) is the live homepage with only this section changed (`components/sections/AppTurnsRows.tsx`); `/` and `/preview/app-turns` are unchanged.
- **Space:** each app has a row of its own, its window on one side and its words on the other, changing sides from row to row.
  The rows are 144px apart from 1024px, 112px from 640px and 96px on a phone (56 to 64px in round 3).
  Under 1024px Scribe's wide window takes the full width with its words under it.
- **Sizes:** Pulse and Traybay show at one width, so at one scale: 340px at 1440 (Pulse was about 450px), and never over 380px, their windows' real width, beside their words.
  From 640px up Pulse's window covers less of the screen than Scribe's.
  On a phone the two are 280px wide and centered; at full width Pulse was still the biggest thing in the section.
- **Words:** what the app does, why I built it and what the clip shows, in sentences, no bullets.
- **The demo leads:** "Try it in your browser" is each app's main button, on every system, and lands on the live demo itself (`#live-demo` on the three build pages).
  The Windows download is the quieter second, and "Full story" is gone because the main button leads to the same page.
- **Turns:** as in round 3, but the turn also follows the page on wide screens, as one screen holds one or two apps: the one that comes to the middle takes it, and the round goes round those well on screen.
  The one pause control sits beside the name of the app that is playing, at every width; paused, each app shows Play.

### Round 5: shorter words, better buttons and a star (owner, 2026-12-22; preview at /preview/app-turns-3, pending his look)

- **Owner, 2026-12-22**, on round 4's `/preview/app-turns-2`: "this is an improvement", "I think the copy is a bit long and I think we can have better buttons", and "I definitely want a GitHub star button for each of these".
- The rows, sizes and turns are round 4's; `/preview/app-turns-2` keeps its longer words and its own buttons.
- **Words:** one line on what the app does and one or two short sentences on why, 40 words at most; what the clip shows is left to the clip.
- **Buttons:** the site's Main button for all three actions: "Try it in your browser" in blue with the light always going around it (owner, 2026-12-22, after trying white in words: "I take it back, I think I like the light going around it"), then Download and Star (secondary), with the live star count once a repo has stars.
  Download and Star sit side by side under the first where the words are narrow, and all three share a line where they are wide.

### The contact panel: a white Send, and its heading on one line (owner, 2026-12-22, live)

- **Owner, 2026-12-22:** "I think white looks better when we want to send a message in the popup", and "this copy needs to be one line: Want to work together or follow the build?".
- "Send message" is the Main button's white kind (`kind="white"`); the button on the page that opens the panel stays blue.
- The panel's heading is one line at every width.
  The homepage's closing band is one line from 1024px; on a phone it keeps two, as one line there would shrink a section heading to body size.

### Round 5 is live (owner, 2026-12-23)

- **Owner, 2026-12-23:** "do the app turns 3 for apps and tools I've built".
- The homepage's "Apps and tools I've built" now shows round 5's rows (`components/sections/AppTurnsRows.tsx`).
- `/preview/app-turns`, `/preview/app-turns-2` and `/preview/app-turns-3`, the code only they used and the one-block layout (`DesktopAppsClips`) are removed.
- `/preview/app-tours-2` still answers and shows the live page.

_Note (2026-12-23, owner approved "remove replaced previews"): the previews whose design is live or was replaced by a later round are removed: `/preview/build-log`, `/preview/build-log-4`, `/preview/build-log-5`, `/preview/build-log-stats`, `/preview/app-tours`, `/preview/app-tours-2`, `/preview/newsletter-email` and `/preview/newsletter-email-2`, so none of those addresses named in this file answers any more._
_`/preview/sidebar` stays, because the slim Lab, the slim extension cards, the dev setup picker and the games' characters are not live; its three equal desktop apps, replaced by the live rows, are gone._
_The three round-two email designs stay in `lib/newsletter/issue.ts`, since `POST_EMAIL` can still name them, but no page shows their Kit templates now._

## Streaming is hidden for now (owner, 2026-12-23)

- **Owner, 2026-12-23:** "let's just remove the twitch and youtube streaming displayed for now... just disable it from being displayed, I have both those channels though so don't delete that".
- One switch, `STREAMING_SHOWN` in `lib/streaming.ts`, is `false`; set it to `true` to bring it all back.
- Hidden: the streaming socials, the navbar's live Twitch link, the footer's "Live" link, the corner player and its polling, the player on the n8builds build page and the privacy page's paragraph about it.
- `/live` keeps working, is `noindex`, and Twitch leaves the structured data.

## The card claims a free site (owner, 2026-12-23)

- **Owner, 2026-12-23:** "it shouldn't say quote, it should say claim your site".
- Tech for Pros offers a free website for service businesses ("Claim your free site" on techforpros.com), and the homepage card says the same: an email field and "Claim my free site".
- After sending: "Got it. I'll email <address> myself, usually within a day.", and a link to techforpros.com's own form through the counted short link (`/techforpros?from=hero&to=contact`).
- The email to the owner is "Free site claim: <address>"; it goes to the same inbox, and the visitor still gets no auto-reply.
- No visitor or owner wording says "quote"; `/#quote`, `/?inquiry=techforpros-quote` and the API kind `techforpros-quote` keep working, and `/#claim` is added.

## A moving background (owner, 2026-12-23, live)

- **Owner, 2026-12-23:** "I kinda want some movement in the background in general, or a slight change in background".
- From two previews, calm and stronger, he picked **"stronger"** the same day: the homepage's glows are brighter, drift further and shift color (`components/DriftingGlows.tsx`).
- The preview had a little violet in it; live it is indigo, for the "no purple" rule above.
- No particles, dots or patterns: an earlier dots background "went too far".
- They move by transform and opacity alone, hold still off screen, and never move under reduced motion.
- They move only on a computer that keeps up (`lib/keepsUp.ts`); a slow one, or a phone saving its battery, gets the same glows standing still.

## The trade picker's icons play on the home page (owner, 2026-12-22)

- **Owner, 2026-12-22:** "where are the pool hvac landscaling and roofing animations not included".
  They had picked them on 2026-12-16 ("Tabs with icons that play") and only `/preview/wire` had them.
- `PlayTabs` is now the only picker in `TemplateCarousel`: the frame springs to the picked trade, and its icon plays when it is picked, pressed again, pointed at, or when the slide moves on by itself.
  Under reduced motion the icons are still.

## /builds: one column in the latest activity, and every app in a carousel (owner, 2026-12-23, live)

- **Owner, 2026-12-23** (dictated): "for the latest activity in the .builds I think this content should be indented slightly, and the two columns for the title and the bullets for description should be one column.
  I'm ok with it being slightly taller if we can fit the title to be in one line.
  Also I think Show more should be centered not left aligned."
- From 640px an entry is its icon, its build, one column of what changed (the title, then its lines) and the date; the row is indented from the list's edge; "Show more" is centered.
  A title that does not fit one line wraps and is never cut.
- **Owner, 2026-12-23:** "the desktop apps I've built at the footer should not just be desktop apps but should be a carousel going through all my applications, kinda like on portfolio, but instead it can be a list of 3 as we move through them."
- The group at the foot of /builds is "Apps I've built": every build in `data/builds.tsx` but the websites, three at a time from 1024px, two from 640px, one on a phone with the next peeking in, a page every 7 seconds (`components/builds/AppsBuilt.tsx`, `AppsCarousel.tsx`).
  It keeps the `#desktop-builds` anchor, so old links still land.
- Order: Scribe, Pulse, Traybay, OpenPing, Portfolio Rank, n8games, VoiceDock, TubeVault, TL;DW, release-kit, Solara (Portfolio Rank and Solara traded places on 2026-12-30).
  The hidden builds (Chrome Extension Launch Kit) have no page, so they are not in it.


## Four small phone changes (owner, 2026-12-23, live)

**Owner, 2026-12-23**, on before and after pictures: "yes to all four".

- **How it's built fits its tab on a phone:** under 640px the hidden tabs take no height, so the box is as tall as the tab shown; from 640px it keeps the height of its fullest tab.
- **Pause on the n8games page's moving clip:** the real room clip at the top gets the game pages' Pause, at every width, and under reduced motion its still gets a Play.
  This replaces the 2026-11-30 call that this clip has no Play or Pause; the homepage's room clip is unchanged.
- **Smaller homepage app clips on phones:** under 640px Pulse and Traybay play an 874px wide MP4 (`scripts/product-clips/phone-clips.sh`), and Scribe its existing MP4 in place of the bigger WebM.
- **No star number under 10:** the Star button stays and shows the count from 10 stars up (`MIN_SHOWN_STARS` in `lib/github-stars.ts`).

## His name in the homepage title, and a second button in the hero (owner, 2026-12-24)

He was offered both, from items 34 and 27 of `docs/audits/2026-12-21-full-analysis.md`, and said yes to both.

- **"Put your full name in the homepage title":** it is "Nathan Watkins builds in public | n8builds" (was "n8builds | Public Builder Lab"), in the browser tab and the share cards, so people searching for him find the site.
  The portfolio's is "Nathan Watkins | Full-Stack Developer", so the two stay easy to tell apart.
  The description names him too.
  The homepage and the site-wide fallback read the same two constants (`HOME_TITLE` and `HOME_DESCRIPTION` in `lib/seo.ts`).
- **"Add a second homepage button, like 'See what I'm building'":** it is for visitors who aren't hiring, and goes down to The Lab on the same page.
  A button with those words was removed on 2026-10-26; it is back because Nathan asked for a second button.
- "Check out my portfolio" stays the main button, first in the row and the only one with the running light.
  The new one is the site's outline button as a pill, with the Lab's flask.
- "Hiring?" belongs to the portfolio button only, so it sits closer to it than the two buttons sit to each other.
- One row with the profiles from 1024px; from 640px the profiles go under the two buttons; on a phone the buttons stack at one width.
  The gaps between the hero's parts are a little smaller on phones, so all of it still fits a 360x740 first screen.

## Recent updates, above the build log (owner, 2026-12-27, live)

- **Owner, 2026-12-27:** "i want ... a recent updates section to n8builds. and things like new games or new projects etc should be things that go there, and the newest thing that i added is the style kit for n8builds and the coldsmoke and lighthouse game".
- **What goes in it:** something new a visitor can open and try, such as a game, an app or a project.
  Changes to things that are already out stay in the build log, which reads them from GitHub by itself.
- **Where:** between "What I'm working on" and the build log, with its own row in the sidebar.
- **How to add one:** an entry in `data/updates.ts` with a clip in `media/updates/` (or a 960x600 picture in `public/updates/`), added when the thing goes online, wherever its own code lives.
  The section shows the newest three by date, so an older one leaves by itself.
  The old "What's new" button went stale because nobody wrote to it, so adding the entry is part of launching something.
- **On a phone** the three were rows with a small picture until 2026-12-30 (below); from 768px they are cards side by side.
- **Live after he saw the preview (owner, 2026-12-27):** "yes, put it on the homepage and fix the n8games page too".
  Its preview, `/preview/updates`, leads to it.

### The games move, and what is new in Scribe is under them (owner, 2026-12-30, live)

- **Owner, 2026-12-30:** "werwulf first, then coldsmoke and lighthouse keeper below it", with the games "moving and working" as they do on n8games.
- Each game plays a short silent clip while it is on screen.
  With reduced motion or a data saver its picture stays.
- On a phone the newest is a whole card and the other two are rows under it; from 768px the three are side by side.
- **"I also want to add scribe update ... like a sub category with some of the features explained linking to the scribe build page":** "New in Scribe" is under the games, with four features and one link, to `/builds/scribe`.
- **"scribe shouldn't be getting the full image displayed there, it should just be a smaller wider card":** it is one low card across the whole width, with Scribe's icon and no video or picture of the app.
- **Coldsmoke says "up to 50 people and voice chat"** (owner: "so that should be more clear").
  Its rooms take 64; 50 is the number he wants said.
- **Live after he saw the preview:** "yes, put it on the homepage".
  The preview, `/preview/updates-2`, leads to it.

## The contact form is a modal in the middle of the page (owner, 2026-12-27, live)

- **Owner, 2026-12-27:** "i want the contact form to not come from the side and isntead be a center modal on web /desktop view".
- From 640px the contact panel sits in the middle of the dimmed page, 540px wide and as tall as the form, and fades in with a small rise.
  This replaces the slide from the right of 2026-12-16; what it holds, how it opens and closes, and its address are unchanged.
- On a phone it is still the sheet that rises from the bottom.
- A window under 752px tall gets the phone's tighter spacing and shorter message box, so Send is in view without scrolling.
  The intro, with its Tech for Pros line, stays down to 656px tall.
- The portfolio's contact panel does the same.

## The games site is at games.n8builds.dev (owner, 2026-12-28)

- **Owner, 2026-12-28:** "it should just be n8games.n8build.dev or games.n8builds.dev something simplier than partygames", then "do it" to the move to games.n8builds.dev.
- Every link here goes to https://games.n8builds.dev, and new ones should too.
- partygames.n8builds.dev stays, and sends its visitors to the same page at the new address, so old links and QR codes keep working.
  How it is set up is in `DEPLOY.md` in n8watkins/n8-games, "The old address".

## Portfolio Rank is featured, and Solara is in What's cookin' (owner, 2026-12-30, live)

- **Owner, 2026-12-30:** "honestly portfolio rank should be in featured, idk if solara deserves to be here anymore", then "solara is officially in whats cookin".
- **Featured is OpenPing and Portfolio Rank**, in the same two cards.
  Portfolio Rank's card plays a clip of two face-off votes, and its button goes to the vote itself.
  This replaces Portfolio Rank leaving the homepage (2026-11-08).
- **The clip is recorded with demo-kit** (`storyboards/portfolio-rank.ts` and `portfolio-rank-phone.ts` there).
  Its votes are answered in the browser, so recording it again never adds a vote to the real ranking.
- **Solara is the third row under "For your habits & health"** and a card on /upcoming, with "Try it now": the planner is open to anyone, and its waitlist is for Pro.
  Its build page stays, and leads back to What's cookin'.
- In "Apps I've built" and "More builds", Portfolio Rank takes Solara's place in the order, and Solara takes a later one.
