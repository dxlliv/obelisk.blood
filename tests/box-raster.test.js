import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { rasterizeBoxPixels } from '../src/box-raster.js'

const { instance } = await WebAssembly.instantiate(
  await readFile(new URL('../src/obelisk.wasm', import.meta.url)),
)
const wasm = instance.exports
const color = { top: 0x59d2ff, sideX: 0x197e9c, sideY: 0x125575 }
function compare(x, y, z) {
  const width = x + y + 1,
    height = Math.ceil((x + y) / 2) + z + 2
  const actual = new Uint8ClampedArray(width * height * 4)
  rasterizeBoxPixels(wasm, { x, y, z }, color, actual, width, height)
  const colors = [0, color.top, color.sideX, color.sideY]
  for (let row = 0; row < height; row++)
    for (let col = 0; col < width; col++) {
      const face = wasm.obelisk_box_face(col, row, x, y, z)
      const n = colors[face],
        i = (row * width + col) * 4
      if (
        actual[i] !== ((n >>> 16) & 255) ||
        actual[i + 1] !== ((n >>> 8) & 255) ||
        actual[i + 2] !== (n & 255) ||
        actual[i + 3] !== (face ? 255 : 0)
      ) {
        assert.fail(`Pixel mismatch for ${x}x${y}x${z} at ${col},${row}, face ${face}`)
      }
    }
}
test('row spans match every pixel of the original classifier for small boxes', () => {
  assert.equal(typeof wasm.obelisk_box_span, 'function')
  for (let x = 1; x <= 16; x++)
    for (let y = 1; y <= 16; y++) {
      for (const z of [1, 2, 7, 17]) compare(x, y, z)
    }
})
test('row spans match large and asymmetric boxes', () => {
  for (const [x, y, z] of [
    [256, 256, 256],
    [256, 1, 1],
    [1, 256, 256],
    [128, 37, 93],
    [27, 128, 2],
    [1, 1, 256],
  ])
    compare(x, y, z)
})
test('older WASM modules retain the pixel fallback', () => {
  const width = 17,
    height = 18,
    a = new Uint8ClampedArray(width * height * 4),
    b = new Uint8ClampedArray(a.length)
  rasterizeBoxPixels(wasm, { x: 8, y: 8, z: 8 }, color, a, width, height)
  rasterizeBoxPixels(
    { obelisk_box_face: wasm.obelisk_box_face },
    { x: 8, y: 8, z: 8 },
    color,
    b,
    width,
    height,
  )
  assert.deepEqual(a, b)
})
test('changing colors reuses geometry without calling WASM again', () => {
  const cache = new Map(),
    width = 17,
    height = 18,
    d = { x: 8, y: 8, z: 8 }
  const bytes = new Uint8ClampedArray(width * height * 4)
  rasterizeBoxPixels(wasm, d, color, bytes, width, height, cache)
  const noCalls = {
    obelisk_box_span() {
      throw new Error('Unexpected WASM call')
    },
  }
  const changed = { top: 0xff0000, sideX: 0x00ff00, sideY: 0x0000ff }
  const expected = new Uint8ClampedArray(bytes.length)
  rasterizeBoxPixels(wasm, d, changed, expected, width, height)
  rasterizeBoxPixels(noCalls, d, changed, bytes, width, height, cache)
  assert.deepEqual(bytes, expected)
})
test('the last sprite fast path observes changes to mutable colors and dimensions', async () => {
  const { PixelView } = await import('../src/index.js')
  const view = new PixelView(null, null, null, null, { backend: 'canvas', destroy() {} })
  const d = { x: 8, y: 8, z: 8 },
    c = { sideX: 1, sideY: 2, top: 3 }
  const first = {},
    second = {},
    third = {}
  view.sprites.set('8:8:8:1:2:3', first)
  view.sprites.set('8:8:8:1:2:4', second)
  view.sprites.set('9:8:8:1:2:4', third)
  assert.equal(view.sprite(d, c), first)
  assert.equal(view.sprite(d, c), first)
  c.top = 4
  assert.equal(view.sprite(d, c), second)
  d.x = 9
  assert.equal(view.sprite(d, c), third)
  view.destroy()
})
