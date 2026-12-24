import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import { pageMetadata } from '@/lib/seo'
import FadeIn from '@/components/ui/FadeIn'
import Reveal from '@/components/ui/Reveal'
import CookieSettingsButton from '@/components/consent/CookieSettingsButton'
import { CONSENT_COOKIE } from '@/lib/consent'
import { STREAMING_SHOWN } from '@/lib/streaming'

export const metadata = pageMetadata({
  title: 'Privacy Policy | n8builds',
  description: 'How n8builds.dev collects, uses, and protects your information.',
  path: '/privacy',
})

const UPDATED = 'December 23, 2026'

export default function PrivacyPolicy() {
  return (
    <>
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative w-full min-h-screen bg-linear-to-b from-darkBlue via-[#06101f] to-darkBlue text-slate-300 focus:outline-none"
      >
        <div className="relative z-10 max-w-3xl mx-auto px-5 sm:px-8 pt-28 pb-24">
          {/* The top of the policy is on screen at load, so it fades in with
              CSS (no waiting on hydration); the rest fades up on scroll. */}
          <FadeIn>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-50">
              Privacy Policy
            </h1>
            <p className="mt-2 text-sm text-slate-450">Last updated: {UPDATED}</p>
          </FadeIn>

          <div className="mt-10 space-y-8 leading-relaxed text-[0.95rem]">
            <FadeIn delay={0.05} className="space-y-8">
              <p>
                This Privacy Policy explains how{' '}
                <strong className="text-slate-100">n8builds.dev</strong> (&ldquo;n8builds,&rdquo;
                operated by Nathan Watkins) collects, uses, and protects your information when you
                visit the site, get in touch, join a waitlist, or subscribe to the newsletter.
              </p>

              <section className="space-y-3">
                <h2 className="text-xl font-bold text-slate-100">Information I collect</h2>
                <ul className="list-disc pl-5 space-y-2 marker:text-cyan-400/60">
                  <li>
                    <span className="text-slate-100">Contact form.</span> When you submit the
                    contact form, here or on my developer portfolio, I collect your name, email address, and message so I can reply.
                    The email I receive also shows your approximate country, worked out from your
                    connection, but never your IP address.
                  </li>
                  <li id="quote" className="scroll-mt-24">
                    <span className="text-slate-100">Free site claim.</span> If you claim a free website
                    for your service business on the homepage, only your email address is sent, to me, by
                    email, with your approximate country as above, so I can write to you about your site.
                    This site doesn&rsquo;t store it, and no automatic email goes back to you.
                  </li>
                  <li id="card" className="scroll-mt-24">
                    <span className="text-slate-100">My digital card.</span> If you use &ldquo;Send me
                    yours&rdquo; on my card, your name, your email address or phone number (or both) and
                    your note, if you write one, are sent to me by email, with how you opened the card and
                    your approximate country as above, so I can get back to you. This site doesn&rsquo;t
                    store them, and no automatic email goes back to you.
                  </li>
                  <li id="waitlist" className="scroll-mt-24">
                    <span className="text-slate-100">Waitlist.</span> If you join the waitlist for
                    an upcoming project on the{' '}
                    <Link href="/upcoming" className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2">
                      upcoming page
                    </Link>
                    {' '}or the homepage, where it goes depends on whether my{' '}
                    <a href="#newsletter" className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2">
                      newsletter
                    </a>{' '}
                    is on. While it is on, your email address, the projects you picked and the page
                    that linked you go to Kit, which emails you the link to confirm, and this site
                    doesn&rsquo;t keep your address; leave with the unsubscribe link in any email
                    from Kit. While it is off, I keep your email address, the projects you picked,
                    when you signed up and confirmed, and where you came from (the project you
                    arrived interested in, and the page that linked you, without its query string).
                    I email you a link to confirm, and an unconfirmed request is deleted after 7
                    days. Once you confirm, I keep it until you leave, and use it only to email you
                    about those projects. Every email I send for these sign-ups has a link to leave,
                    which deletes your entry and everything stored with it from the database at once
                    (backups that still hold it are deleted after 30 days); you can also ask for
                    that link on the{' '}
                    <Link href="/upcoming/leave" className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2">
                      leave page
                    </Link>
                    . These sign-ups are kept in a private Cloudflare D1 database, apart from
                    everything else, that only I can read; the links in their emails are stored only
                    as one-way hashes.
                  </li>
                  <li id="newsletter" className="scroll-mt-24">
                    <span className="text-slate-100">Newsletter.</span> If you subscribe to the n8builds
                    newsletter on the homepage or the{' '}
                    <Link href="/blog" className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2">
                      blog
                    </Link>
                    , your email address and the topics you picked go to Kit, the email service that
                    keeps the n8builds list and sends it. This site doesn&rsquo;t store your address. Kit
                    emails you a link to confirm, and nothing else is sent until you click it. You get
                    only the topics you picked, and every email has an unsubscribe link, handled by Kit.
                  </li>
                  <li>
                    <span className="text-slate-100">Usage analytics.</span> With your permission
                    where the law requires it, I use Google Analytics to understand how the site is
                    used (pages viewed, device type, approximate location). I look at it in
                    aggregate and don&rsquo;t use it to identify you. The site shows no ads, and
                    it always tells Google not to use the data for advertising (see{' '}
                    <a href="#cookies" className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2">
                      Cookies and your choices
                    </a>
                    ).
                  </li>
                  <li>
                    <span className="text-slate-100">The dino game.</span> If you play the catch game
                    in the AI kit (here or on my developer portfolio), the site counts the round and
                    its score, with your country and region from the request. To count players
                    without tracking anyone, it turns your IP address and browser name into a code
                    with a random key that changes every day and is deleted after two days, so the
                    code can&rsquo;t be traced back to you or linked across days. Your IP address
                    and browser are never stored, no cookie is set, and nothing is saved on your
                    device for this. The high scores keep only the score, the site, the country and
                    the date.
                  </li>
                  <li>
                    <span className="text-slate-100">The map on my developer portfolio.</span> To draw
                    a line from Los Angeles to roughly where you are, the map uses the approximate
                    city Cloudflare works out from your connection, rounded to about 35 miles. It is
                    not stored or logged, no cookie is set, and your browser never asks for your
                    location.
                  </li>
                  <li>
                    <span className="text-slate-100">Bot protection.</span> Every form on this site
                    (contact, free site claim, waitlist, newsletter and &ldquo;Send me yours&rdquo; on my card) is
                    protected by Cloudflare Turnstile, which collects limited device and interaction
                    signals to confirm you are a human and to block automated abuse. It runs only once you start filling in one of
                    those forms, not when you just read a page.
                  </li>
                  <li>
                    <span className="text-slate-100">Error monitoring.</span> To catch and fix bugs,
                    the site uses Sentry. When an error occurs it may capture technical details
                    along with your IP address, browser and device information, and a recording
                    (&ldquo;session replay&rdquo;) that starts up to about a minute before the error
                    and can run for the rest of that visit, an hour at most. Without an error, no
                    recording is sent: the last minute or so is only held in your browser. Replays
                    mask text and form inputs by default.
                  </li>
                </ul>
              </section>

              <section id="party-games" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-bold text-slate-100">Party games</h2>
                <p>
                  The party games at{' '}
                  <a
                    href="https://partygames.n8builds.dev"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                  >
                    partygames.n8builds.dev
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>{' '}
                  work a little differently from the rest of the site.
                </p>
                <ul className="list-disc pl-5 space-y-2 marker:text-cyan-400/60">
                  <li>
                    <span className="text-slate-100">No accounts, no ads.</span> Nobody signs in, and
                    the games show no ads.
                  </li>
                  <li>
                    <span className="text-slate-100">Parties.</span> A party keeps the nicknames
                    players type and their game moves only while it is open, four hours at most.
                    Then they are deleted. Joining uses a four-digit code that expires.
                  </li>
                  <li>
                    <span className="text-slate-100">IP addresses.</span> Your IP address is used to
                    limit how often one connection can start or join a party and post a score. It
                    also appears in the host&rsquo;s request logs, which are kept for a few days.
                  </li>
                  <li>
                    <span className="text-slate-100">Bot check.</span> Starting a party runs
                    Cloudflare Turnstile, a bot check (see{' '}
                    <a href="#third-party" className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2">
                      Third-party services
                    </a>
                    ).
                  </li>
                  <li>
                    <span className="text-slate-100">High scores.</span> A high score keeps three
                    initials, the score and the time. It has no end date.
                  </li>
                  <li>
                    <span className="text-slate-100">Hot Potato voice mode.</span> Voice uses your
                    browser&rsquo;s built-in speech recognition, which may send audio to the
                    browser&rsquo;s maker (Google for Chrome, Apple for Safari). The game itself
                    receives and keeps no audio.
                  </li>
                  <li>
                    <span className="text-slate-100">Who Am I? pictures.</span> The pictures of the people
                    to guess are loaded by your device from Wikimedia, the foundation behind Wikipedia, which
                    sees your IP address and browser when it sends them, under the{' '}
                    <a
                      href="https://foundation.wikimedia.org/wiki/Policy:Privacy_policy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                    >
                      Wikimedia Privacy Policy
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                    .
                  </li>
                  <li>
                    <span className="text-slate-100">Settings.</span> Your nickname, sound and similar
                    settings are remembered only in your browser.
                  </li>
                </ul>
              </section>

              <section className="space-y-3">
                <h2 className="text-xl font-bold text-slate-100">How I use it</h2>
                <p>
                  I use this information to respond to your inquiries, email waitlist members about
                  the projects they joined for, understand and improve the site, and protect it from
                  spam and abuse. I do not sell your personal information.
                </p>
              </section>

              <section id="third-party" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-bold text-slate-100">Third-party services</h2>
                <ul className="list-disc pl-5 space-y-2 marker:text-cyan-400/60">
                  <li>
                    <span className="text-slate-100">Cloudflare Turnstile.</span> This site uses
                    Cloudflare Turnstile to protect against spam and abuse. Turnstile may collect
                    information about your device and behavior to verify that you are human. Your
                    use of Turnstile is governed by Cloudflare&rsquo;s Privacy Policy and the{' '}
                    <a
                      href="https://www.cloudflare.com/turnstile-privacy-policy/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                    >
                      Cloudflare Turnstile Privacy Addendum
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                    .
                  </li>
                  <li>
                    <span className="text-slate-100">Google Analytics.</span> Usage data is
                    processed by Google under the{' '}
                    <a
                      href="https://policies.google.com/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                    >
                      Google Privacy Policy
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                    .
                  </li>
                  <li>
                    <span className="text-slate-100">Sentry.</span> Error and performance monitoring
                    is processed by Sentry under the{' '}
                    <a
                      href="https://sentry.io/privacy/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                    >
                      Sentry Privacy Policy
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                    .
                  </li>
                  <li>
                    <span className="text-slate-100">Email.</span> Messages from the forms are
                    delivered to me by email so I can respond directly. The site&rsquo;s own emails
                    (those messages, the automatic reply to the contact form, and the emails for
                    waitlist sign-ups kept here) go through Cloudflare Email Service by way of
                    mailroom, a small service of mine. It keeps each email&rsquo;s recipient, kind
                    and time for 400 days, without the content, and stops mailing an address that
                    bounces for good or marks an email as spam.
                  </li>
                  <li>
                    <span className="text-slate-100">Kit.</span> The newsletter, and waitlist
                    sign-ups made while it is on, are handled by Kit under the{' '}
                    <a
                      href="https://kit.com/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                    >
                      Kit Privacy Policy
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                    .
                  </li>
                  <li>
                    <span className="text-slate-100">Hosting.</span> The site is hosted on Cloudflare,
                    which may process basic request logs to serve and secure the site, and keeps this
                    site&rsquo;s own waitlist and its anonymous counters in Cloudflare D1. Cloudflare Web
                    Analytics also counts page views and measures page speed, without cookies and
                    without any identifier that follows you from visit to visit.
                  </li>
                  <li>
                    <span className="text-slate-100">Daily counts.</span> The site keeps anonymous
                    daily counts of newsletter sign-ups by page, downloads by app, and clicks out to
                    GitHub and LinkedIn. They set no cookie and hold nothing about you.
                  </li>
                </ul>
              </section>
            </FadeIn>

            <Reveal>
              <section id="cookies" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-bold text-slate-100">Cookies and your choices</h2>
                <p>
                  The analytics cookies on this site are Google Analytics cookies (named{' '}
                  <code className="font-mono text-[0.85em] text-slate-200">_ga</code> and{' '}
                  <code className="font-mono text-[0.85em] text-slate-200">_ga_&lt;id&gt;</code>), which tell
                  repeat visits apart and last up to two years. Whether they are set depends on where you are:
                </p>
                <ul className="list-disc pl-5 space-y-2 marker:text-cyan-400/60">
                  <li>
                    <span className="text-slate-100">In the EEA, the UK, Switzerland and Quebec</span>, analytics
                    is off until you say yes. If your browser&rsquo;s time zone is in Europe or covers Quebec
                    (Eastern Canada, so visitors in Ontario are asked too), a banner asks you first, and Google
                    Analytics isn&rsquo;t loaded at all until you accept; if you decline, it never loads. As a
                    backstop, Google&rsquo;s Consent Mode also treats visits from these places as &ldquo;no
                    analytics cookies&rdquo; unless you have accepted, so if your time zone says otherwise, Google
                    may receive basic, cookieless signals about the visit (such as the page and time) without any
                    cookie or identifier being stored.
                  </li>
                  <li>
                    <span className="text-slate-100">Everywhere else</span>, analytics is on by default, and you
                    can turn it off at any time.
                  </li>
                  <li>
                    <span className="text-slate-100">Global Privacy Control.</span> If your browser sends the{' '}
                    <a
                      href="https://globalprivacycontrol.org/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                    >
                      Global Privacy Control
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>{' '}
                    signal, wherever you are, I treat it as a decline: Google Analytics isn&rsquo;t loaded unless
                    you turn it on yourself in the cookie settings.
                  </li>
                </ul>
                <p>
                  Your choice is saved in a small cookie,{' '}
                  <code className="font-mono text-[0.85em] text-slate-200">{CONSENT_COOKIE}</code>, which holds
                  only &ldquo;granted&rdquo; or &ldquo;denied&rdquo; and lasts 12 months. It is set for
                  n8builds.dev and its subdomains, so the same choice applies on my developer portfolio at
                  portfolio.n8builds.dev. Because it only records your choice, it is strictly necessary and
                  doesn&rsquo;t need consent itself, and it is never used to track you. A copy is kept in your
                  browser&rsquo;s local storage in case cookies are blocked; it never leaves your device.
                </p>
                <p>
                  To change your choice, use{' '}
                  <CookieSettingsButton className="cursor-pointer text-cyan-400 hover:text-cyan-300 underline underline-offset-2" />{' '}
                  (also in the footer of every page). Declining removes the Google Analytics cookies already
                  set. Advertising use is always denied. You can also block or delete cookies in your
                  browser settings or with an extension without affecting the rest of the site.
                </p>
              </section>
            </Reveal>

            <Reveal>
              <section id="comments" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-bold text-slate-100">Comments</h2>
                <p>
                  Notes have comments, provided by{' '}
                  <a
                    href="https://giscus.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                  >
                    giscus
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>{' '}
                  and stored on GitHub as discussions. Nothing is loaded from giscus or GitHub until
                  you scroll down to the comments. Signing in is with GitHub, it is optional, and you
                  only need it to write a comment or react; GitHub&rsquo;s privacy statement covers
                  what it does with your account.
                </p>
              </section>
            </Reveal>

            <Reveal>
              <section id="videos" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-bold text-slate-100">Videos in notes</h2>
                <p>
                  Some notes include a YouTube video, in YouTube&rsquo;s privacy-enhanced (no-cookie)
                  player. It is loaded from YouTube once you scroll near it, and YouTube may collect
                  viewing data under the{' '}
                  <a
                    href="https://policies.google.com/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                  >
                    Google Privacy Policy
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                  .
                </p>
              </section>
            </Reveal>

            {STREAMING_SHOWN && (
              <Reveal>
                <section className="space-y-3">
                  <h2 className="text-xl font-bold text-slate-100">Live streams</h2>
                  <p>
                    While I&rsquo;m streaming, a small player in the corner of the page shows the
                    stream from Twitch or YouTube. Those players are loaded from Twitch and YouTube
                    only while I&rsquo;m live, and they may set their own cookies and collect viewing
                    data under the{' '}
                    <a
                      href="https://www.twitch.tv/p/legal/privacy-notice/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                    >
                      Twitch Privacy Notice
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>{' '}
                    and the{' '}
                    <a
                      href="https://policies.google.com/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                    >
                      Google Privacy Policy
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                    . YouTube streams use YouTube&rsquo;s privacy-enhanced (no-cookie) player. X
                    streams are only linked, never embedded. Closing or minimizing the player is
                    remembered in your browser&rsquo;s local storage, which never leaves your device.
                  </p>
                </section>
              </Reveal>
            )}

            <Reveal>
              <section className="space-y-3">
                <h2 className="text-xl font-bold text-slate-100">
                  Data retention &amp; your choices
                </h2>
                <p>
                  I keep contact-form submissions only as long as needed to respond and maintain our
                  correspondence. Waitlist sign-ups kept on this site stay until you leave (see{' '}
                  <a href="#waitlist" className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2">
                    Waitlist
                  </a>
                  ), and newsletter subscriptions, including waitlist sign-ups held by Kit, until
                  you unsubscribe (see{' '}
                  <a href="#newsletter" className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2">
                    Newsletter
                  </a>
                  ). To request access to or deletion of your information, email me at{' '}
                  <a
                    href="mailto:contact@n8builds.dev"
                    className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                  >
                    contact@n8builds.dev
                  </a>
                  .
                </p>
              </section>
            </Reveal>

            <Reveal>
              <section className="space-y-3">
                <h2 className="text-xl font-bold text-slate-100">Contact</h2>
                <p>
                  Questions about this policy? Reach me at{' '}
                  <a
                    href="mailto:contact@n8builds.dev"
                    className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                  >
                    contact@n8builds.dev
                  </a>
                  .
                </p>
              </section>
            </Reveal>
          </div>
        </div>
      </main>
    </>
  )
}
