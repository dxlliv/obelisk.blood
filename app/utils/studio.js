import * as O from '../../src/index.js'
import { orderedVoxels } from '../../src/voxel-order.js'
import { palettes } from '../data/palettes.js'
export function mountStudio() {
  const controller = new AbortController()
  const listen = (target, type, handler) =>
    target.addEventListener(type, handler, { signal: controller.signal })
  const $ = (id) => document.getElementById(id)
  const canvas = $('scene'),
    form = $('controls'),
    status = $('status')
  const defaults = {
    preset: 'scatter',
    shape: 'Cube',
    columns: 9,
    rows: 9,
    height: 3,
    density: 40,
    size: 28,
    gap: 0,
    palette: 'blood',
    grid: true,
  }

  const colorIds = ['top-color', 'left-color', 'right-color']
  const ranges = ['columns', 'rows', 'height', 'density', 'size', 'gap']
  let view,
    disposed = false,
    frame = 0
  function setPalette(name) {
    if (palettes[name])
      colorIds.forEach((id, i) => {
        $(id).value = palettes[name][i]
      })
  }
  function values() {
    const result = { preset: $('preset').value, shape: $('shape').value, grid: $('grid').checked }
    ranges.forEach((id) => {
      result[id] = Number($(id).value)
    })
    return result
  }
  function primitive(kind, size, colors) {
    const [top, left, right] = colors
    const cube = new O.CubeColor(right, left, top)
    switch (kind) {
      case 'Brick':
        return new O.Brick(new O.BrickDimension(size, Math.max(1, Math.round(size / 2))), cube)
      case 'Pyramid':
        return new O.Pyramid(new O.PyramidDimension(size), new O.PyramidColor(left, right))
      case 'SideX':
        return new O.SideX(new O.SideXDimension(size), new O.SideColor(left))
      case 'SideY':
        return new O.SideY(new O.SideYDimension(size), new O.SideColor(right))
      case 'LineX':
      case 'LineY':
      case 'LineZ':
        return new O[kind](new O[kind + 'Dimension'](size), new O.LineColor(top))
      default:
        if (kind.startsWith('Slope'))
          return new O[kind](new O.SlopeDimension(size), new O.SlopeColor(left, right, top))
        return new O.Cube(new O.CubeDimension(size), cube)
    }
  }
  function hash(x, y, n) {
    const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453
    return v - Math.floor(v)
  }
  function level(s, x, y) {
    if (s.preset === 'scatter')
      return hash(x, y, frame) * 100 < s.density
        ? 1 + Math.floor(hash(y, x, frame + 1) * s.height)
        : 0
    if (s.preset === 'steps') return Math.max(1, s.height - Math.floor((x * s.height) / s.columns))
    const wave = (Math.sin(x * 0.65 + frame * 0.06) + Math.cos(y * 0.55 - frame * 0.04) + 2) / 4
    return Math.max(1, Math.min(s.height, 1 + Math.floor(wave * s.height)))
  }
  function draw() {
    if (!view || disposed) return
    const s = values(),
      start = performance.now()
    const mark = s.preset === 'mark'
    $('columns').max = mark ? '16' : '24'
    ranges.forEach((id) => {
      const input = $(id)
      document.querySelector('output[for="' + id + '"]').value =
        input.value + (id === 'density' ? '%' : '')
      const percent =
        ((Number(input.value) - Number(input.min)) / (Number(input.max) - Number(input.min))) * 100
      input.style.setProperty('--range-progress', percent + '%')
    })
    for (const id of ['shape', 'rows', 'gap', 'grid', 'size']) $(id).disabled = mark
    $('columns-label').textContent = mark ? 'Radius' : 'Columns'
    $('height-label').textContent = mark ? 'Layers' : 'Height'
    $('density').disabled = s.preset !== 'scatter'
    const colors = colorIds.map((id) => parseInt($(id).value.slice(1), 16))
    const ctx = view.ctx
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    view.clear()
    view.origin = new O.Point(0, 0)
    let count = 0
    if (s.preset === 'mark') {
      const unit = 2
      const radius = Math.max(2, Math.min(16, s.columns))
      const levels = Math.max(4, Math.min(32, s.height * 4 + 8))
      const scale = Math.min(560 / (radius * unit * 4 + unit), 250 / ((levels + radius) * unit))
      const pixelUnit = Math.min(16, Math.max(1, Math.floor(unit * scale)))
      ctx.setTransform(1, 0, 0, 1, 320, 180)
      ctx.imageSmoothingEnabled = false
      count = O.drawBloodMark(view, {
        unit: pixelUnit,
        radius,
        levels,
        color: new O.CubeColor(colors[2], colors[1], colors[0]),
      })
    } else {
      // Fit the scene using integer pixel dimensions. Scaling each sprite by a
      // fractional factor creates uneven edges and seams between adjacent cubes.
      const sourceY = s.shape === 'Brick' ? Math.max(1, Math.round(s.size / 2)) : s.size
      const sourceZ =
        s.shape === 'Brick' ? Math.max(1, Math.round(Math.min(s.size, sourceY) / 3)) : s.size
      const sourceWidth = s.columns * (s.size + s.gap) + s.rows * (sourceY + s.gap)
      const scale = Math.min(2.5, 600 / sourceWidth, 260 / (sourceWidth / 2 + s.height * sourceZ))
      const size = Math.max(1, Math.floor(s.size * scale))
      const gap = s.gap ? Math.max(1, Math.floor(s.gap * scale)) : 0
      const shape = primitive(s.shape, size, colors)
      const stepX = size + gap
      const stepY = (s.shape === 'Brick' ? shape.dimension.y : size) + gap
      const stepZ = s.shape === 'Brick' ? shape.dimension.z : size
      const depth = (s.columns * stepX + s.rows * stepY) / 2 + s.height * stepZ
      const tx = Math.round(320 - (s.columns * stepX - s.rows * stepY) / 2)
      const ty = Math.round((300 - depth) / 2 + s.height * stepZ)
      ctx.setTransform(1, 0, 0, 1, tx, ty)
      ctx.imageSmoothingEnabled = false
      if (s.grid) view.renderGrid(s.rows, s.columns, stepX, '#38272c', stepY)
      const heights = Array.from({ length: s.columns }, (_, x) =>
        Array.from({ length: s.rows }, (_, y) => level(s, x, y)),
      )
      const cull = s.preset !== 'scatter' && s.shape === 'Cube' && s.gap === 0
      const blocks = orderedVoxels(heights, cull)
      for (const { x, y, z } of blocks) {
        view.renderObject(shape, new O.Point3D(x * stepX, y * stepY, z * stepZ))
        count++
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    view.flush()
    status.title = view.presentationNote || 'WebGPU presentation is active'
    status.textContent =
      'Renderer: ' +
      (view.backend === 'webgpu' ? 'WebGPU presentation' : 'Canvas') +
      ' · CPU raster · ' +
      count.toLocaleString('en-US') +
      ' blocks · ' +
      (performance.now() - start).toFixed(1) +
      ' ms CPU'
  }
  listen(form, 'input', (e) => {
    if (e.target.id === 'palette') setPalette(e.target.value)
    if (colorIds.includes(e.target.id)) $('palette').value = 'custom'
    draw()
  })
  listen($('randomize'), 'click', () => {
    const integer = (min, max) => min + Math.floor(Math.random() * (max - min + 1))
    frame = (frame + integer(1, 1023)) % 1024
    // Keep the selected preset and all geometry controls unchanged.
    const mark = $('preset').value === 'mark'
    $('columns').value = String(integer(5, mark ? 16 : 18))
    $('rows').value = String(integer(5, 18))
    $('height').value = String(integer(1, 5))
    $('density').value = String(integer(4, 16) * 5)
    const names = Object.keys(palettes)
    const palette = names[integer(0, names.length - 1)]
    $('palette').value = palette
    setPalette(palette)
    draw()
    $('studio-feedback').textContent = 'Scene randomized.'
  })
  listen($('reset'), 'click', () => {
    frame = 0
    for (const [id, value] of Object.entries(defaults)) {
      if (typeof value === 'boolean') $(id).checked = value
      else $(id).value = String(value)
    }
    setPalette('blood')
    draw()
  })
  async function initialize() {
    try {
      view = await O.PixelView.create(canvas, new O.Point(), {
        wasmUrl: new URL('../../src/obelisk.wasm', import.meta.url),
      })
      if (disposed) {
        view.destroy()
        return
      }
      draw()
      $('randomize').disabled = false
    } catch (error) {
      status.textContent = 'Renderer unavailable: ' + error.message
    }
  }
  initialize()
  return () => {
    disposed = true
    controller.abort()
    view?.destroy()
  }
}
