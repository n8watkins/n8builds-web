/**
 * Settings, as Pulse 0.8.0 ships it (panel.slint): a layer over the whole
 * panel, one row per setting with its icon, name, a note (expanded panel
 * only) and its control. Rows that would change the visitor's PC (Start with
 * Windows, the shortcut, the update) are there but only say what they do.
 */
import type { Dispatch, ReactNode, RefObject } from 'react'
import { DEFAULT_KEYS, GPUS } from './data'
import { Icon } from './icons'
import { inert } from './Cards'
import { shownGpus, starredGpus, type Action, type DemoState, type Settings as S, type TileKey } from './state'

function Row({
  icon,
  name,
  note,
  compact,
  children,
  stacked,
  dim,
  below,
}: {
  icon: ReactNode
  name: string
  note: string
  compact: boolean
  children?: ReactNode
  stacked?: boolean
  dim?: boolean
  below?: ReactNode
}) {
  return (
    <div className={`srow ${stacked ? 'stk' : ''} ${dim ? 'off' : ''}`}>
      <span className="si" aria-hidden="true">
        {icon}
      </span>
      <div className="stx">
        <span className="sn">{name}</span>
        {!compact && <span className="snote">{note}</span>}
      </div>
      {children ?? <span />}
      {below && <div className="full">{below}</div>}
    </div>
  )
}

function Seg<T extends string | number>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <div className="seg sseg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={String(v)} type="button" aria-pressed={value === v} onClick={() => onPick(v)}>
          {l}
        </button>
      ))}
    </div>
  )
}

function Switch({ label, checked, onToggle, small, disabled, extra }: { label: string; checked: boolean; onToggle?: () => void; small?: boolean; disabled?: boolean; extra?: Record<string, string> }) {
  return (
    <button
      type="button"
      role="switch"
      className={`psw ${small ? 'sm' : ''}`}
      aria-checked={checked}
      aria-label={label}
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onToggle}
      {...extra}
    />
  )
}

