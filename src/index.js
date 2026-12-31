import { geometry } from './primitives.js'
import { rasterizeBoxPixels } from './box-raster.js'
export * from './primitives.js'
const color = (value) => Number(value) & 0xffffff
export class Point {
  constructor(x = 0, y = 0) {
    this.x = x
    this.y = y
  }
}
export class Point3D extends Point {
  constructor(x = 0, y = 0, z = 0) {
    super(x, y)
    this.z = z
  }
}
export class CubeDimension {
  constructor(x, y = x, z = x) {
    for (const n of [x, y, z])
      if (!Number.isInteger(n) || n < 1 || n > 256)
        throw new RangeError('Dimensions must be integers from 1 to 256')
    this.x = x
    this.y = y
    this.z = z
  }
}
export class CubeColor {
  constructor(sideX, sideY, top, bottom = 0, border = 0) {
    this.sideX = color(sideX)
    this.sideY = color(sideY)
    this.top = color(top)
    this.bottom = color(bottom)
    this.border = color(border)
  }
}
export class Cube {
  constructor(dimension, color) {
    this.dimension = dimension
    this.color = color
  }
}
const rgb = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255]
const project = (p) => [p.x - p.y, Math.floor((p.x + p.y) / 2) - p.z]

async function gpuPresenter(canvas, scene, ctx) {
  const gpu = navigator.gpu
  if (!gpu) throw new Error('WebGPU is unavailable in this browser or context')
  const adapter = await gpu.requestAdapter()
  if (!adapter) throw new Error('No WebGPU adapter is available')
  const device = await adapter.requestDevice()
  const format = gpu.getPreferredCanvasFormat()
  const shader = device.createShaderModule({
    code: `
    struct Vertex { @builtin(position) pos: vec4f, @location(0) uv: vec2f }
    @vertex fn vertex(@builtin(vertex_index) i: u32) -> Vertex {
      let p = array<vec2f, 3>(vec2f(-1., -1.), vec2f(3., -1.), vec2f(-1., 3.))[i];
      var out: Vertex;
      out.pos = vec4f(p, 0., 1.);
      out.uv = vec2f((p.x + 1.) * .5, (1. - p.y) * .5);
      return out;
    }
    @group(0) @binding(0) var tex: texture_2d<f32>;
    @group(0) @binding(1) var samp: sampler;
    @fragment fn fragment(in: Vertex) -> @location(0) vec4f {
      return textureSample(tex, samp, in.uv);
    }`,
  })
  let pipeline
  try {
    pipeline = await device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module: shader, entryPoint: 'vertex' },
      fragment: { module: shader, entryPoint: 'fragment', targets: [{ format }] },
      primitive: { topology: 'triangle-list' },
    })
  } catch (error) {
    device.destroy()
    throw error
  }
  const texture = device.createTexture({
    size: [scene.width, scene.height],
    format: 'rgba8unorm',
    usage:
      GPUTextureUsage.TEXTURE_BINDING |
      GPUTextureUsage.COPY_DST |
      GPUTextureUsage.RENDER_ATTACHMENT,
  })
  const group = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: texture.createView() },
      {
        binding: 1,
        resource: device.createSampler({ magFilter: 'nearest', minFilter: 'nearest' }),
      },
    ],
  })
  const context = canvas.getContext('webgpu')
  if (!context) {
    texture.destroy()
    device.destroy()
    throw new Error('WebGPU canvas context is unavailable')
  }
  context.configure({ device, format, alphaMode: 'opaque' })
  return {
    backend: 'webgpu',
    present() {
      // Upload ordinary pixel bytes. Importing the browser's canvas backing
      // image can fail on Vulkan drivers with padded external allocations.
      const pixels = ctx.getImageData(0, 0, scene.width, scene.height).data
      device.queue.writeTexture({ texture }, pixels, { bytesPerRow: scene.width * 4 }, [
        scene.width,
        scene.height,
      ])
      const encoder = device.createCommandEncoder()
      const pass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: context.getCurrentTexture().createView(),
            loadOp: 'clear',
            storeOp: 'store',
            clearValue: { r: 0, g: 0, b: 0, a: 1 },
          },
        ],
      })
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, group)
      pass.draw(3)
      pass.end()
      device.queue.submit([encoder.finish()])
    },
    destroy() {
      texture.destroy()
      context.unconfigure()
      device.destroy()
    },
  }
}

