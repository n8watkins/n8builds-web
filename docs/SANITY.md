# Sanity: how the blog's content reaches the site

N8's Notions, the build log highlights and the live switch are written in the Sanity Studio (`n8watkins/n8builds-studio`, hosted at https://n8builds.sanity.studio).
The content lives in Sanity project `abgyc32w`, dataset `production`.
This site only reads it (`lib/sanity.ts`).

## Instant publish

Publishing, changing or unpublishing a post, page or build log highlight shows on the site within seconds, without a deploy.

1. Sanity's webhook **"Revalidate n8builds.dev"** (project `abgyc32w`, Manage > API > Webhooks) posts to `https://n8builds.dev/api/sanity/revalidate`.
   - Filter: `_type in ["post", "page", "logEntry"]`, on create, update and delete, published documents only (no drafts).
   - Projection: `{_id, _type, "slug": slug.current, build}`.
   - It is signed with the secret that the Worker holds as `SANITY_WEBHOOK_SECRET`.
2. The endpoint (`app/api/sanity/revalidate/route.ts`) refuses anything without a valid signature, or signed more than five minutes ago (`lib/sanity-revalidate.ts`).
3. It expires the document type's cache tag (`sanity:post`, `sanity:page`, `sanity:logEntry`) outright, with `revalidateTag(tag, { expire: 0 })`.
   Every Sanity read goes through `sanityFetch()`, which tags the read with its type, so the tag reaches every page and route built from it: the blog index, every post and its share card, the feed, the sitemap, the homepage strip, `/builds`.
4. It then asks the Worker for the pages that show the document (`pathsForPayload`), which renders them again, so the next visitor already gets the new version.
   A hard expiry, not stale-while-revalidate (`'max'`): on 2026-12-04 the stale copies kept in each region's cache were served, and re-rendered from stale Sanity reads, for about a minute after a publish, so `/`, `/blog`, the feed and the sitemap flapped between old and new.
   The cost: if the render right after a publish fails (Sanity or GitHub down), that page answers with an error until a render succeeds, instead of keeping its last good version.

The tag cache is a Durable Object (`DOShardedTagCache`, `open-next.config.ts`).
Only the site's own tags are tracked (`softTagFilter`), so pages without Sanity reads never ask it anything, and each region caches the tags' times for 5 seconds.
Every page still revalidates every six hours on its own (`SANITY_REVALIDATE` is 21600 seconds in `lib/sanity.ts`), in case a webhook is ever missed; the last good version is kept if that render fails.
The reads use Sanity's live API, not its CDN: Next caches every answer, and a webhook's re-render must see the version that was just published.

### Rotating the webhook secret

Generate a new secret and set it in both places, without it ever being printed:

```bash
secret=$(openssl rand -base64 32)
printf %s "$secret" | npx wrangler secret put SANITY_WEBHOOK_SECRET
# then paste it into the webhook's Secret field in Sanity Manage (or PATCH it with the API)
unset secret
```

Sanity's webhook log (Manage > API > Webhooks > the webhook > Attempts) shows each delivery and its status.

### When a publish does not show

Check that the Worker has the secret (`npx wrangler secret list --name n8builds-web`): without it the endpoint answers 500 "Not configured" and pages wait for their six-hour refresh.
An unsigned `POST` to `/api/sanity/revalidate` should answer 401.
To refresh by hand, send the same signed request the webhook sends:

```bash
pass-env run -e SANITY_WEBHOOK_SECRET=n8builds-web/SANITY_WEBHOOK_SECRET -- \
  node scripts/sanity-revalidate.mjs post <slug>
```

It answers 200 with the tags it expired and the pages it warmed.
This was needed on 2026-11-30: the secret had never been set on the Worker, so no publish had refreshed the site.

## Scheduling a post

A post's date schedules it: dated in the future, a published post is on no list, feed, sitemap or search, and its address answers 404, until that time (`lib/post-date.ts`, applied in `lib/sanity.ts`).
A post with no date is shown at once, and a draft preview shows a scheduled post.
The email waits for the same date (`lib/newsletter/posts.ts`).

Nothing happens in Sanity when the date arrives, so the Worker's 15-minute cron asks for the refresh the webhook would (`lib/blog-release.ts`, signed with `SANITY_WEBHOOK_SECRET`): the post appears within about 15 minutes of its time.
If that fails, Sentry gets the error and every page still shows the post within six hours of its date.

