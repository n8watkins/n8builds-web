# Full analysis of n8builds.dev

- Date: 2026-12-21.
- Done by: Claude Opus 5.6 (the lead and six reviewers) with Claude Sonnet 5.6 (two reviewers).
- Commit analyzed: [`d31652c`](https://github.com/n8watkins/n8builds-web/commit/d31652c) on `main`, and the live site on the same day.
- Nothing was changed during the analysis.

"You" and "your" in this record mean the site's owner.

## Verdict

The site is well built, fast on a computer and hard to break into.
A few forms and project pages tell people something wrong, and when something fails, nobody is told.
Almost all of it is easy to put right.

## Scope and method

Twelve areas were covered: first visit, design and layout, accuracy of the content, speed, accessibility, search and sharing, code health, tests and CI, security and privacy, reliability, newsletter and analytics, state of the project.
Eight reviewers each took one part, using the code, the live site, GitHub run history and the public repositories of each project.
The lead then checked the important findings again.
The live site got normal page views and light lab measurements only.
No form was submitted.
Speed numbers are lab results from one PC and not from real visitors.
Security and privacy items that are not fixed yet are left out here and tracked privately.

## Status per area

| Area | Status | Summary |
|---|---|---|
| First visit | Mixed | It is clear that he builds a lot. It is less clear what a visitor should do next. |
| Design and layout | Mixed | Consistent and clean at every width. A few visible breaks need fixing. |
| Is it true and current? | Needs work | Most text is right. Several project pages describe versions that no longer exist. |
| Speed | Mixed | Excellent on a computer. The homepage and the Pulse page are slow on a phone. |
| Accessibility | Mixed | Automated checks are nearly clean. Two keyboard problems on the homepage are real. |
| Search and sharing | Good | Technically in very good order. The words in titles could work harder. |
| Code health | Good | Tidy, typed and well tested. The weight is in previews and old files. |
| Tests and CI | Needs work | Strong coverage, but too many jobs per change and a nightly run nobody could trust. |
| Security and privacy | Needs work | No way in was found, and the remaining items are tracked privately. |
| Reliability | Mixed | It keeps running when other services fail. When a form or an email fails, nobody hears. |
| Newsletter and analytics | Needs work | Carefully built, but people can be missed, and the key actions are not counted. |
| State of the project | Needs work | A lot is finished but undecided, and the to-do lists disagree. |

## Findings, ranked

All findings were open on 2026-12-21.
Change a finding's status line to `fixed in #N` when it lands.

### High

#### 1. The contact form can say "failed" when your message arrived

- Severity: high.
- Status: fixed in #428.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

Two emails go out: one to you, one back to the visitor.
If only the second one fails, the visitor sees "Failed to send email. Please try again later."

**Why it matters:**
A possible client thinks you never got it.
They send it again, or give up.

**Fix:**
Once your copy is sent, tell the visitor it worked.
Record the failed reply separately.

**Evidence:**
We ran the site's own code with only the reply refused.
Your notice was sent, and the visitor's result was a failure.
See [lib/email/sender.ts](https://github.com/n8watkins/n8builds-web/blob/d31652c/lib/email/sender.ts).

#### 2. Launch announcements would miss everyone who joined since December 3

- Severity: high.
- Status: open.
- Needs: an owner decision.
- Checked: twice (a reviewer and the lead).

New waitlist sign-ups go to Kit.
The announcement tool in your admin still emails only the older list in the site's database.

**Why it matters:**
If you announce a launch from the admin, the newest people get nothing, and nothing warns you.

**Fix:**
Send launch news from Kit, plus the older list once.
Until then, put a warning on the admin's announcement page.

**Evidence:**
[app/api/waitlist/route.ts](https://github.com/n8watkins/n8builds-web/blob/d31652c/app/api/waitlist/route.ts#L97) stores nothing on the site any more.
[lib/announce/service.ts](https://github.com/n8watkins/n8builds-web/blob/d31652c/lib/announce/service.ts#L208) counts and sends from the old table only.

#### 3. A new blog post can go live and never be emailed

- Severity: high.
- Status: fixed in #428.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

The email job looks at the date typed in the post, not at when you pressed Publish.
If that date is more than three days old, the post is skipped for good.

**Why it matters:**
If you write for a week and then publish, your subscribers hear nothing, and you are not told.

**Fix:**
Use the moment the post first goes live.
Fill in today's date by default in the Studio.
Send yourself an alert when a post is skipped.

**Evidence:**
The site's own code was run against a test database, and a post dated four days back was marked "too old".
See [lib/newsletter/posts.ts](https://github.com/n8watkins/n8builds-web/blob/d31652c/lib/newsletter/posts.ts#L66).

#### 4. The Portfolio Rank page says AI ranks people. It no longer does

- Severity: high.
- Status: fixed in #429.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

The [page](https://n8builds.dev/builds/portfolio-rank) says "Rankings start from AI: Gemini judges portfolios head to head".
It also says 1,700+ portfolios, hosted on Vercel, at an old address.

**Why it matters:**
It wrongly describes how real people's sites are judged.

**Fix:**
Say it ranks by code checks, then by people's votes.
Update to 3,000+ portfolios, Cloudflare and [portfoliorank.dev](https://portfoliorank.dev).

**Evidence:**
The project's own ranking notes say "no AI model grades a page, no AI comparison runs, no AI vote counts".
The text is in [data/builds.tsx](https://github.com/n8watkins/n8builds-web/blob/d31652c/data/builds.tsx#L809).

#### 5. Embedded X posts are broken in two blog posts

- Severity: high.
- Status: fixed in #430.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

[Beyond Prompting](https://n8builds.dev/blog/beyond-prompting) and [the Claude Artifacts post](https://n8builds.dev/blog/claude-artifacts-arent-going-to-kill-the-app-store) show small link boxes where X posts should be.

**Why it matters:**
In Beyond Prompting the next line is "Those demos are impressive", and there is no demo to see.
It is your newest post.

**Fix:**
Save each post's text, picture and author with the article, so it no longer depends on X.
Raise an alert when it fails.

**Evidence:**
The live pages contain no X media at all.
X's public address now refuses requests from this PC.
That the live site gets the same refusal is our best guess.

#### 6. Adding a preview or a test runs every browser test

- Severity: high.
- Status: fixed in #431.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

Each new page or test must be added to one map file.
The system treats a change to that file as a change to the whole site.

**Why it matters:**
Of 69 pull requests checked, 41 ran everything.
For 23 of them, the map file was the only reason.
That is a big part of today's queue.

**Fix:**
When the map changes, run only the areas whose lines changed.

**Evidence:**
`tests/e2e/areas.json` is in its own list of shared files: [areas.json](https://github.com/n8watkins/n8builds-web/blob/d31652c/tests/e2e/areas.json).

#### 7. Sixteen preview pages are waiting, and half need a yes or no from you

- Severity: high.
- Status: open.
- Needs: an owner decision.
- Checked: once (one reviewer, with evidence).

About 11,700 lines of code exist only for previews.
The homepage carries 12 switches that only previews use.

**Why it matters:**
Every homepage change has to keep all the versions working.
Good ideas that are already built are not helping anyone.

**Fix:**
Go through the table below in one sitting.
We can delete the replaced ones now.

**Evidence:**
A script followed every import from the preview pages.
The table lists each one.

#### 8. The actions that matter most are not counted

- Severity: high.
- Status: fixed in #433.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

You can see contact messages, and clicks to your portfolio and Tech for Pros.
You cannot see which page or post brings sign-ups, how many downloads happen, or clicks to GitHub and LinkedIn.

**Why it matters:**
You cannot tell which work brings people in.

**Fix:**
Add simple anonymous counts for sign-ups by page, downloads by app and clicks out.
They need no cookies.
Then show them in one small panel in the admin.

**Evidence:**
The four tracking helpers in [lib/analytics.ts](https://github.com/n8watkins/n8builds-web/blob/d31652c/lib/analytics.ts) for this are never used.
Every newsletter sign-up is labeled as coming from the blog page.

#### 9. TL;DW promises things it no longer does

- Severity: high.
- Status: fixed in #429.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

The [build page](https://n8builds.dev/builds/tldw) and the homepage say you can use ChatGPT, Claude or NotebookLM.
It now works with Gemini only.
Its [privacy page](https://n8builds.dev/privacy/tldw) describes version 1.2, not 1.4.

**Why it matters:**
People install it for something it cannot do.
The privacy page is meant to be the one the extension's store listing points to.

**Fix:**
Say "Works in a Gemini tab with no key, or faster with your own free key."
Copy the current privacy text from the project, and add a test that compares versions.

**Evidence:**
The project's README says "TL;DW works with Gemini only".
The page still says "or in the AI you already use".

#### 10. The live page sends people to a Twitch channel that does not exist

- Severity: high.
- Status: fixed in #429, except live detection, whose keys wait for the owner.
- Needs: an owner decision.
- Checked: twice (a reviewer and the lead).

[The live page](https://n8builds.dev/live) links to twitch.tv/n8watkins.
A public lookup says that name is not valid.
The name n8builds does exist.

**Why it matters:**
People who want to follow you reach a dead end.
The site would also never notice when you go live.

**Fix:**
Confirm that your Twitch name is n8builds.
Then change it in one place.
Hold back the line "Live on Twitch, YouTube or X? A player opens" until the keys are set.

**Evidence:**
[lib/live-shared.ts](https://github.com/n8watkins/n8builds-web/blob/d31652c/lib/live-shared.ts#L44).
Your saved notes also say Twitch and YouTube are n8builds.

#### 11. The homepage has no newsletter sign-up

- Severity: high.
- Status: open.
- Needs: an owner decision.
- Checked: twice (a reviewer and the lead).

The newsletter form is only on the blog.
A homepage version is already built, but only as a preview.

**Why it matters:**
The site's job is to build an audience.
The page most people see does not ask.

**Fix:**
Pick one of the built versions: [the Notions band](https://n8builds.dev/preview/notions) or [the one in the sidebar preview](https://n8builds.dev/preview/sidebar).

**Evidence:**
Compared the live homepage with the previews, and with the plan in [N8BUILDS_PLAN.md](https://github.com/n8watkins/n8builds-web/blob/d31652c/docs/N8BUILDS_PLAN.md).

#### 12. Keyboard users get lost in the moving rows on the homepage

- Severity: high.
- Status: fixed in #433.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

Pressing Tab in the AI kit and stack rows moves to tiles far off the screen.
The row stops, so they never come into view.

**Why it matters:**
For about 50 presses in a row, a keyboard user cannot see where they are.

**Fix:**
While someone uses the keyboard there, show the still version of the rows.
It already exists for people who turn off motion.

**Evidence:**
Tested at 390 and 1440 wide.
Tiles sat 600 to 4,800 pixels off screen.
See [marquee.tsx](https://github.com/n8watkins/n8builds-web/blob/d31652c/components/magicui/marquee.tsx).

#### 13. The nightly test was red for weeks and nobody was told

- Severity: high.
- Status: fixed in #431.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

It failed 26 of the last 32 nights.
It passed on December 21, after two fixes.
It will probably fail again, because four tests added since then do not work in Firefox or Safari.

**Why it matters:**
Real Safari problems hid in there for days.
A test that is always red is ignored.

**Fix:**
Fix those four tests.
Open an issue automatically when the nightly run fails, as the backups already do.

**Evidence:**
[Nightly runs](https://github.com/n8watkins/n8builds-web/actions/workflows/nightly.yml).
The four failures are in [this full run](https://github.com/n8watkins/n8builds-web/actions/runs/50926262804).
They look like faults in the tests, not in the site.

### Medium

#### 14. The flood guard is tight enough to block real visitors

- Severity: medium.
- Status: partly fixed in #433 (fewer preloads; the rule itself is the owner's decision).
- Needs: an owner decision.
- Checked: twice (a reviewer and the lead).

Cloudflare blocks an address for a few seconds after too many requests in a short time.
Images and page preloads count too.
One fast scroll through the homepage uses most of the allowance.

**Why it matters:**
Two people in one office, or one person who scrolls fast and then clicks, can get missing pictures or a page saying they are "banned temporarily".
A calm reader is fine.

**Fix:**
Leave images and page preloads out of the rule.
Preload fewer links on the homepage.
Write the rule down in the docs, where it is missing.

**Evidence:**
Four separate checks measured it.
A calm scroll used about half of the allowance, and a fast one most of it.
The exact rule is recorded privately.

#### 15. After two failed tries, the newsletter form says it worked when it did not

- Severity: medium.
- Status: fixed in #428.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

Each try is counted before Kit is asked.
If Kit is down, the third try skips Kit and shows the success message.
The waitlist form does the same on the fourth.

**Why it matters:**
That person believes they signed up, and you never hear of them.

**Fix:**
Count a try only after Kit accepts it.

**Evidence:**
Read in [app/api/newsletter/route.ts](https://github.com/n8watkins/n8builds-web/blob/d31652c/app/api/newsletter/route.ts#L46) and [app/api/waitlist/route.ts](https://github.com/n8watkins/n8builds-web/blob/d31652c/app/api/waitlist/route.ts#L108).
Not triggered on the live site.

#### 16. When a form or an email fails, nobody is told

- Severity: medium.
- Status: fixed in #428, except the alarm for jobs that stop running, which waits for the owner.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

Failures in the forms are written to a log that nobody watches.
They never reach Sentry.
A newsletter email that gets stuck halfway is not reported either, although a comment in the code says it is.

**Why it matters:**
The contact form could be broken for days before you found out.

**Fix:**
Send a short alert, with no personal details, each time a form cannot send or check.
Report stuck emails.
Add an alarm for scheduled jobs that stop running.

**Evidence:**
[lib/logger.ts](https://github.com/n8watkins/n8builds-web/blob/d31652c/lib/logger.ts) only writes to the log.
[worker/index.js](https://github.com/n8watkins/n8builds-web/blob/d31652c/worker/index.js#L268) reports only two of the bad outcomes.

#### 17. A broken deploy stays live until someone undoes it

- Severity: medium.
- Status: open.
- Needs: an owner decision.
- Checked: twice (a reviewer and the lead).

After a deploy, the live homepage and share images are checked.
If the check fails, the broken version stays up.
Other pages are not checked.

**Why it matters:**
A bad change could sit on the live site until you notice.

**Fix:**
Go back to the last good version automatically when the check fails.
Also check the builds page, one build and the blog.

**Evidence:**
[deploy.yml](https://github.com/n8watkins/n8builds-web/blob/d31652c/.github/workflows/deploy.yml#L93).
The uptime address answers before the site itself runs, so it stays green while pages are broken.

#### 18. Two of the numbers sent to Google Analytics are wrong

- Severity: medium.
- Status: fixed in #433.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

The layout-shift score is rounded to a whole number, so nearly every visit reports zero.
Long sections on a phone are never counted as seen.

**Why it matters:**
Those two charts would mislead you.

**Fix:**
Send the layout score times 1,000.
Count a section once it fills part of the screen, not when 30% of it fits.

**Evidence:**
[lib/analytics.ts](https://github.com/n8watkins/n8builds-web/blob/d31652c/lib/analytics.ts#L118) and [hooks/useSectionTracking.ts](https://github.com/n8watkins/n8builds-web/blob/d31652c/hooks/useSectionTracking.ts#L26).

#### 19. Some people are told to look for an email that will not come

- Severity: medium.
- Status: fixed in #428.
- Needs: a fix, no decision.
- Checked: once (one reviewer, with evidence).

Someone already on your Kit list who joins a waitlist reads that a link was sent to confirm.
Kit does not send it again.
The "leave the waitlist" page has the same gap: it only knows the older list.

**Why it matters:**
They wait for an email, then wonder if it broke.

**Fix:**
Say "If you are new here, check your email. If you already confirmed, you are added."
On the leave page, point to the unsubscribe link in any email.

**Evidence:**
Kit's public documentation and the site's own code comment say so.
Not tested with a real sign-up.

#### 20. VoiceDock's page has the wrong shortcut and a privacy claim that is too strong

- Severity: medium.
- Status: fixed in #429.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

The [page](https://n8builds.dev/builds/voicedock) says Alt+Shift+R, but the shortcut is Alt+Shift+S.
It lists two voice engines, and there are three.
It says "No text leaves your computer".

**Why it matters:**
The Basic voice can send text to Google on some computers.
VoiceDock's own [privacy page](https://n8builds.dev/privacy/voicedock) says so.

**Fix:**
Fix the shortcut and the engine count.
Say "With Piper, Kokoro or Pocket TTS, no text leaves your computer."
The project's own README needs the same change.

**Evidence:**
[data/builds.tsx](https://github.com/n8watkins/n8builds-web/blob/d31652c/data/builds.tsx#L248) compared with the project README.

#### 21. Scribe's page suggests the installer is signed. Windows will warn people

- Severity: medium.
- Status: fixed in #424.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

The [page](https://n8builds.dev/builds/scribe) says "Installers built and signed in CI".
Only the updates are signed.
Windows shows a warning on the first install.

**Why it matters:**
Scribe is your most promoted download.
A surprise warning makes people stop.

**Fix:**
Add the same "Not code signed" note that Pulse and Traybay already have.
The right wording is already written in the repo.

**Evidence:**
Scribe's README: "Scribe is not code-signed, so SmartScreen warns on first install".

#### 22. None of the Chrome extension pages says how to install it

- Severity: medium.
- Status: open.
- Needs: an owner decision.
- Checked: once (one reviewer, with evidence).

The only button is "Star on GitHub".

**Why it matters:**
Someone who is not a developer cannot try VoiceDock, TL;DW or TubeVault.

**Fix:**
Add "Not in the Chrome Web Store yet. Install from GitHub" with a link to the steps.
Better still, publish one in the store.

**Evidence:**
Read on all three pages.
No store link was found in the projects.

#### 23. Two blog posts have been overtaken by events

- Severity: medium.
- Status: open.
- Needs: an owner decision.
- Checked: twice (a reviewer and the lead).

The [Welcome post](https://n8builds.dev/blog/welcome-to-n8-notions) still lists Appturnity as current work.
The [native-first post](https://n8builds.dev/blog/why-i-build-my-desktop-apps-native-first) says the rename to Traybay has not shipped and that Mac and Linux versions continue.

**Why it matters:**
Welcome is one of the four posts on the homepage.

**Fix:**
Add a short dated note at the top of each.
We can write them for you to approve.

**Evidence:**
Traybay's rename shipped in early December.
Appturnity ended in June, according to [DECISIONS.md](https://github.com/n8watkins/n8builds-web/blob/d31652c/docs/DECISIONS.md).

#### 24. The Loadout is out of date in places anyone can check

- Severity: medium.
- Status: fixed in #429.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

[The Loadout](https://n8builds.dev/loadout) says WSL has 20 GB and 8 processors.
Your real settings are 16 GB and 14.
It calls Claude Opus 5.5 "the most advanced model there is".
It lists Tauri but not Slint, and Nodemailer, which this site no longer uses.

**Why it matters:**
The Loadout is meant to be your real, current setup.

**Fix:**
Correct them in one pass.
Drop model version numbers so they stop going stale.

**Evidence:**
[data/loadout.tsx](https://github.com/n8watkins/n8builds-web/blob/d31652c/data/loadout.tsx#L756), compared with the real settings.

#### 25. The month is cut off on the homepage on every computer

- Severity: medium.
- Status: fixed in #433.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

The build log on [the homepage](https://n8builds.dev) reads "December 2..." instead of "December 2026".

**Why it matters:**
It is one of the first things on the page, and it looks like a bug.

**Fix:**
Make the heading slightly smaller, or give it a little more room.
It misses by 8 pixels.

**Evidence:**
Measured at nine widths from 1024 to 1920.
See [BuildLogCard.tsx](https://github.com/n8watkins/n8builds-web/blob/d31652c/components/build-log/BuildLogCard.tsx#L661).
Build log round 5 may replace this, so check there first.

#### 26. "How it's built" leaves a big empty space on phones

- Severity: medium.
- Status: open.
- Needs: an owner decision.
- Checked: once (one reviewer, with evidence).

The box is as tall as its longest tab.
On Scribe, the first tab leaves about 440 pixels of nothing.

**Why it matters:**
It looks as if something failed to load.

**Fix:**
On phones only, let the box fit the open tab.
You asked for the fixed height on November 8 so that nothing jumps, so this one is yours.

**Evidence:**
[StackTabs.tsx](https://github.com/n8watkins/n8builds-web/blob/d31652c/components/builds/StackTabs.tsx), measured at 390 wide.

#### 27. The first screen's only button leads off the site

- Severity: medium.
- Status: open.
- Needs: an owner decision.
- Checked: twice (a reviewer and the lead).

A visitor sees your name, a slogan and "Hiring? Check out my portfolio".
Nothing there leads to the builds or the blog.

**Why it matters:**
Hiring managers are served well.
Everyone else has to work out what to do.

**Fix:**
Keep that button.
Add one beside it, such as "See what I'm building".

**Evidence:**
First screen at 390 and 1440 wide.

#### 28. The proof that you are good at this is on your other site

- Severity: medium.
- Status: open.
- Needs: an owner decision.
- Checked: twice (a reviewer and the lead).

Your [portfolio](https://portfolio.n8builds.dev) says 75+ client sites shipped.
This site shows changes per month, and one to three stars beside each project.

**Why it matters:**
A possible client or employer must leave to learn the best part.
"1 star" works against you.

**Fix:**
Add one factual line near the "Hiring?" button.
Hide star counts below a number you choose.
You removed testimonials on purpose, so this does not bring them back.

**Evidence:**
Read from both homepages.

#### 29. There is no case study on the live site

- Severity: medium.
- Status: open.
- Needs: an owner decision.
- Checked: once (one reviewer, with evidence).

"Full story" opens a normal build page.
The one real case study is an unlisted [Scribe preview](https://n8builds.dev/preview/case-study/scribe).

**Why it matters:**
A case study is the strongest page for a developer or a hiring manager.

**Fix:**
You said case studies are for full-stack web apps, not Scribe.
So reuse that layout for Portfolio Dev or NetTrailers first.

**Evidence:**
Checked the live links and your saved decision of December 16.

#### 30. Tech for Pros is offered in two different ways

- Severity: medium.
- Status: open.
- Needs: an owner decision.
- Checked: once (one reviewer, with evidence).

Here it is "Get my quote", with only an email field.
On [techforpros.com](https://techforpros.com) it is "Start your free site".

**Why it matters:**
After "Your quote is on its way", you only have an email address.
You must write back to ask what they need.

**Fix:**
Send people to techforpros.com.
If you keep the field, say "I'll email you a couple of questions".

**Evidence:**
Compared the text on both sites.
The forms were not submitted.

#### 31. The homepage is heavy on a phone

- Severity: medium.
- Status: open.
- Needs: an owner decision.
- Checked: once (one reviewer, with evidence).

On a simulated slow phone, the main content appears after 3.9 seconds, and the page is busy for about a second.
The score is 64 out of 100.

**Why it matters:**
Most visitors from X are on a phone.

**Fix:**
Load the lower half later, mainly the AI kit, the stack and the tools.
Stop animations that are off screen.
An older branch already started on that.

**Evidence:**
Middle result of three runs, but they varied a lot.
The page is 1 MB before packing, with about 5,000 elements.

#### 32. The Pulse page is the slowest to show its main picture

- Severity: medium.
- Status: fixed in #433.
- Needs: a fix, no decision.
- Checked: once (one reviewer, with evidence).

On a simulated phone, the [Pulse](https://n8builds.dev/builds/pulse) picture appears after 5.4 seconds.

**Why it matters:**
It is the first thing a visitor should see.

**Fix:**
Put the picture in the page from the start, and let Cloudflare keep a copy of the demo files.

**Evidence:**
Three runs, 5.2 to 5.7 seconds.
The picture is added by script in [WasmDemo.tsx](https://github.com/n8watkins/n8builds-web/blob/d31652c/components/builds/demos/wasm/WasmDemo.tsx#L256).

#### 33. An invisible "Sections" button takes the focus on phones

- Severity: medium.
- Status: fixed in #433.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

At the top of the homepage it cannot be seen, but the keyboard still stops on it.

**Why it matters:**
It is the very next stop after "Skip to main content".

**Fix:**
Switch it off until it is visible.
The computer version already does this.

**Evidence:**
[HomeSidebar.tsx](https://github.com/n8watkins/n8builds-web/blob/d31652c/components/sections/HomeSidebar.tsx#L341).

#### 34. Your name is missing where search engines look

- Severity: medium.
- Status: open.
- Needs: an owner decision.
- Checked: twice (a reviewer and the lead).

The homepage title is "n8builds | Public Builder Lab".
Your full name is not in it, nor in the description.

**Why it matters:**
Someone who searches your name is unlikely to land here.
Our searches found other people, and "n8builds" mostly found n8n.

**Fix:**
Try "Nathan Watkins builds in public | n8builds".

**Evidence:**
Read from the live page.
Our search tool is not Google, and we could not see your Search Console.

#### 35. Build pages do not say what the thing is

- Severity: medium.
- Status: fixed in #429.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

Titles are just "Pulse | n8builds".
Pulse's description opens with memory numbers.

**Why it matters:**
In a search result, a stranger cannot tell that Pulse is a system monitor.

**Fix:**
Use the tagline you already wrote: "Pulse: live system health in your Windows tray | n8builds".

**Evidence:**
Live page source for [Pulse](https://n8builds.dev/builds/pulse) and [Scribe](https://n8builds.dev/builds/scribe).

#### 36. Every homepage visitor downloads some preview-only code

- Severity: medium.
- Status: fixed in #433.
- Needs: a fix, no decision.
- Checked: once (one reviewer, with evidence).

About 4 KB of script and 1.6 KB of styles on the live homepage do nothing there.
They belong to previews.

**Why it matters:**
Small today, but it grows with each preview.

**Fix:**
Load preview parts only on the preview pages.

**Evidence:**
Measured by removing the preview parts from the live script.

#### 37. Good pull requests were closed and redone because of a wrong note

- Severity: medium.
- Status: fixed: the saved note was corrected on 2026-12-22 (no pull request).
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

Two were redone on the belief that merging main into them breaks a check.
It does not.
One failed only because its title was 7 characters too long.
The other passed everything.

**Why it matters:**
Each redo costs about 14 more jobs.
The wrong rule is saved in the agents' memory, so it keeps happening.

**Fix:**
Correct the saved note.
When a title is too long, edit the title.

**Evidence:**
[#380](https://github.com/n8watkins/n8builds-web/pull/380) failed on "header is 107 characters; keep it to 100".
[#373](https://github.com/n8watkins/n8builds-web/pull/373) was green.

#### 38. Two checks run again on main that already ran on the pull request

- Severity: medium.
- Status: open.
- Needs: an owner decision.
- Checked: once (one reviewer, with evidence).

After each merge, the speed check and the Cloudflare build run a second time.
The deploy then builds the same code once more.

**Why it matters:**
In 30 days the speed check failed on main three times, each time by a hair.
The extra build never failed.

**Fix:**
Drop both on main.
Keep lint, types, unit tests and the quick browser tests there.
Pull requests and the nightly run keep everything.

**Evidence:**
[ci.yml](https://github.com/n8watkins/n8builds-web/blob/d31652c/.github/workflows/ci.yml#L168) and 30 days of runs.
The risk: a slowdown caused by two merges together shows up the next night, not at once.

#### 39. Small browser jobs spend much of their time starting up

- Severity: medium.
- Status: fixed in #431.
- Needs: a fix, no decision.
- Checked: once (one reviewer, with evidence).

Every browser job needs about 1.7 minutes of setup.
Some then run tests for only a few seconds.

**Why it matters:**
Only 20 jobs can run at once across all your projects, so many small jobs block the rest.

**Fix:**
Join the API tests with Chromium, and Firefox with mobile Chrome.
Do not split Safari on small changes.

**Evidence:**
Setup time measured on 6 jobs.
No test is lost.

#### 40. There are too many to-do lists, and they disagree

- Severity: medium.
- Status: open.
- Needs: an owner decision.
- Checked: twice (a reviewer and the lead).

Open work is listed in four files here, more notes outside, and your Master plan page.
Some items are already done.
One says techforpros.com has no site yet.

**Why it matters:**
Neither you nor an agent can tell which list is right.

**Fix:**
Keep [NEXT_STEPS.md](https://github.com/n8watkins/n8builds-web/blob/d31652c/docs/NEXT_STEPS.md) as the only list in this project, with open items only.
Move finished plans to the archive.
Split [DECISIONS.md](https://github.com/n8watkins/n8builds-web/blob/d31652c/docs/DECISIONS.md) into current rules and history.

**Evidence:**
DECISIONS.md is 1,602 lines, and every agent is told to read it.

#### 41. Several guides describe the site as it used to be

- Severity: medium.
- Status: fixed in #429.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

Some still say Vercel, hourly updates, or that every pull request runs all browsers.
One explains Cloudflare settings that were replaced.

**Why it matters:**
Agents follow these files and make wrong choices.

**Fix:**
Correct [README.md](https://github.com/n8watkins/n8builds-web/blob/d31652c/README.md), [HANDOFF.md](https://github.com/n8watkins/n8builds-web/blob/d31652c/docs/HANDOFF.md), [CLOUDFLARE_SECURITY.md](https://github.com/n8watkins/n8builds-web/blob/d31652c/docs/CLOUDFLARE_SECURITY.md), [PERFORMANCE.md](https://github.com/n8watkins/n8builds-web/blob/d31652c/docs/PERFORMANCE.md) and [OWNER_TODO.md](https://github.com/n8watkins/n8builds-web/blob/d31652c/docs/OWNER_TODO.md) in one pass.

**Evidence:**
Compared line by line with the code.

### Low

#### 42. A post with a future date goes live at once

- Severity: low.
- Status: fixed in #443.
- Needs: a fix, no decision.
- Checked: once (one reviewer, with evidence).

The site ignores the date when it shows posts.
Only the email waits for it.

**Why it matters:**
You might think you scheduled a post when you published it.

**Fix:**
Hide posts until their date, or say in the Studio that the date does not schedule.

**Evidence:**
[lib/sanity.ts](https://github.com/n8watkins/n8builds-web/blob/d31652c/lib/sanity.ts#L112) has no date check.

#### 43. The release-kit page still sells the release train

- Severity: low.
- Status: fixed in #432.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

The [release-kit page](https://n8builds.dev/builds/release-kit), the Loadout and the guide for AI agents all describe it.
It was removed on December 21.

**Why it matters:**
The agent guide tells other people's agents to run something that is going away.

**Fix:**
Remove it from all three when the next release-kit version is out.

**Evidence:**
[data/builds.tsx](https://github.com/n8watkins/n8builds-web/blob/d31652c/data/builds.tsx#L875) and [data/loadout.tsx](https://github.com/n8watkins/n8builds-web/blob/d31652c/data/loadout.tsx#L347).

#### 44. Smaller text fixes

- Severity: low.
- Status: fixed in #429.
- Needs: a fix, no decision.
- Checked: once (one reviewer, with evidence).

One product appears as NetTrailers, Net Trailers and Net-Trailer.
British spellings remain: colour, centred, recognisers, travelling.
Cork & Bell is said to have its own repository.
The site says both "every hour" and "a few times a day" for the same update.
Traybay's page says a rollback build still exists, and it does not.
Scribe shows 13 releases, but GitHub has at least 38.

**Why it matters:**
Each is small.
Together they make careful work look careless.

**Fix:**
Fix them in one text pass.

**Evidence:**
Read from the live pages and compared with the projects.

#### 45. Build log titles are cut to one line on build pages

- Severity: low.
- Status: fixed in #433.
- Needs: a fix, no decision.
- Checked: once (one reviewer, with evidence).

On a phone you read "The hero portrait shows a re...".

**Why it matters:**
The titles are the story, and most of each one is missing.

**Fix:**
Allow two lines on build pages.

**Evidence:**
Seen at 360 and 390 wide.

#### 46. "Latest builds" on the live page are not the latest

- Severity: low.
- Status: fixed in #429.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

It always shows VoiceDock, TL;DW and TubeVault.

**Why it matters:**
Your newest work is hidden behind three older extensions.

**Fix:**
Use the same order as [the builds page](https://n8builds.dev/builds).

**Evidence:**
[app/live/page.tsx](https://github.com/n8watkins/n8builds-web/blob/d31652c/app/live/page.tsx#L64) takes the first three in the file.

#### 47. Smaller design fixes

- Severity: low.
- Status: fixed in #433 and #443, except the repeated card on Games, which stays as the owner's choice (docs/DECISIONS.md, 2026-11-16).
- Needs: a fix, no decision.
- Checked: once (one reviewer, with evidence).

At 1.3 times text size on a small phone, pages scroll sideways by 6 pixels.
The contact form shows no message after a bad email until you press send.
Feelium's main button on [What's cookin'](https://n8builds.dev/upcoming) looks disabled.
Arrows mark both inside and outside links.
The first card on [Games](https://n8builds.dev/games) repeats the banner above it.

**Why it matters:**
None stops anyone.
They are the details you care about.

**Fix:**
Fix together in one polish pass.

**Evidence:**
Seen in screenshots and measured with scripts, in Chromium only.

#### 48. Icons and clips are checked again on every visit

- Severity: low.
- Status: fixed in #433.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

Returning visitors ask the server about every icon, poster and clip, even when nothing changed.

**Why it matters:**
It slows repeat visits, and each request counts toward the flood guard.

**Fix:**
Let browsers keep these files for a while, with one rule in `public/_headers`.

**Evidence:**
The files answer with a keep time of zero.

#### 49. What's cookin' loads its first picture late

- Severity: low.
- Status: fixed in #433.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

The first card on [What's cookin'](https://n8builds.dev/upcoming) is treated like a picture further down the page.

**Why it matters:**
The main picture appears after 3.5 seconds on a simulated phone.

**Fix:**
Mark the first one or two pictures as important.

**Evidence:**
[app/upcoming/page.tsx](https://github.com/n8watkins/n8builds-web/blob/d31652c/app/upcoming/page.tsx#L61).

#### 50. Scrolling the whole homepage on a phone uses about 5.3 MB

- Severity: low.
- Status: open.
- Needs: an owner decision.
- Checked: once (one reviewer, with evidence).

About 2.9 MB of that is six short clips that play by themselves.

**Why it matters:**
It costs people on mobile data.

**Fix:**
Make smaller phone versions of the clips.
That keeps the motion.

**Evidence:**
Two separate runs, 5,305 and 5,325 KB.

#### 51. Smaller accessibility fixes

- Severity: low.
- Status: partly fixed in #433 (all but the pause button, which is the owner's decision).
- Needs: a fix, no decision.
- Checked: once (one reviewer, with evidence).

The n8games clip loops with no pause button.
What's cookin' scrolls sideways by 11 pixels at very high zoom.
The Scribe page has two main headings.
The small "prompt, build, ship" labels are slightly too faint.

**Why it matters:**
Each affects a few people.

**Fix:**
Fix together.
The pause button goes against a "no buttons" note in the code, so tell us if you want it left alone.

**Evidence:**
Automated checks plus hand checks at 390, 1440 and high zoom.

#### 52. One button leads to a section that is gone

- Severity: low.
- Status: fixed in #429.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

"Back to Use as a template" on [the n8builds.dev build page](https://n8builds.dev/builds/n8builds) points to a homepage part that was removed.

**Why it matters:**
The visitor lands at the top of the homepage instead.

**Fix:**
Point it to the builds page and rename it.

**Evidence:**
[CaseStudy.tsx](https://github.com/n8watkins/n8builds-web/blob/d31652c/components/builds/n8builds/CaseStudy.tsx#L297).
The homepage has no such section.

#### 53. Smaller search and sharing fixes

- Severity: low.
- Status: fixed in #429, except the GitHub description, which waits for the owner.
- Needs: a fix, no decision.
- Checked: twice (a reviewer and the lead).

Some share pictures are over 700 KB.
The TL;DW and VoiceDock privacy pages are linked from nowhere on the site.
`/favicon.ico` is missing.
The [GitHub description](https://github.com/n8watkins/n8builds-web) still says Vercel.
Build pages have no structured data for search engines.

**Why it matters:**
Small gains, easy to fix.

**Fix:**
Fix together.
The GitHub description is a setting on your account, so it needs your OK.

**Evidence:**
Crawl of 88 addresses and all share images.

#### 54. Some files and helpers are no longer used

- Severity: low.
- Status: fixed in #443.
- Needs: a fix, no decision.
- Checked: once (one reviewer, with evidence).

There are 84 unused files in `public/`, 4.4 MB in all, plus one unused component, a few unused helpers and three unused developer packages.

**Why it matters:**
Visitors never download them.
They only make the project harder to read.

**Fix:**
Remove them in one cleanup.
Leave the email pictures alone, because emails already sent still use them.

**Evidence:**
A script followed every import, and each result was searched by hand.

#### 55. Packages are slightly behind

- Severity: low.
- Status: fixed in #442.
- Needs: a fix, no decision.
- Checked: once (one reviewer, with evidence).

Next.js, Cloudflare's adapter, Sentry and Playwright each have newer small versions.

**Why it matters:**
Nothing is urgent, and no open alert affects the site.

**Fix:**
Take the small updates together.
Leave the big ones for later.

**Evidence:**
Next.js 16.4.6 here, 16.5.3 available.

#### 56. Three tests fail at random

- Severity: low.
- Status: fixed in #431.
- Needs: a fix, no decision.
- Checked: once (one reviewer, with evidence).

One unit test about the card fails by chance about once in 255 runs.
Two browser tests, on the Loadout chips and the dinosaur game, fail now and then.

**Why it matters:**
A random failure costs a rerun and trains everyone to ignore red.

**Fix:**
Fix the unit test by changing the signature properly.
Wait for the animation to finish in the other two.

**Evidence:**
It turned main red [once](https://github.com/n8watkins/n8builds-web/actions/runs/49921293437).
The odds come from 400,000 simulated signatures.

#### 57. Two small gaps in the tests

- Severity: low.
- Status: fixed in #431.
- Needs: a fix, no decision.
- Checked: once (one reviewer, with evidence).

Nothing tests the redirect from www to the main address.
Nothing checks that every preview page stays out of search.

**Why it matters:**
A forgotten preview could end up in Google.

**Fix:**
Add one test that lists every preview page and checks each.
Then remove the separate checks.

**Evidence:**
The sidebar preview is hidden from search today, but no test guards it.

#### 58. 254 changes have no release

- Severity: low.
- Status: open.
- Needs: an owner decision.
- Checked: twice (a reviewer and the lead).

The last release is [v1.3.0](https://github.com/n8watkins/n8builds-web/releases/tag/v1.3.0) from November 2.
The weekly train failed every time since then.

**Why it matters:**
Visitors do not notice, because the site updates on every merge.
But the version and the change list look abandoned.

**Fix:**
Release v1.4.0 by hand once the previews are sorted out.

**Evidence:**
Counted with git.
The release train was removed in [#415](https://github.com/n8watkins/n8builds-web/pull/415).

#### 59. Five old pull requests can go

- Severity: low.
- Status: open.
- Needs: an owner decision.
- Checked: once (one reviewer, with evidence).

[#359](https://github.com/n8watkins/n8builds-web/pull/359) (dots homepage) went too far for you.
[#386](https://github.com/n8watkins/n8builds-web/pull/386) was replaced.
[#257](https://github.com/n8watkins/n8builds-web/pull/257) and [#182](https://github.com/n8watkins/n8builds-web/pull/182) are updates that main already has.
[#226](https://github.com/n8watkins/n8builds-web/pull/226) is an article draft.

**Why it matters:**
They make the list look busier than it is.

**Fix:**
Close the first four.
Move the draft to your writing project.

**Evidence:**
Compared each with main.

## Preview pages

| Preview | What it is | Suggestion |
|---|---|---|
| `/preview/sidebar` | Several homepage ideas | Decide each part, then delete |
| `/preview/notions` | Newsletter band | Use it on the homepage |
| `/preview/tight` | Shorter homepage on a phone | Decide first. It has the biggest effect for visitors |
| `/preview/wire` | Heading light and hover effects | Yes or no for the real homepage |
| `/preview/headings` | One heading size | Quick yes or no |
| `/preview/section-row` | Centered section links | Quick yes or no |
| `/preview/builds/scribe` | New desktop app pages | Keep working. You said "not there yet" |
| `/preview/case-study/scribe` | Case study layout | Keep the layout. Use it for a web app |
| `/preview/build-log-stats` | First activity chart | Delete. Replaced |
| `/preview/build-log` | Build log round 3 | Delete. Replaced |
| `/preview/newsletter-email` | The current plain email | Delete. Replaced |
| `/preview/build-log-4` | Build log round 4 | Delete when round 5 lands ([#423](https://github.com/n8watkins/n8builds-web/pull/423)) |
| `/preview/newsletter-email-2` | Three email designs | Delete when you pick from [#420](https://github.com/n8watkins/n8builds-web/pull/420) |
| `/preview/app-tours` | App videos, first try | Delete when [#422](https://github.com/n8watkins/n8builds-web/pull/422) lands |
| `/preview/components` | Component library | Keep |
| `/preview/kit` | Library front page | Keep |

## Speed measurements

Each phone number is the middle of three Lighthouse runs that simulate a slow phone.

| Page | Phone score | Main content shown (seconds) | Computer score |
|---|---|---|---|
| Home | 64 | 3.9 | 100 |
| Pulse | 78 | 5.4 | 99 |
| n8games | 88 | 3.8 | 99 |
| What's cookin' | 90 | 3.5 | 100 |
| Scribe | 94 | 3.0 | 99 |
| Blog | 95 | 2.7 | 100 |
| A blog post | 97 | 2.5 | 100 |
| Loadout | 97 | 2.0 | 100 |
| Builds | 98 | 2.0 | 100 |

## Test job savings

The numbers are per busy day, worked out from four busy days in the week before.

| Change | Fewer jobs | Fewer minutes |
|---|---|---|
| Test map no longer counts as the whole site | 15 | 410 |
| Fewer, fuller browser jobs | 62 | 106 |
| No repeated speed check and build on main | 25 | 116 |
| Together | About 100 of 578 | About 630 of 2,676 |

## What was in good shape

### First visit

The contact panel opens on any page, fits a phone and shows a direct address if the form fails.
A blog post explains itself at once and ends with share, follow and subscribe.

### Design and layout

No sideways scroll from 390 to 1920 wide.
No broken images in clean runs.
The phone menu, the Lab menu, the contact panel, the waitlist window and the filters all work.
Text enlarged to 1.15 times holds up.

### Is it true and current?

Pulse memory figures, Windows-only labels, and the OpenPing and Solara feature lists match their projects.
No outside link is confirmed dead out of 449.
Blog posts cite their sources.

### Speed

Every page scores 99 or 100 on a computer.
Pages answer in about 0.1 to 0.2 seconds from the edge cache.
The layout barely moves while loading.
Videos wait until they are on screen.

### Accessibility

Automated checks on 14 page types were nearly clean, and Lighthouse gave 97 to 100.
Reduced motion stops everything on the pages tested.
The skip link, the tabs and the contact panel behave well with a keyboard.

### Search and sharing

No dead internal links.
Made-up addresses give a real 404.
Every page has its own title, description and share image.
All live previews and the card stay out of search.
[n8build.dev](https://n8build.dev) redirects correctly.

### Code health

No ignored type errors, two open TODO notes, and lint rules are switched off only one at a time.
Only small helpers were found unused.
Tests run to about half the size of the app code.

### Tests and CI

All 1,440 unit tests, lint and type checks pass.
There are 934 browser tests per browser.
Contact, waitlist, newsletter, blog and security headers are well covered.
Old runs of a pull request are canceled when a new one starts.

### Security and privacy

Forms are protected against bots and floods.
Emails escape what people type.
Test-only pages are off on the live site.

### Reliability

Database and blog backups passed on their last 12 scheduled runs.
If GitHub, Sanity or Kit is down, pages already built stay up.
After each deploy the live homepage and share images are checked.

### Newsletter and analytics

Double sign-up confirmation, one-click unsubscribe, no double sends, and time to cancel before an email goes out.
A published post refreshes the site by itself.
Cloudflare counts visits without cookies.

### State of the project

Main is live and up to date as of the last deploy.

## Already known or on its way

- The release train is removed ([#415](https://github.com/n8watkins/n8builds-web/pull/415), merged).
- The section heading light is fixed in [#418](https://github.com/n8watkins/n8builds-web/pull/418).
- Build log round 5 is in [#423](https://github.com/n8watkins/n8builds-web/pull/423).
- Homepage app videos are in [#422](https://github.com/n8watkins/n8builds-web/pull/422), which replaces #416.
- Newsletter email round 3 is in [#420](https://github.com/n8watkins/n8builds-web/pull/420).
  Subscribers still get the plain email.
- The "Updates itself" text on the Pulse page is outdated.
- The AI kit section jumps when reduced motion is on.

## What was not checked

- Real phones, Safari and Firefox by hand, and screen readers.
  Our browser was Chromium on this PC.
- Anything that needs a form sent: real delivery of contact, newsletter and waitlist emails, and the success screens.
- What real visitors experience.
  All speed numbers are lab tests from one PC.
- The Kit account, Google Analytics settings, Search Console and the Chrome Web Store listings.
- Real outages.
  What happens when a service is down was read from the code.
- Whether the database backup can be restored.
- Link previews inside WhatsApp, Slack, X or iMessage.
