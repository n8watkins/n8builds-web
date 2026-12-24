# Deploying n8builds.dev

The site runs on Cloudflare Workers as the `n8builds-web` Worker in the owner's Cloudflare account, built by the OpenNext adapter (`@opennextjs/cloudflare`), at https://n8builds.dev.
`n8builds.dev` and `www.n8builds.dev` are Workers custom domains (`routes` in `wrangler.jsonc`), so Cloudflare creates and manages their DNS records itself; `www` redirects to the apex (`next.config.mjs`), and the `workers.dev` address is turned off.

## How it fits together

- `npm run build:worker` runs `next build` (Turbopack) and turns its output into `.open-next/`: the server bundle (`.open-next/worker.js`) and the static assets (`.open-next/assets`).
- `worker/index.js` is the Worker's entry point (`main` in `wrangler.jsonc`).
  It wraps the OpenNext handler with Sentry (`withSentry`), answers byte-range requests for the videos (`worker/range.js`, which Safari needs to play them), and sends browsers `max-age=0, must-revalidate` for pages instead of Next's CDN `s-maxage`.
  Static assets drop Cache-Control from any answer to a Range request, so `worker/range.js` fetches the clip whole, answers a current copy (`If-None-Match`) with 304 before slicing, and gives the 206 the 200's Cache-Control and ETag.
- `keep_names` is off in `wrangler.jsonc`: esbuild's `__name()` wrapper would leak into next-themes' inline theme script and throw `__name is not defined` on every page the Worker renders.
  `npm run check:deploy` (CI) fails if the bundle calls `__name(` again, and the deploy workflow then loads the live home page and fails on any console error.
- Files in `public/` and `/_next/static` are served straight from Workers static assets, without the worker.
  `public/_headers` gives them HSTS and the basic security headers, and makes `/_next/static` immutable.
- Each Worker version serves only the static files uploaded with it, so a page loaded before a deploy would get a 404 for its own scripts and stylesheets after it (version skew).
  Before every deploy, `scripts/carry-static-assets.mjs` reads the live site's list of files (`/_next/deployed-assets.json`, written by the previous deploy), downloads the earlier builds' `/_next/static` files this build no longer has and adds them to `.open-next/assets`, so they go up with it; each file stays for 7 days after the last build that used it was replaced.
  Uploading them again costs nothing (Workers Static Assets skip content they already have).
  If the live site can't be read, the deploy goes ahead without them, with a warning in the run, and the list starts again from that build.
  OpenNext's own skew protection needs preview URLs, which Cloudflare doesn't make for a Worker with Durable Objects (`docs/DECISIONS.md`, 2026-12-20).
  Pages and API routes get the full set (CSP included) from `lib/security/headers.mjs`.