export function SettingsLayer({
  s,
  dispatch,
  closeRef,
  dark,
}: {
  s: DemoState
  dispatch: Dispatch<Action>
  closeRef: RefObject<HTMLButtonElement | null>
  /** The panel's theme now, for Slint's badge. */
  dark: boolean
}) {
  const c = s.compact
  const set = (patch: Partial<S>) => dispatch({ type: 'set', patch })
  const close = () => dispatch({ type: 'settings', open: false })
  const shown = shownGpus(s).map((g) => g.id)
  const onTile = starredGpus(s).map((g) => g.id)
  const tiles: [TileKey, string, ReactNode][] = [
    ['gpu', 'Graphics', <Icon.circuitBoard key="g" />],
    ['drive', 'Drive', <Icon.hardDrive key="d" />],
    ['net', 'Network', <Icon.network key="n" />],
  ]
  return (
    <div className="set" role="dialog" aria-modal="false" aria-labelledby="pd-settings-title">
      <div className="sthd">
        <h3 className="stt" id="pd-settings-title">
          Settings
        </h3>
        <div className="ctl">
          <button type="button" className="ib act" aria-label="Close settings" data-tip="Close settings" onClick={close}>
            <Icon.gear />
          </button>
          <button type="button" ref={closeRef} className="ib" aria-label="Close settings" onClick={close}>
            <Icon.close />
          </button>
        </div>
      </div>
      <div className="sbody">
        <Row icon={<Icon.sun />} name="Appearance" note="Light or dark." compact={c}>
          <Seg label="Appearance" value={s.set.appearance} options={[['system', 'System'], ['light', 'Light'], ['dark', 'Dark']]} onPick={(v) => set({ appearance: v })} />
        </Row>
        <Row icon={<Icon.pin />} name="Keep open when I click away" note="Stays open until you press Esc or the x." compact={c}>
          <Switch label="Keep open when I click away" checked={s.set.keepOpen} onToggle={() => set({ keepOpen: !s.set.keepOpen })} />
        </Row>
        <Row icon={<Icon.power />} name="Start with Windows" note="Opens in the tray when you sign in." compact={c}>
          <Switch label="Start with Windows" checked={false} extra={inert('starts Pulse when you sign in to Windows')} />
        </Row>
        <Row icon={<Icon.keyboard />} name="Open or close Pulse" note="Works from anywhere in Windows. Click to change." compact={c}>
          <button type="button" className="keys keyrow" aria-label={`Change the shortcut that opens or closes Pulse, now ${DEFAULT_KEYS.join(', ')}`} {...inert('waits for the new keys and registers them with Windows')}>
            <span className="kc">
              {DEFAULT_KEYS.map((k) => (
                <kbd key={k}>{k}</kbd>
              ))}
            </span>
          </button>
        </Row>
        <Row icon={<Icon.refresh />} name="Refresh while hidden" note="Always 2 s while open." compact={c}>
          <Seg label="Refresh while hidden" value={s.set.refresh} options={[['2', '2 s'], ['5', '5 s'], ['10', '10 s']]} onPick={(v) => set({ refresh: v })} />
        </Row>
        <Row icon={<Icon.panelTop />} name="Detail cards" note="How much an open tile shows." compact={c}>
          <Seg label="Detail cards" value={s.set.detail} options={[['full', 'Full'], ['compact', 'Compact']]} onPick={(v) => set({ detail: v })} />
        </Row>
        <Row icon={<Icon.list />} name="Long cards" note="More holds the rest." compact={c}>
          <Seg label="Long cards" value={s.set.long} options={[['essentials', 'Essentials'], ['everything', 'Everything']]} onPick={(v) => set({ long: v })} />
        </Row>
        <Row icon={<Icon.panelTaps />} name="Compact panel taps" note="Open there, or switch panels." compact={c}>
          <Seg label="Compact panel taps" value={s.set.taps} options={[['open', 'Open there'], ['expand', 'Expand']]} onPick={(v) => set({ taps: v })} />
        </Row>
        <Row icon={<Icon.taskManager />} name="Task Manager link" note="In each open card, or the header." compact={c}>
          <Seg label="Task Manager link" value={s.set.taskManager} options={[['header', 'Header'], ['cards', 'Cards'], ['hidden', 'Hidden']]} onPick={(v) => set({ taskManager: v })} />
        </Row>
        <Row icon={<Icon.clock />} name="History opens on" note="Each graph starts here." compact={c}>
          <Seg label="History opens on" value={s.set.history} options={[['3m', '3 min'], ['1h', '1 hour'], ['24h', '24 hours']]} onPick={(v) => set({ history: v })} />
        </Row>
        <Row
          icon={<Icon.chip />}
          name="Graphics cards"
          note="Show hides a card everywhere. Starred cards are on the tile, taking turns."
          compact={c}
          stacked
          below={
            <div className="cks" role="group" aria-label="Graphics cards">
              <span className="ckh" aria-hidden="true">
                Show
              </span>
              {GPUS.map((g) => {
                const isShown = shown.includes(g.id)
                const on = onTile.includes(g.id)
                const lastShown = isShown && shown.length === 1
                return (
                  <div key={g.id} className={`ck ${isShown ? '' : 'hid'}`}>
                    {isShown && shown.length > 1 ? (
                      <button
                        type="button"
                        className="star"
                        aria-pressed={on}
                        aria-disabled={(on && onTile.length === 1) || undefined}
                        aria-label={`Show ${g.name} on the Graphics tile`}
                        data-tip={on && onTile.length === 1 ? 'The tile always shows at least one' : on ? 'Shown on the tile. Click to stop' : 'Show on the tile'}
                        onClick={() => dispatch({ type: 'star', kind: 'gpu', id: g.id })}
                      >
                        <Icon.star />
                      </button>
                    ) : (
                      <span className="star off" aria-hidden="true">
                        <Icon.star />
                      </span>
                    )}
                    <span className="ckn">{g.name}</span>
                    <Switch
                      small
                      label={`Show ${g.name}`}
                      checked={isShown}
                      disabled={lastShown}
                      onToggle={() => dispatch({ type: 'gpuShown', id: g.id })}
                      extra={lastShown ? { 'data-tip': 'At least one card stays shown' } : undefined}
                    />
                  </div>
                )
              })}
            </div>
          }
        />
        <Row icon={<Icon.thermometer />} name="Graphics temperature" note="On the Graphics tile and in its card." compact={c}>
          <Switch label="Graphics temperature" checked={s.set.gpuTemp} onToggle={() => set({ gpuTemp: !s.set.gpuTemp })} />
        </Row>
        <Row icon={<Icon.battery />} name={c ? 'Show battery · none found' : 'Show battery'} note="No battery found on this PC." compact={c} dim>
          <Switch label="Show battery" checked={false} disabled extra={{ 'data-tip': 'This sample PC has no battery' }} />
        </Row>
        <Row
          icon={<Icon.bell />}
          name="Low memory alert"
          note="A notice when memory stays this full."
          compact={c}
          stacked={!c}
          below={
            c ? undefined : (
              <div style={{ opacity: s.set.lowMem ? 1 : 0.45, width: 'max-content' }}>
                <Seg label="Low memory alert level" value={s.set.lowMemLevel} options={[[80, '80%'], [85, '85%'], [90, '90%'], [95, '95%']]} onPick={(v) => set({ lowMemLevel: v })} />
              </div>
            )
          }
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {c && (
              <span style={{ opacity: s.set.lowMem ? 1 : 0.45 }}>
                <Seg label="Low memory alert level" value={s.set.lowMemLevel} options={[[80, '80'], [85, '85'], [90, '90'], [95, '95']]} onPick={(v) => set({ lowMemLevel: v })} />
              </span>
            )}
            <Switch label="Low memory alert" checked={s.set.lowMem} onToggle={() => set({ lowMem: !s.set.lowMem })} />
          </span>
        </Row>
        <Row
          icon={<Icon.eye />}
          name="Show"
          note="Tiles at the bottom of the panel."
          compact={c}
          stacked={!c}
          below={
            c ? undefined : (
              <div className="pills" role="group" aria-label="Tiles at the bottom of the panel">
                {tiles.map(([k, l, ic]) => (
                  <button key={k} type="button" className="pill" aria-pressed={s.set.tiles[k]} aria-label={`${l} tile`} onClick={() => dispatch({ type: 'tile', tile: k })}>
                    {ic}
                    {l}
                  </button>
                ))}
              </div>
            )
          }
        >
          {c ? (
            <div className="pills" role="group" aria-label="Tiles at the bottom of the panel">
              {tiles.map(([k, l, ic]) => (
                <button key={k} type="button" className="itog" aria-pressed={s.set.tiles[k]} aria-label={`${l} tile`} data-tip={`${l} tile`} onClick={() => dispatch({ type: 'tile', tile: k })}>
                  {ic}
                </button>
              ))}
            </div>
          ) : undefined}
        </Row>
        <Row icon={<Icon.download />} name="Pulse 0.8.0 is available" note="Pulse closes, installs it and starts again." compact={c}>
          <button type="button" className="pbtn" {...inert('downloads the update, checks its signature and installs it')}>
            Install
          </button>
        </Row>
        <div className="sabout">
          <span>
            <span data-tip="Licenses are in the install folder." tabIndex={0}>
              Pulse 0.7.1
            </span>
            {' · '}
            <a href="https://github.com/n8watkins/pulse" target="_blank" rel="noopener noreferrer">
              <Icon.github />
              GitHub
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </span>
          <span className="slint">
            {/* Slint's own badge, unaltered and only scaled: light on a light panel, dark on a dark one. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={dark ? '/third-party/MadeWithSlint-logo-dark.svg' : '/third-party/MadeWithSlint-logo-light.svg'}
              alt="Made with Slint"
              width={212}
              height={97}
            />
          </span>
        </div>
      </div>
      {!c && (
        <div className="sft">
          <button type="button" className="done" onClick={close}>
            Done
          </button>
        </div>
      )}
    </div>
  )
}
