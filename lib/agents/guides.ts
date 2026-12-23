import { absoluteUrl } from '@/lib/seo'

/**
 * Setup guides for coding agents, one per open-source dev tool, served as
 * plain Markdown at /agents/<slug>.md (app/agents/[file]/route.ts) and listed
 * first in /llms.txt and on /agents (owner, 2026-12-16).
 *
 * Every command here is taken from the tool's own README or its --help output
 * and was checked against the installed tool or its repository on the date in
 * CHECKED. Change a guide only from the tool's repo, never from memory, and
 * update CHECKED with it.
 *
 * Pure (no React, no file reads), so the unit tests and the route share it.
 */

export const CHECKED = '2026-12-16'

export type GuideSlug = 'pass-env' | 'devguard' | 'release-kit'

export interface GuideSection {
  heading: string
  /** Markdown lines; an empty string is a blank line. */
  lines: string[]
}

export interface AgentGuide {
  slug: GuideSlug
  name: string
  /** One line: what the tool is for. */
  summary: string
  repo: string
  /** What the guide was checked against, said under the title. */
  checkedAgainst: string
  /** When this guide was checked, if later than CHECKED. */
  checkedOn?: string
  /** A credit line under the title, for a tool someone else created. */
  credit?: string
  /** Whether it is set up per machine or per repo, for the prompt. */
  where: 'machine' | 'project' | 'repo'
  /** What the prompt asks the agent to hold back on, after "Read <guide> and follow it to set up <name> ...". */
  promptRules: string
  sections: GuideSection[]
}

const fence = (lang: string, ...lines: string[]) => ['```' + lang, ...lines, '```']

