// The painter order is x + y + z, with x + y as the tie-breaker.
// Buckets preserve that order without sorting every frame.
export function orderedVoxels(heights, cull = false) {
  const columns = heights.length
  const rows = heights[0]?.length ?? 0
  if (!columns || !rows) return []
  let maxHeight = 0
  for (const column of heights) for (const height of column) maxHeight = Math.max(maxHeight, height)
  const buckets = Array.from({ length: columns + rows + maxHeight }, () => [])
  for (let d = 0; d < columns + rows - 1; d++) {
    for (let x = Math.max(0, d - rows + 1); x <= Math.min(columns - 1, d); x++) {
      const y = d - x
      const h = heights[x][y]
      const hidden = cull
        ? Math.min(
            Math.max(0, h - 1),
            x + 1 < columns ? heights[x + 1][y] : 0,
            y + 1 < rows ? heights[x][y + 1] : 0,
          )
        : 0
      for (let z = hidden; z < h; z++) buckets[d + z].push({ x, y, z })
    }
  }
  return buckets.flat()
}
