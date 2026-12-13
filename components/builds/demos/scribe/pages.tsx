'use client'

/**
 * The Scribe demo's pages, each a copy of the app's page (native/ui/pages/*.slint,
 * from app/src/views/*.tsx) at the window's narrow, compact size: Home, History,
 * Words, Appearance, Models and language, Hotkeys, and a short truthful page
 * for each page the demo does not run.
 */
import { Fragment, useMemo, useState, type ReactNode } from 'react'
import {
  LuArchive,
  LuArrowRight,
  LuArrowUpRight,
  LuCheck,
  LuChevronDown,
  LuClipboardCopy,
  LuClipboardPaste,
  LuCopy,
  LuCpu,
  LuDownload,
  LuEraser,
  LuExternalLink,
  LuFileUp,
  LuFilter,
  LuFolderOpen,
  LuHardDrive,
  LuKeyboard,
  LuLanguages,
  LuLayers,
  LuListChecks,
  LuMaximize2,
  LuNotebookPen,
  LuPalette,
  LuPlay,
  LuPlus,
  LuRefreshCw,
  LuRepeat2,
  LuSearch,
  LuSettings,
  LuTrash2,
  LuType,
  LuX,
} from 'react-icons/lu'
import {
  CUSTOM_WORDS_LIMIT,
  HOTKEYS,
  LANGUAGES,
  MODELS,
  fmtMib,
  fmtNumber,
  fmtWhen,
  isoDay,
  modelById,
  pageInfo,
  wordCount,
  type Entry,
  type PageId,
} from './data'
import { dictations, lastEntry, liveWords, notes, stats, statusText } from './state'
import { THEME_CARDS, type CustomColors } from './theme'
import { Card, IconButton, Toggle, inert, type PageProps } from './ui'

/* ======================= Home ======================= */