export const GUIDES: AgentGuide[] = [
  {
    slug: 'pass-env',
    name: 'pass-env',
    summary:
      'Run programs with secrets from pass as environment variables, so keys never land in files, terminals or agent transcripts.',
    repo: 'https://github.com/n8watkins/pass-env',
    checkedAgainst: 'the pass-env README and `pass-env help` (pass-env 1.5.0)',
    credit:
      'pass-env was created by Phaedrus Raznikov (https://github.com/moomooskycow) at Misty Step, as part of mistystack (https://github.com/misty-step/mistystack, MIT). Nathan Watkins maintains this fork, which adds import, generate, doctor, scrub and other commands.',
    where: 'project',
    promptRules:
      "Never print a secret's value or ask me to paste one into chat; when a step needs my passphrase or a key a provider gave me, ask me to run that command myself.",
    sections: [
      {
        heading: 'What it is for',
        lines: [
          '- Each project keeps a `.env.pass` file that lists names only, one `NAME=entry` per line. It is safe to commit and safe for you to read.',
          "- The values stay encrypted in the person's `pass` store, with their GPG key.",
          '- `pass-env run -- <command>` starts a command with those secrets as environment variables. Its output shows every copy of a value as `***`.',
          "- `pass-env pipe <entry> -- <command>` sends one secret to a command's input, for example to set a production secret.",
          '- `pass-env generate <entry>` makes and stores a random secret without printing it.',
        ],
      },
      {
        heading: 'When to use it',
        lines: [
          '- The project keeps keys in a plaintext `.env`, `.env.local` or `.dev.vars`, and coding agents work in it.',
          '- You need to run the app, create a secret or send one to production without seeing the value.',
        ],
      },
      {
        heading: 'When not to use it',
        lines: [
          '- As a hard security boundary. While GPG is unlocked, anything running as the person can decrypt, and masking stops accidents, not a program set on leaking a key. For a hard boundary, run agents as another OS user or in a container.',
          '- For values a browser sees (`NEXT_PUBLIC_*`, `VITE_*`): they are public by design, so keep them in a normal `.env`.',
          '- For tools that want a key file (Google credentials JSON, SSH keys, certificates): use the tool\'s environment-variable option if it has one.',
          '- On hosting (Vercel, Cloudflare, GitHub Actions): it does not run there. Send each value once with `pass-env pipe`.',
          '- On Windows outside WSL.',
        ],
      },
      {
        heading: 'Requirements',
        lines: [
          '- Linux, macOS, or Windows through WSL (install and use everything inside WSL).',
          '- `pass` and `gpg`. Ask the person before you install system packages:',
          '',
          ...fence('sh', 'sudo apt install pass                 # macOS: brew install pass gnupg'),
        ],
      },
      {
        heading: 'Install',
        lines: [
          'Ask the person which way they prefer. Both install the same standalone binary from a GitHub release, and neither needs Bun or Node to run it.',
          '',
          ...fence(
            'sh',
            'curl -fsSL https://raw.githubusercontent.com/n8watkins/pass-env/main/install.sh | sh   # installer, into ~/.local/bin',
            'brew install n8watkins/tap/pass-env                                                    # Homebrew',
          ),
          '',
          "The installer checks the binary against the release's `SHA256SUMS`, and its build provenance when `gh` is signed in. It runs a script from the internet, so get the person's OK first. Make sure `~/.local/bin` is on `PATH`.",
        ],
      },
      {
        heading: 'First use',
        lines: [
          '1. The person sets up their GPG key and the store once, in their own terminal. It asks for a passphrase, so you cannot run it:',
          '',
          ...fence('sh', 'pass-env init                     # or: pass-env init --key <fingerprint> for a GPG key they already have'),
          '',
          '2. Check the setup with `pass-env doctor` (see below).',
          '3. Store the secrets the project needs:',
          '   - A key a provider issued (Stripe, OpenAI and the like): ask the person to run `pass-env set <project>/<NAME>` and paste it at the prompt.',
          '   - A secret you can make up (`AUTH_SECRET`, a session key, your own webhook secret): run `pass-env generate <project>/<NAME>` yourself.',
          '4. List them by name in `.env.pass` at the project root. Use `multiline:` for PEM keys or JSON:',
          '',
          ...fence('sh', 'OPENAI_API_KEY=myapp/OPENAI_API_KEY', 'AUTH_SECRET=myapp/AUTH_SECRET', 'FIREBASE_ADMIN_KEY=multiline:myapp/FIREBASE_ADMIN_KEY'),
          '',
          '5. Run the app through pass-env:',
          '',
          ...fence(
            'sh',
            'pass-env check                    # every name ok, none MISSING',
            'pass-env run -- npm run dev       # if it says LOCKED, ask the person to run: pass-env unlock',
          ),
          '',
          'To move an existing `.env.local` into pass, run `pass-env import .env.local --prefix <project> --dry-run`, then the same without `--dry-run`. It stores the secrets and writes `.env.pass`, and leaves the file as it was. Only after the person has tested the app, run it again with `--remove` to delete those lines from the file.',
          '',
          'To send a secret to production:',
          '',
          ...fence(
            'sh',
            'pass-env pipe myapp/STRIPE_SECRET_KEY -- gh secret set STRIPE_SECRET_KEY',
            'pass-env pipe myapp/STRIPE_SECRET_KEY -- npx wrangler secret put STRIPE_SECRET_KEY',
          ),
        ],
      },
      {
        heading: 'Check that it worked',
        lines: [
          '- `pass-env --version` prints the version, for example `pass-env 1.5.0`.',
          '- `pass-env doctor` prints one line per check (ok, warn or FAIL) with a command to fix each problem. It decrypts nothing and exits with 1 if any check failed.',
          '- `pass-env check` shows each line of `.env.pass` as ok or MISSING, without decrypting anything.',
        ],
      },
      {
        heading: 'Rules you must follow',
        lines: [
          "- Never print a secret's value, and never ask the person to paste one into chat.",
          '- Never open `.env`, `.env.*`, `.dev.vars` or `~/.password-store`, and never print secret variables (`env`, `printenv`, `echo`). Never use `--no-mask`.',
          '- Never put a secret in an entry name: names are visible file names.',
          '- For a key a provider issues, ask the person to run `pass-env set <entry>`. Only `generate` keys you control.',
          '- `init`, `unlock` and `--no-mask` work only at the person\'s own terminal. A `TTY` error means exactly that: ask them, do not work around it.',
          '- If you see `LOCKED`, ask the person to run `pass-env unlock`. You cannot unlock it.',
          '- To rotate a key you control: `pass-env generate <entry> --force`, send it to production again with `pipe`, then tell the person every other place that still holds the old value.',
          '',
          "Offer to add the README's agent rules to the project's `AGENTS.md` or `CLAUDE.md`, so later sessions follow them too: https://github.com/n8watkins/pass-env#with-ai-coding-agents",
        ],
      },
      {
        heading: 'Links',
        lines: [
          '- Source and README: https://github.com/n8watkins/pass-env',
          '- Releases: https://github.com/n8watkins/pass-env/releases',
          '- What this fork changed: https://github.com/n8watkins/pass-env/blob/main/CHANGES.md',
          '- The original, in mistystack: https://github.com/misty-step/mistystack',
        ],
      },
    ],
  },
  {
    slug: 'devguard',
    name: 'devguard',
    summary: 'Run many AI coding agents in parallel on one machine without running out of memory, ports or disk.',
    repo: 'https://github.com/n8watkins/devguard',
    checkedAgainst: 'the devguard README and `devguard --help` (devguard 0.1.0)',
    where: 'machine',
    promptRules: 'Start in dry-run mode, and ask me before anything that stops processes or deletes files.',
    sections: [
      {
        heading: 'What it is for',
        lines: [
          '- `devguard ps` lists every running dev server with its memory, port, branch and whether its branch is merged.',
          '- `devguard watch` stops runaway dev servers and the ones whose work is done. It is a dry run unless `--apply` is given.',
          '- `devguard port` prints a stable port for the current directory, so parallel worktrees never pick the same one.',
          '- `devguard slot -- <command>` runs a heavy job (a build, a browser test run) only when one of N global slots is free.',
          '- `devguard sweep` finds build output in finished worktrees that can be deleted. It is a dry run unless `--apply` is given.',
          '- `devguard status` and `devguard spend` show memory by use and the tokens each agent session spent since the person last typed.',
        ],
      },
      {
        heading: 'When to use it',
        lines: [
          '- Several coding agents work in their own git worktrees on one Linux, WSL2 or macOS machine, each starting dev servers, builds and browser tests.',
          '- Memory runs out, ports collide, or build output from merged branches fills the disk.',
        ],
      },
      {
        heading: 'When not to use it',
        lines: [
          '- On Windows outside WSL: it is not supported. Inside WSL it sees only Linux processes, so a dev server started from PowerShell is not listed or stopped.',
          '- For the timer on macOS: `watch --install` needs systemd. On a Mac, run `devguard watch --once --apply` from launchd or cron instead.',
          '- To protect work in progress from the person: it never touches source files or git history, but `watch --apply` stops servers and `sweep --apply` deletes build output.',
        ],
      },
      {
        heading: 'Requirements',
        lines: [
          '- Linux or WSL2 for every command; macOS for most of them.',
          '- git.',
          '- The installer and Homebrew bring their own Python. Installing from the repo with `uv` or `pipx` needs Python 3.11 or later (`uv` fetches it).',
          '- `watch --install` on WSL needs systemd turned on (`[boot] systemd=true` in `/etc/wsl.conf`); `devguard watch --install` prints the steps when it is off.',
        ],
      },
      {
        heading: 'Install',
        lines: [
          'Ask the person which way they prefer. The package is named `agent-devguard`; the command is always `devguard`.',
          '',
          ...fence(
            'sh',
            'curl -fsSL https://raw.githubusercontent.com/n8watkins/devguard/main/install.sh | sh   # installer',
            'brew install n8watkins/tap/devguard                                                    # Homebrew',
            'uv tool install git+https://github.com/n8watkins/devguard                              # from the repo',
            'pipx install git+https://github.com/n8watkins/devguard                                 # from the repo',
          ),
          '',
          "The installer checks the build against the release's `SHA256SUMS`, and its build provenance when `gh` is signed in. It runs a script from the internet, so get the person's OK first. The npm and PyPI packages are not published yet, so use one of these.",
        ],
      },
      {
        heading: 'First use',
        lines: [
          'Everything in this list only reads, or runs the one command you give it:',
          '',
          ...fence(
            'sh',
            'devguard config                         # config path, state dir, slot dir and the limits in effect',
            'devguard ps                             # every dev server: memory, port, branch, merged or not',
            'next dev -p $(devguard port)            # a stable port for this worktree',
            'devguard slot -- npx playwright test    # wait for a free slot, then run the job in the foreground',
            'devguard sweep                          # dry run: what build output could be deleted',
          ),
          '',
          'To set up the watcher, start with the dry-run timer and let the person read its log for a day before anything is stopped:',
          '',
          ...fence(
            'sh',
            'devguard watch --install                # a systemd user timer, every minute, dry run',
            'devguard watch --log                    # what it would have done',
          ),
          '',
          'Only the person decides to turn on `devguard watch --install --apply`.',
          'For their own limits, `devguard config --default` prints the fully commented default config to start from (`~/.config/devguard/config.toml`).',
        ],
      },
      {
        heading: 'Check that it worked',
        lines: [
          '- `devguard --version` prints the version, for example `devguard 0.1.0`.',
          '- `devguard config` prints the config path and the limits in effect. An unknown key in the config is an error (exit 2), so a typo never falls back to a default silently.',
          '- `devguard ps` lists the dev servers it found, with a memory line first.',
          '- `devguard slot --status` shows which slots are busy and with what.',
        ],
      },
      {
        heading: 'Rules you must follow',
        lines: [
          '- Never add `--apply` to `watch` or `sweep` without the person asking for it: `watch --apply` stops processes and `sweep --apply` deletes files.',
          '- `devguard stop <port|dir>` stops dev servers. Use it only on a server you started.',
          '- Start your own dev server on `devguard port`, not on a fixed port such as 3000.',
          '- Run builds and browser tests through `devguard slot -- <command>`, in the foreground, and never kill another process to free a slot.',
          '- Do not wait for a job with a loop like `until ! pgrep -f "next build"`: it matches its own command line and never ends. `slot` needs no polling.',
          '- Read `--json` output (`ps`, `status`, `worktrees`, `sweep`, `report`) when you need to parse it.',
          '- Do not change the person\'s config without asking.',
        ],
      },
      {
        heading: 'Links',
        lines: [
          '- Source and README: https://github.com/n8watkins/devguard',
          '- Releases: https://github.com/n8watkins/devguard/releases',
          '- Safety guarantees: https://github.com/n8watkins/devguard#safety-guarantees',
        ],
      },
    ],
  },
  {
    slug: 'release-kit',
    name: 'release-kit',
    summary:
      'One command sets up checked Conventional Commits in a GitHub repo, and from that history it picks the version, writes the release notes and publishes the release.',
    repo: 'https://github.com/n8watkins/release-kit',
    checkedAgainst: 'the release-kit README and `release-kit --help` (release-kit 3.0)',
    checkedOn: '2026-12-22',
    where: 'repo',
    promptRules: 'Show me the diff before you commit, and never push a tag or cut a release without asking me.',
    sections: [
      {
        heading: 'What it is for',
        lines: [
          '- A `commit-msg` hook and a CI check make every commit, and every pull request title, a Conventional Commit: `type(scope): subject`.',
          '- `npm run release` picks the SemVer version from those commits, writes the CHANGELOG section and `releases.json`, commits and tags.',
          '- With `--push`, GitHub checks the release commit from a clean install before the tag is pushed, so a tag never goes out for a commit that fails.',
          '- Pushing the tag runs a workflow that checks it and publishes the GitHub Release, with notes written for users under New, Fixed, Faster and Safer.',
          '- It also adds a weekly OSV security scan, a gitleaks secret scan, a pre-push guard against pushes to `main` and force pushes, Dependabot updates, and a short rules block in `AGENTS.md` (and `CLAUDE.md`) so agents write commits the check accepts.',
        ],
      },
      {
        heading: 'When to use it',
        lines: [
          '- A GitHub repo with a `package.json` and a `package-lock.json` that should release the same way as the person\'s other repos.',
          '- Repos where coding agents write many of the commits, and a rule only holds when a hook and CI enforce it.',
          '- Projects whose release notes are read by users: a changelog page, a build log, an app\'s "what\'s new".',
        ],
      },
      {
        heading: 'When not to use it',
        lines: [
          '- Monorepos with several independently versioned packages: it has one version per repo.',
          '- When the release must publish to npm or another registry: it makes GitHub Releases only.',
          '- Repos without a `package.json`. A pnpm, yarn or bun repo needs a `package-lock.json` too.',
        ],
      },
      {
        heading: 'Requirements',
        lines: [
          '- A git repo on GitHub, with a `package.json` and a `package-lock.json`.',
          '- Node and npm. npm 12 refuses git dependencies by default, so the command below passes `--allow-git=root`, and apply writes `allow-git=root` to the repo\'s `.npmrc`.',
          '- The `gh` CLI, signed in, is optional: apply asks it whether the repo is public or private.',
        ],
      },
      {
        heading: 'Install',
        lines: [
          'In the root of the repo, on a branch of its own:',
          '',
          ...fence(
            'sh',
            'npx --allow-git=root github:n8watkins/release-kit .   # apply: hook, workflows, RELEASING.md, the AGENTS.md block',
            'npm install                                          # installs the pinned kit',
            'git diff                                             # show the person what it added',
          ),
          '',
          'For a website or an experiment that needs no versioned releases, add `--level light` to the first command: it sets up the commit checks, the pre-push guard and Dependabot updates only, and the baseline and release steps below do not apply.',
          '',
          'Commit it once the person has reviewed the diff (`git add -A && git commit -m "chore: adopt release-kit"`) and land it the way the repo lands changes.',
          'Then the person tags the version the repo is already at, so the first release does not list the whole history:',
          '',
          ...fence('sh', 'npm run release -- --baseline                        # asks before tagging', 'git push origin vX.Y.Z                               # the baseline tag is verified, not published'),
          '',
          'If the repo squash-merges pull requests, the pull request title becomes the commit on `main`, so CI checks the title; apply prints the `gh` command that makes the title the squash commit\'s message.',
        ],
      },
      {
        heading: 'First use',
        lines: [
          ...fence(
            'sh',
            'npm run release -- --dry-run      # the next version and its notes; writes nothing',
            'npx release-kit --help            # every command; npx release-kit <command> --help for one',
          ),
          '',
          '`npm run release` shows the version and the notes and asks before it writes anything. Without a terminal to ask on, it stops unless `--yes` is given, and `--push` also pushes the commit and the tag. Leave both to the person.',
        ],
      },
      {
        heading: 'Check that it worked',
        lines: [
          '- `npx release-kit apply --check .` writes nothing and exits with 0 when the repo has everything this kit version writes, or 1 with the files that differ.',
          '- `npm run release:check` runs `release-kit check` (it warns when the kit is behind its newest release or the files drifted) and then the repo\'s lint, typecheck, tests and build, whichever it has.',
          '- `npm run release -- --dry-run` prints the next version and its notes.',
          '- A commit with a message like `wip` is rejected by the hook.',
        ],
      },
      {
        heading: 'Rules you must follow',
        lines: [
          '- Write every commit message as a Conventional Commit, `type(scope): subject`, with type one of feat, fix, perf, security, refactor, docs, test, build, ci, chore, style, revert.',
          '- Use `feat` and `fix` only for changes a user would notice: their subjects are the public release notes. Write them as patch notes for users. Add a `Release-note: <plain sentence>` line to the body to reword a technical subject, or `Release-note: skip` to leave it out.',
          '- Do not bump versions, edit `CHANGELOG.md` or `releases.json`, or create tags by hand: `npm run release` does all of it.',
          '- Never run `npm run release` without `--dry-run`, push a tag, pass `--yes`, or run `npx release-kit protect` unless the person asked for that.',
          '- Land changes through pull requests. Do not get around the pre-push guard with `--no-verify` or `RELEASE_KIT_ALLOW_DIRECT_PUSH=1`, and never force push or move a release tag.',
        ],
      },
      {
        heading: 'Links',
        lines: [
          '- Source and README: https://github.com/n8watkins/release-kit',
          '- The standard and the reasoning behind it: https://github.com/n8watkins/release-kit/blob/main/STANDARD.md',
          '- Releasing, for a repo that uses it: https://github.com/n8watkins/release-kit/blob/main/template/RELEASING.md',
        ],
      },
    ],
  },
]

