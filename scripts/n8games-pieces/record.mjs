// The robot's and the slime's clips for the pieces' stage on /builds/n8games (data/n8games/page.ts,
// PIECES): each piece doing its own moves on another piece, in a real party room.
//
// A party games checkout's own local Worker (never the live site: starting a party there runs a
// human check a script must not get around), its test games off; one headless, muted browser as
// the room's big screen and three socket players with made-up names (Tom the robot, Mabel the
// slime, Pat the pawn), a party of its own for each clip. The frame is cropped to the floor,
// under the wall's signs, so no join code, QR code or address is in it.
//
//   robot  Tom's hook pulls Pat across the floor; Tom goes up on its stilts and Pat's kick swings
//          through under it; Pat walks back.
//   slime  Mabel hardens and Pat's kick bounces off, knocking Pat back; Mabel walks into Pat and
//          shoves Pat away; Mabel goes soft, Tom's hook sticks in it and drags Tom over; both walk
//          back.
//
// Drawn in software (no graphics card), which draws the room far slower than 30 frames a second,
// so the take is stepped, as the pawn's and the ghost's clips were: the players act in real time
// against the room, while the screen's clock stands still and every word from the room is held on
// the page with the moment it arrived. Then the page's clock is run on a thirtieth of a second at a
// time, each word let through at the moment it came, and every frame is a screenshot. The room's
// timings are real; only the drawing is slowed down.
//
//   cd <party games checkout> && npx wrangler dev --local --env local --port 4410 --var PARTY_TEST_GAMES:off
//   TEST_NO_GPU=1 node scripts/n8games-pieces/record.mjs --party=<party games checkout> \
//     [--base=http://127.0.0.1:4410] [--out=/tmp/n8games-pieces] [--look=baked] [--only=robot,slime] [--peek]
//
// Writes <out>/piece-<name>.webm, .mp4 and -poster.webp and the take's frames. Copy the three
// files into media/games/n8games/page/ once every frame is checked.
import { mkdirSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { encode } from './rec.mjs'

const args = process.argv.slice(2)
const opt = (k, d) => (args.find((a) => a.startsWith(`--${k}=`)) ?? `--${k}=${d}`).split('=').slice(1).join('=')
const party = resolve(opt('party', ''))
const base = opt('base', 'http://127.0.0.1:4410')
const out = resolve(opt('out', '/tmp/n8games-pieces'))
const look = opt('look', 'baked')
const only = opt('only', 'robot,slime').split(',')
const peek = args.includes('--peek')
const W = 1600
const H = 900
const FPS = 30
mkdirSync(out, { recursive: true })

process.env.TEST_NO_GPU ??= '1'
const from = (p) => import(pathToFileURL(`${party}/${p}`).href)
const { launchBrowser, siteFile } = await from('lobby/test/browser.mjs')
const { partyApi, sleep } = await from('lobby/test/client.mjs')
const { walkSpeed } = await from('lobby/shared/world.js')
const { HOLD_MS, SHOVE_REACH } = await from('lobby/shared/slime.js')
const { api, call, connect } = partyApi(base)

/**
 * On the screen's page, before anything loads: once window.__hold is set, every word from the room
 * is kept back with the (real) moment it arrived, and let through by __releaseUntil(t). A real
 * timer keeps the page's sockets alive meanwhile, since the page's own timers stand still with
 * its clock.
 */
function holdBack() {
  const realNow = Date.now.bind(Date)
  const realInterval = setInterval.bind(window)
  window.__realNow = realNow
  window.__held = []
  window.__hold = false
  const sockets = new Set()
  const desc = Object.getOwnPropertyDescriptor(WebSocket.prototype, 'onmessage')
  Object.defineProperty(WebSocket.prototype, 'onmessage', {
    configurable: true,
    get() {
      return desc.get.call(this)
    },
    set(fn) {
      sockets.add(this)
      desc.set.call(this, (ev) => {
        if (window.__hold) return void window.__held.push([fn, this, ev, realNow()])
        fn.call(this, ev)
      })
    },
  })
  realInterval(() => {
    if (window.__hold) for (const ws of sockets) if (ws.readyState === 1) ws.send('ping')
  }, 8000)
  window.__releaseUntil = (t) => {
    let n = 0
    while (window.__held.length && window.__held[0][3] <= t) {
      const [fn, ws, ev] = window.__held.shift()
      fn.call(ws, ev)
      n++
    }
    return n
  }
}

/** The floor's x on the screen for a world x (the room is 1920 units wide, the screen W px). */
const px = (x) => (x * W) / 1920
/** The crop: 640 x 400 (the clip's own size, so nothing is scaled) on the floor around world x `cx`, under the wall's signs and above the bottom bar. */
const crop = (cx) => {
  const w = 640
  const h = 400
  return { x: Math.round(px(cx) - w / 2), y: 418, width: w, height: h }
}

const browser = await launchBrowser({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
try {
  for (const name of only) {
    const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })
    await context.addInitScript(holdBack)
    const screen = await context.newPage()
    screen.on('pageerror', (e) => console.log('pageerror', e.message))
    await screen.goto(`${base}/lobby/?start&look=${look}${look === 'flat' ? '' : '&gl=any'}`)
    await screen.click("text=Use this as the room's screen")
    await screen.click('text=Show the room here')
    await screen.waitForSelector(look === 'flat' ? 'svg.scene text' : '.look3d canvas', { timeout: 60000 })
    await screen.waitForSelector('.code-digits')
    const pin = (await screen.locator('.code-digits').textContent()).trim()
    const [tom, mabel, pat] = await Promise.all(['Tom', 'Mabel', 'Pat'].map(async (nickname) => connect(await call('POST', `/join/${pin}`, { nickname }))))
    await Promise.all([tom, mabel, pat].map((c) => c.opened))
    await tom.wait((m) => m.room?.members.filter((x) => x?.connected).length === 3, 8000, 0)
    const debug = async () => (await (await fetch(`${api}/debug/${tom.room.code}`)).json()).room.view.members
    const become = async (c, character, colour) => {
      c.send({ t: 'look', c: character, v: colour })
      await c.wait((m) => m.room?.members[c.seat]?.character === character, 5000, 0)
    }
    await become(tom, 'robot', '#3aa9a0')
    await become(mabel, 'slime', '#d9a02a')
    await become(pat, 'pawn', '#d9483b')
    await sleep(1100)
    /** Where the room says a piece stands now. */
    const sync = async (c) => {
      const me = (await debug())[c.seat]
      c.x = me.x
      c.rev = me.rev
      return me.x
    }
    /** Turns a piece to face `d` where it stands. */
    const face = (c, d) => {
      c.send({ t: 'm', x: c.x, d, r: c.rev })
      c.send({ t: 'm', x: c.x, d: 0, r: c.rev })
    }
    /** Puts a piece at x facing `d`, at once (before the take). */
    const place = async (c, x, d) => {
      await sync(c)
      c.goto(x)
      face(c, d)
    }
    /** Walks a piece to x at its own pace, as a held key does; `each` runs after every step. */
    const walk = async (c, x, character, each = null) => {
      await sync(c)
      const speed = walkSpeed(character)
      const d = Math.sign(x - c.x)
      const stepMs = 50
      while (Math.abs(x - c.x) > 4) {
        c.x += d * Math.min(Math.abs(x - c.x), (speed * stepMs) / 1000)
        c.send({ t: 'm', x: c.x, d, r: c.rev })
        await sleep(stepMs)
        if (each) await each()
      }
      c.send({ t: 'm', x: c.x, d: 0, r: c.rev })
    }

    const clips = {
      robot: {
        centre: 1265,
        length: 7,
        // The poster: up on its stilts, Pat's kick swinging under (seconds into the clip).
        poster: 3.0,
        crf: 35,
        async setup() {
          await place(mabel, 200, 1)
          await place(tom, 1150, 1)
          await place(pat, 1380, -1)
        },
        async story() {
          await sleep(1300)
          tom.send({ t: 'hook' })
          await sleep(1300)
          await sync(pat)
          face(pat, -1)
          await sleep(500)
          tom.send({ t: 'stilts' })
          await sleep(260)
          pat.send({ t: 'b' })
          await sleep(1500)
          await walk(pat, 1380, 'pawn')
          face(pat, -1)
          await sleep(800)
        },
      },
      slime: {
        centre: 1360,
        length: 9.5,
        // The poster: hard as a gem, Pat bouncing off.
        poster: 0.9,
        crf: 38,
        async setup() {
          await place(tom, 1100, 1)
          await place(mabel, 1300, 1)
          await place(pat, 1380, -1)
        },
        async story() {
          await sleep(1100)
          // Hard: Pat's kick bounces off, and Pat is knocked back.
          const hardAt = Date.now()
          mabel.send({ t: 'slime', k: 'harden' })
          await sleep(130)
          pat.send({ t: 'b' })
          await sleep(1450)
          // Pat comes back, and Mabel walks into Pat, saying so each time they touch, as its page does.
          await walk(pat, 1420, 'pawn')
          face(pat, -1)
          await sleep(250)
          let shoves = 0
          await walk(mabel, 1490, 'slime', async () => {
            if (pat.x - mabel.x < SHOVE_REACH) {
              mabel.send({ t: 'shove', to: pat.seat })
              shoves++
              await sleep(30)
              await sync(pat)
            }
          })
          console.log('slime shoves sent', shoves, 'Pat at', Math.round(await sync(pat)))
          await sleep(350)
          // Both back where they started.
          await walk(mabel, 1300, 'slime')
          face(mabel, 1)
          await walk(pat, 1380, 'pawn')
          face(pat, -1)
          // Soft: the button held past HOLD_MS (once the harden's cooldown is over), and Tom's hook sticks in it.
          const wait = hardAt + 5100 - Date.now()
          if (wait > 0) await sleep(wait)
          mabel.send({ t: 'slime', k: 'harden' })
          await sleep(HOLD_MS)
          mabel.send({ t: 'slime', k: 'absorb' })
          await sleep(40)
          tom.send({ t: 'hook' })
          await sleep(1300)
          await walk(tom, 1100, 'robot')
          face(tom, 1)
          await sleep(500)
        },
      },
    }
    const clip = clips[name]
    await clip.setup()
    await sleep(3000)
    const where = async () => (await debug()).filter(Boolean).map((m) => `${m.name} ${m.character} ${Math.round(m.x)}`).join(', ')
    console.log(name, 'before:', await where())
    const box = crop(clip.centre)
    if (peek) {
      await screen.screenshot({ path: `${out}/peek-${name}.png` })
      await screen.screenshot({ path: `${out}/peek-${name}-crop.png`, clip: box })
      console.log(name, 'crop', JSON.stringify(box))
    }

    // The take starts when nothing passes outside the bar's window and no lightning flashes for its
    // whole length (the street's timetable, seeded by the room's code on the room's clock), so the
    // loop's ends match.
    const files = await Promise.all(['/lobby/look3d/rendered/bar/street.js', '/lobby/look3d/rendered/plate.js', '/lobby/look3d/clock.js'].map((p) => screen.evaluate(siteFile, p)))
    const lastRoom = tom.seen.findLast((m) => m.room?.closesIn !== undefined)
    const ageNow = (await screen.evaluate(async ({ files, closesIn }) => (await import(files[2])).roomAge({ closesIn }), { files, closesIn: lastRoom.room.closesIn })) + (Date.now() - lastRoom.at) / 1000
    const quiet = await screen.evaluate(
      async ({ files, pin, from, length }) => {
        const [{ createStreet, createLightning }, { seeded }, { seedOf }] = await Promise.all(files.map((f) => import(f)))
        const seed = seedOf(pin)
        const street = createStreet(seeded((seed ^ 0xba7) >>> 0))
        const light = createLightning(seeded((seed ^ 0x11e) >>> 0))
        let clearSince = null
        for (let t = 0; t < from + 300; t += 0.05) {
          const busy = street.step(t) || light.step(t) > 0.002
          if (busy) clearSince = null
          else if (clearSince === null) clearSince = t
          // Clear from a moment before the start to a moment after the end.
          if (clearSince !== null && t - clearSince >= length + 1.5 && clearSince + 0.5 >= from) return clearSince + 0.5
        }
        return null
      },
      { files, pin, from: ageNow + 1, length: clip.length },
    )
    if (quiet === null) throw new Error('no quiet stretch in the next five minutes')
    console.log(name, 'room age', ageNow.toFixed(1), 's; the take starts at', quiet.toFixed(1), 's')

    // The take: the screen's clock stands still, the players act, the room's words are held.
    const t0 = (await screen.evaluate(() => window.__realNow())) + Math.round((quiet - ageNow) * 1000)
    await sleep(Math.max(0, t0 - 400 - Date.now()))
    await screen.clock.install()
    await screen.clock.pauseAt(new Date(t0))
    await screen.evaluate(() => (window.__hold = true))
    await sleep(Math.max(0, t0 - Date.now()))
    await clip.story()
    const length = Date.now() - t0
    await sleep(600)
    console.log(name, 'acted', length, 'ms, held', await screen.evaluate(() => window.__held.length), 'words')

    // The drawing: a thirtieth of a second at a time.
    const dir = `${out}/take-${name}`
    rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })
    const frames = []
    const count = Math.ceil((length / 1000) * FPS)
    let at = 0
    const begun = Date.now()
    for (let i = 0; i <= count; i++) {
      const due = Math.round((i * 1000) / FPS)
      await screen.evaluate((t) => window.__releaseUntil(t), t0 + due)
      await screen.clock.runFor(due - at)
      at = due
      const file = `${dir}/f${String(i).padStart(4, '0')}.png`
      await screen.screenshot({ path: file, clip: box, timeout: 120000 })
      frames.push({ file, t: i / FPS })
    }
    console.log(name, 'drew', frames.length, 'frames in', Math.round((Date.now() - begun) / 1000), 's')
    await screen.evaluate(() => {
      window.__hold = false
      window.__releaseUntil(Infinity)
    })
    if (!peek) console.log(name, encode(frames, { out: `${out}/piece-${name}`, from: 0, to: Infinity, width: 640, height: 400, fade: 0.5, poster: clip.poster, crf: clip.crf }))
    for (const c of [tom, mabel, pat]) c.ws.close()
    await context.close()
  }
} finally {
  await browser.close()
}