The dataset is public, so a scheduled post is hidden from the site, not secret: anyone who queries Sanity directly can read a published post.

## After publishing a post

1. Open `/blog` and the post.
   If the lists do not show it, run the signed refresh from "When a publish does not show" above.
2. If the post shows X posts, run `npm run x-post -- check` ("X posts in a post" below).
3. Run the post check against the live site:

```bash
npm run check:post -- <slug>
# options: --base https://n8builds.dev   --json   --shots <dir>
# browsers are heavy jobs: devguard slot -- npm run check:post -- <slug>
```

It opens the post in Chromium and WebKit at 390 and 1280 wide and reports pass, FAIL, warn or n/a per check, and exits 1 on any fail.
Each check applies only if the post has that feature.
It covers: the page and its requests answer without 4xx/5xx; `/markdown` and `/og.png`; the post listed on `/`, `/blog`, the feed and the sitemap; the "Copy Markdown" button (and the clipboard in Chromium); images loaded and inside the column; no sideways scroll; X post card videos (ready, muted, looping, playing, no quote when hidden); animated images with a still (overlay only in view, new address on the second showing, none under reduced motion); YouTube embeds.
The X video check in WebKit reports a warning ("could not verify in the test Safari engine"): Playwright's Linux WebKit cannot decode that MP4 even when played directly.
For a real answer, run the same check on a Mac, where WebKit plays video with Apple's player and a video that does not play is a FAIL: `gh workflow run safari-check.yml -f slug=<slug>` (workflow "Safari check on a Mac"; no slug means the newest post).
That is desktop WebKit, not an iPhone, but the engine and the video player are the same.
The script only reads the live site and is not part of the pull request checks.

## TL;DR and the contents list

A post has an optional "TL;DR" (`tldr`, plain text, a few sentences) in the Studio, under "Excerpt".
The site shows it as a set-apart box (`components/blog/TldrBox.tsx`) above the contents list, below the cover.
A blank line in the text starts a new paragraph; a post without one shows no box.

The post header reads, top to bottom: title, excerpt (the subtitle), byline (avatar, name, date, reading time), cover, TL;DR box, contents list, body.

The contents list (`lib/blog-toc.ts`, `components/blog/TocNav.tsx`; the left rail from 1024px and "On this page" on a phone) is built from the post's headings, with two entries in front:

- "TL;DR", only when the post has a TL;DR. It scrolls to the very top of the page and is the current entry while the reader is at the top.
- "Introduction", for the text before the first heading. It jumps to an invisible anchor in front of the first block (the same scroll offset as a heading) and stays current until the first heading takes over. A body that opens with a heading has no Introduction entry.