export class PixelView {
  static async create(canvas, origin = new Point(), options = {}) {
    const response = await fetch(options.wasmUrl ?? new URL('./obelisk.wasm', import.meta.url))
    if (!response.ok) throw new Error('Unable to load Obelisk Blood WASM')
    const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), {})
    const scene = document.createElement('canvas')
    scene.width = canvas.width
    scene.height = canvas.height
    const ctx = scene.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D unavailable')
    let presenter
    let presentationNote =
      options.backend === 'canvas'
        ? 'Canvas explicitly selected'
        : 'Canvas selected for reliable pixel presentation'
    // The Blood rasterizer already produces a 2D canvas. Uploading it to a
    // second GPU surface adds work, so use Canvas unless WebGPU is requested.
    if (options.backend === 'webgpu') {
      presenter = await gpuPresenter(canvas, scene, ctx)
      presentationNote = null
    }
    if (!presenter) {
      if (options.backend === 'webgpu') throw new Error('WebGPU unavailable')
      const target = canvas.getContext('2d')
      if (!target) throw new Error('Canvas 2D unavailable')
      target.imageSmoothingEnabled = false
      presenter = {
        backend: 'canvas',
        present: () => {
          target.clearRect(0, 0, canvas.width, canvas.height)
          target.drawImage(scene, 0, 0)
        },
        destroy() {},
      }
    }
    const view = new PixelView(scene, ctx, instance.exports, origin, presenter)
    view.presentationNote = presentationNote
    return view
  }
  constructor(scene, ctx, wasm, origin, presenter) {
    this.scene = scene
    this.ctx = ctx
    this.wasm = wasm
    this.origin = origin
    this.presenter = presenter
    this.backend = presenter.backend
    this.presentationNote = null
    this.sprites = new Map()
    this.shapes = new Map()
    this.boxSpans = new Map()
    this.lastSprite = null
  }
  clear() {
    this.ctx.clearRect(0, 0, this.scene.width, this.scene.height)
  }
  sprite(d, c) {
    // Most scenes draw the same cube repeatedly. Avoid building a string key
    // for every block while still observing mutable dimensions and colors.
    const last = this.lastSprite
    if (
      last &&
      last.x === d.x &&
      last.y === d.y &&
      last.z === d.z &&
      last.sideX === c.sideX &&
      last.sideY === c.sideY &&
      last.top === c.top
    )
      return last.canvas
    const key = [d.x, d.y, d.z, c.sideX, c.sideY, c.top].join(':')
    const cached = this.sprites.get(key)
    if (cached) {
      this.lastSprite = {
        x: d.x,
        y: d.y,
        z: d.z,
        sideX: c.sideX,
        sideY: c.sideY,
        top: c.top,
        canvas: cached,
      }
      return cached
    }
    const canvas = document.createElement('canvas')
    canvas.width = d.x + d.y + 1
    canvas.height = Math.ceil((d.x + d.y) / 2) + d.z + 2
    const ctx = canvas.getContext('2d')
    const image = ctx.createImageData(canvas.width, canvas.height)
    rasterizeBoxPixels(this.wasm, d, c, image.data, canvas.width, canvas.height, this.boxSpans)
    ctx.putImageData(image, 0, 0)
    if (this.sprites.size >= 64) this.sprites.delete(this.sprites.keys().next().value)
    this.sprites.set(key, canvas)
    this.lastSprite = { x: d.x, y: d.y, z: d.z, sideX: c.sideX, sideY: c.sideY, top: c.top, canvas }
    return canvas
  }
  renderObject(object, position = new Point3D()) {
    if (!(object instanceof Cube)) {
      if (!object.kind) throw new TypeError('Unsupported primitive')
      this.renderShape(object, position)
      return
    }
    const x = position.x - position.y
    const y = Math.floor((position.x + position.y) / 2) - position.z
    const d = object.dimension
    this.ctx.drawImage(
      this.sprite(d, object.color),
      Math.round(this.origin.x + x - d.y),
      Math.round(this.origin.y + y - d.z),
    )
  }
  renderShape(shape, position) {
    const [ox, oy] = project(position)
    if (shape.kind.startsWith('line')) {
      const d = shape.dimension
      const end =
        shape.kind === 'lineX' ? [d.x, 0, 0] : shape.kind === 'lineY' ? [0, d.y, 0] : [0, 0, d.z]
      const [ex, ey] = project(new Point3D(...end))
      const x0 = Math.round(this.origin.x + ox),
        y0 = Math.round(this.origin.y + oy)
      const steps = Math.max(Math.abs(ex), Math.abs(ey), 1)
      this.ctx.fillStyle = '#' + shape.color.color.toString(16).padStart(6, '0')
      for (let i = 0; i <= steps; i++)
        this.ctx.fillRect(
          x0 + Math.round((ex * i) / steps),
          y0 + Math.round((ey * i) / steps),
          1,
          1,
        )
      return
    }
    const key = JSON.stringify(shape)
    let sprite = this.shapes.get(key)
    if (!sprite) {
      const faces = geometry(shape).map((face) => ({
        color: face.color ?? 0xffffff,
        points: face.points.map(([x, y, z]) => [
          Math.round(x - y),
          Math.floor((x + y) / 2) - Math.round(z),
        ]),
      }))
      const points = faces.flatMap((face) => face.points)
      if (!points.length) return
      const minX = Math.min(...points.map((p) => p[0])),
        minY = Math.min(...points.map((p) => p[1]))
      const width = Math.max(...points.map((p) => p[0])) - minX + 1
      const height = Math.max(...points.map((p) => p[1])) - minY + 1
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      const image = ctx.createImageData(width, height)
      const triangles = []
      for (const face of faces) {
        const p = face.points.map(([x, y]) => [x - minX, y - minY])
        for (let i = 1; i + 1 < p.length; i++)
          triangles.push({ points: [...p[0], ...p[i], ...p[i + 1]], color: rgb(face.color) })
      }
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          for (const triangle of triangles) {
            if (this.wasm.obelisk_triangle_contains(x, y, ...triangle.points))
              image.data.set(triangle.color, (y * width + x) * 4)
          }
        }
      ctx.putImageData(image, 0, 0)
      sprite = { canvas, minX, minY }
      if (this.shapes.size >= 64) this.shapes.delete(this.shapes.keys().next().value)
      this.shapes.set(key, sprite)
    }
    this.ctx.drawImage(
      sprite.canvas,
      Math.round(this.origin.x + ox + sprite.minX),
      Math.round(this.origin.y + oy + sprite.minY),
    )
  }
  renderGrid(rows, columns, spacing, ink = '#293039', spacingY = spacing) {
    const line = (x0, y0, x1, y1) => {
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
      for (let i = 0; i <= steps; i++)
        this.ctx.fillRect(
          Math.round(x0 + ((x1 - x0) * i) / steps),
          Math.round(y0 + ((y1 - y0) * i) / steps),
          1,
          1,
        )
    }
    const point = (x, y) => [this.origin.x + x - y, this.origin.y + Math.floor((x + y) / 2)]
    const draw = (a, b) => line(...point(...a), ...point(...b))
    this.ctx.fillStyle = ink
    for (let x = 0; x <= columns; x++) draw([x * spacing, 0], [x * spacing, rows * spacingY])
    for (let y = 0; y <= rows; y++) draw([0, y * spacingY], [columns * spacing, y * spacingY])
  }
  flush() {
    this.presenter.present()
  }
  destroy() {
    this.sprites.clear()
    this.shapes.clear()
    this.boxSpans.clear()
    this.lastSprite = null
    this.presenter.destroy()
  }
}