export const guidePath = (slug: GuideSlug) => `/agents/${slug}.md`

export function getGuide(slug: string): AgentGuide | undefined {
  return GUIDES.find((g) => g.slug === slug)
}

/** The prompt to paste into a coding agent, with the guide's public address. */
export function guidePrompt(guide: AgentGuide): string {
  const place = { machine: 'on this machine', project: 'in this project', repo: 'in this repo' }[guide.where]
  return `Read ${absoluteUrl(guidePath(guide.slug))} and follow it to set up ${guide.name} ${place}. ${guide.promptRules}`
}

/** A guide as Markdown, served at /agents/<slug>.md. */
export function guideMarkdown(guide: AgentGuide): string {
  const head = [
    `# ${guide.name}: a setup guide for coding agents`,
    `> ${guide.summary}`,
    `This guide is for a coding agent setting up ${guide.name} with a person. Its commands come from ${guide.checkedAgainst}, checked on ${guide.checkedOn ?? CHECKED}. When this guide and the README disagree, the README wins.`,
    ...(guide.credit ? [guide.credit] : []),
    `Source: ${guide.repo}`,
  ]
  const body = guide.sections.map((s) => [`## ${s.heading}`, s.lines.join('\n')].join('\n\n'))
  const foot = `More of Nathan Watkins's tools and builds, as a map for agents: ${absoluteUrl('/llms.txt')}`
  return [...head, ...body, foot].join('\n\n') + '\n'
}
