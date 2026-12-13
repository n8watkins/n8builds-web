/**
 * The detail cards of the Pulse demo, as Pulse 0.8.0 lays them out: the time
 * range and the card's link at the top, its chart, then its figures, and More
 * for the rest (or everything at once with Long cards: Everything). Dense
 * cards (the compact panel, or Detail cards: Compact) drop the scale, the
 * labels and the second lines.
 */
import type { Dispatch, ReactNode } from 'react'
import { Chart } from './Chart'
import {
  ADAPTERS,
  APPS,
  DRIVES,
  LINUX,
  MEMORY,
  PROCESSOR,
  RANGES,
  WSL,
  history,
  letterColor,
  liveAt,
  type LinuxProgram,
  type Range,
} from './data'
import { Icon, NetIcon } from './icons'
import { MARKS } from './marks'
import { chartDrive, dense, shownGpus, starredDrives, starredGpus, type Action, type CardKey, type DemoState } from './state'

export const fmtMb = (mb: number) => (mb >= 1000 ? `${(mb / 1024).toFixed(1)} GB` : mb >= 100 ? `${Math.round(mb)} MB` : `${mb.toFixed(1)} MB`)

/** A demo-only control: it would act on a real PC, so here it only says so. */
export const inert = (what: string) => ({ 'data-tip': `Demo: on a real PC this ${what}`, 'data-inert': '', 'aria-description': `Demo only: on a real PC this ${what}` })

export function Chevron() {
  return (
    <span className="chev" aria-hidden="true">
      <Icon.chevron />
    </span>
  )
}

export function AppIcon({ exe, name, size }: { exe: string; name: string; size?: 'sm' }) {
  return (
    <span className="ic" style={{ background: letterColor(exe) }} aria-hidden="true" data-size={size}>
      {name[0]}
    </span>
  )
}

function MarkIcon({ mark }: { mark: LinuxProgram['mark'] }) {
  if (typeof mark === 'object')
    return (
      <span className="ic" style={{ background: mark.color }} aria-hidden="true">
        {mark.letter}
      </span>
    )
  const m = MARKS[mark]
  return (
    <span className={`ic mark ${m.color === '#000000' ? 'ring' : ''}`} style={{ background: m.color }} aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d={m.d} />
      </svg>
    </span>
  )
}

const Bar = ({ f, color }: { f: number; color: string }) => (
  <div className="bar" aria-hidden="true">
    <i style={{ width: `${(Math.min(1, Math.max(0, f)) * 100).toFixed(1)}%`, background: color }} />
  </div>
)

function RangeSeg({ s, dispatch }: { s: DemoState; dispatch: Dispatch<Action> }) {
  return (
    <div className="rng" role="group" aria-label="Time range">
      {RANGES.map((r) => (
        <button key={r.id} type="button" aria-pressed={s.range === r.id} onClick={() => dispatch({ type: 'range', range: r.id })}>
          {r.label}
        </button>
      ))}
    </div>
  )
}

/** The card's links to Windows, at the top right: one shows its name, two show as icons with tips. */
function CardLinks({ s, card }: { s: DemoState; card: CardKey }) {
  const tm = s.set.taskManager === 'cards'
  const links: { label: string; what: string; icon: ReactNode }[] = []
  if (card === 'gpu') links.push({ label: 'Graphics settings', what: "opens Windows' graphics settings", icon: <Icon.graphicsSettings /> })
  if ((card === 'cpu' || card === 'mem' || card === 'gpu') && tm) links.push({ label: 'Open Task Manager', what: 'opens Task Manager', icon: <Icon.taskManager /> })
  if (card === 'drive') {
    links.push({ label: 'Open This PC', what: 'opens This PC in File Explorer', icon: <Icon.monitor /> })
    links.push({ label: 'Disks & volumes', what: "opens Windows' Disks & volumes", icon: <Icon.hardDrive /> })
  }
  if (card === 'net') links.push({ label: 'Network settings', what: "opens Windows' network settings", icon: null })
  if (!links.length) return null
  if (links.length === 1)
    return (
      <span className="dlk">
        <button type="button" className="tml" {...inert(links[0].what)}>
          {links[0].label} ›
        </button>
      </span>
    )
  return (
    <span className="dlk">
      {links.map((l) => (
        <button key={l.label} type="button" className="tli" aria-label={l.label} {...inert(l.what)} data-tip={`${l.label}. Demo: on a real PC this ${l.what}`}>
          {l.icon}
        </button>
      ))}
    </span>
  )
}