export function HomePage({ s, dispatch, ui }: PageProps) {
  const st = stats(s)
  const d = s.dictation
  const live = d.phase === 'recording' || d.phase === 'transcribing'
  // While the pill is up at the window's foot, the transcript card moves to the top, so the
  // pill never covers the words it is showing.
  const bufferClass = `card buffer ${d.phase === 'idle' ? '' : 'up'}`
  const last = lastEntry(s)
  const model = modelById(s.model)
  const heard = live ? (d.phase === 'recording' ? liveWords(d) : d.text || liveWords({ ...d, phase: 'recording' })) : ''
  const cards: { label: string; value: string; detail?: string; go: PageId; action: string; dot?: string }[] = [
    { label: 'Status', value: statusText(d), go: 'dictation', action: 'Open Dictation settings', dot: d.phase === 'recording' ? 'rec' : undefined },
    { label: 'Microphone', value: 'USB Microphone', go: 'microphone', action: 'Open Microphone', dot: 'success' },
    { label: 'Model', value: model.name.replace(' (Multilingual)', ''), detail: 'Whisper', go: 'models', action: 'Open Models and language' },
    { label: 'After dictation', value: 'Insert at cursor', go: 'dictation', action: 'Open Dictation settings' },
  ]
  const cells: { label: string; value: string; go: PageId; muted?: boolean }[] = [
    { label: 'GPU', value: s.gpu ? 'On' : 'Off', go: 'models', muted: !s.gpu },
    { label: 'Custom words', value: `${s.customWords.length} / ${CUSTOM_WORDS_LIMIT}`, go: 'words' },
    { label: 'Replacements', value: String(s.replacements.length), go: 'words' },
    { label: 'Model kept loaded', value: s.keepLoaded ? 'On' : 'Off', go: 'models', muted: !s.keepLoaded },
    { label: 'Live transcription', value: 'On', go: 'dictation' },
  ]
  const numbers: [string, string, string?][] = [
    ['Words today', fmtNumber(st.wordsToday)],
    ['Dictations today', String(st.dictationsToday)],
    ['Speaking speed', String(st.wpm), 'wpm'],
    ['Transcribe time', String(st.transcribeMs), 'ms'],
    ['Recording time', st.recordingS.toFixed(1), 's'],
    ['Total words', fmtNumber(st.totalWords)],
  ]
  return (
    <>
      <section className="status-grid" aria-label="Current setup">
        {cards.map((c) => (
          <button key={c.label} type="button" className="card status-card" onClick={() => ui.go(c.go)} aria-label={`${c.label}: ${c.value}. ${c.action}`}>
            <span className="lbl">
              {c.label}
              {c.dot && <span className={`dot ${c.dot}`} aria-hidden />}
            </span>
            <strong>{c.value}</strong>
            {c.detail && <span className="detail">{c.detail}</span>}
            <LuArrowUpRight className="go" size={14} aria-hidden />
          </button>
        ))}
      </section>
      <section className="strip" aria-label="Dictation setup">
        {cells.map((c) => (
          <button key={c.label} type="button" className={`cell ${c.muted ? 'muted' : ''}`} onClick={() => ui.go(c.go)} aria-label={`${c.label}: ${c.value}`}>
            <span>{c.label}</span>
            <strong>{c.value}</strong>
          </button>
        ))}
      </section>
      <section className="stats" aria-label="Your stats">
        {numbers.map(([label, n, unit]) => (
          <div key={label} className="stat">
            <span>{label}</span>
            <strong>
              {n}
              {unit && <small>{unit}</small>}
            </strong>
          </div>
        ))}
      </section>
      {live ? (
        <section className={bufferClass} aria-label="Last transcript">
          <div className="buffer-head">
            <div>
              <p className="eyebrow">
                <span className="live-dot" aria-hidden />
                Hearing you
              </p>
              <h2>Your words appear as you talk</h2>
            </div>
          </div>
          <div className="text-box live scroll" aria-live="polite">
            {heard ? heard : <span className="placeholder">Listening... The finished text lands here when you stop.</span>}
          </div>
        </section>
      ) : (
        <section className={bufferClass} aria-label="Last transcript">
          <div className="buffer-head">
            <div>
              <p className="eyebrow">Last transcript</p>
              <h2>Paste it again with Ctrl + Alt + V</h2>
            </div>
            {last && <span className="badge info">Clipboard restored</span>}
          </div>
          <div className="text-box scroll">{last ? last.text : <span className="placeholder">Your last dictation shows up here, ready to paste again.</span>}</div>
          <div className="buffer-foot">
            <div className="chips">
              {last && (
                <>
                  <span>{wordCount(last.text)} words</span>
                  <span>{last.seconds.toFixed(1)}s audio</span>
                  <span>{last.model}</span>
                  <span>{fmtWhen(last.at)}</span>
                </>
              )}
            </div>
            <div className="btn-row">
              <IconButton icon={LuClipboardPaste} label="Insert into focused app" disabled={!last} extra={inert('types the text into the app you were in')} />
              <IconButton icon={LuCopy} label="Copy to clipboard" disabled={!last} onClick={() => last && ui.copy(last.text)} />
              <IconButton icon={LuEraser} label="Clear" danger disabled={!last} onClick={() => {
                  dispatch({ type: 'clearLast' })
                  ui.notify('Last transcript cleared', 'success')
                }} />
            </div>
          </div>
        </section>
      )}
      <section className="card panel" aria-label="Hotkeys">
        <div className="heading">
          <h2>Hotkeys</h2>
          <button type="button" className="btn ghost" onClick={() => ui.go('hotkeys')}>
            <LuKeyboard size={15} aria-hidden />
            All hotkeys
          </button>
        </div>
        <div className="keys-list">
          {HOTKEYS.map((h) => (
            <div key={h.label} className="key-row">
              <span>{h.label}</span>
              <kbd>{h.keys}</kbd>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

/* ======================= History ======================= */

function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>
  const parts = text.split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'))
  return (
    <>
      {parts.map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : <Fragment key={i}>{p}</Fragment>))}
    </>
  )
}

export function HistoryPage({ s, dispatch, ui }: PageProps) {
  const tab = s.historyTab
  const setTab = (t: typeof tab) => dispatch({ type: 'historyTab', tab: t })
  const [q, setQ] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest')
  const [picked, setPicked] = useState<string[]>([])
  const all = tab === 'notes' ? notes(s) : dictations(s)
  const query = q.trim()
  const shown = useMemo(() => {
    let list = all.filter((e) => (!query || e.text.toLowerCase().includes(query.toLowerCase())) && (!from || isoDay(e.at) >= from) && (!to || isoDay(e.at) <= to))
    if (sort === 'oldest') list = [...list].reverse()
    return list
  }, [all, query, from, to, sort])
  const sel = picked.filter((id) => shown.some((e) => e.id === id))
  const allPicked = shown.length > 0 && sel.length === shown.length
  const remove = (e: Entry) =>
    ui.confirm({
      title: `Delete this ${tab === 'notes' ? 'note' : 'transcript'}?`,
      body: `Its text and audio clip are removed from this device. This ${tab === 'notes' ? 'note' : 'transcript'} can't be recovered.`,
      yes: `Delete ${tab === 'notes' ? 'note' : 'transcript'}`,
      onYes: () => {
        dispatch({ type: 'delete', id: e.id })
        ui.notify(tab === 'notes' ? 'Note deleted' : 'Transcript deleted', 'success')
      },
    })
  const clearAll = () =>
    ui.confirm({
      title: tab === 'notes' ? 'Delete every note?' : 'Delete every transcript?',
      body: `All ${all.length} ${tab === 'notes' ? 'notes' : 'transcripts'} and their audio clips are removed from this device. They can't be recovered.`,
      yes: 'Clear all',
      onYes: () => {
        dispatch({ type: 'clearAll', notes: tab === 'notes' })
        setPicked([])
        ui.notify('History cleared', 'success')
      },
    })
  const kind = tab === 'notes' ? 'notes' : 'records'
  return (
    <>
      <div className="tabs" role="tablist" aria-label="History">
        {(
          [
            ['dictations', 'Dictations', LuRepeat2],
            ['notes', 'Notes', LuNotebookPen],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            role="tab"
            className="tab"
            aria-selected={tab === id}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => {
              setTab(id)
              setPicked([])
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault()
                const next = tab === 'dictations' ? 'notes' : 'dictations'
                setTab(next)
                setPicked([])
                ;(e.currentTarget.parentElement?.querySelector(`[data-tab="${next}"]`) as HTMLElement | null)?.focus()
              }
            }}
            data-tab={id}
          >
            <Icon size={15} aria-hidden />
            {label}
          </button>
        ))}
      </div>
      <section className="card panel" aria-label="Find transcripts">
        <div className="toolbar">
          <label className="search-field">
            <LuSearch size={14} aria-hidden />
            <span className="sr">Search transcripts</span>
            <input type="search" placeholder={tab === 'notes' ? 'Search notes' : 'Search transcripts'} value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <button type="button" className="btn secondary danger-fill" disabled={all.length === 0} onClick={clearAll}>
            <LuTrash2 size={14} aria-hidden />
            Clear all
          </button>
          <button type="button" className="btn secondary" onClick={() => ui.go('your-data')}>
            <LuSettings size={14} aria-hidden />
            Settings
          </button>
        </div>
        <div className="filters">
          <label className="filter">
            <span>From</span>
            <input className="field" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="filter">
            <span>To</span>
            <input className="field" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <label className="filter">
            <span>Sort</span>
            <select className="field" value={sort} onChange={(e) => setSort(e.target.value as 'newest' | 'oldest')}>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
            </select>
          </label>
          <button type="button" className="btn ghost combine" disabled={sel.length < 2} {...(sel.length >= 2 ? inert('joins the selected dictations into one') : {})}>
            <LuLayers size={14} aria-hidden />
            Combine ({sel.length})
          </button>
        </div>
      </section>
      <section className="card panel archive" aria-label={tab === 'notes' ? 'Notes' : 'Transcript archive'}>
        <div className="archive-head">
          <button type="button" className="select-all" disabled={shown.length === 0} onClick={() => setPicked(allPicked ? [] : shown.map((e) => e.id))}>
            <LuListChecks size={13} aria-hidden />
            {allPicked ? 'Select none' : 'Select all'}
          </button>
          <h2>
            {tab === 'notes' ? <LuNotebookPen size={15} aria-hidden /> : <LuArchive size={15} aria-hidden />}
            {tab === 'notes' ? 'Notes' : 'Transcript archive'}
          </h2>
          <span className="count" aria-live="polite">
            {shown.length ? `1-${shown.length} of ${shown.length} local ${kind}` : `0 local ${kind}`}
          </span>
        </div>
        <ul className="rows">
          {shown.length === 0 && (
            <li className="empty">
              {all.length === 0
                ? tab === 'notes'
                  ? 'Notes you dictate show up here.'
                  : 'Your dictations show up here, newest first.'
                : 'Nothing matches. Try other words or dates.'}
            </li>
          )}
          {shown.map((e) => {
            const on = sel.includes(e.id)
            return (
              <li key={e.id} className={`hrow ${on ? 'sel' : ''}`}>
                <input
                  type="checkbox"
                  className="check"
                  checked={on}
                  aria-label={`Select the ${tab === 'notes' ? 'note' : 'transcript'} from ${fmtWhen(e.at)}`}
                  onChange={() => setPicked(on ? picked.filter((x) => x !== e.id) : [...picked, e.id])}
                />
                <div>
                  <time>{fmtWhen(e.at)}</time>
                  <p>
                    <Highlight text={e.text} q={query} />
                  </p>
                  <span className="meta">
                    {e.note ? 'Note | ' : ''}
                    {wordCount(e.text)} words | {e.model} | {e.seconds.toFixed(1)}s audio
                  </span>
                </div>
                <div className="actions">
                  <IconButton icon={LuPlay} label="Play recording" extra={inert('plays the recording; the demo has no audio')} />
                  <IconButton icon={LuCopy} label="Copy" onClick={() => ui.copy(e.text)} />
                  <IconButton icon={LuExternalLink} label="Open" extra={inert('opens the transcript in its own window')} />
                  <IconButton icon={LuClipboardPaste} label="Insert into focused app" extra={inert('types the text into the app you were in')} />
                  <IconButton icon={LuTrash2} label="Delete" danger onClick={() => remove(e)} />
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}

/* ======================= Words ======================= */

export function WordsPage({ s, dispatch, ui }: PageProps) {
  const [heard, setHeard] = useState('')
  const [written, setWritten] = useState('')
  const [find, setFind] = useState('')
  const [advanced, setAdvanced] = useState(false)
  const f = find.trim().toLowerCase()
  const list = s.replacements.filter((r) => !f || r.from.toLowerCase().includes(f) || r.to.toLowerCase().includes(f))
  const add = () => {
    if (!heard.trim() || !written.trim()) return
    const known = s.replacements.some((r) => r.from.toLowerCase() === heard.trim().toLowerCase())
    dispatch({ type: 'addReplacement', from: heard, to: written })
    ui.notify(known ? `"${heard.trim()}" now writes "${written.trim()}"` : `Added "${heard.trim()}" to "${written.trim()}"`, 'success')
    setHeard('')
    setWritten('')
  }
  return (
    <div className="cols">
      <div className="stack">
        <Card title="Custom words" icon={LuNotebookPen}>
          <p className="lede">Names and jargon Whisper should expect. Write them as a sentence, most important first.</p>
          <div className="words-area">
            <label className="sr" htmlFor="sd-custom-words">
              Custom words
            </label>
            <textarea id="sd-custom-words" className="field scroll" value={s.customWords} maxLength={CUSTOM_WORDS_LIMIT} onChange={(e) => dispatch({ type: 'customWords', text: e.target.value })} />
            <span className="count" aria-hidden>
              {s.customWords.length} / {CUSTOM_WORDS_LIMIT}
            </span>
          </div>
          <div className="wrap-row" style={{ marginTop: 8 }}>
            <button type="button" className="btn secondary" {...inert('rewrites the list as one sentence, which Whisper follows more closely')}>
              <LuType size={14} aria-hidden />
              Write it as a sentence
            </button>
          </div>
        </Card>
        <Card title="Filler words" icon={LuFilter}>
          <div className="stack">
            <div className="rowbox setting">
              <span>
                Remove filler words
                <small>Remove &quot;um&quot; and &quot;uh&quot; when you pause around them.</small>
              </span>
              <Toggle on={s.fillerOn} label="Remove filler words" onChange={(on) => dispatch({ type: 'filler', on })} />
            </div>
            <div className="rowbox">
              <span style={{ fontWeight: 700 }}>
                Filler words
                <small style={{ display: 'block', color: 'var(--s-text-muted)', fontSize: 12.5, fontWeight: 400 }}>Words to remove, separated by commas.</small>
              </span>
              <label className="sr" htmlFor="sd-fillers">
                Filler words
              </label>
              <input id="sd-fillers" className="field" value={s.fillers} disabled={!s.fillerOn} onChange={(e) => dispatch({ type: 'fillers', text: e.target.value })} />
            </div>
            <button type="button" className="btn ghost small" style={{ justifySelf: 'start' }} aria-expanded={advanced} onClick={() => setAdvanced(!advanced)}>
              <LuChevronDown size={13} aria-hidden style={{ transform: advanced ? 'none' : 'rotate(-90deg)' }} />
              Advanced
            </button>
            {advanced && <p className="lede" style={{ margin: 0 }}>A filler is removed only where you paused around it, so a word you meant stays in the text.</p>}
          </div>
        </Card>
      </div>
      <Card title="Replacements" icon={LuRepeat2}>
        <div className="reps">
          <p className="lede" style={{ margin: 0 }}>
            Say the left, get the right. No limit, and they work with every model.
          </p>
          <p className="reps-summary" aria-live="polite">
            <strong>{s.replacements.length}</strong> {s.replacements.length === 1 ? 'replacement' : 'replacements'} in replacements.txt
          </p>
          <div className="wrap-row">
            <button type="button" className="btn secondary" {...inert('opens replacements.txt in your text editor')}>
              <LuFolderOpen size={14} aria-hidden />
              Open file
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={() => ui.copy(s.replacements.map((r) => `${r.from} -> ${r.to}`).join('\n'))}
              disabled={s.replacements.length === 0}
            >
              <LuClipboardCopy size={14} aria-hidden />
              Copy all
            </button>
          </div>
          <form
            className="reps-add"
            onSubmit={(e) => {
              e.preventDefault()
              add()
            }}
          >
            <input className="field" placeholder="Heard" aria-label="Heard" value={heard} onChange={(e) => setHeard(e.target.value)} />
            <LuArrowRight size={14} aria-hidden />
            <input className="field" placeholder="Written" aria-label="Written" value={written} onChange={(e) => setWritten(e.target.value)} />
            <button type="submit" className="btn ghost" disabled={!heard.trim() || !written.trim()}>
              <LuPlus size={14} aria-hidden />
              Add
            </button>
          </form>
          <label className="reps-search">
            <LuSearch size={14} aria-hidden />
            <span className="sr">Find a replacement</span>
            <input type="search" placeholder="Find a replacement" value={find} onChange={(e) => setFind(e.target.value)} />
          </label>
          <ul className="reps-list scroll" aria-label="Replacements">
            {list.length === 0 && <li className="none">{s.replacements.length ? 'None match.' : 'No replacements yet. Add one above.'}</li>}
            {list.map((r) => (
              <li key={r.id}>
                <span className="from">{r.from}</span>
                <LuArrowRight className="arrow" size={12} aria-hidden />
                <span className="to">{r.to}</span>
                <IconButton
                  icon={LuX}
                  label={`Remove ${r.from}`}
                  onClick={() => {
                    dispatch({ type: 'removeReplacement', id: r.id })
                    ui.notify(`Removed "${r.from}"`, 'success')
                  }}
                />
              </li>
            ))}
          </ul>
          <div className="reps-foot">
            <button type="button" className="btn secondary" {...inert('adds a list you paste, one replacement a line')}>
              Paste a list
            </button>
            <button type="button" className="btn secondary" {...inert('adds the replacements from a file you pick')}>
              <LuFileUp size={14} aria-hidden />
              Import file
            </button>
          </div>
        </div>
      </Card>
    </div>
  )
}

/* ======================= Appearance ======================= */

function ColorField({ label, help, value, onChange }: { label: string; help: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="rowbox color-row">
      <span>
        {label}
        <small>{help}</small>
      </span>
      <span className="color">
        <i style={{ background: value }} aria-hidden />
        <input type="color" value={value} aria-label={label} onChange={(e) => onChange(e.target.value)} />
      </span>
    </div>
  )
}

const CUSTOM_FIELDS: [keyof CustomColors, string, string][] = [
  ['background', 'Background', 'Behind everything.'],
  ['surface', 'Surface', 'Cards and the sidebar.'],
  ['accent', 'Accent', 'Buttons, the open page, highlights.'],
  ['text', 'Text', 'Headings and values.'],
  ['textMuted', 'Muted text', 'Labels and help lines.'],
]

export function AppearancePage({ s, dispatch }: PageProps) {
  const pick = (i: number) => dispatch({ type: 'theme', theme: THEME_CARDS[i].key })
  const current = THEME_CARDS.findIndex((t) => t.key === s.theme)
  return (
    <>
      <Card title="Color theme" icon={LuPalette}>
        <p className="lede">For this window. The floating pill has its own colors below.</p>
        <div className="themes" role="radiogroup" aria-label="Color theme">
          {THEME_CARDS.map((t, i) => {
            const on = s.theme === t.key
            const sw = t.swatches ?? [s.custom.background, s.custom.surface, s.custom.accent, s.custom.text, s.custom.textMuted]
            return (
              <button
                key={t.key}
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={on ? 0 : -1}
                className="theme"
                data-theme-card={t.key}
                onClick={() => pick(i)}
                onKeyDown={(e) => {
                  const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
                  if (!step) return
                  e.preventDefault()
                  const next = (current + step + THEME_CARDS.length) % THEME_CARDS.length
                  pick(next)
                  ;(e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus()
                }}
              >
                <span className="swatches" aria-hidden>
                  {sw.map((c, j) => (
                    <i key={j} style={{ background: c }} />
                  ))}
                </span>
                <span>
                  <strong>{t.name}</strong>
                  <small>{t.line}</small>
                </span>
                {on && (
                  <span className="tick" aria-hidden>
                    <LuCheck size={12} strokeWidth={3} />
                  </span>
                )}
              </button>
            )
          })}
        </div>
        {s.theme === 'custom' && (
          <div className="colors" style={{ marginTop: 8 }}>
            {CUSTOM_FIELDS.map(([key, label, help]) => (
              <ColorField key={key} label={label} help={help} value={s.custom[key]} onChange={(v) => dispatch({ type: 'custom', patch: { [key]: v } })} />
            ))}
          </div>
        )}
      </Card>
      <div className="two">
        <Card title="Pill colors" icon={LuPalette}>
          <div className="colors">
            <ColorField label="Pill color" help="Waveform and dot color while you dictate." value={s.pill.bar} onChange={(v) => dispatch({ type: 'pill', patch: { bar: v } })} />
            <ColorField label="Note pill color" help="Waveform and dot color while you take a note." value={s.pill.note} onChange={(v) => dispatch({ type: 'pill', patch: { note: v } })} />
            <ColorField label="Pill background" help="Background color of the pill." value={s.pill.bg} onChange={(v) => dispatch({ type: 'pill', patch: { bg: v } })} />
          </div>
        </Card>
        <Card title="Window size" icon={LuMaximize2}>
          <p className="lede">The size Scribe opens at. Now 1120 × 760.</p>
          <div className="sizes" role="radiogroup" aria-label="Window size">
            {(
              [
                ['Compact', '960 × 660'],
                ['Standard', '1120 × 760'],
                ['Large', '1320 × 880'],
              ] as const
            ).map(([name, size]) => (
              <button key={name} type="button" role="radio" aria-checked={name === 'Standard'} className="size" {...inert(`opens Scribe at ${size}`)}>
                <strong>{name}</strong>
                <small>{size}</small>
              </button>
            ))}
          </div>
          <button type="button" className="btn ghost" style={{ width: '100%', marginTop: 6 }} {...inert('keeps the size the window has now')}>
            <LuMaximize2 size={13} aria-hidden />
            Keep the current size
          </button>
        </Card>
      </div>
    </>
  )
}

/* ======================= Models and language ======================= */

function Meter({ label, n }: { label: string; n: number }) {
  return (
    <span className="meter" aria-label={`${label} ${n} of 5`}>
      <span>{label}</span>
      {[1, 2, 3, 4, 5].map((i) => (
        <i key={i} className={i <= n ? 'on' : ''} />
      ))}
    </span>
  )
}

export function ModelsPage({ s, dispatch, ui }: PageProps) {
  const [open, setOpen] = useState(true)
  const [show, setShow] = useState<'all' | 'english' | 'multi' | 'downloaded'>('all')
  const active = modelById(s.model)
  const downloaded = MODELS.filter((m) => m.downloaded)
  const storage = downloaded.reduce((n, m) => n + m.mib, 0)
  const list = MODELS.filter((m) => (show === 'english' ? !m.multilingual : show === 'multi' ? m.multilingual : show === 'downloaded' ? m.downloaded : true))
  const lang = LANGUAGES.find((l) => l.id === s.language)!
  return (
    <>
      <section className="card panel stack" aria-label="Active model">
        <div className="wrap-row">
          <button type="button" className="btn secondary" {...inert('looks for models added to the folder')}>
            <LuRefreshCw size={14} aria-hidden />
            Refresh
          </button>
          <button type="button" className="btn secondary" {...inert("opens Scribe's models folder")}>
            <LuFolderOpen size={14} aria-hidden />
            Open models folder
          </button>
        </div>
        <div className="two">
          <div className="metric">
            <span className="lbl">Active model</span>
            <strong>{active.name}</strong>
            <span>{s.dictation.phase === 'recording' ? 'Listening' : 'Ready for dictation'}</span>
          </div>
          <div className="metric">
            <span className="lbl">Storage used</span>
            <strong>{fmtMib(storage)}</strong>
            <span>{downloaded.length} models downloaded</span>
          </div>
        </div>
        <div className="rowbox setting">
          <span>
            Keep the speech model loaded
            <small>The first dictation after a pause starts sooner, for some memory while you are not dictating.</small>
          </span>
          <Toggle on={s.keepLoaded} label="Keep the speech model loaded" onChange={(on) => dispatch({ type: 'keepLoaded', on })} />
        </div>
      </section>
      <section className="card panel" aria-label="Browse models">
        <button type="button" className="browse-head" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="heading" style={{ margin: 0 }}>
            <h2>
              <LuHardDrive size={15} aria-hidden />
              Browse models
            </h2>
          </span>
          <span className="count">
            {downloaded.length} of {MODELS.length} downloaded <LuChevronDown size={14} aria-hidden style={{ verticalAlign: -2, transform: open ? 'rotate(180deg)' : 'none' }} />
          </span>
        </button>
        {open && (
          <div className="stack" style={{ marginTop: 6 }}>
            <p className="lede" style={{ margin: 0 }}>
              Downloads go to Scribe&apos;s models folder on this computer and work offline after that.
            </p>
            <label className="filter" style={{ display: 'grid', gap: 2 }}>
              <span>Show</span>
              <select className="field" style={{ maxWidth: 'none' }} value={show} onChange={(e) => setShow(e.target.value as typeof show)}>
                <option value="all">All models</option>
                <option value="english">English-only</option>
                <option value="multi">Multilingual</option>
                <option value="downloaded">Downloaded</option>
              </select>
            </label>
            <ul className="mlist scroll" role="radiogroup" aria-label="Models">
              {list.map((m) => {
                const on = m.id === s.model
                return (
                  <li key={m.id} className={`mrow ${on ? 'sel' : ''}`}>
                    <input
                      type="radio"
                      className="radio"
                      name="sd-model"
                      checked={on}
                      disabled={!m.downloaded}
                      aria-label={m.downloaded ? `Use ${m.name}` : `${m.name}, not downloaded`}
                      onChange={() => {
                        dispatch({ type: 'model', id: m.id })
                        ui.notify(`${m.name} is the active model`, 'success')
                      }}
                    />
                    <div>
                      <span className="name">
                        <strong>{m.name}</strong>
                        {m.recommended && <span className="badge ready">Recommended</span>}
                      </span>
                      <span className="facts">
                        <Meter label="Accuracy" n={m.accuracy} />
                        <Meter label="Speed" n={m.speed} />
                      </span>
                      <span className="sub">
                        {fmtMib(m.mib)} · {m.multilingual ? 'Multilingual' : 'English-only'} · {m.file}
                      </span>
                    </div>
                    <span className="end">
                      {on && (
                        <span className="badge active">
                          <LuCheck size={11} aria-hidden />
                          Active
                        </span>
                      )}
                      {m.downloaded ? (
                        <IconButton icon={LuTrash2} label={`Delete ${m.name}`} danger extra={inert(`deletes ${m.file} from the models folder`)} />
                      ) : (
                        <button type="button" className="btn ghost small" {...inert(`downloads ${m.name} (${fmtMib(m.mib)})`)} aria-label={`Download ${m.name}`}>
                          <LuDownload size={13} aria-hidden />
                          Download
                        </button>
                      )}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </section>
      <div className="two">
        <Card title="Language" icon={LuLanguages}>
          <div className="stack">
            <div className="rowbox setting">
              <span>
                Language
                <small>The language you speak. Auto-detect and any language other than English need a multilingual model.</small>
              </span>
              <select className="field" aria-label="Language" value={s.language} onChange={(e) => dispatch({ type: 'language', id: e.target.value })} style={{ width: 120 }}>
                {LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="rowbox setting">
              <span>
                Translate to English
                <small>Speak any language and get the text in English. Needs a multilingual model.</small>
              </span>
              <Toggle on={s.translate} label="Translate to English" onChange={(on) => dispatch({ type: 'translate', on })} />
            </div>
            {!active.multilingual && (s.language !== 'en' || s.translate) && (
              <p className="note" role="status">
                {active.name} is English-only. Pick a multilingual model to {s.translate ? 'translate' : `dictate in ${lang.label}`}.
              </p>
            )}
          </div>
        </Card>
        <Card title="GPU acceleration" icon={LuCpu}>
          <div className="rowbox setting">
            <span>
              Use GPU acceleration
              <small>Transcribe on your graphics card, a big speedup for the larger models. Scribe falls back to the CPU on its own.</small>
            </span>
            <Toggle on={s.gpu} label="Use GPU acceleration" onChange={(on) => dispatch({ type: 'gpu', on })} />
          </div>
        </Card>
      </div>
    </>
  )
}

/* ======================= Hotkeys ======================= */

export function HotkeysPage() {
  return (
    <Card title="Hotkeys" icon={LuKeyboard}>
      <p className="lede">They work in any app, while Scribe sits in the tray.</p>
      <div className="stack">
        {HOTKEYS.map((h) => (
          <div key={h.label} className="rowbox setting">
            <span>
              {h.label}
              <small>{h.what}</small>
            </span>
            <span className="wrap-row" style={{ justifyContent: 'flex-end' }}>
              <kbd>{h.keys}</kbd>
              <button type="button" className="btn ghost small" aria-label={`Change ${h.label}`} {...inert('waits for the keys you press next')}>
                Change
              </button>
            </span>
          </div>
        ))}
      </div>
    </Card>
  )
}

/* ======================= the pages the demo does not run ======================= */

export function ElsewherePage({ s, ui }: PageProps) {
  const info = pageInfo(s.page)
  const Icon = info.icon
  return (
    <section className="card elsewhere" aria-label={info.label}>
      <span className="ic" aria-hidden>
        <Icon size={17} />
      </span>
      <h2>{info.label}</h2>
      <p>{info.about}</p>
      <p className="aside">This page works with your PC, so the demo leaves it out. Home, History, Words, Models and Appearance work here on sample data.</p>
      <button type="button" className="btn secondary" onClick={() => ui.go('home')}>
        Back to Home
      </button>
    </section>
  )
}

export const PAGE_VIEWS: Partial<Record<PageId, (p: PageProps) => ReactNode>> = {
  home: HomePage,
  history: HistoryPage,
  words: WordsPage,
  appearance: AppearancePage,
  models: ModelsPage,
  hotkeys: HotkeysPage,
}