As before, a post needs at least two headings to get a contents list at all.
The draft preview (the Studio's Preview button) uses the same page, so it shows all of this too.

## Image captions in a post

A picture in a post body has an optional "Caption" (`caption`) next to its "Alternative text" (`alt`).
The site shows the caption as the text under the picture (`components/blog/portable-text.tsx`), and `alt` stays the image's `alt` attribute for screen readers.
Without a caption, the alternative text is shown under the picture instead (hidden from screen readers, since it repeats the `alt`).
A caption of only spaces counts as none.

## Phone version and width of an image

An image block in a post body has two more optional fields, next to "Caption".

- "Phone version (optional)" (`mobileImage`, an image) is shown instead of the main image on screens narrower than 640px, for a wide diagram that is unreadable on a phone.
  The site renders a `<picture>` with a `<source media="(max-width: 639px)">` that carries the phone image's own `width` and `height`, so the browser downloads only one of the two and reserves the right space for each (no layout shift).
  The alt text and the caption are shared, and the main `<img>` stays lazy.
  When the field is empty the markup is exactly what it was before.
- "Display width" (`displayWidth`, "Full column (default)" or "Narrow, centered (for tall pictures)") caps the figure at 520px, centered, from 640px up when set to narrow.
  Phones always get the full column.

## Still version of an animated image

When the main image of a block is an animated SVG (CSS or SMIL keyframes inside the file), two more optional fields give it a still version.

- "Still version (optional)" (`stillImage`) is the finished picture as a normal image, the same size as the animated one.
  The server markup shows it, so a reader with no JavaScript, a reader who turned motion off (`prefers-reduced-motion`) and the first paint all get the finished picture, at its own width and height (no layout shift).
- "Still version for phones (optional)" (`stillMobileImage`) is the same for the phone version.
  Without it, the animated phone version is the phone's picture in both states (Studio warns about this when a phone version and a still version are both set).
  It is ignored when the block has no phone version.

The animation plays only while the picture is at least half in view (half of the window, for a picture taller than the window) and motion is not reduced.
`components/blog/still-image-controller.ts` lays a freshly created `<picture>` with the animated source over the still when that happens, and removes it when the picture leaves view.
A new element each time makes the browser start the animation from its first frame again (the e2e test compares screenshots of the first and second run, in Chromium, Firefox and WebKit).
WebKit keeps one animation clock per image URL and ignores a `#fragment`, so from the second showing on the source carries a changing `&r=<n>` query; Sanity's CDN ignores the unknown parameter and returns the same file, so the cost is one small refetch per showing.
The first showing uses the plain address, the one fetched ahead.
The still stays visible until the animated picture has loaded, so there is no flash, and the animated file is fetched when the picture is within 800px of the window.
A change of the reduced-motion setting is followed live.
Blocks without a still version render exactly as before, and the Markdown export (`lib/post-markdown.ts`) uses the still image when there is one.
The component is `components/blog/still-animated-image.tsx`.
Tests: `tests/unit/blogImageLayout.test.ts` (markup per state) and `tests/e2e/blog-post-layout.spec.ts` (still by default, swap in view, swap back, restart from the first frame, reduced motion, phone pair).

The Sanity body projection (`POST_BODY` in `lib/sanity.ts`) reads `displayWidth`, the phone image's URL and size, and the same for the still images.
Tests: `tests/unit/blogImageLayout.test.ts` (markup, with fixture data) and `tests/e2e/blog-post-layout.spec.ts` (rendered sizes).
Neither field existed in real content when this was built, so both are tested with fixtures only.

## Widths and text size of a post body

A YouTube block and an X post block in a post body are held to 550px wide and centered from 640px up (the wrapper in `components/blog/portable-text.tsx`; `components/blog/tweet-card.tsx` is untouched), and fill the column on a phone.
The body text is 16px below 1280px, 18px from 1280px and 20px from 1920px up, and never larger (`xl:text-[1.125rem]` and `3xl:text-[1.25rem]` in `app/blog/[slug]/page.tsx`; it was 20px from 1280px, 22px from 1536px and 24px from 2400px, which the owner found too large on a 2560px monitor).
Headings, lists, quotes, captions and the TL;DR box are sized from it or in their own steps (the h2, h3 and h4 sizes step up once, at 1920px).
The post column is 46rem from 1280px and 50rem from 1920px (it was 50rem, 54rem and 58rem for the larger text), which keeps a line at about 83 to 86 characters (`tests/e2e/blog-post-layout.spec.ts` measures it and allows at most 88).
A link with a brand icon keeps the icon and the link's first word together on one line (`splitFirstWord` in `portable-text.tsx`).

## YouTube videos in a post

A post body can hold a "YouTube video" block (`_type` `youtube`, fields `url`, `caption` and `autoplay`), added in the Studio next to text and images.
The site reads the video id from a watch, youtu.be, embed or shorts link (`lib/youtube.ts`) and shows the privacy-enhanced player from `youtube-nocookie.com`.
A start time in the link (`t=500`, `t=500s`, `t=8m20s`, `t=1h2m3s`, `start=500`, also after a `#`) makes the player begin there (`start=<seconds>`), with or without autoplay; a zero or invalid value is ignored.
A link that is not a YouTube video renders nothing.
"Autoplay, muted and looping" (`autoplay`, off by default) adds `mute=1&loop=1&playlist=<id>&playsinline=1&enablejsapi=1` to the embed address.
The address has no `autoplay=1`: the video plays only while at least half of it is in view.
It starts, pauses when it leaves the screen and resumes when it returns, through YouTube's postMessage commands (`components/blog/youtube-embed.tsx`), with no YouTube script on the page.
With reduced motion switched on in the reader's system, it does not play at all.
YouTube loops a single video only when `playlist` is its own id, and browsers only autoplay muted video.
The player stays lazy-loaded, and the frame's `allow` list includes `autoplay`.
The feed (`/blog/rss.xml`) shows the block as a plain link to the watch page, because feed readers drop iframes, with or without autoplay.
The Content Security Policy already allows that frame origin (`LIVE_PLAYERS` in `lib/security/headers.mjs`), shared with the live player.

## A share image shown as it is

A post's share card (`/blog/<slug>/og.png`) normally draws the post title over its "Social share image" (or its cover).
The "Use the share image as it is" switch (`seo.ogImageAsIs`, off by default) shows the uploaded share image with no title drawn over it.
Use it only for an image that already says what the post is, such as a finished 1200x630 chart with its own text.
It applies only to the uploaded "Social share image", never to the cover: with no share image uploaded, the switch does nothing.
The site fetches the image from Sanity's CDN cropped to 1200x630 as a PNG and answers with it, with the same cache headers as the generated card.
If that fetch fails, the route falls back to the normal generated card.

## X posts in a post

A post body can hold an "X post" block (`_type` `tweet`, fields `url`, `caption`, `hideMedia`, `autoplay` and `hideQuote`), added in the Studio next to text, images and videos.
The site reads the post id from an x.com or twitter.com status link (`lib/tweet.ts`) and draws the card on the server (`components/blog/tweet-card.tsx`), with no X script on the page.
The card copies how a post looks on x.com: black card, avatar, name with the verified badge, handle, the X logo, the text, a quoted post in a bordered box, and the date.
The card is black in both site themes, and the whole card links to the post on X in a new tab.

**Every post needs a saved copy**, because the page never asks X for its text or pictures.
The cards used to be built from X's public syndication endpoint, which X closed to us between 2026-12-17 and 2026-12-20 (403 for every post, on GitHub's build servers too).
The copies are in `data/x-posts.json`, and their pictures in `public/x-posts/<post id>/`.

