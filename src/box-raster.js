// ImageData is byte-addressed RGBA. Pack once per color for fast row fills.
const littleEndian = new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] === 4
const rgba = (c) =>
  littleEndian
    ? (0xff000000 | ((c & 255) << 16) | (c & 0xff00) | ((c >>> 16) & 255)) >>> 0
    : (((c & 0xffffff) << 8) | 255) >>> 0

// Draw back faces first. Inclusive edges match obelisk_box_face, where the
// top face wins over X, and X wins over Y. ImageData starts transparent.
export function rasterizeBoxPixels(wasm, dimension, color, bytes, width, height, spanCache) {
  const pixels = new Uint32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4)
  const faces = [0, rgba(color.top), rgba(color.sideX), rgba(color.sideY)]
  const { x, y, z } = dimension
  if (typeof wasm.obelisk_box_span !== 'function') {
    // Support callers supplying an older WASM module.
    for (let row = 0; row < height; row++)
      for (let col = 0; col < width; col++) {
        pixels[row * width + col] = faces[wasm.obelisk_box_face(col, row, x, y, z)]
      }
    return
  }
  // Geometry is independent of color. Reuse it when a palette changes.
  const key = spanCache ? `${x}:${y}:${z}:${height}` : null
  let spans = spanCache?.get(key)
  if (!spans) {
    spans = new Uint32Array(height * 3)
    for (let row = 0; row < height; row++)
      for (let face = 1; face <= 3; face++) {
        spans[row * 3 + face - 1] = wasm.obelisk_box_span(row, x, y, z, face) >>> 0
      }
    if (spanCache) {
      if (spanCache.size >= 64) spanCache.delete(spanCache.keys().next().value)
      spanCache.set(key, spans)
    }
  }
  pixels.fill(0)
  for (let row = 0; row < height; row++) {
    const offset = row * width
    for (let face = 3; face >= 1; face--) {
      const span = spans[row * 3 + face - 1]
      if (!span) continue
      const start = Math.min(span >>> 16, width)
      const end = Math.min(span & 65535, width)
      if (end > start) pixels.fill(faces[face], offset + start, offset + end)
    }
  }
}
