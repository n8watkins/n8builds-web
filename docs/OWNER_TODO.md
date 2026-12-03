# Owner to-do (manual steps)

Things only you can do, because they need an interactive login, a terms acceptance, or a dashboard.
For what's left overall, step by step, see [NEXT_STEPS.md](NEXT_STEPS.md).

> Most numbered sections below are records of steps done in October 2026, when the site ran on Vercel with Upstash.
> Both are gone since the move to Cloudflare Workers on 2026-11-03 (`DEPLOY.md`), so their instructions are history, not things to do.
> The current to-do list is the "Keys" section at the end and `docs/NEXT_STEPS.md`.

## 1. Link Upstash Redis to Vercel (done 2026-10-22; historical)

Superseded: the rate-limit counters are Durable Objects and the data is in Cloudflare D1 (`docs/DATABASE.md`); the Upstash resource went away with the Vercel account.

Resource `upstash-kv-fulvous-magnet`, connected to Production, Preview and Development (`KV_REST_API_*` env vars), and production redeployed.
The live API now passes the rate limiter (a fake Turnstile token gets 400, not 503).
Optional: confirm in the Vercel dashboard (Storage, or Integrations → Upstash) that the resource is on the free plan.

## 2. Verify production

Pushed, deployed and redeployed with Upstash. What's left is a real end-to-end send:

- Send yourself a real message from https://n8builds.dev/#contact and confirm both emails arrive (the notification and the auto-reply).
- Optional: in the Upstash console, confirm `contact:ip:*` and `contact:global:*` keys appear.

## 3. Cloudflare Turnstile widget hostnames (verified 2026-10-22)

Both `n8builds.dev` and `www.n8builds.dev` are authorized on the widget: in a browser on either host, Turnstile reports error 600010 (challenge failed for an automated browser), not 110200 (domain not allowed).
If you ever want the form to work on another hostname (a preview), add it to the widget **and** set `TURNSTILE_ALLOWED_HOSTNAMES` (a Worker variable).

## 4. Duplicate hosts (done 2026-10-22; historical)

Superseded: `www.n8builds.dev` now redirects through `next.config.mjs`, and `n8builds-web.vercel.app` went away with the Vercel project.

`www.n8builds.dev` and `n8builds-web.vercel.app` served full, indexable copies of the site.
Both are now Vercel domain redirects (Project `n8builds-web` → Settings → Domains) to `n8builds.dev`, status 308, keeping the path and query.
Deployment-specific URLs are unaffected.

## 4b. Rewritten blog posts (published 2026-10-22)

The four posts (Welcome, Why I Build in Public, Distribution Is the New Bottleneck, Speed Beats Mastery) were rewritten (about 700 words, two graphics and sources each) and published.
Your four other unpublished drafts (Claude Code + MCP, giant list, terminal IDE, 8 agents) were not touched.
Fact-check fixes from the review were applied on 2026-10-23: VibeLog out of the Welcome post (it is on hiatus), the Gollwitzer wording and an unsourced line in Why I Build in Public, the 448K figure and "through early December" in Distribution (chart redrawn), and the METR wording in Speed Beats Mastery.
Blog pages refresh hourly; after publishing in Studio, expect up to an hour before the live page changes (or redeploy).

## 5. Contact-form firewall rule (done 2026-10-22; historical)

Superseded: the Worker answers 429 after 10 `POST /api/contact` a minute per IP (the `CONTACT_RATE_LIMITER` binding, `DEPLOY.md`); the Vercel rule below no longer exists.

Vercel WAF rule "Contact form flood limit": `POST /api/contact`, 10 requests per 60 seconds per IP, then 429 at the edge, before the function runs.
It is free on Hobby (1 rate-limit rule per project, 1M allowed requests, hard cap with no overage billing) and was verified live: the 11th request in a minute got 429 with `x-vercel-mitigated: deny`.
Change or remove it in Vercel → Project `n8builds-web` → Firewall.

## 5b. Share-card check (done 2026-10-24)

Checked in Discord and opengraph.xyz; its feedback led to titled post cards and 120-character share descriptions (now live).

## Resolved 2026-10-22

- **Orphan build pages:** Portfolio Rank and Solara have "Build log" buttons on the homepage, so every build page in the sitemap is linked (a test enforces it). Appturnity has no build page; `/builds/appturnity` redirects to appturnity.com.
- **`.local-ops.yaml`:** rewritten for this repo; it had been copied from Portfolio 2.0 (including its `local_ops_id`).

## 5c. Build log token (set 2026-10-23)

The build log reads GitHub with a fine-grained token, `n8builds-web build log` (read-only Contents on `scribe`, `solara`, `portfolio-rank`, `tl-dw`, `tube-vault`, `piper-tts`), stored as `GITHUB_TOKEN` (in Vercel until 2026-11-03, now the Worker secret) and in `.env.local`.

- **Rotate it before it expires (about 2027-10-23):** on GitHub, Settings, Developer settings, Fine-grained tokens, regenerate `n8builds-web build log` with the same access, then set the new value with `pass-env pipe n8builds-web/GITHUB_TOKEN -- npx wrangler secret put GITHUB_TOKEN`, update `.env.local`, and redeploy (see "Keys" below).
- **Optional:** add the same token as a repository secret named `BUILD_LOG_GITHUB_TOKEN` (GitHub, n8builds-web, Settings, Secrets and variables, Actions). The nightly "Build log repos" check then fails as soon as that token stops working, instead of when the live page goes stale.
- **A new tracked repo** needs adding to the token's repository list, or the log leaves it out.