- `next/image` resizes through the Cloudflare Images binding (`IMAGES`).
  OpenNext marks a resized picture cacheable (`public, max-age=315360000, immutable`) only when its source is under `/_next/static/media/`; a `public/` source gets no Cache-Control, so the edge and the browser make and fetch it again on every visit.
  So pictures and clips that change under the same file name (the game pages') live in `media/` and go through `lib/media.ts`, which serves each at a content-hashed `/_next/static/media/` URL.
- ISR (`export const revalidate`, revalidated fetches) is kept in the R2 bucket `n8builds-web-opennext-cache`, with a regional Cache API layer and a Durable Object queue (`DOQueueHandler`) for background revalidation (`open-next.config.ts`).
  Each build has its own folder there (90 to 100 MB) and only the live build's is read, so after the live checks each deploy removes all but the newest two (`scripts/prune-build-cache.mjs`).
  A Durable Object tag cache (`DOShardedTagCache`) tracks the site's own cache tags, so publishing in Sanity refreshes the blog at once ([docs/SANITY.md](docs/SANITY.md)).
- In front of that, Workers Cache keeps every page Next marks the same for everyone (ISR, static, the image optimizer's answers) at the edge, so a repeat view costs no CPU time (`worker/edge-cache.js`).
  The default entrypoint runs on every request and sends only cacheable ones to the cached `CachedPages` entrypoint; drafts, form posts, videos, www and workers.dev never touch the cache.
  A response shows `cf-cache-status: HIT` when it came from there; a Sanity publish empties it, and each deploy starts with an empty one.
- `/healthz` answers `ok` from the Worker before Next runs: it is the URL for uptime checks (OpenPing, Sentry).
- Email (contact form, quote requests, waitlist links) goes through the shared mailroom Worker ([n8watkins/mailroom](https://github.com/n8watkins/mailroom)) over the `MAILROOM` service binding, as the app `n8builds-web`, from contact@n8builds.dev (`lib/email/send.ts`).
  mailroom caps every send (this app's slice, and the account-wide 2,500 a month under the 3,000 Workers Paid includes) and fails closed: a refused send shows the form's usual error and is never retried.
  mailroom sends with Cloudflare Email Service; the Worker has no `send_email` binding of its own.
- The newsletter runs on Kit (kit.com, `lib/newsletter/kit.ts`): Kit keeps the list, sends the double opt-in confirm email and every broadcast, and handles unsubscribes.
  The site signs people up (with their topic or waitlist tags) and needs no email binding for it.
  A blog post dated in the future is hidden until then; the same cron refreshes the pages when its date comes (`lib/blog-release.ts`, [docs/SANITY.md](docs/SANITY.md)).
  Every new blog post becomes one Kit draft: the 15-minute cron (`*/15 * * * *`) creates it with no send time, addressed to the "Everything" and "n8 Notions posts" tags (`lib/newsletter/posts.ts`, `newsletter_post_emails` in `docs/DATABASE.md`).
  The owner gets one "ready to review" email through the `MAILROOM` binding (kind `contact-notice`) and sends or deletes the draft in Kit; code never schedules or sends one.
  A broadcast the cron had already scheduled before 2026-12-23 stays scheduled in Kit until it is cancelled there.
  It uses the table from migration `0005_newsletter_post_emails.sql`; as with every migration, apply new ones (`npm run db:migrate`) before the deploy that needs them.
  A refused or unanswered draft is logged, reported to Sentry and never retried on its own; check Kit's broadcasts before retrying one by hand.
  Kit refuses broadcasts (403) until it has approved the account.
  It approved this one on 2026-12-02, and creating a broadcast through the API works on the Free plan: `scripts/kit-draft-probe.mjs` creates a never-sent draft and deletes it (201, then 204).
  Run it again if the per-post drafts start failing with 403.
  It is live only while the owner's switch is on (tables `newsletter_settings` and `newsletter_switch_log` in `n8builds-waitlist`, set from `admin.n8builds.dev/newsletter` over the admin's `NEWSLETTER` service binding to the `NewsletterAdmin` RPC entrypoint; on since 2026-12-03) and `KIT_API_KEY` is set; otherwise every newsletter form is hidden and the waitlist keeps its own double opt-in.
  Sending from updates@n8builds.dev needs n8builds.dev verified as a sending domain in Kit (Kit shows the DNS records to add in Cloudflare).
  The footer's postal address is Kit's own (Settings, Email), so no home address is printed: https://help.kit.com/en/articles/2502494-alternatives-for-your-physical-address
- Announcements to the waitlist send through `MAILROOM` as the kind `announce`: the admin's Announcements page starts one over the `Announcements` RPC entrypoint (a service binding), and a cron every 15 minutes (`*/15 * * * *`) sends the next batch (`lib/announce/`, `docs/DATABASE.md`).
- Cloudflare Web Analytics replaces Vercel Analytics and Speed Insights (`components/WebAnalytics.tsx`), once `NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN` is set at build time.
- `APP_ENV=production` (a `wrangler.jsonc` var) replaces `VERCEL_ENV`: it keeps production's rate-limit counter names and switches off the test modes.
- The contact form's and waitlist's rate limits are sliding windows in Durable Objects (`RATE_LIMIT_COUNTERS`, `worker/rate-limit-counter.js`), one per limit and key; a Workers rate limit binding (`CONTACT_RATE_LIMITER`) also turns away floods of contact posts before Next runs, and a second one (`SENTRY_RELAY_RATE_LIMITER`) limits the error relay at `/monitoring`.
- The site's data is in two Cloudflare D1 databases that this Worker owns: `n8builds-waitlist` (`WAITLIST_DB`, the waitlist's personal data) and `n8builds-analytics` (`ANALYTICS_DB`, anonymous counts and the dino game).
  A daily Cron Trigger (03:30 UTC) deletes what has expired, and the admin dashboard reads both, read-only.
  [docs/DATABASE.md](docs/DATABASE.md) has the tables, retention, migrations, backups and threats.

## Configuration

Plain values live in `wrangler.jsonc` (`vars`).
Secrets are set once with `npx wrangler secret put <NAME>` (it reads the value from stdin) and listed with `npx wrangler secret list`:

| Secret | Used for |
| --- | --- |
| `TURNSTILE_SECRET_KEY` | Turnstile on every form |
| `GITHUB_TOKEN` | the build log, stars and downloads when pages revalidate |
| `SANITY_WEBHOOK_SECRET` | checks the signature on Sanity's publish webhook ([docs/SANITY.md](docs/SANITY.md)) |
| `SANITY_VIEWER_TOKEN` | a Sanity robot token (Viewer role) that checks Studio preview links and reads drafts during a preview; without it previews are off ([docs/SANITY.md](docs/SANITY.md)) |
| `KIT_API_KEY` | a Kit V4 API key (pass-env `n8builds/KIT_API_KEY`): newsletter and waitlist sign-ups to Kit, and the per-post drafts; without it the newsletter stays off |

`KIT_FORM_ID` is not a secret: it is a plain `vars` value in `wrangler.jsonc` (`10272595`, the Kit double opt-in form named "n8builds"), needed because the Kit account has a second built-in form.

Build-time values (inlined into the pages) are public and set in the deploy workflow (`.github/workflows/deploy.yml`): the site URL, the Sanity project, the GA ID, the Turnstile site key and the Sentry DSN, plus `NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN` from a repository variable.
`/upcoming` is prerendered and shows its waitlist form when the `WAITLIST_DB` binding exists, which the build sees through wrangler's local simulation of `wrangler.jsonc`.
For a deploy by hand, export the same values in the shell first.

After changing bindings in `wrangler.jsonc`, run `npm run cf-typegen` to update `cloudflare-env.d.ts`.

## Database migrations

The migrations are in `migrations/waitlist/` and `migrations/analytics/`, and `npm run db:migrate` applies the new ones to both databases (`npm run db:migrate:local` for the local simulation).
Apply them before the code that needs them goes live: by hand before merging, or in the Deploy workflow once its token has `D1: Edit` and the repository variable `D1_MIGRATE` is `1`.
See [docs/DATABASE.md](docs/DATABASE.md#migrations).

## Automatic deploys

`.github/workflows/deploy.yml` builds and deploys on every push to `main`, and on demand from the Actions tab.
It needs a `CLOUDFLARE_API_TOKEN` repository secret: a Cloudflare API token made from the "Edit Cloudflare Workers" template, limited to the owner's account.
The secret is set (docs/OWNER_TODO.md, "Keys"); without it the workflow builds and then skips the deploy with a notice.

## Deploy by hand

Log in once with `npx wrangler login` (check with `npx wrangler whoami`).
Export the build-time values, then run `npm run deploy`, which builds, keeps the earlier builds' files (`scripts/carry-static-assets.mjs`), and runs `opennextjs-cloudflare deploy` (it uploads the prerendered pages to R2, then runs `wrangler deploy`).
Never run `opennextjs-cloudflare deploy` straight after a build without that step: the deploy would drop the earlier builds' files, and pages open in browsers would lose their scripts and stylesheets.
To check the Worker locally first, run `npm run preview` and open http://localhost:8787.
CI runs `npm run check:deploy` (`wrangler deploy --dry-run`) after an OpenNext build.

## Testing a deployment

`E2E_REMOTE_URL=https://n8builds.dev npx playwright test --project=api --project=chromium` runs the suite against a deployed Worker instead of a local build.
The deployed site is in production mode, so the specs that need the test modes (contact sends, live-stream scenarios, the waitlist) fail there by design; everything else must pass.

## Roll back

### By itself, after a bad update

The owner approved this on 2026-12-24.
After every deploy the workflow opens `/`, `/builds`, `/builds/solara` and `/blog` in a real browser (`scripts/look-at-live-site.mjs`).
When a page is broken, it looks at that page again two minutes later, because an update can take up to a minute to reach all of Cloudflare.
If it is broken both times, the workflow puts the previous version back (`scripts/undo-bad-deploy.mjs`), waits until the site serves it, and checks its pages the same way.

- **Broken** means the site itself is at fault: the page answers with an error or never answers, its main heading never shows, our own code throws an error nothing catches, or one of our own scripts or stylesheets fails to load.
- **Never a reason to undo**: another site's failure, a missing share picture, Cloudflare turning the check away (flood guard, bot check or a block), no way through to Cloudflare, or a failed setup step.
- **It also leaves the site alone** when it isn't certain what is live: the site still serves the old build, someone deployed or changed a secret in the meantime, visitors are split between two versions, the previous version isn't known, or the deploy step failed before it named its version.

A page that failed once and was fine two minutes later only leaves a warning on the run.
In every other case the run is red, undone or not, and its summary says what failed, which version is live and what to do next.
After an undo, fix or revert the update on `main`: until then every later deploy brings the same fault back.
Don't change secrets until `main` is fixed: after an undo the newest version isn't the live one, so `wrangler secret put` refuses, and one of its suggestions is to deploy the newest version first, which is the broken one.
Database changes and cron schedules are not part of a version, so they are not undone.
If the previous version turns out to be broken too, the update is probably not the cause: look at what both versions share, such as content, a secret, the database or Cloudflare itself.
Cloudflare refuses an undo when a Durable Object class changed between the two versions; the summary then says that the broken update is still live, and the way out is to fix `main`.

To rehearse it, run the Deploy workflow from the Actions tab on `main` with "Rehearse the automatic undo" ticked.
It deploys `main`, pretends its pages are broken, puts the previous version back and checks it.
The run ends red and its summary starts with REHEARSAL.
Do it only when `main` is already live, so that both versions have the same code, and run the workflow once more without the tick afterwards.

### By hand

Run `npx wrangler deployments list` to see recent deployments, or `npx wrangler versions list` to see versions.
Run `npx wrangler rollback` to return to the previous version, or `npx wrangler rollback <version-id>` for a specific one.
Static assets are versioned with the Worker, so a rollback restores the old pages too.
Only the newest two builds keep their page cache, so after a rollback of more than one build the first visits render the pages again.
Fix forward afterwards by reverting the commit and deploying again, so the repository matches what is live.

## How n8builds.dev moved over (historical)

The site moved from Vercel to Workers on 2026-11-03.
Attaching the custom domains needed the old Vercel records gone first: `wrangler deploy` refuses a hostname that already has DNS records it doesn't manage.
The owner deleted the apex `A 76.76.21.21` and `www CNAME cname.vercel-dns.com` in the Cloudflare dashboard, then this config was deployed.
The Vercel project was kept for a week as a rollback; that window is long over, so a rollback now means the Worker rollback above.

## Taking it down

Run `npx wrangler delete n8builds-web`, which also removes any custom domain and its DNS record.
The R2 bucket stays until `npx wrangler r2 bucket delete n8builds-web-opennext-cache`.
