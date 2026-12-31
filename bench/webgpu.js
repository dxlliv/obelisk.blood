// Experimental cube renderer. The GPU classifies each fragment directly using
// the same inclusive face boundaries as obelisk_box_face.
const shader = /* wgsl */ `
struct Settings {
  viewport: vec4<u32>,
  dimensions: vec4<u32>,
  top: vec4<f32>,
  sideX: vec4<f32>,
  sideY: vec4<f32>,
}
@group(0) @binding(0) var<uniform> settings: Settings;
@group(0) @binding(1) var<storage, read> origins: array<vec2<i32>>;

struct Vertex {
  @builtin(position) position: vec4<f32>,
  @location(0) @interpolate(flat) origin: vec2<i32>,
}
@vertex fn vertex(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> Vertex {
  let corners = array<vec2<f32>, 6>(
    vec2(0., 0.), vec2(1., 0.), vec2(0., 1.),
    vec2(0., 1.), vec2(1., 0.), vec2(1., 1.)
  );
  let origin = origins[i];
  let pixel = vec2<f32>(origin) + corners[v] * vec2<f32>(settings.dimensions.yz);
  let clip = pixel / vec2<f32>(settings.viewport.xy) * 2. - 1.;
  var out: Vertex;
  out.position = vec4(clip.x, -clip.y, 0., 1.);
  out.origin = origin;
  return out;
}
@fragment fn fragment(in: Vertex) -> @location(0) vec4<f32> {
  let p = vec2<i32>(in.position.xy) - in.origin;
  let x = p.x;
  let y = p.y;
  let w = i32(settings.viewport.z);
  let d = i32(settings.viewport.w);
  let h = i32(settings.dimensions.x);
  let a = 2 * y + x - d;
  let b = 2 * y - x + d;
  if (a >= 0 && a <= 2 * w && b >= 0 && b <= 2 * d) { return settings.top; }
  let sideY = w - x + d;
  if (sideY >= 0 && sideY <= d && 2 * y >= w + sideY && 2 * y <= w + sideY + 2 * h) {
    return settings.sideX;
  }
  let sideX = x;
  if (sideX >= 0 && sideX <= w && 2 * y >= sideX + d && 2 * y <= sideX + d + 2 * h) {
    return settings.sideY;
  }
  discard;
  return vec4<f32>(0.);
}
`

export function benchmarkScene(side, width = 960, height = 540) {
  if (!Number.isInteger(side) || side < 1 || side > 64) throw new RangeError('Invalid scene size')
  const layers = 2
  const size = Math.max(
    1,
    Math.min(32, Math.floor(Math.min((width - 32) / (2 * side), (height - 32) / (side + layers)))),
  )
  const originX = Math.floor(width / 2)
  const originY = Math.floor((height - side * size) / 2) + layers * size
  const blocks = []
  for (let x = 0; x < side; x++)
    for (let y = 0; y < side; y++) {
      for (let z = 0; z < layers; z++) blocks.push({ x, y, z })
    }
  blocks.sort((a, b) => a.x + a.y + a.z - b.x - b.y - b.z || a.x + a.y - b.x - b.y)
  const origins = new Int32Array(blocks.length * 2)
  blocks.forEach(({ x, y, z }, i) => {
    origins[2 * i] = originX + (x - y) * size - size
    origins[2 * i + 1] = originY + Math.floor(((x + y) * size) / 2) - z * size - size
  })
  // In this solid grid a cube is fully hidden when its +X, +Y and +Z
  // neighbours exist. Keep the original painter order for the remaining cubes.
  const cullStart = performance.now()
  const visible = blocks.filter(({ x, y, z }) => x + 1 >= side || y + 1 >= side || z + 1 >= layers)
  const visibleOrigins = new Int32Array(visible.length * 2)
  visible.forEach(({ x, y, z }, i) => {
    visibleOrigins[2 * i] = originX + (x - y) * size - size
    visibleOrigins[2 * i + 1] = originY + Math.floor(((x + y) * size) / 2) - z * size - size
  })
  const cullMs = performance.now() - cullStart
  return { width, height, size, origins, visibleOrigins, cullMs, count: blocks.length }
}

const colors = { top: 0xff3654, sideX: 0xcb1736, sideY: 0x9b102b }
const colorFloats = (c) => [(c >>> 16) / 255, ((c >>> 8) & 255) / 255, (c & 255) / 255, 1]

export function createCpuBenchmark(scene, wasm, rasterizeBoxPixels) {
  const canvas = document.createElement('canvas')
  canvas.width = scene.width
  canvas.height = scene.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true, alpha: false })
  const sprite = document.createElement('canvas')
  sprite.width = scene.size * 2 + 1
  sprite.height = scene.size * 2 + 2
  const spriteCtx = sprite.getContext('2d')
  if (!ctx || !spriteCtx) throw new Error('Canvas 2D unavailable')
  const image = spriteCtx.createImageData(sprite.width, sprite.height)
  rasterizeBoxPixels(
    wasm,
    { x: scene.size, y: scene.size, z: scene.size },
    colors,
    image.data,
    sprite.width,
    sprite.height,
  )
  spriteCtx.putImageData(image, 0, 0)
  return {
    render(culled = false) {
      const origins = culled ? scene.visibleOrigins : scene.origins
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, scene.width, scene.height)
      for (let i = 0; i < origins.length; i += 2) {
        ctx.drawImage(sprite, origins[i], origins[i + 1])
      }
      return ctx.getImageData(0, 0, scene.width, scene.height).data
    },
  }
}