## 5d. Roll the release standard out to the build repos (done 2026-10-27)

Done: every project uses release-kit as a dev dependency (v2.0.1) except Solara, and TubeVault has it only on its review branch.
The notes below are kept for history.

n8builds-web follows the release standard (https://github.com/n8watkins/release-kit) since 2026-10-25 and shipped v1.1.0 with it.
The build repos don't yet, so the build log still shows filtered commits for most of them instead of "Shipped vX" releases.

- Tell Claude "roll out the release kit". Claude applies it to TL;DW, TubeVault, Piper TTS, Solara and Portfolio Rank (one commit each, a baseline tag, workflows checked on GitHub). Scribe already meets the standard.
- Claude then proposes a few past milestones to backfill as releases (for example TL;DW 1.0.0); you approve the list before anything is tagged.
- About an hour in total; nothing is needed from you beyond the go-ahead and the milestone list.

## 5e. Pending as of 2026-10-27 (n8builds part done 2026-10-28; the other projects' items are unchecked since)

**n8builds.dev and the admin dashboard**
- [x] Signed in at https://admin.n8builds.dev (2026-10-28).
- [x] Sentry: personal read token (`org:read`, `project:read`, `event:read`) as `SENTRY_AUTH_TOKEN`, with `SENTRY_ORG` and `SENTRY_PROJECTS` (`n8builds,portfolio,n8builds-admin`) on the admin project; a new `n8builds-admin` Sentry project whose DSN (`SENTRY_DSN`) reports the admin's server errors and the daily snapshot's cron monitor (2026-10-28).
- [x] Upstash: a second database, `n8builds-analytics` (N. Virginia, free, in the owner's own Upstash account, since Vercel's free Upstash plan allows one database), as `ANALYTICS_REDIS_REST_URL` and `ANALYTICS_REDIS_REST_TOKEN` on n8builds-web and the admin; dino rounds from both sites verified landing (2026-10-28).
- [x] GitHub: `n8builds-admin billing`, a fine-grained token on Appturnity (Administration read-only), as `GITHUB_ORG_TOKEN` on the admin, for the Actions minutes card. Expires 2027-10-28 (2026-10-28).
- [x] Sentry's portfolio project renamed to `portfolio`, and the portfolio's config updated (dev-portfolio#29).
- Dropped: a 7-day deployment retention. Hobby projects already delete previews, cancelled and failed builds after 30 days, and previews are off on every project now (`git.deploymentEnabled`).
- Still open: the real contact-form send in section 2. An automated browser can't do it: Turnstile withholds its token from one (checked again 2026-10-28), which is it working.

**OpenPing**
- Deploy round 2 and Hosted stage 1: set `WAITLIST_ENABLED` to "true" for the production deploy, run `npm run db:migrate`, then `npm run deploy`.
- Check the Worker's `ADMIN_GITHUB_LOGIN` secret is your GitHub username, then sign in at https://openping.n8builds.dev/login.
- If your Cloudflare account is on Workers Paid, set `WORKERS_PLAN` to "paid".
- For automatic deploys: repo secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, repo variable `D1_DATABASE_ID`.
- Optional: `RESEND_API_KEY` for waitlist confirmation emails.

**Other projects**
- Portfolio Rank: a new Gemini API key, so grading and AI reviews work again.
- Subdomains: `rank.n8builds.dev`, `trailers.n8builds.dev` and `echo.n8builds.dev` (DNS on Cloudflare, domains on Vercel and Render), then Claude updates the links.
- Scribe: approve the site preview; code signing for the installer (a certificate).

## 6. Optional

- **Gmail connector for Claude:** it needs re-authenticating (`/mcp`) if you want Claude to check inboxes during end-to-end email tests.

## Decided

Settled decisions moved to [DECISIONS.md](DECISIONS.md).

## Keys

Checked 2026-11-09 against the secret names on the Worker and in GitHub Actions (names only, no values).
New values go into the owner's pass-env store and are sent with `pass-env pipe <entry> -- <command>`; never commit or paste a value.

- [ ] `GITHUB_TOKEN` (PAT "n8builds-web build log"): needs a new value. Make a new fine-grained PAT, `pass-env pipe n8builds-web/GITHUB_TOKEN -- npx wrangler secret put GITHUB_TOKEN --name n8builds-web`, then delete the old PAT.
- [ ] `SANITY_VIEWER_TOKEN`, `SANITY_WEBHOOK_SECRET` (missing): blog draft preview and publish webhook.
- [ ] Gmail app password: no longer used; revoke it at myaccount.google.com/apppasswords.
- [ ] `TWITCH_CLIENT_SECRET`, `YOUTUBE_API_KEY`: the code reads them but the Worker does not have them; set them or remove the code.
- [x] `TURNSTILE_SECRET_KEY`; Actions `CLOUDFLARE_API_TOKEN`, `RELEASE_TRAIN_KEY`, `SANITY_BACKUP_TOKEN`: set.
