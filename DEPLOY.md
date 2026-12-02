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
  Pages and API routes get the full set (CSP included) from `lib/security/headers.mjs`.
- `next/image` resizes through the Cloudflare Images binding (`IMAGES`).
  OpenNext marks a resized picture cacheable (`public, max-age=315360000, immutable`) only when its source is under `/_next/static/media/`; a `public/` source gets no Cache-Control, so the edge and the browser make and fetch it again on every visit.
  So pictures and clips that change under the same file name (the game pages') live in `media/` and go through `lib/media.ts`, which serves each at a content-hashed `/_next/static/media/` URL.
- ISR (`export const revalidate`, revalidated fetches) is kept in the R2 bucket `n8builds-web-opennext-cache`, with a regional Cache API layer and a Durable Object queue (`DOQueueHandler`) for background revalidation (`open-next.config.ts`).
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
  Every new blog post is emailed once: the 15-minute cron (`*/15 * * * *`) schedules a Kit broadcast for the next weekday 7:00 AM Pacific, to the "Everything" and "n8 Notions posts" tags (`lib/newsletter/posts.ts`, `newsletter_post_emails` in `docs/DATABASE.md`).
  It needs migration `0005_newsletter_post_emails.sql` applied (`npm run db:migrate`) before the deploy that ships it; until then the cron's post run fails without sending anything.
  A refused or unanswered broadcast is logged, reported to Sentry and never retried on its own; check Kit's broadcasts before retrying one by hand.
  **Open check, to repeat once Kit approves the account:** on 2026-12-01 a never-sent draft (`POST /v4/broadcasts` with `send_at` null) got 403 "You do not have sufficient permissions to access this resource. Please contact support."
  The account was still awaiting Kit's approval (Kit's banner said some features were disabled), so it is not known whether the 403 comes from the pending approval or from the Free plan.
  Until that call works, every post the cron takes is recorded as `failed` with that 403 and is not sent; after approval, repeat the draft probe (and delete the draft in Kit) before relying on the per-post email.
  It is live only while the owner's switch is on (stored in `n8builds-waitlist`, set from the admin over the `NewsletterAdmin` RPC entrypoint) and `KIT_API_KEY` is set; otherwise every newsletter form is hidden and the waitlist keeps its own double opt-in.
  Sending from updates@n8builds.dev needs n8builds.dev verified as a sending domain in Kit (Kit shows the DNS records to add in Cloudflare).
  The footer's postal address is Kit's own (Settings, Email), so no home address is printed: https://help.kit.com/en/articles/2502494-alternatives-for-your-physical-address
- Announcements to the waitlist send through `MAILROOM` as the kind `announce`: the admin's Announcements page starts one over the `Announcements` RPC entrypoint (a service binding), and a cron every 15 minutes (`*/15 * * * *`) sends the next batch (`lib/announce/`, `docs/DATABASE.md`).
- Cloudflare Web Analytics replaces Vercel Analytics and Speed Insights (`components/WebAnalytics.tsx`), once `NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN` is set at build time.
- `APP_ENV=production` (a `wrangler.jsonc` var) replaces `VERCEL_ENV`: it keeps production's rate-limit counter names and switches off the test modes.
- The contact form's and waitlist's rate limits are sliding windows in Durable Objects (`RATE_LIMIT_COUNTERS`, `worker/rate-limit-counter.js`), one per limit and key; a Workers rate limit binding (`CONTACT_RATE_LIMITER`) also turns away floods of contact posts before Next runs.
- The site's data is in two Cloudflare D1 databases that this Worker owns: `n8builds-waitlist` (`WAITLIST_DB`, the waitlist's personal data) and `n8builds-analytics` (`ANALYTICS_DB`, anonymous counts and the dino game).
  A daily Cron Trigger (03:30 UTC) deletes what has expired, and the admin dashboard reads both, read-only.
  [docs/DATABASE.md](docs/DATABASE.md) has the tables, retention, migrations, backups and threats.

## Configuration

Plain values live in `wrangler.jsonc` (`vars`).
Secrets are set once with `npx wrangler secret put <NAME>` (it reads the value from stdin) and listed with `npx wrangler secret list`:

| Secret | Used for |
| --- | --- |
| `TURNSTILE_SECRET_KEY` | Turnstile on the contact, quote and waitlist forms |
| `GITHUB_TOKEN` | the build log, stars and downloads when pages revalidate |
| `SANITY_WEBHOOK_SECRET` | checks the signature on Sanity's publish webhook ([docs/SANITY.md](docs/SANITY.md)) |
| `SANITY_VIEWER_TOKEN` | a Sanity robot token (Viewer role) that checks Studio preview links and reads drafts during a preview; without it previews are off ([docs/SANITY.md](docs/SANITY.md)) |
| `KIT_API_KEY` | a Kit V4 API key (pass-env `n8builds/KIT_API_KEY`): newsletter and waitlist sign-ups to Kit, and the per-post broadcasts; without it the newsletter stays off |
| `KIT_FORM_ID` (optional) | the Kit double opt-in form to sign people up to; without it the account's only active form is used |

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
Until that secret exists, the workflow builds and then skips the deploy with a notice.

## Deploy by hand

Log in once with `npx wrangler login` (check with `npx wrangler whoami`).
Export the build-time values, then run `npm run deploy`, which builds and runs `opennextjs-cloudflare deploy` (it uploads the prerendered pages to R2, then runs `wrangler deploy`).
To check the Worker locally first, run `npm run preview` and open http://localhost:8787.
CI runs `npm run check:deploy` (`wrangler deploy --dry-run`) after an OpenNext build.

## Testing a deployment

`E2E_REMOTE_URL=https://n8builds.dev npx playwright test --project=api --project=chromium` runs the suite against a deployed Worker instead of a local build.
The deployed site is in production mode, so the specs that need the test modes (contact sends, live-stream scenarios, the waitlist) fail there by design; everything else must pass.

## Roll back

Run `npx wrangler deployments list` to see recent deployments, or `npx wrangler versions list` to see versions.
Run `npx wrangler rollback` to return to the previous version, or `npx wrangler rollback <version-id>` for a specific one.
Static assets are versioned with the Worker, so a rollback restores the old pages too.
Fix forward afterwards by reverting the commit and deploying again, so the repository matches what is live.

## Moving n8builds.dev over

Attaching the custom domains needed the old Vercel records gone first: `wrangler deploy` refuses a hostname that already has DNS records it doesn't manage.
The owner deleted the apex `A 76.76.21.21` and `www CNAME cname.vercel-dns.com` in the Cloudflare dashboard, then this config was deployed.
The Vercel project stays for a week as a rollback (remove the `routes`, deploy, and re-add the two records to point the domain back at it), then is deleted.

## Taking it down

Run `npx wrangler delete n8builds-web`, which also removes any custom domain and its DNS record.
The R2 bucket stays until `npx wrangler r2 bucket delete n8builds-web-opennext-cache`.