export async function createGpuBenchmark(scene, gpu = navigator.gpu) {
  if (!gpu) throw new Error('WebGPU is unavailable in this browser or context.')
  const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' })
  if (!adapter) throw new Error('No WebGPU adapter is available.')
  const device = await adapter.requestDevice()
  const resources = []
  try {
    device.pushErrorScope('validation')
    const module = device.createShaderModule({ code: shader })
    const compilation = await module.getCompilationInfo()
    const errors = compilation.messages.filter((message) => message.type === 'error')
    if (errors.length)
      throw new Error(errors.map((message) => message.lineNum + ': ' + message.message).join('; '))
    const pipeline = await device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module, entryPoint: 'vertex' },
      fragment: { module, entryPoint: 'fragment', targets: [{ format: 'rgba8unorm' }] },
      primitive: { topology: 'triangle-list' },
    })
    const size = scene.size
    const settings = new ArrayBuffer(80)
    const ints = new Uint32Array(settings)
    const floats = new Float32Array(settings)
    ints.set([scene.width, scene.height, size, size, size, 2 * size + 1, 2 * size + 2, 0])
    floats.set(colorFloats(colors.top), 8)
    floats.set(colorFloats(colors.sideX), 12)
    floats.set(colorFloats(colors.sideY), 16)
    const uniform = device.createBuffer({
      size: 80,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    resources.push(uniform)
    device.queue.writeBuffer(uniform, 0, settings)
    function createGroup(origins) {
      const instances = device.createBuffer({
        size: origins.byteLength,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
      })
      resources.push(instances)
      device.queue.writeBuffer(instances, 0, origins)
      return device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: uniform } },
          { binding: 1, resource: { buffer: instances } },
        ],
      })
    }
    const groups = [createGroup(scene.origins), createGroup(scene.visibleOrigins)]
    const texture = device.createTexture({
      size: [scene.width, scene.height],
      format: 'rgba8unorm',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    })
    resources.push(texture)
    const bytesPerRow = Math.ceil((scene.width * 4) / 256) * 256
    const readback = device.createBuffer({
      size: bytesPerRow * scene.height,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    })
    resources.push(readback)
    const validation = await device.popErrorScope()
    if (validation) throw new Error(validation.message)
    const info = adapter.info
    let destroyed = false
    return {
      adapter:
        [info?.vendor, info?.architecture, info?.description].filter(Boolean).join(' · ') ||
        'Adapter details unavailable',
      fallback: info?.isFallbackAdapter ?? adapter.isFallbackAdapter ?? null,
      async render(culled = false) {
        const encoder = device.createCommandEncoder()
        const pass = encoder.beginRenderPass({
          colorAttachments: [
            {
              view: texture.createView(),
              loadOp: 'clear',
              storeOp: 'store',
              clearValue: { r: 0, g: 0, b: 0, a: 1 },
            },
          ],
        })
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, groups[culled ? 1 : 0])
        pass.draw(6, culled ? scene.visibleOrigins.length / 2 : scene.count)
        pass.end()
        encoder.copyTextureToBuffer({ texture }, { buffer: readback, bytesPerRow }, [
          scene.width,
          scene.height,
        ])
        device.queue.submit([encoder.finish()])
        let timeout
        try {
          await Promise.race([
            readback.mapAsync(GPUMapMode.READ),
            new Promise((_, reject) => {
              timeout = setTimeout(() => reject(new Error('WebGPU readback timed out.')), 20000)
            }),
          ])
        } finally {
          clearTimeout(timeout)
        }
        try {
          const mapped = new Uint8Array(readback.getMappedRange())
          const pixels = new Uint8ClampedArray(scene.width * scene.height * 4)
          for (let y = 0; y < scene.height; y++) {
            pixels.set(
              mapped.subarray(y * bytesPerRow, y * bytesPerRow + scene.width * 4),
              y * scene.width * 4,
            )
          }
          return pixels
        } finally {
          readback.unmap()
        }
      },
      destroy() {
        if (destroyed) return
        destroyed = true
        resources.forEach((resource) => resource.destroy())
        device.destroy()
      },
    }
  } catch (error) {
    resources.forEach((resource) => resource.destroy())
    device.destroy()
    throw error
  }
}

export function comparePixels(a, b) {
  if (a.length !== b.length) throw new RangeError('Pixel buffers have different lengths')
  let different = 0
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3])
      different++
  }
  return different
}

export function median(samples) {
  return [...samples].sort((a, b) => a - b)[Math.floor(samples.length / 2)]
}
