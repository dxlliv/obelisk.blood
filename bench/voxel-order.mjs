import { performance } from 'node:perf_hooks'
import { orderedVoxels } from '../src/voxel-order.js'

function sortedVoxels(heights, cull = false) {
  const columns = heights.length,
    rows = heights[0].length,
    blocks = []
  for (let d = 0; d < columns + rows - 1; d++) {
    for (let x = 0; x < columns; x++) {
      const y = d - x
      if (y < 0 || y >= rows) continue
      const h = heights[x][y]
      const hidden = cull
        ? Math.min(
            Math.max(0, h - 1),
            x + 1 < columns ? heights[x + 1][y] : 0,
            y + 1 < rows ? heights[x][y + 1] : 0,
          )
        : 0
      for (let z = hidden; z < h; z++) blocks.push({ x, y, z })
    }
  }
  return blocks.sort((a, b) => a.x + a.y + a.z - (b.x + b.y + b.z) || a.x + a.y - (b.x + b.y))
}
export { sortedVoxels }
if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  for (const side of [9, 24]) {
    const heights = Array.from({ length: side }, (_, x) =>
      Array.from({ length: side }, (_, y) => 1 + ((x * 7 + y * 13) % 8)),
    )
    for (const cull of [false, true]) {
      for (const fn of [sortedVoxels, orderedVoxels]) {
        for (let i = 0; i < 100; i++) fn(heights, cull)
        const times = []
        for (let j = 0; j < 7; j++) {
          const start = performance.now()
          for (let i = 0; i < 500; i++) fn(heights, cull)
          times.push((performance.now() - start) / 500)
        }
        times.sort((a, b) => a - b)
        console.log(side, cull ? 'culled' : 'full', fn.name, times[3].toFixed(3), 'ms')
      }
    }
  }
}
