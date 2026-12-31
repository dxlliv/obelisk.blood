import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { CubeDimension, CubeColor, Point3D } from '../src/index.js'
const { instance } = await WebAssembly.instantiate(
  await readFile(new URL('../src/obelisk.wasm', import.meta.url)),
  {},
)
test('WASM classifies three visible faces and transparency', () => {
  const face = instance.exports.obelisk_box_face
  assert.equal(face(8, 0, 8, 8, 8), 1)
  assert.equal(face(16, 8, 8, 8, 8), 2)
  assert.equal(face(0, 8, 8, 8, 8), 3)
  assert.equal(face(0, 0, 8, 8, 8), 0)
})
test('dimensions are bounded', () => {
  assert.throws(() => new CubeDimension(0), RangeError)
  assert.equal(new CubeDimension(8, 4, 3).z, 3)
  assert.equal(new CubeColor(0x123456, 0, 0).sideX, 0x123456)
  assert.equal(new Point3D(1, 2, 3).z, 3)
})
test('triangle rasterization rejects degenerate and outside pixels', () => {
  const triangle = instance.exports.obelisk_triangle_contains
  assert.equal(triangle(1, 1, 0, 0, 4, 0, 0, 4), 1)
  assert.equal(triangle(4, 4, 0, 0, 4, 0, 0, 4), 0)
  assert.equal(triangle(1, 1, 0, 0, 0, 0, 4, 4), 0)
})
