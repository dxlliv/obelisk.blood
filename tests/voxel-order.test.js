import test from 'node:test'
import assert from 'node:assert/strict'
import { orderedVoxels } from '../src/voxel-order.js'
import { sortedVoxels } from '../bench/voxel-order.mjs'

test('bucket order matches the original painter sort for full and culled terrains', () => {
  for (const [columns, rows] of [
    [1, 1],
    [1, 8],
    [9, 4],
    [24, 24],
  ]) {
    const heights = Array.from({ length: columns }, (_, x) =>
      Array.from({ length: rows }, (_, y) => (x * 7 + y * 13) % 9),
    )
    for (const cull of [false, true])
      assert.deepEqual(orderedVoxels(heights, cull), sortedVoxels(heights, cull))
  }
  assert.deepEqual(orderedVoxels([]), [])
})
