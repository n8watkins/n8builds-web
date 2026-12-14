// A stand-in for a desktop app's web demo pack (Traybay's pkg/traybay_web_demo.js), for the browser
// tests: the same exports and the same marks on the canvas, drawn with a 2D context instead of Slint,
// so CI never needs demos.n8builds.dev. Like the real one it starts itself in <canvas id="canvas">,
// marks it ready with an event, and leaves init with winit's control-flow exception.

let canvas
let look = 'system'
let scene = 'hub'

function draw() {
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = look === 'light' ? '#f3f3f3' : '#1c1c1c'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = look === 'light' ? '#111' : '#eee'
  ctx.font = '20px sans-serif'
  ctx.fillText(`stand-in: ${scene}`, 20, 40)
}

function mark(name, value) {
  canvas.dataset[name] = value
}

export function set_scene(id) {
  scene = id
  mark('scene', id)
  mark('view', id)
  draw()
}

export function reset() {
  set_scene('hub')
}

export function set_look(next) {
  look = next
  mark('look', next)
  draw()
}

export default async function init() {
  canvas = document.getElementById('canvas')
  if (!canvas) throw new Error('no canvas')
  // The test asks for the demo's own failure (a WebGL context it cannot get, say).
  if (globalThis.__standInFails) {
    canvas.style.visibility = 'hidden'
    mark('failed', 'true')
    canvas.dispatchEvent(new CustomEvent('traybay-demo-error', { bubbles: true, detail: 'stand-in failure' }))
    return
  }
  mark('look', look)
  set_scene('hub')
  mark('ready', 'true')
  canvas.dispatchEvent(new CustomEvent('traybay-demo-ready', { bubbles: true }))
  throw new Error("Using exceptions for control flow, don't mind me. This isn't actually an error!")
}
