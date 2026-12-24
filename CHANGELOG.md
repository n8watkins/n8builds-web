# Changelog

## 1.4.0 - 2026-12-24

Everything since November 2 in one release: a new homepage, app pages you can try, a newsletter and comments, and a move to Cloudflare.

### New

- Lab, Loadout, What's cookin' and Tech for Pros overhaul from the 2026-11-02 previews ([#136](https://github.com/n8watkins/n8builds-web/pull/136))
- N8builds.dev runs on Cloudflare Workers, ready to move off Vercel ([#145](https://github.com/n8watkins/n8builds-web/pull/145))
- N8builds.dev is now served from Cloudflare.
- Feelium joins the upcoming projects and their waitlist ([#147](https://github.com/n8watkins/n8builds-web/pull/147))
- The waitlist is open again for every upcoming project, and its confirm links now work once.
- Instant publish from Sanity and draft previews from the Studio ([#160](https://github.com/n8watkins/n8builds-web/pull/160))
- A privacy policy page for the TL;DW Chrome extension ([#165](https://github.com/n8watkins/n8builds-web/pull/165))
- A privacy policy page for the VoiceDock Chrome extension ([#166](https://github.com/n8watkins/n8builds-web/pull/166))
- A leaner homepage, Featured product clips, and build pages that tell the full story ([#167](https://github.com/n8watkins/n8builds-web/pull/167))
- The build log's monthly totals are now available as JSON at /builds/months.json.
- Rounds 9-12: teaser cards, template stories, deeper build pages, clips in turn ([#168](https://github.com/n8watkins/n8builds-web/pull/168))
- Move the developer portfolio's page to /builds/portfolio ([#180](https://github.com/n8watkins/n8builds-web/pull/180))
- Wren, the AI assistant you can type or talk to, joins Featured ([#183](https://github.com/n8watkins/n8builds-web/pull/183))
- Get new N8's Notions posts by email ([#190](https://github.com/n8watkins/n8builds-web/pull/190))
- Clearer waitlist emails, and a page to choose your projects ([#191](https://github.com/n8watkins/n8builds-web/pull/191))
- Waitlist people hear by email when their project opens, launches or has news ([#195](https://github.com/n8watkins/n8builds-web/pull/195))
- A Games page with every game you can play, each a click from its own site ([#196](https://github.com/n8watkins/n8builds-web/pull/196))
- Follow Nick Saraev, with his Maker School community ([#198](https://github.com/n8watkins/n8builds-web/pull/198))
- A shorter builds list, without Wren and four unlisted projects ([#199](https://github.com/n8watkins/n8builds-web/pull/199))
- Links show each platform's own mark and colour ([#200](https://github.com/n8watkins/n8builds-web/pull/200))
- The n8games page in its own look, with a page for each of its five games ([#204](https://github.com/n8watkins/n8builds-web/pull/204))
- New clips for the n8games pages, recorded on the live site ([#210](https://github.com/n8watkins/n8builds-web/pull/210))
- The stack tiles say how I use each tool and link to the projects that use them.
- The privacy page explains how the portfolio's map uses your approximate city.
- The AWS line in the kit now says how I use it, and Figma is gone.
- The build log has a new card: pick any day of a month to see what shipped, on the homepage and on the build log page. NetTrailers and n8games now count too.
- What's cookin' is down to four projects with new descriptions, and the home page portrait no longer shows a black circle while it loads.
- Show YouTube videos inside posts ([#231](https://github.com/n8watkins/n8builds-web/pull/231))
- Show X posts as tweet cards inside posts ([#233](https://github.com/n8watkins/n8builds-web/pull/233))
- Pulse and Traybay are in the build log, Traybay has its new icon, and Pulse's page takes Mac and Linux requests on GitHub.
- X-style tweet card, text-only switch and YouTube autoplay ([#235](https://github.com/n8watkins/n8builds-web/pull/235))
- Show reading time on posts and cards ([#236](https://github.com/n8watkins/n8builds-web/pull/236))
- Videos play only while in view, and X posts can be shown as comments ([#239](https://github.com/n8watkins/n8builds-web/pull/239))
- A post's share image can now be shown exactly as uploaded, for images that already carry their own text.
- Nick Saraev's picture now shows beside his credits on the n8games pages.
- The n8games page shows the live moves and all seven rooms, with corrected player counts, one credit card for Nick Saraev and a code link for every game.
- Post pages get contents and subscribe rails ([#247](https://github.com/n8watkins/n8builds-web/pull/247))
- The robot and slime clips on the n8games page now show their own moves.
- Sticky title bar, X profile card, source icons and more blog UI polish ([#250](https://github.com/n8watkins/n8builds-web/pull/250))
- Readers can comment at the end of every post ([#249](https://github.com/n8watkins/n8builds-web/pull/249))
- Links to n8builds.dev now show a share card in the n8builds family layout.
- A networking card at /card to save my contact, reach me or send me yours ([#273](https://github.com/n8watkins/n8builds-web/pull/273))
- Tend joins What's cookin', desktop apps and daily dev tools get their own groups ([#274](https://github.com/n8watkins/n8builds-web/pull/274))
- Show a separate image caption, falling back to alt ([#277](https://github.com/n8watkins/n8builds-web/pull/277))
- Start a YouTube embed at the time in its URL ([#278](https://github.com/n8watkins/n8builds-web/pull/278))
- TL;DR box, subtitle under the title, TL;DR and Introduction in the contents ([#279](https://github.com/n8watkins/n8builds-web/pull/279))
- Muted autoplay for the video in an X post card ([#281](https://github.com/n8watkins/n8builds-web/pull/281))
- Share to LinkedIn and email, copy a post as Markdown ([#283](https://github.com/n8watkins/n8builds-web/pull/283))
- Phone versions and a narrow option for images, narrower embeds, smaller wide-screen text ([#284](https://github.com/n8watkins/n8builds-web/pull/284))
- Show the verified check on the Follow on X card ([#286](https://github.com/n8watkins/n8builds-web/pull/286))
- X post video plays without a Referer; option to hide the quoted post ([#287](https://github.com/n8watkins/n8builds-web/pull/287))
- Animated images start in view and respect reduced motion ([#288](https://github.com/n8watkins/n8builds-web/pull/288))
- One command checks a published post in two browser engines ([#293](https://github.com/n8watkins/n8builds-web/pull/293))
- Credit Slint on the Traybay and Pulse build pages ([#297](https://github.com/n8watkins/n8builds-web/pull/297))
- Say what each button does, and take both an email and a phone number ([#300](https://github.com/n8watkins/n8builds-web/pull/300))
- Clearer Save button, friendlier rows and a bigger link to the site ([#301](https://github.com/n8watkins/n8builds-web/pull/301))
- A moving backdrop, the cycling portrait and a two-line Save button ([#302](https://github.com/n8watkins/n8builds-web/pull/302))
- Fit one screen, hero blocks behind, a livelier site tile and a newsletter tile ([#303](https://github.com/n8watkins/n8builds-web/pull/303))
- Lights that race along the grid lines replace the lit squares ([#304](https://github.com/n8watkins/n8builds-web/pull/304))
- The show page matches the card, and the lights are dimmer and behind the buttons ([#305](https://github.com/n8watkins/n8builds-web/pull/305))
- The line lights fade at both ends and glow wider ([#306](https://github.com/n8watkins/n8builds-web/pull/306))
- Smooth, random lights that stay on open grid lines ([#307](https://github.com/n8watkins/n8builds-web/pull/307))
- The n8 mark inside both QR codes, navy modules and rounded eyes ([#308](https://github.com/n8watkins/n8builds-web/pull/308))
- Faster code switch, even spacing, no lights behind the name, cyan icons ([#309](https://github.com/n8watkins/n8builds-web/pull/309))
- Tighter build pages with icons, pictures and a short why ([#311](https://github.com/n8watkins/n8builds-web/pull/311))
- Pulse's build page now has a working copy of its tray panel to click through, on sample data.
- Home page cleanups - no hiring ad, simpler contact form, new Tech for Pros icon ([#313](https://github.com/n8watkins/n8builds-web/pull/313))
- A whole-page sidebar, as a preview at /preview/sidebar ([#314](https://github.com/n8watkins/n8builds-web/pull/314))
- Hover a Pulse feature and the live demo shows it ([#316](https://github.com/n8watkins/n8builds-web/pull/316))
- Sidebar is the home default, indented parts, template offer in the footer ([#321](https://github.com/n8watkins/n8builds-web/pull/321))
- Star the Chrome extensions from their tabs, and a games band preview ([#320](https://github.com/n8watkins/n8builds-web/pull/320))
- A local script that makes the card PDF with phone-number QR codes ([#326](https://github.com/n8watkins/n8builds-web/pull/326))
- Make the redesigned hero the home page hero ([#324](https://github.com/n8watkins/n8builds-web/pull/324))
- People I follow hover, tighter Notions and dev tool lines ([#322](https://github.com/n8watkins/n8builds-web/pull/322))
- Scribe's build page now runs a working copy of its window on sample data, with a dictation you can play.
- Make the party room ad the games band on the home page ([#331](https://github.com/n8watkins/n8builds-web/pull/331))
- Make the phone portrait photo 190px across ([#334](https://github.com/n8watkins/n8builds-web/pull/334))
- Show each tag pill's brand icon beside its text ([#340](https://github.com/n8watkins/n8builds-web/pull/340))
- Tag icons for OpenPing and Solara, new CTA labels, no shimmer ([#346](https://github.com/n8watkins/n8builds-web/pull/346))
- Hovering a tech stack item now lifts it and lights it up in its stack's color.
- The home page's games band says what n8games is in one tighter line.
- Open the card only from your code, with business or personal number ([#345](https://github.com/n8watkins/n8builds-web/pull/345))
- The card's title is now Applied AI Software Developer ([#354](https://github.com/n8watkins/n8builds-web/pull/354))
- The card app's login length can be shortened, and it says it works on a computer ([#362](https://github.com/n8watkins/n8builds-web/pull/362))
- Try Pulse's real panel right on its page ([#361](https://github.com/n8watkins/n8builds-web/pull/361))
- Coding agents can now read every build page as Markdown and set up pass-env, devguard and release-kit from short guides.
- The contact form now slides in from any page ([#366](https://github.com/n8watkins/n8builds-web/pull/366))
- Add a Tech for Pros option to the card app ([#370](https://github.com/n8watkins/n8builds-web/pull/370))
- Commit heatmap and GitHub figures, as an unlisted preview ([#374](https://github.com/n8watkins/n8builds-web/pull/374))
- Preview N8's Notions as a newsletter teaser with the note count ([#378](https://github.com/n8watkins/n8builds-web/pull/378))
- Tighter phone home, round 2: fixes, short subtitles, n8games badge, icon links ([#384](https://github.com/n8watkins/n8builds-web/pull/384))
- A much shorter build log with a flap stat pill and one searchable list ([#387](https://github.com/n8watkins/n8builds-web/pull/387))
- Tighter Loadout on phones, Pulse and Traybay tours; the dino lands on tiles ([#388](https://github.com/n8watkins/n8builds-web/pull/388))
- Preview Pulse and Traybay tour videos on the homepage ([#400](https://github.com/n8watkins/n8builds-web/pull/400))
- Build log round 3 and a newsletter email preview ([#395](https://github.com/n8watkins/n8builds-web/pull/395))
- A front door for the component library at /preview/kit ([#407](https://github.com/n8watkins/n8builds-web/pull/407))
- Component library at /preview/components, delivered like Manaburn's ([#406](https://github.com/n8watkins/n8builds-web/pull/406))
- Three redesigned newsletter emails to choose from ([#409](https://github.com/n8watkins/n8builds-web/pull/409))
- Build log round 4 - full width, new stat pills, every commit counted ([#411](https://github.com/n8watkins/n8builds-web/pull/411))
- The section links as a centered row at /preview/section-row ([#412](https://github.com/n8watkins/n8builds-web/pull/412))
- Try new buttons, waiting and error states in the component library ([#421](https://github.com/n8watkins/n8builds-web/pull/421))
- Give Scribe its new page, with a working copy of the app to try ([#424](https://github.com/n8watkins/n8builds-web/pull/424))
- A clearer newsletter email with a moving header, to look at ([#420](https://github.com/n8watkins/n8builds-web/pull/420))
- Homepage app videos, and build log round 5 with private activity ([#427](https://github.com/n8watkins/n8builds-web/pull/427))
- Keyboard-friendly rows, anonymous action counts, and a lighter homepage ([#433](https://github.com/n8watkins/n8builds-web/pull/433))
- App videos on the homepage, and the new build log ([#434](https://github.com/n8watkins/n8builds-web/pull/434))
- The 404 page has the dino looking for the missing zero ([#436](https://github.com/n8watkins/n8builds-web/pull/436))
- Preview the app videos with more room, playing one at a time ([#441](https://github.com/n8watkins/n8builds-web/pull/441))
- Preview each desktop app in its own row, with its live demo up front ([#444](https://github.com/n8watkins/n8builds-web/pull/444))
- A centered section row, and the new buttons and contact form on the real site ([#445](https://github.com/n8watkins/n8builds-web/pull/445))
- The trade picker's icons play on the home page ([#448](https://github.com/n8watkins/n8builds-web/pull/448))
- One-line contact heading, white Send, and a third preview of the app videos ([#447](https://github.com/n8watkins/n8builds-web/pull/447))
- The sidebar is back on the home page, with a link to the apps I've built ([#450](https://github.com/n8watkins/n8builds-web/pull/450))
- A carousel of every app I've built, and an easier-to-read latest activity ([#455](https://github.com/n8watkins/n8builds-web/pull/455))
- Messages from the portfolio's new contact form reach the same inbox ([#456](https://github.com/n8watkins/n8builds-web/pull/456))
- Every new post waits as a draft until you send it, plus a homepage sign-up ([#453](https://github.com/n8watkins/n8builds-web/pull/453))
- A row for each app, claim a free site, and no streaming links for now ([#457](https://github.com/n8watkins/n8builds-web/pull/457))
- New posts use the digest design, found in Kit by its template's name ([#461](https://github.com/n8watkins/n8builds-web/pull/461))
- Smaller phone videos, a Pause on the n8games clip, and tidier build pages ([#462](https://github.com/n8watkins/n8builds-web/pull/462))
- The homepage's background moves, with soft glows that drift and shift color ([#463](https://github.com/n8watkins/n8builds-web/pull/463))
- Nathan's name in the homepage title, and a second button down to the Lab ([#464](https://github.com/n8watkins/n8builds-web/pull/464))

### Fixed

- Sections and videos show when you jump to them right after the page loads ([#144](https://github.com/n8watkins/n8builds-web/pull/144))
- The page no longer jumps a little in Safari a moment after you jump to a section
- Only one of Featured's clips plays at a time, in Safari too ([#181](https://github.com/n8watkins/n8builds-web/pull/181))
- A featured build's tagline wraps in balanced lines on phones ([#184](https://github.com/n8watkins/n8builds-web/pull/184))
- Run the form spam check only when a visitor starts filling in a form ([#185](https://github.com/n8watkins/n8builds-web/pull/185))
- Stop the "__name is not defined" error in the browser console ([#188](https://github.com/n8watkins/n8builds-web/pull/188))
- Featured's clips keep taking turns when a browser misses a clip's end ([#206](https://github.com/n8watkins/n8builds-web/pull/206))
- The homepage no longer jumps 14px a few seconds after it loads ([#207](https://github.com/n8watkins/n8builds-web/pull/207))
- A phone shows the project its waitlist link ticked ([#208](https://github.com/n8watkins/n8builds-web/pull/208))
- Saved choice is read again, GA loads on busy pages ([#215](https://github.com/n8watkins/n8builds-web/pull/215))
- The old Wren link goes to the portfolio's projects page.
- Links inside X post cards in blog posts are now underlined.
- Tabbing past the build log chart no longer drops keyboard focus when the list was showing a day.
- Cork & Bell's code link on the n8games pages now goes to its folder in the party games repo.
- Tabbing through a picked day on the homepage build log no longer loses your place or lands on a hidden row.
- Traybay is Windows only; Mac and Linux versions can be requested on GitHub.
- None (deploy checks only).
- Keyboard focus no longer drops from the build log card on Safari with reduced motion on.
- With reduced motion on, menus and tabs are focusable the moment they open.
- The Cutely Ask Me card on the upcoming page shows its current landing page.
- Clicking a build card right after the builds page loads now filters the activity every time.
- Links to n8builds.dev and to the n8games game pages show their share picture again.
- Restyle the Follow on X card ([#280](https://github.com/n8watkins/n8builds-web/pull/280))
- Source icons for github.blog and claude.dev links ([#282](https://github.com/n8watkins/n8builds-web/pull/282))
- Copy Markdown uses an address that works on Cloudflare ([#285](https://github.com/n8watkins/n8builds-web/pull/285))
- Warm a post's Markdown copy when it is published ([#289](https://github.com/n8watkins/n8builds-web/pull/289))
- Share cards find their fonts when the asset store has no file ([#291](https://github.com/n8watkins/n8builds-web/pull/291))
- A publish refresh shows the new content on the first try ([#290](https://github.com/n8watkins/n8builds-web/pull/290))
- Animated diagrams restart in Safari when they come back into view ([#292](https://github.com/n8watkins/n8builds-web/pull/292))
- Traybay's page and download use its new name and repo ([#298](https://github.com/n8watkins/n8builds-web/pull/298))
- Pulse is a Windows-only app, with no Mac or Linux request link ([#310](https://github.com/n8watkins/n8builds-web/pull/310))
- Join the Pulse demo's Processor and Memory tiles to their cards ([#315](https://github.com/n8watkins/n8builds-web/pull/315))
- Tech for Pros logo as its icon, and a typed optional topic on the contact form ([#317](https://github.com/n8watkins/n8builds-web/pull/317))
- The sidebar line steps in with the indented Lab and Loadout items ([#325](https://github.com/n8watkins/n8builds-web/pull/325))
- Update ws, glob and terser through their direct parents ([#330](https://github.com/n8watkins/n8builds-web/pull/330))
- Scribe's page, cards and download buttons now say it is a Windows app, and Mac and Linux visitors are told so instead of being offered a download.
- The home page's grid now fades out softly on every side, and its moving lights stay inside it.
- Read the address bar when a filter boundary hydrates, not Next's stale URL ([#351](https://github.com/n8watkins/n8builds-web/pull/351))
- The setup code is easier to type on a phone ([#355](https://github.com/n8watkins/n8builds-web/pull/355))
- The card app opens after you unlock it with your passkey ([#357](https://github.com/n8watkins/n8builds-web/pull/357))
- Scribe's page shows its real latest release and says plainly what goes online.
- Scribe's page lists the native app's stack and says today's download is the earlier Tauri build.
- Contact links tapped while a page is still loading now open the contact form ([#372](https://github.com/n8watkins/n8builds-web/pull/372))
- The floating buttons no longer cover the footer on phones
- Open posts without reloading the whole page ([#376](https://github.com/n8watkins/n8builds-web/pull/376))
- The contact panel opens when the router undoes a tapped #contact early ([#381](https://github.com/n8watkins/n8builds-web/pull/381))
- Its page says updates install at the next start, with Ask me or Off ([#382](https://github.com/n8watkins/n8builds-web/pull/382))
- The contact sheet fits a phone without scrolling; no footer template offer ([#389](https://github.com/n8watkins/n8builds-web/pull/389))
- Keep pages working through deploys, and a comments placeholder ([#393](https://github.com/n8watkins/n8builds-web/pull/393))
- The nightly cross-browser failures (marquee sync, WebKit scroll lock, test assumptions) ([#398](https://github.com/n8watkins/n8builds-web/pull/398))
- Easier-to-tap footer links on a phone, and a /preview/headings page ([#405](https://github.com/n8watkins/n8builds-web/pull/405))
- Clearer ways to reach me, in the closing band and the footer ([#410](https://github.com/n8watkins/n8builds-web/pull/410))
- Take the stand-in picture off the kit's cover ([#419](https://github.com/n8watkins/n8builds-web/pull/419))
- Say what Scribe 0.20.0 changed for users in its build log ([#425](https://github.com/n8watkins/n8builds-web/pull/425))
- The section heading's light no longer stays lit after it has run ([#418](https://github.com/n8watkins/n8builds-web/pull/418))
- Forms and emails say what really happened, and failures raise an alert ([#428](https://github.com/n8watkins/n8builds-web/pull/428))
- Bring outdated pages, search titles and share pictures up to date ([#429](https://github.com/n8watkins/n8builds-web/pull/429))
- Show Opus 5.6, credit Gemini to the right apps, and drop Brevo ([#435](https://github.com/n8watkins/n8builds-web/pull/435))
- X posts inside blog posts show again and no longer depend on X ([#430](https://github.com/n8watkins/n8builds-web/pull/430))
- Tools in the Loadout stay up when you hover their lower edge.
- A blog post with a future date now waits for that date before it appears.
- A style sheet missed mid-deploy is no longer remembered as missing ([#449](https://github.com/n8watkins/n8builds-web/pull/449))
- Record a visit only when it hits an error, and skip repeated checks ([#452](https://github.com/n8watkins/n8builds-web/pull/452))
- List only the agent tools I still use ([#454](https://github.com/n8watkins/n8builds-web/pull/454))
- The kit cover's dots no longer stop when the logo loads early ([#458](https://github.com/n8watkins/n8builds-web/pull/458))
- Portfolio emails name the portfolio, and the privacy page matches how sign-ups work ([#460](https://github.com/n8watkins/n8builds-web/pull/460))

### Faster

- Lighter homepage load on phones (deferred GA and Turnstile, carousel images, hero priority) ([#157](https://github.com/n8watkins/n8builds-web/pull/157))
- Pages load from Cloudflare's edge cache instead of being rebuilt per visit ([#189](https://github.com/n8watkins/n8builds-web/pull/189))
- Six-hour ISR refresh, and refuse other origins' dino stats before Next ([#193](https://github.com/n8watkins/n8builds-web/pull/193))
- 404 file-like paths that are not routes before Next ([#203](https://github.com/n8watkins/n8builds-web/pull/203))
- Game pages' pictures and clips stay cached, and video ranges answer 304 ([#211](https://github.com/n8watkins/n8builds-web/pull/211))
- Small pictures and clips in a post load at their own size instead of enlarged ([#251](https://github.com/n8watkins/n8builds-web/pull/251))
- A post's cover image loads first instead of after the scripts ([#252](https://github.com/n8watkins/n8builds-web/pull/252))
- Images across the site are cached and load faster on repeat views.
- The n8games pages show their first picture sooner and no longer jump as fonts load.
- The home page is lighter: older build log months load when you ask for them.
- Leaving the homepage on a phone is about twice as fast ([#390](https://github.com/n8watkins/n8builds-web/pull/390))

## 1.3.0 - 2026-11-02

### New

- Homepage rounds 11 to 13, My Loadout, richer build pages and build log ([#69](https://github.com/n8watkins/n8builds-web/pull/69))
- Private game stats for the catch game, and the all-time record beside your best ([#73](https://github.com/n8watkins/n8builds-web/pull/73))
- Load Vercel Web Analytics next to Speed Insights ([#76](https://github.com/n8watkins/n8builds-web/pull/76))
- Redesigned contact emails, and counted links to Appturnity ([#94](https://github.com/n8watkins/n8builds-web/pull/94))
- Pick a topic from three cards, and Contact in the navbar ([#96](https://github.com/n8watkins/n8builds-web/pull/96))
- The rest of the AI kit, and a third row for the dev stack ([#100](https://github.com/n8watkins/n8builds-web/pull/100))
- One tile list shared with the portfolio, with its stack merged in ([#107](https://github.com/n8watkins/n8builds-web/pull/107))
- The new lowercase n8 mark in the navbar, footer, tab and app icons ([#110](https://github.com/n8watkins/n8builds-web/pull/110))
- Tech for Pros is my company now, in place of Appturnity ([#111](https://github.com/n8watkins/n8builds-web/pull/111))
- Dev setup, tools I use, honorable mentions, people I follow, tools I built ([#112](https://github.com/n8watkins/n8builds-web/pull/112))
- Techforpros.com everywhere, a new tagline, and People I follow on the homepage ([#118](https://github.com/n8watkins/n8builds-web/pull/118))
- An Upcoming page with a real waitlist, and What's cookin' in the Lab ([#117](https://github.com/n8watkins/n8builds-web/pull/117))
- Add optional arcade music to the dino game, off until you turn it on ([#120](https://github.com/n8watkins/n8builds-web/pull/120))
- Page through the month's updates with a staggered fade ([#121](https://github.com/n8watkins/n8builds-web/pull/121))
- Add Asset Arsenal, page skins, with its waitlist ([#125](https://github.com/n8watkins/n8builds-web/pull/125))
- Piper TTS is now VoiceDock, with Piper and Kokoro voices ([#124](https://github.com/n8watkins/n8builds-web/pull/124))

### Fixed

- No more teleports; best score at the bottom; AI kit tiles can't be selected ([#68](https://github.com/n8watkins/n8builds-web/pull/68))
- Catches never shout a miss; a bigger countdown with a draining bar ([#71](https://github.com/n8watkins/n8builds-web/pull/71))
- The Lab rail shows reliably in Safari after a jump to the Lab ([#75](https://github.com/n8watkins/n8builds-web/pull/75))
- A catch round lasts its real 30 seconds, even on a device that drops frames ([#88](https://github.com/n8watkins/n8builds-web/pull/88))
- Pausing its row always trips it, even right as it appears or after it drops back in ([#90](https://github.com/n8watkins/n8builds-web/pull/90))
- The Lab contents rail can be clicked and read the moment it appears ([#93](https://github.com/n8watkins/n8builds-web/pull/93))
- Show each tile's use on hover, and a mouse click no longer stops its row ([#98](https://github.com/n8watkins/n8builds-web/pull/98))
- Stop riding window resizes as row travel, fit click test ([#99](https://github.com/n8watkins/n8builds-web/pull/99))
- Hold a row the pointer already rests on when the page loads ([#108](https://github.com/n8watkins/n8builds-web/pull/108))
- Force minimatch 11 and glob 14 past two moderate advisories ([#119](https://github.com/n8watkins/n8builds-web/pull/119))
- Force the dark theme so a saved light choice can't whiten the form fields ([#122](https://github.com/n8watkins/n8builds-web/pull/122))
- The dino turns round and leaves along its row instead of falling into a gap ([#123](https://github.com/n8watkins/n8builds-web/pull/123))

## 1.2.0 - 2026-10-27

### Features

- **builds:** OpenPing joins the Tools, with its build page and build log (#27)
- **lab:** Daily drivers lead the featured rows; portfolio link; Use this as a template (#28)
- **builds:** Portfolio Rank credits its list and invites visitors to add their portfolio (#29)
- **lab:** Featured rows and build pages invite visitors to try each build (#30)
- **lab:** Ads for every featured build, a Scribe download link, and a portfolio ad (#31)
- **home:** Appturnity ad, Appturnity-branded work card, site-wide footer sitemap (#32)
- **lab:** My daily tools lead the Lab; icons, Star, and a Details dialog for every build (#33)
- **blog:** N8's Notions, and consistent fade-ins across the site (#35)
- **hero:** The portrait fades in with the hero; templates named by site, with the N8 icon (#37)
- **home:** Homepage refresh from the owner's 2026-10-26 review (#48)
- **consent:** Bigger cookie bar with an inviting Accept and an exit animation (#49)
- Owner round 10 (loadout, dino game, build log, brand and contact) (#61)

### Fixes

- **blog:** Post images no longer shift the page as they load (#24)
- **nav:** A new page opens at its top instead of scrolling up to it (#34)
- Appturnity contact copy and desktop Lighthouse wording (#43)
- **a11y:** Build log titles are tap-sized (24px), so /builds passes Lighthouse's target-size audit (#45)
- **marquee:** WebKit tab-stop test race and pause for pre-hydration focus (#47)
- **dino:** Ride along with the row so a slow frame can't drop it (#51)
- **builds:** Fresh Actions screenshot and WebKit keyboard test on the n8builds case study (#55)
- **dino:** Measure the walk-in after an entry in panel position, not distance walked (#62)
- **dino:** Drop the walk-in target once it turns (#63)

### Performance

- **builds:** The build log hydrates in place and no longer shifts layout (#36)
- Lazy Sentry, LazyMotion, filter-free glows, and a mobile Lighthouse pass (#39)
- **home:** Server-render the homepage and animate with CSS (#44)

## 1.1.1 - 2026-10-25

### Fixes

- **content:** Current case-study numbers; Solara's GitHub link and live URL
- **build-log:** Keep internal work out of the public log; let the owner hide entries
- **fonts:** Bundle Inter instead of fetching it from Google at build time
- **build-log:** A shared filtered link no longer flashes the whole feed
- **live:** Closed streams stay closed; live status lags two minutes, not four
- **share:** Copy link reports a failed copy; Share on X says it opens a new tab

## 1.1.0 - 2026-10-25

### Features

- **share:** Titled post cards over the cover, and share text that fits
- **motion:** Sections fade up as they scroll into view
- **blog:** Share bar on every post: Share on X and Copy link
- **builds:** A build page for n8builds.dev itself, featured on the homepage
- **builds:** Track each build's GitHub repo for the build log
- **build-log:** GitHub-fed build log with commit filtering and Sanity highlights
- **builds:** /builds log page, share card, build-page activity and nav link
- **live:** Live status resolver and /api/live
- **live:** Floating corner player, /live redirect and navbar live dot

### Fixes

- **nav:** Make the open mobile menu modal
- **hero:** Fit the chips on 320px phones, measure the loop wire, trim the iPad gap
- **home:** No layout shift while a slow device paints the page
- **stack cards:** No 24px offset before hydration, and the slide can't widen the page
- **motion:** Reduced motion shows sections without a fade or a jump
- **lighthouse:** Retry a Chrome launch that never reports its debugging port
- **build-log:** Leave builds without a tracked repo out of the log
- **build-log:** Filter chips apply the filter when clicked
- **share:** Keep Copy link disabled until it hydrates

