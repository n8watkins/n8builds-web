-- The per-post newsletter email (lib/newsletter/posts.ts, docs/DATABASE.md):
-- every new N8's Notions post becomes one scheduled Kit broadcast, made by
-- the 15-minute cron. One row per post, claimed before Kit is called, so a
-- post is never emailed twice. No personal data: Kit keeps the addresses.
--
-- The start time (newsletter_settings k = 'posts_since', from 0004) is
-- written by the first cron run with the newsletter on: only posts published
-- after it are ever emailed.

CREATE TABLE newsletter_post_emails (
  -- The post's Sanity document _id: one email per post, ever, whatever is edited later.
  post_id TEXT PRIMARY KEY CHECK (length(post_id) BETWEEN 1 AND 200),
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  -- The post's publishedAt when it was claimed (ISO).
  published_at TEXT NOT NULL,
  -- claimed:   written just before calling Kit. A row left here means the run
  --            stopped before Kit's answer was recorded: check Kit's broadcasts
  --            before doing anything; it is never retried on its own.
  -- scheduled: Kit accepted it (broadcast_id) and sends it at send_at.
  -- failed:    Kit refused it or could not be reached (error). Never retried
  --            on its own; a timeout may still have created it in Kit.
  -- skipped:   never sent on purpose (error says why: too_old, no_audience).
  status TEXT NOT NULL CHECK (status IN ('claimed', 'scheduled', 'failed', 'skipped')),
  claimed_at TEXT NOT NULL,
  -- When Kit was asked to send it (ISO); null for a skipped post.
  send_at TEXT,
  broadcast_id TEXT,
  error TEXT,
  -- When Kit answered, or when it was skipped (ISO).
  done_at TEXT
);
-- The daily cap counts the claims of the last 24 hours.
CREATE INDEX newsletter_post_emails_claimed ON newsletter_post_emails (claimed_at);
