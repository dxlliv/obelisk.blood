import test from 'node:test'
import assert from 'node:assert/strict'
import { benchmarkScene, comparePixels, median, createGpuBenchmark } from '../bench/webgpu.js'

test('benchmark scenes have deterministic ordered origins and bounded sizes', () => {
  for (const side of [8, 24, 64]) {
    const scene = benchmarkScene(side)
    assert.equal(scene.count, side * side * 2)
    assert.equal(scene.origins.length, scene.count * 2)
    assert.equal(scene.visibleOrigins.length / 2, side * side + 2 * side - 1)
    assert.deepEqual(scene.origins, benchmarkScene(side).origins)
    assert.ok(scene.size >= 1 && scene.size <= 32)
  }
  assert.throws(() => benchmarkScene(0), RangeError)
  assert.throws(() => benchmarkScene(65), RangeError)
})

test('pixel comparison counts pixels and median does not mutate samples', () => {
  const a = new Uint8Array([0, 0, 0, 255, 10, 20, 30, 255])
  const b = new Uint8Array([1, 2, 0, 255, 10, 20, 30, 255])
  assert.equal(comparePixels(a, b), 1)
  assert.equal(comparePixels(a, a), 0)
  assert.throws(() => comparePixels(a, b.subarray(0, 4)), RangeError)
  const samples = [4, 1, 3, 2, 5]
  assert.equal(median(samples), 3)
  assert.deepEqual(samples, [4, 1, 3, 2, 5])
})

test('missing WebGPU is reported without touching browser globals', async () => {
  await assert.rejects(createGpuBenchmark(benchmarkScene(8), null), /WebGPU is unavailable/)
})
