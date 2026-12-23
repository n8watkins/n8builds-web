# n8builds - n8builds.dev

The public builder lab of Nathan Watkins: a Next.js site for building software in public (apps, AI tools, Chrome extensions, experiments, and the N8's Notions blog).

**Live at [n8builds.dev](https://n8builds.dev)**, on Cloudflare Workers through OpenNext (deploys from `main`; see [`DEPLOY.md`](DEPLOY.md)), DNS via Cloudflare.

Current project state, decisions and conventions live in [`docs/HANDOFF.md`](docs/HANDOFF.md).
The owner to-do list (what only the owner can do: keys, accounts, links) is Part 1 of [`docs/NEXT_STEPS.md`](docs/NEXT_STEPS.md); [`docs/OWNER_TODO.md`](docs/OWNER_TODO.md) keeps the detailed records of past and pending setup steps.
Last full analysis of the site: 2026-12-21, by Claude Opus 5.6 ([record](docs/audits/2026-12-21-full-analysis.md)).

## Stack

- Next.js 16 (App Router, Turbopack for dev, tests and the production build), React 19, TypeScript (strict)
- Tailwind CSS 4 (configured in `app/globals.css`), Motion (`motion/react`)
- React Hook Form + Zod
- Sanity (read-only CDN client) for the N8's Notions blog
- Email through the shared mailroom Worker (Cloudflare Email Service underneath), Cloudflare Turnstile, rate limits in Durable Objects, Cloudflare D1 for the waitlist and the anonymous counters ([docs/DATABASE.md](docs/DATABASE.md))
- Kit for the newsletter and its per-post emails ([DEPLOY.md](DEPLOY.md))
- Sentry (on in production; inert without `NEXT_PUBLIC_SENTRY_DSN`), GA4, Cloudflare Web Analytics
- Vitest (unit), Playwright + axe (E2E and accessibility), Lighthouse budgets

The site is dark-only and honors `prefers-reduced-motion` everywhere.

## Project structure

```
app/
  api/                      contact, card, newsletter, waitlist, game, live, build-log, sanity (revalidate webhook), draft-mode, health
  blog/, blog/[slug]/       N8's Notions (ISR, every six hours, and at once when a post is published)
  builds/, builds/[slug]/   The build log and the build detail pages
  card/, card/show/         The unlisted networking card (and its .vcf)
  games/, upcoming/, live/  n8games, What's cookin' (with the waitlist), the live stream redirect
  loadout/, privacy/        Static pages
  layout.tsx, page.tsx      Root layout and homepage
  globals.css               Tailwind theme and global styles
components/
  sections/                 Homepage sections (Hero, NowBuilding, FeaturedProjects, Loadout, ...)
  layout/                   Navbar, Footer (contact card), SiteFooter
  ContactForm/              Form UI and useContactFormSubmit
  blog/, build-log/, card/, live/, upcoming/, ui/, features/, magicui/
data/                       builds.tsx (single source of truth for builds), upcoming.ts (What's cookin'), shelves, loadout, stacks
hooks/                      usePrefersReducedMotion, useHydrated, useNewsletterOn, analytics tracking hooks
lib/
  security/                 headers.mjs (CSP), rateLimiter, turnstile, validation, testMode
  email/                    send (the mailroom binding), sender, templates, icons (generated)
  newsletter/               Kit client, the on/off switch, the per-post emails
  card.ts                   The networking card's config
  validations/contact.ts    Zod schema shared by client and server
worker/                     The Worker's entry point (index.js), edge cache, range requests, rate-limit counters
migrations/                 D1 migrations (waitlist/, analytics/)
tests/
  unit/                     Vitest
  e2e/                      Playwright (api/, pages, contact form, reduced motion, security headers)
```

## Getting started

Requires Node.js 22.19+ (Lighthouse 13 and Vitest need it; CI uses Node 24).

```bash
git clone https://github.com/n8watkins/n8builds-web.git
cd n8builds-web
npm install
cp .env.example .env.local   # then fill in values; each variable is documented there
npm run dev                  # http://localhost:3737
```

Under `next dev`, Turnstile verification is skipped and the rate limits are kept in memory; email sends only on Cloudflare, so try a real send with `npm run preview` or on the live site.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port 3737 |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint; fails on any warning |
| `npm run type-check` | `tsc --noEmit` |
| `npm run test:unit` | Vitest |
| `npm run test:e2e` | Playwright (contact API + Chromium) against a production build |
| `npm run test:e2e:all` | Playwright on Chromium, Firefox, WebKit and mobile |
| `npm run test:affected` | Playwright specs of only the areas a branch changes (`tests/e2e/areas.json`) |
| `npm run build:worker` / `npm run preview` / `npm run deploy` | OpenNext build for Cloudflare / local Worker preview / deploy ([`DEPLOY.md`](DEPLOY.md)) |
| `npm run db:migrate` | Apply the D1 migrations to both remote databases |
| `npm test` | Unit + E2E |
| `npm run lighthouse` | Lighthouse budgets on the production build (build first; see below) |
| `npm run analyze` | Turbopack bundle analyzer (`next analyze`; no build output) |

Playwright builds and starts the app itself on port 3747 (`E2E_PORT` overrides it) in `CONTACT_TEST_MODE`, with Cloudflare's always-pass Turnstile test keys.
No email is sent (the would-be emails wait in `/api/test/outbox`), the waitlist and counters use local D1 databases, and GA and Sentry are forced off.

Lighthouse: `npm run build && npm run lighthouse` (`LIGHTHOUSE_PORT`, default 3747).
It audits five pages five times each on desktop and three of them three times on a phone profile, checks the medians against the budgets in `scripts/lighthouse.mjs`, and writes HTML reports to `.lighthouse/`.
Under WSL, set `CHROME_PATH` to a Linux Chrome.

CI (GitHub Actions) runs on every push to `main` and every pull request: lint, type-check and unit tests.
A pull request also runs the browser tests and Lighthouse budgets for the areas it changes (`tests/e2e/README.md`), and a push to `main` the `@smoke` tests (no Lighthouse or Cloudflare build, which the pull request ran).
A nightly workflow runs the full suite on all six Playwright projects against `main`, since blog content in Sanity changes without a commit.

## Contact form

Request flow in `app/api/contact/route.ts`:

1. Body size cap (10KB) and a JSON content type (anything else gets 415).
2. JSON parse and Zod validation, including the honeypot field, which must be empty.
3. Cloudflare Turnstile verification (`siteverify`), including the hostname the token was issued on.
4. Per-IP rate limit (5/hour; IPv6 per /64).
5. Site-wide daily limit (`CONTACT_DAILY_LIMIT`, default 50), counted only for verified submissions.
6. Per-recipient auto-reply limit (1/day per address); past it, only the auto-reply is skipped.
7. Notification email to the owner and an auto-reply to the sender, with all user input HTML-escaped at template time.

Every free check runs before the first rate-limit counter, so requests without a solved Turnstile challenge are never counted.
In front of all this, the Worker (`worker/index.js`) answers 429 after 10 `POST /api/contact` per minute per IP, before Next runs.

Rate-limit counters live in Durable Objects (one per limit and key), so every Worker instance shares them.
Everything fails closed in production: a missing Turnstile secret, a Turnstile error, a missing counters binding, or a counter error or timeout rejects the submission with a message to email directly.

On the client, Send stays disabled until the form has hydrated.
If Turnstile has not issued a token yet, the button shows "Verifying..." and sends once it arrives, or explains the failure after 15 seconds.

To exercise the real API locally, run a production build with `CONTACT_TEST_MODE=1` and the test secret `1x0000000000000000000000000000000AA`.
Test mode sends no email, always uses an in-memory rate limiter, and is ignored on a deployed site (`APP_ENV` set).

## Newsletter

The newsletter runs on Kit (double opt-in form `10272595`, the `KIT_FORM_ID` var in `wrangler.jsonc`; the V4 key is the Worker secret `KIT_API_KEY`).
Kit keeps the list, sends the confirm email and handles unsubscribes, so the site stores no newsletter addresses.
Every new blog post becomes one Kit draft, made by the 15-minute cron, and the owner is emailed to review it; he sends or deletes it in Kit (`lib/newsletter/posts.ts`).
An on/off switch decides whether any of it is live: it is stored in the `n8builds-waitlist` D1 database (`newsletter_settings`, with every change in `newsletter_switch_log`) and set from `admin.n8builds.dev/newsletter` over the `NEWSLETTER` service binding, which reaches the `NewsletterAdmin` entrypoint in `worker/index.js`.
The switch has been on since 2026-12-03.
[DEPLOY.md](DEPLOY.md) has the operations and [docs/DATABASE.md](docs/DATABASE.md) the tables.

## Networking card

`/card` is an unlisted page (no index, not in the sitemap or any menu) for saving the owner's contact, reaching out, or sending your own details.
`/card/show` shows the card's QR codes, `/card/nathan-watkins.vcf` is the contact file, and `POST /api/card` ("Send me yours") applies the contact form's layers (size cap, Turnstile, rate limits) and emails the owner.
Everything about the card (name, line, address, socials, optional phone) comes from `lib/card.ts`; the decision is in [`docs/DECISIONS.md`](docs/DECISIONS.md) ("Networking card").

## Security

- Security headers, including an enforced Content-Security-Policy, live in `lib/security/headers.mjs`.
  Any new third-party origin must be added there or the browser blocks it.
- Scripts keep `'unsafe-inline'` because App Router pages inline RSC payload scripts; nonces would force every page to render dynamically.
- CSP violations are reported to Sentry when a DSN is set.
- `tests/e2e/security-headers.spec.ts` asserts the headers and fails on any CSP violation.

## License

MIT.
