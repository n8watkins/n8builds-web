# Cloudflare Security Insights - triage & rationale

_Reference for the recurring Cloudflare "Security Insights" findings on
**n8builds.dev**._

> **Out of date since 2026-11-03.**
> Everything below the line was triaged on 2026-06-25, when the site ran on Vercel and Cloudflare was DNS-only.
> The site now runs on Cloudflare Workers (`DEPLOY.md`): `n8builds.dev` and `www.n8builds.dev` are Workers custom domains, so Cloudflare serves and sits in front of every request, and their DNS records are managed by the Worker's `routes`.
> That reverses the main conclusion below: findings about proxying, "exposed origin" IPs and edge features no longer follow from "we're on Vercel".
> The Vercel WAF rule on `POST /api/contact` is gone too; the Worker's `CONTACT_RATE_LIMITER` binding does its job (`DEPLOY.md`).
> Judge each new finding on its own merits instead of using the quick reference at the end.
> Email is sent through the shared mailroom Worker with Cloudflare Email Service (not Gmail SMTP), so the SPF, DKIM and DMARC notes also need a fresh look; this file has not been rechecked against the live DNS records.
> `public/.well-known/security.txt` and the `/security.txt` redirect are still in the repo.
> The November follow-ups (DMARC reports, a stricter DMARC policy, two-factor sign-in for the Cloudflare account) are tracked in `docs/NEXT_STEPS.md`.

---

Triaged: **2026-06-25** (export `Cloudflare_…_SecurityInsights_20260625_2017.csv`).

---

## The one fact that explained everything in June 2026: we were on Vercel, Cloudflare was DNS-only (no longer true)

- **n8builds.dev is hosted on Vercel.** The apex `A` record is `76.76.21.21`
  (Vercel's shared anycast IP), `www`/`portfolio` are `CNAME → cname.vercel-dns.com`.
- **All web DNS records are "DNS only" (grey cloud) on purpose.** Vercel manages
  its own TLS and routing; putting Cloudflare's proxy (orange cloud) in front of
  Vercel **breaks the site with HTTP 525** (TLS handshake failure). We hit this
  exact error at launch on 2026-06-12 - symptom is Cloudflare IPs (`104.21.x` /
  `172.67.x`) showing on the apex instead of `76.76.21.21`.
- **Cloudflare's only jobs here are DNS + Email Routing** (`contact@n8builds.dev`
  → Gmail). It is **not in the request path** for web traffic and never sees a
  page load.

**Consequence:** any finding whose fix is "turn on a Cloudflare proxy feature"
(Bot Fight Mode, WAF, managed rules, Under Attack mode, caching, proxying the A
record) **cannot work for us and should be ignored.** Those features only act on
proxied (orange-cloud) traffic, and we can't proxy without breaking Vercel.

---

## The findings (2026-06-25)

| Severity | Finding | Verdict | Why |
|---|---|---|---|
| Moderate | **Unproxied A Record / "exposed origin IP"** | **Ignore** | The "exposed" IP is Vercel's shared anycast IP, not a private origin server. Vercel absorbs DDoS + terminates TLS at its edge. Proxying it through Cloudflare breaks the site (525). |
| Low ×3 | **DMARC Record Error / missing** | **Fixed** | Legit - the domain sends & receives mail. Added the DMARC record (see below). |
| Low | **Security.txt not configured** | **Fixed** | Legit, low effort. Added `public/.well-known/security.txt` (RFC 9116) + a `/security.txt` redirect. |
| Moderate | **Bot Fight Mode not enabled** | **Ignore** | Bot Fight Mode only inspects **proxied** traffic, which we don't have. The contact form is already protected at the app layer (Cloudflare **Turnstile** + honeypot + rate limiter on `/api/contact`). |

### What we actually changed
- **DNS (Cloudflare, manual):** added a `TXT` record at host `_dmarc` →
  `v=DMARC1; p=none; rua=mailto:&lt;the owner's inbox&gt;; fo=1`
- **Repo:** `public/.well-known/security.txt` + a permanent `/security.txt`
  redirect in `next.config.mjs` (commit `456e4e3`).

---

## Email auth status (as of 2026-06-25, not rechecked)

Cloudflare *does* legitimately surface email-auth gaps, because we run mail on
this domain. Current state:

- **SPF:** `v=spf1 include:_spf.mx.cloudflare.net ~all` - present (covers
  Cloudflare Email Routing's inbound forwarding).
- **DMARC:** `v=DMARC1; p=none; …` - present, **monitor-only**. `p=none` does not
  reject/quarantine anything, so it can't hurt deliverability; it just collects
  aggregate reports.
- **DKIM:** not configured.

**To tighten later** (only after a few weeks of clean DMARC reports): add
`include:_spf.google.com` to SPF (for outbound Gmail "send as"), set up DKIM for
the domain, then move DMARC `p=none` → `p=quarantine` → `p=reject`. Don't jump
straight to `p=reject` - the Cloudflare-routing + Gmail-send-as setup needs SPF/
DKIM alignment verified first or legit mail can bounce.

---

## Quick reference - "Cloudflare flagged X again" (June 2026: do not use, see the note at the top)

- **"Proxy your DNS" / "unproxied record" / "exposed origin"** → **Ignore.**
  Vercel requires DNS-only.
- **"Bot Fight Mode" / "WAF" / "managed rules" / "Under Attack" / "caching"** →
  **Ignore.** All require proxied traffic. Bot protection lives in the app
  (Turnstile + honeypot + rate limiter), plus Vercel's own WAF rule that
  rate-limits `POST /api/contact` at Vercel's edge (added 2026-10-22).
- **"DMARC / SPF / DKIM / email spoofing"** → **Real.** Handle in DNS; see the
  email-auth section above.
- **"security.txt"** → already shipped. If it says *expired*, bump the `Expires:`
  date in `public/.well-known/security.txt`.

**Rule of thumb:** if the recommended fix is a Cloudflare *proxy/edge* feature,
it doesn't apply to us. If it's a *DNS record* (email auth) or a *file we serve*
(security.txt), it might be real - evaluate it.