const Head = ({ s, dispatch, card }: { s: DemoState; dispatch: Dispatch<Action>; card: CardKey }) => (
  <div className="dh">
    <RangeSeg s={s} dispatch={dispatch} />
    <CardLinks s={s} card={card} />
  </div>
)

/** More: a row that opens the rest of the card; with Long cards: Everything, the rest shows at once. */
function More({ s, dispatch, label, children, link }: { s: DemoState; dispatch: Dispatch<Action>; label: string; children: ReactNode; link?: ReactNode }) {
  if (s.set.long === 'everything')
    return (
      <>
        {children}
        {link && <div className="mrow" style={{ justifyContent: 'flex-end' }}>{link}</div>}
      </>
    )
  return (
    <>
      <div className="mrow">
        <button type="button" className="moreln" aria-expanded={s.more} onClick={() => dispatch({ type: 'more' })}>
          <Chevron />
          More<small>{label}</small>
        </button>
        {link}
      </div>
      {s.more && <div className="mx">{children}</div>}
    </>
  )
}

export function CardBody({ card, s, dispatch, width }: { card: CardKey; s: DemoState; dispatch: Dispatch<Action>; width: number }) {
  const d = dense(s)
  const live = liveAt(s.tick)
  const range: Range = s.range

  if (card === 'mem') {
    const used = live.memGb
    const free = Math.max(0, MEMORY.totalGb - used - MEMORY.cacheGb)
    const stack = (
      <>
        <div className="stack" role="img" aria-label={`In use ${used} GB, of which compressed 0.6 GB; cache ${MEMORY.cacheGb} GB; free ${free.toFixed(1)} GB`}>
          <i style={{ width: `${((used - MEMORY.compressedGb) / MEMORY.totalGb) * 100}%`, background: 'var(--mem)' }} />
          <i className="hatch" style={{ width: `${(MEMORY.compressedGb / MEMORY.totalGb) * 100}%`, backgroundColor: 'var(--mem)' }} />
          <i style={{ width: `${(MEMORY.cacheGb / MEMORY.totalGb) * 100}%`, background: 'color-mix(in srgb, var(--mem) 35%, var(--sel))' }} />
        </div>
        <div className="leg">
          <span>
            <i style={{ background: 'var(--mem)' }} />
            In use <b>{used.toFixed(1)} GB</b>
          </span>
          <span>
            <i style={{ background: 'color-mix(in srgb, var(--mem) 35%, var(--sel))' }} />
            Cache <b>{MEMORY.cacheGb}</b>
          </span>
          <span>
            <i style={{ background: 'color-mix(in srgb, var(--ink) 25%, transparent)' }} />
            Free <b>{free.toFixed(1)}</b>
          </span>
          {!d && <span className="full">{MEMORY.compressed}</span>}
        </div>
      </>
    )
    const grew = (g: typeof MEMORY.grew) => (
      <div className="ln">
        <span className="nm">
          <b>{g.name}</b>
        </span>
        <span>
          <span className="n">{g.by}</span> <span className="m">{g.when}</span>
        </span>
      </div>
    )
    const rest = (
      <>
        {d && <div className="sec cap">{MEMORY.compressed}</div>}
        <div className="sec">{grew(MEMORY.grewToo)}</div>
        <div className="sec tbl" role="table" aria-label="Apps in and out of RAM">
          <div className="thd" role="row">
            <span role="columnheader" />
            <span role="columnheader">Apps</span>
            <span role="columnheader" className="n">
              In RAM
            </span>
            <span role="columnheader" className="n">
              Not in RAM
            </span>
          </div>
          {APPS.map((a) => (
            <div key={a.id} role="row">
              <span role="cell">
                <AppIcon exe={a.exe} name={a.name} />
              </span>
              <span role="cell" className="nm tt">
                {a.name}
              </span>
              <span role="cell" className="n">
                {fmtMb(a.mem)}
              </span>
              <span role="cell" className="n m">
                {a.out ? fmtMb(a.out) : '-'}
              </span>
            </div>
          ))}
        </div>
        <div className="sec cap">{MEMORY.counts}</div>
      </>
    )
    return (
      <>
        <Head s={s} dispatch={dispatch} card="mem" />
        <Chart
          lines={[{ values: history('mem', range), color: 'var(--mem)', area: true }]}
          max={MEMORY.totalGb}
          scale="32 GB"
          range={range}
          width={width}
          height={d ? 34 : 78}
          strip={d}
          level={s.set.lowMem ? { at: s.set.lowMemLevel / 100, label: `${s.set.lowMemLevel}%` } : undefined}
          label="Memory in use"
        />
        <div className="sec">{stack}</div>
        <div className="sec">
          {!d && <div className="cap">Grew most, last hour</div>}
          {grew(MEMORY.grew)}
        </div>
        <More s={s} dispatch={dispatch} label={d ? 'apps in and out of RAM' : 'apps in and out of RAM, processes'}>
          {rest}
        </More>
      </>
    )
  }

  if (card === 'cpu') {
    const cores = (
      <div className="cores" role="img" aria-label="Load on each of the 16 logical processors">
        {PROCESSOR.perCore.map((c, i) => (
          <span key={i}>
            <i style={{ height: `${Math.min(100, c + (s.tick ? (live.cpu - 26) * 0.8 : 0))}%` }} />
          </span>
        ))}
      </div>
    )
    const byCpu = [...APPS].sort((a, b) => b.cpu - a.cpu)
    const rest = (
      <>
        <div className="sec tbl two" role="table" aria-label="Apps by processor">
          <div className="thd" role="row">
            <span role="columnheader" />
            <span role="columnheader">Apps</span>
            <span role="columnheader" className="n">
              Processor
            </span>
          </div>
          {byCpu.map((a) => (
            <div key={a.id} role="row">
              <span role="cell">
                <AppIcon exe={a.exe} name={a.name} />
              </span>
              <span role="cell" className="nm tt">
                {a.name}
              </span>
              <span role="cell" className="n">
                {a.cpu.toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
        <div className="cpu-model">
          <b>{PROCESSOR.model}</b>
          <span>{PROCESSOR.cores}</span>
          <span>{PROCESSOR.speed}</span>
        </div>
      </>
    )
    return (
      <>
        <Head s={s} dispatch={dispatch} card="cpu" />
        <Chart lines={[{ values: history('cpu', range), color: 'var(--cpu)', area: true }]} max={100} scale="100%" range={range} width={width} height={d ? 34 : 78} strip={d} label="Processor use" />
        <div className="sec">
          {!d && <div className="cap">Each core</div>}
          {cores}
        </div>
        <div className="sec ln">
          <span>{d ? MEMORY.counts : 'Processes and threads'}</span>
          {!d && <span className="n">312 · 4,870</span>}
        </div>
        <More s={s} dispatch={dispatch} label="apps by processor, model and speed">
          {rest}
        </More>
      </>
    )
  }

  if (card === 'wsl') {
    const cpuSort = s.sort === 'cpu'
    const L = WSL.limits
    const tmLink =
      s.set.taskManager === 'cards' ? (
        <button type="button" className="tml" {...inert('opens Task Manager')}>
          Open Task Manager ›
        </button>
      ) : undefined
    const row = (p: LinuxProgram) => (
      <div className="pr" key={p.name}>
        <MarkIcon mark={p.mark} />
        <span className="nmw">
          {p.state && <i className="dt" style={{ background: p.state === 2 ? 'var(--dot)' : 'var(--mute)' }} aria-label={p.state === 2 ? 'busy' : 'idle'} role="img" />}
          <span className="nm tt">{p.name}</span>
          {p.age && <span className="port">{p.age}</span>}
          {p.port && <span className="port">{p.port}</span>}
        </span>
        <span className="v">{cpuSort ? p.cpu : p.mem}</span>
      </div>
    )
    const lim = (
      <>
        <div className="lim">
          <span className="k">Memory</span>
          <Bar f={L.mem.f} color="var(--mem)" />
          <b>
            {L.mem.used} <small>of {L.mem.of}</small>
          </b>
          <span className="k">Processors</span>
          <Bar f={L.cpu.f} color="var(--mem)" />
          <b>
            {L.cpu.used} <small>of {L.cpu.of}</small>
          </b>
          <span className="k">Swap</span>
          <Bar f={L.swap.f} color="var(--mem)" />
          <b>
            {L.swap.used} <small>of {L.swap.of}</small>
          </b>
        </div>
        <div className="cap">
          Limits set in <code>.wslconfig</code>
        </div>
      </>
    )
    if (d)
      return (
        <>
          {lim}
          <More s={s} dispatch={dispatch} label={`${LINUX.length} Linux programs`} link={tmLink}>
            <div className="sec">{LINUX.map(row)}</div>
          </More>
        </>
      )
    return (
      <>
        {lim}
        <div className="sec">{LINUX.slice(0, 5).map(row)}</div>
        <More s={s} dispatch={dispatch} label={`${LINUX.length - 5} more Linux programs`} link={tmLink}>
          {LINUX.slice(5).map(row)}
        </More>
      </>
    )
  }

  if (card === 'gpu') {
    const G = shownGpus(s)
    const many = G.length > 1
    const onTile = starredGpus(s).map((g) => g.id)
    const colors = ['var(--gpu)', 'var(--gpu2)']
    const star = (id: string, name: string) => {
      const on = onTile.includes(id)
      const last = on && onTile.length === 1
      return (
        <button
          type="button"
          className="star"
          aria-pressed={on}
          aria-disabled={last || undefined}
          aria-label={`Show ${name} on the Graphics tile`}
          data-tip={last ? 'The tile always shows at least one' : on ? 'Shown on the tile. Click to stop' : 'Show on the tile'}
          onClick={() => dispatch({ type: 'star', kind: 'gpu', id })}
        >
          <Icon.star />
        </button>
      )
    }
    const temp = (g: (typeof G)[number]) =>
      !s.set.gpuTemp ? null : g.temp ? (
        <b tabIndex={0} data-tip={`${g.temp}, hotspot ${g.hotspot}`}>
          {g.temp}
        </b>
      ) : (
        'Temp not available'
      )
    return (
      <>
        <Head s={s} dispatch={dispatch} card="gpu" />
        <Chart
          lines={G.map((g, i) => ({ values: history(`gpu-${g.id}`, range), color: colors[i % 2], area: i === 0, dashed: i > 0, width: i > 0 ? 2 : undefined }))}
          max={100}
          scale="100%"
          range={range}
          width={width}
          height={d ? 34 : 56}
          strip={d}
          label="Graphics use per card"
        />
        {many && (
          <div className="leg">
            {G.map((g, i) => (
              <span key={g.id}>
                <i className={i ? 'dsh' : ''} style={i ? { color: colors[1] } : { background: colors[0] }} />
                {g.title}
              </span>
            ))}
            <span className="gst">
              <Icon.star /> on the tile{onTile.length > 1 ? ', taking turns' : ''}
            </span>
          </div>
        )}
        <div className="sec">
          {G.map((g) => {
            const use = live.gpu[g.id]
            return d ? (
              <div key={g.id} className={`gpr dn ${many ? '' : 'one'}`}>
                {many && star(g.id, g.name)}
                <span className="nm tt">{g.name}</span>
                <span className="n">{use}%</span>
                <span className="m">{g.short}</span>
                <span className="m">{s.set.gpuTemp && g.temp ? g.temp : ''}</span>
              </div>
            ) : (
              <div key={g.id} className={`gpr ${many ? '' : 'one'}`}>
                {many && star(g.id, g.name)}
                <div className="dv">
                  <div className="t">
                    <span className="nm tt">{g.name}</span>
                    <span>
                      <b>{use}%</b> {g.work}
                    </span>
                  </div>
                  <Bar f={use / 100} color="var(--gpu)" />
                  <div className="s2">
                    <span>
                      Video memory <b>{g.vram}</b>
                    </span>
                    <span>{temp(g)}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </>
    )
  }

  if (card === 'drive') {
    const CD = chartDrive(s)
    const onTile = starredDrives(s).map((x) => x.id)
    const max = Math.max(...history(`drive-rd-${CD.id}`, range), ...history(`drive-wr-${CD.id}`, range))
    const top = max > 5 ? 10 : max > 2 ? 5 : 2
    return (
      <>
        <Head s={s} dispatch={dispatch} card="drive" />
        <Chart
          lines={[
            { values: history(`drive-rd-${CD.id}`, range), color: 'var(--drv)', area: true },
            { values: history(`drive-wr-${CD.id}`, range), color: 'var(--mute)' },
          ]}
          max={top}
          scale={`${top} MB/s`}
          range={range}
          width={width}
          height={d ? 34 : 50}
          strip={d}
          label={`Read and write speed of drive ${CD.id}`}
        />
        <div className="leg">
          <span className="dch">{CD.id}</span>
          <span>
            <i style={{ background: 'var(--drv)' }} />
            Read <b>{CD.read}</b>
          </span>
          <span>
            <i style={{ background: 'var(--mute)' }} />
            Write <b>{CD.write}</b>
          </span>
        </div>
        <div className="dhd" aria-hidden="true">
          <span />
          <span />
          <span>{DRIVES.length} drives</span>
          <span>Used</span>
          <span className="n">Free</span>
        </div>
        <div className="dls" role="list" aria-label="Drives">
          {DRIVES.map((x) => {
            const on = onTile.includes(x.id)
            const last = on && onTile.length === 1
            const health = x.health
              ? `Reported by the drive: ${x.health.wear}% of its life used, ${x.health.temp}, ${x.health.errors ?? 'no warnings'}`
              : 'This drive does not report its health'
            return (
              <div key={x.id} role="listitem" className={`dr ${x.id === CD.id ? 'sel' : ''}`}>
                <div className="drv">
                  <button
                    type="button"
                    className="star"
                    aria-pressed={on}
                    aria-disabled={last || undefined}
                    aria-label={`Show ${x.id} on the Drives tile`}
                    data-tip={last ? 'The tile always shows at least one' : on ? 'Shown on the tile. Click to stop' : 'Show on the tile'}
                    onClick={() => dispatch({ type: 'star', kind: 'drive', id: x.id })}
                  >
                    <Icon.star />
                  </button>
                  <button
                    type="button"
                    className="drvpick"
                    aria-pressed={x.id === CD.id}
                    aria-label={`Chart drive ${x.id} ${x.label}`}
                    data-tip={`${x.id} ${x.label}, ${x.kind} (${x.model}). ${x.free} free of ${x.of}. Read ${x.read}, write ${x.write}. ${health}.`}
                    onClick={() => dispatch({ type: 'chartDrive', id: x.id })}
                  >
                    <span className="id">{x.id}</span>
                    <span className="nm">{x.label}</span>
                  </button>
                  <Bar f={x.f} color={x.low ? 'var(--warn)' : 'var(--drv)'} />
                  <span className={`n ${x.low ? 'w' : ''}`}>{x.free}</span>
                </div>
                {x.health && (
                  <div className="dhl" data-tip={health} tabIndex={0}>
                    <span className="lb">
                      <i style={{ width: `${x.health.wear}%` }} />
                    </span>
                    <span>
                      <b>{x.health.wear}%</b> life used
                    </span>
                    <span>{x.health.temp}</span>
                    {x.health.errors ? (
                      <span className="st w">
                        <i />
                        {x.health.errors}
                      </span>
                    ) : (
                      <span className="st">
                        <i />
                        Good
                      </span>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </>
    )
  }

  // Network
  const down = live.netDown
  const adapters = ADAPTERS.map((a, i) => (i === 0 ? { ...a, down: `${down.toFixed(1)} MB/s`, up: `${live.netUp - 3} KB/s` } : a))
  return (
    <>
      <Head s={s} dispatch={dispatch} card="net" />
      <Chart
        lines={[
          { values: history('net-down', range), color: 'var(--net)', area: true },
          { values: history('net-up', range), color: 'var(--mute)' },
        ]}
        max={2}
        scale="2 MB/s"
        range={range}
        width={width}
        height={d ? 34 : 70}
        strip={d}
        label="Network down and up"
      />
      {!d && (
        <div className="leg">
          <span>
            <i style={{ background: 'var(--net)' }} />
            Down
          </span>
          <span>
            <i style={{ background: 'var(--mute)' }} />
            Up
          </span>
        </div>
      )}
      <div className="sec">
        {adapters.map((a) => (
          <div key={a.name} className="dv ad1">
            <div className="t">
              <span className="nmi" tabIndex={0} data-tip={`${a.name}: ${a.model}${a.kind === 'wifi' ? ', good signal' : ''}`}>
                <NetIcon kind={a.kind} />
                <span>{a.name}</span>
                {!d && <small>{a.model}</small>}
              </span>
              <span>
                ↓ <b>{a.down}</b> ↑ <b>{a.up}</b>
              </span>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