To add a post:

1. Open it on X in your browser, and save the author's picture and the post's photo or video still.
2. Run the script, which takes the name, handle, text and date from X's official oEmbed endpoint (it has no pictures):

```bash
npm run x-post -- add https://x.com/name/status/123 --avatar face.jpg --verified blue --photo shot.jpg --alt "What the photo shows"
# a video: --poster still.jpg --alt "..." --duration 0:54 --video https://video.twimg.com/....mp4
# all options: the top of scripts/x-post.mjs
npm run x-post -- check   # lists published posts that use an X post with no saved copy; exits 1 if any
```

3. Compare the printed text with the post on X, then land `data/x-posts.json` and `public/x-posts/` in a pull request.

A post with no saved copy still gets a small card in the same look, with the handle, the caption and a link to X.
The owner then gets a Sentry warning with the post's id, at most once in ten minutes and always in the same issue (`alertOwner` in `lib/sentry/alert.ts`).
There are no like or reply counts, because a saved number goes stale.
The date has no clock time.
"Hide photos and video" (`hideMedia`, off by default) shows only the text of the post and of the quoted post.
"Hide the quoted post" (`hideQuote`, off by default) leaves the quoted post out of the card completely: no box and no gap, and its photos or video are not shown or counted (the card's own media, the autoplay choice and the stats are unchanged).
A quoted post that should show needs its own saved copy; without one the card says "Quotes another post on X".
With "Hide photos and video" off, photos show, and a video shows as its poster with a duration pill; it does not play on the page and links to X.
"Autoplay video, muted and looping" (`autoplay`, off by default) turns a lone video in the post (not the quoted post, not a grid of several items) into a real `<video>` (`components/blog/tweet-video.tsx`): muted, looping, inline, poster kept.
It plays only while at least half of it is in view and pauses when it leaves (the same rule as the YouTube block), and never plays under `prefers-reduced-motion` (the poster stays).
It has the browser's controls so the reader can unmute or pause, and tapping it does not open the post; the rest of the card still links to X.
The file is the `video` address in the saved copy, still on X's own video host; of the sizes X offers, the one near 0.83 Mbps is about right (roughly 100 KB per second of video).
X's video host answers 403 to a request that carries another site's Referer, and a `<video>` cannot omit it (`referrerpolicy` is ignored on media elements), so the card downloads the file with `fetch` and `referrerPolicy: 'no-referrer'` when it is within 400px of the screen and plays it from a blob address (the CSP allows `video.twimg.com` in `connect-src` and `blob:` in `media-src`).
Until the file is there the card shows the poster and the whole card links to X; if the download or the player fails, it stays the plain card with the poster and its duration pill.
With "Hide photos and video" on, or no video in the post, the card is as before.
A link that is not a post renders nothing.
"Show as" (`variant`, `card` by default) can be `comment`, for a post cited as a reaction to the block above it.
A comment shows only the author's avatar, name, verified badge, handle and own words, and one small X mark.
It has no quoted post, no photos or video, no date and no caption, and "Hide photos and video" has nothing left to hide.
Consecutive comment blocks render as one thread under a "Comments from X" label (`groupTweetComments` in `lib/tweet.ts`), and each still links to its post on X.
X's public data cuts long posts off mid-sentence; the shown text then ends with an ellipsis.
The feed (`/blog/rss.xml`) shows the block as a plain link to the post.
The Content Security Policy allows only `video.twimg.com` from X (`media-src` and `connect-src`, plus `blob:` in `media-src`), used only when "Autoplay video" is on (`X_VIDEO` in `lib/security/headers.mjs`).

## Draft previews

The Studio's **Preview** button (on a post, next to Publish) opens the post at its real URL on n8builds.dev, drafts included.

1. The button (`actions/previewAction.ts` in the Studio) writes a one-hour secret into the dataset with `@sanity/preview-url-secret`.
   It is stored as a draft, so only signed-in project members and tokens can read it.
2. It opens `https://n8builds.dev/api/draft-mode/enable?sanity-preview-secret=...&sanity-preview-pathname=/blog/<slug>`.
3. The site checks the secret with its read token (`SANITY_VIEWER_TOKEN`, a Sanity robot token with the Viewer role, "n8builds-web draft preview" in Manage > API > Tokens).
   A wrong, missing or expired secret gets a 401 and no cookie; without the token, previews are off (404).
4. A valid one switches on Next's draft mode for that browser (the `__prerender_bypass` cookie, signed with a secret that changes on every build) and redirects to the post.

While a preview is on:

- Sanity reads use the `drafts` perspective with the read token, and skip Next's cache (`sanityFetch` in `lib/sanity.ts`), so a draft can't reach a cached public page.
- The Worker sends `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, nofollow` (`worker/index.js`), and the page has a robots `noindex` tag.
- A "Preview. Drafts are showing." bar sits at the bottom of /blog and posts, with **Exit preview** (`/api/draft-mode/disable`, which only redirects within the site).
- Drafts that were never published (new posts) open too; everyone else gets a 404 for them.

The preview session ends when the browser closes, or with Exit preview.

## Backups

The dataset is backed up every night at 04:40 UTC by `.github/workflows/sanity-backup.yml`.

- **What:** `sanity datasets export`: every document (drafts included) and every image and file, as one `.tar.gz` (about 12 MB in November 2026).
- **Where:** the private R2 bucket `n8builds-sanity-backups`, at `production/<YYYY-MM-DD>.tar.gz`.
  It has no public `r2.dev` URL and no custom domain; only the owner's Cloudflare account can read it.
- **How long:** a lifecycle rule (`keep-30-days`) deletes each backup after 30 days.
- **Checked:** before uploading, the workflow opens the tarball and fails if it has no posts or if any image a document points to is missing.
  A failed scheduled run opens a "Sanity backup failed" issue.
- **Secrets:** `SANITY_BACKUP_TOKEN` (a Sanity robot token with the Viewer role, "n8builds-web nightly backup (GitHub Actions)" in Manage > API > Tokens) and the deploy's `CLOUDFLARE_API_TOKEN` (its R2 permission writes the object).
  Nothing is kept on the runner or uploaded as a workflow artifact, because this repository is public.

### Restoring

```bash
npx wrangler r2 object get n8builds-sanity-backups/production/<date>.tar.gz --file backup.tar.gz --remote
# Into a new dataset first, to check it (free plans make every dataset publicly readable, but drafts stay private):
npx sanity datasets create restore-check
npx sanity datasets import backup.tar.gz restore-check
# Then, once it looks right, over production (replaces documents with the same ids):
npx sanity datasets import backup.tar.gz production --replace
npx sanity datasets delete restore-check
```

Run the `sanity` commands in `n8builds-studio` (or anywhere with `-p abgyc32w`), logged in with `npx sanity login`.
A restore was tested on 2026-11-04: the backup imported into a throwaway dataset with all 12 documents (4 published posts, 4 drafts, the live switch, 3 AI Assist states) and all 20 images, the posts matched production field for field, and the throwaway dataset was deleted.