// Draw a compact, three-dimensional droplet from cached cube sprites.
// Coordinates are relative to the view origin, with the base at z = 0.
export function drawBloodMark(
  view,
  { unit = 2, radius = 7, levels = 18, color = new CubeColor(0x9b102b, 0xcb1736, 0xff3654) } = {},
) {
  if (
    ![unit, radius, levels].every(Number.isInteger) ||
    unit < 1 ||
    unit > 16 ||
    radius < 2 ||
    radius > 16 ||
    levels < 4 ||
    levels > 32
  ) {
    throw new RangeError('Invalid mark dimensions')
  }
  const cube = new Cube(new CubeDimension(unit), color)
  const voxels = []
  for (let z = 0; z < levels; z++) {
    const t = z / (levels - 1)
    const r =
      radius * (t < 0.18 ? Math.sqrt(1 - ((0.18 - t) / 0.22) ** 2) : ((1 - t) / 0.82) ** 0.82)
    for (let x = -radius; x <= radius; x++)
      for (let y = -radius; y <= radius; y++) {
        if (x * x + y * y <= r * r) voxels.push([x, y, z])
      }
  }
  voxels.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]) || a[2] - b[2])
  for (const [x, y, z] of voxels) view.renderObject(cube, new Point3D(x * unit, y * unit, z * unit))
  return voxels.length
}
