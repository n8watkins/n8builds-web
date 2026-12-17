// The same standalone document runs in the sandboxed preview and is offered as Copy HTML.
// Keep this dependency-free so it can be dropped into any static site.
export const initialSteps = ['prompt', 'build', 'ship', 'repeat']

const css = `
  * { box-sizing: border-box }
  body { margin: 0; color-scheme: dark; color: #e2e8f0; background: #081322; font: 600 13px/1.4 ui-monospace, monospace }
  .viewport { display: flex; overflow-x: auto; min-height: 105px; padding: 18px 14px 12px }
  .loop { width: max-content; margin: auto }
  ol { margin: 0; padding: 0; display: flex; list-style: none; align-items: center; gap: 6px }
  li { display: flex; align-items: center; gap: 6px; white-space: nowrap }
  .chip { border: 1px solid #315168; border-radius: 6px; padding: 5px 8px; background: #101d30; animation: glow var(--cycle) calc(var(--at) * 1s) linear infinite }
  .arrow { color: #84a2ba }
  svg { display: block; width: 100%; height: 19px; overflow: visible }
  .wire { stroke: #315168 }
  .comet { stroke: #67e8f9; stroke-dasharray: 10 110; stroke-dashoffset: 10; opacity: 0; animation: wire var(--cycle) linear infinite }
  @keyframes glow {
    0%, var(--beat), 100% { border-color: #315168 }
    var(--peak) { border-color: #67e8f9; box-shadow: 0 0 9px #22d3ee88; color: #cffafe }
  }
  @keyframes wire {
    0%, var(--return) { opacity: 0; stroke-dashoffset: 10 }
    var(--visible) { opacity: 1 }
    100% { opacity: 0; stroke-dashoffset: -100 }
  }
  @media (prefers-reduced-motion: reduce) {
    .chip, .comet { animation: none }
  }
`

function escapeText(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export function buildLoopHtml(steps: readonly string[]) {
  const cycle = steps.length + 1.4
  const pct = (time: number) => `${(time / cycle * 100).toFixed(3)}%`
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Build Loop</title>
<!-- Build Loop by n8builds.dev, MIT: https://github.com/n8watkins/n8builds-web/blob/main/LICENSE -->
<style>${css.replaceAll('var(--beat)', pct(1)).replaceAll('var(--return)', pct(steps.length)).replaceAll('var(--visible)', pct(steps.length + 0.15)).replaceAll('var(--peak)', pct(0.35))}</style>
<div class="viewport" tabindex="0" aria-label="Build Loop preview. Scroll sideways if needed.">
  <div class="loop" style="--cycle:${cycle}s">
    <ol aria-label="Build steps">
      ${steps.map((step, i) => `<li>${i > 0 ? '<span class="arrow" aria-hidden="true">→</span>' : ''}<span class="chip" style="--at:${i}">${escapeText(step.trim() || 'Untitled step')}</span></li>`).join('\n      ')}
    </ol>
    <svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
      <path class="wire" d="M97 0 V7 Q97 15 94 15 H6 Q3 15 3 7 V0" fill="none" vector-effect="non-scaling-stroke"/>
      <path class="comet" d="M97 0 V7 Q97 15 94 15 H6 Q3 15 3 7 V0" fill="none" vector-effect="non-scaling-stroke" pathLength="100" stroke-width="2" stroke-linecap="round"/>
    </svg>
  </div>
</div>
</html>`
}
