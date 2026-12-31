import { performance } from 'node:perf_hooks'
import assert from 'node:assert/strict'
import { PixelView } from '../src/index.js'
const d = { x: 28, y: 28, z: 28 },
  c = { sideX: 1, sideY: 2, top: 3 }
const view = new PixelView(null, null, null, null, { backend: 'canvas', destroy() {} })
const sprite = {}
view.sprites.set('28:28:28:1:2:3', sprite)
assert.equal(view.sprite(d, c), sprite)
function old() {
  return view.sprites.get([d.x, d.y, d.z, c.sideX, c.sideY, c.top].join(':'))
}
function fast() {
  return view.sprite(d, c)
}
function measure(fn) {
  const times = []
  for (let j = 0; j < 9; j++) {
    const start = performance.now()
    for (let i = 0; i < 1_000_000; i++) fn()
    times.push(performance.now() - start)
  }
  return times.sort((a, b) => a - b)[4]
}
const before = measure(old),
  after = measure(fast)
console.log(
  `1M cached lookups: ${before.toFixed(2)} → ${after.toFixed(2)} ms (${(before / after).toFixed(2)}×)`,
)
