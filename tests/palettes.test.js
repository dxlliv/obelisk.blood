import test from 'node:test'
import assert from 'node:assert/strict'
import { palettes } from '../app/data/palettes.js'

// OKLab lightness tracks perceived brightness more closely than RGB averages.
function lightness(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
}

test('palette faces have consistent perceptual brightness and shading', () => {
  const reference = palettes.blood.map(lightness)
  for (const [name, colors] of Object.entries(palettes)) {
    assert.equal(colors.length, 3)
    const levels = colors.map((color) => {
      assert.match(color, /^#[0-9a-f]{6}$/i)
      return lightness(color)
    })
    assert.ok(levels[0] > levels[1] && levels[1] > levels[2], name)
    levels.forEach((value, i) => assert.ok(Math.abs(value - reference[i]) < 0.015, name))
  }
})
