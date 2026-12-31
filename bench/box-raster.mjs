import { readFile } from 'node:fs/promises'
import { performance } from 'node:perf_hooks'
import assert from 'node:assert/strict'
import { rasterizeBoxPixels } from '../src/box-raster.js'

const { instance } = await WebAssembly.instantiate(
  await readFile(new URL('../src/obelisk.wasm', import.meta.url)),
)
const wasm = instance.exports
const color = { top: 0x59d2ff, sideX: 0x197e9c, sideY: 0x125575 }
const packed = (c) =>
  new Uint32Array(Uint8Array.of(c >>> 16, (c >>> 8) & 255, c & 255, 255).buffer)[0]
const colors = [0, packed(color.top), packed(color.sideX), packed(color.sideY)]
function medianTime(run, iterations) {
  for (let i = 0; i < 10; i++) run()
  const samples = []
  for (let sample = 0; sample < 7; sample++) {
    const start = performance.now()
    for (let i = 0; i < iterations; i++) run()
    samples.push((performance.now() - start) / iterations)
  }
  return samples.sort((a, b) => a - b)[3]
}
for (const n of [8, 28, 64, 128, 256]) {
  const width = 2 * n + 1,
    height = 2 * n + 2,
    d = { x: n, y: n, z: n }
  const a = new Uint8ClampedArray(width * height * 4),
    b = new Uint8ClampedArray(a.length)
  const pixels = new Uint32Array(a.buffer)
  const old = () => {
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++)
        pixels[y * width + x] = colors[wasm.obelisk_box_face(x, y, n, n, n)]
  }
  const cache = new Map()
  const fast = () => rasterizeBoxPixels(wasm, d, color, b, width, height)
  const recolor = () => rasterizeBoxPixels(wasm, d, color, b, width, height, cache)
  old()
  fast()
  assert.deepEqual(a, b)
  const iterations = Math.max(12, Math.floor(2_000_000 / (width * height)))
  const before = medianTime(old, iterations),
    after = medianTime(fast, iterations),
    cached = medianTime(recolor, iterations)
  console.log(
    `${n}³: ${before.toFixed(4)} → ${after.toFixed(4)} ms/sprite (${(before / after).toFixed(2)}×), ${width * height} vs ${3 * height} WASM calls; recolor cached ${cached.toFixed(4)} ms`,
  )
}
