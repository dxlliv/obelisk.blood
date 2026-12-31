import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PixelView } from '../src/index.js'

const wasm = await readFile(new URL('../src/obelisk.wasm', import.meta.url))

function installBrowser(t, gpu) {
  function replace(name, value) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { value, writable: true, configurable: true })
    t.after(() => {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor)
      else delete globalThis[name]
    })
  }
  const pixels = new Uint8ClampedArray(16)
  const context = {
    clearRect() {},
    drawImage() {},
    getImageData() {
      return { data: pixels }
    },
  }
  const canvas = {
    width: 2,
    height: 2,
    getContext(type) {
      if (type === '2d') return context
      if (type === 'webgpu') return gpu?.context
      return null
    },
  }
  replace('navigator', { gpu: gpu?.api })
  replace('document', { createElement: () => ({ ...canvas }) })
  replace('fetch', async () => ({ ok: true, arrayBuffer: async () => wasm }))
  replace('GPUTextureUsage', { TEXTURE_BINDING: 1, COPY_DST: 2, RENDER_ATTACHMENT: 4 })
  return { canvas, pixels }
}

test('default and auto use Canvas without requesting a WebGPU adapter', async (t) => {
  const { canvas } = installBrowser(t, {
    api: {
      requestAdapter() {
        throw new Error('Unexpected GPU request')
      },
    },
  })
  for (const backend of [undefined, 'auto', 'canvas']) {
    const view = await PixelView.create(canvas, undefined, { backend })
    assert.equal(view.backend, 'canvas')
    view.flush()
    view.destroy()
  }
})

test('explicit WebGPU uploads pixel bytes without importing a canvas image', async (t) => {
  let upload
  let submitted = false
  let configured = false
  let destroyed = false
  const pass = { setPipeline() {}, setBindGroup() {}, draw() {}, end() {} }
  const device = {
    createShaderModule: () => ({}),
    createRenderPipelineAsync: async () => ({ getBindGroupLayout: () => ({}) }),
    createTexture: () => ({ createView: () => ({}), destroy() {} }),
    createBindGroup: () => ({}),
    createSampler: () => ({}),
    createCommandEncoder: () => ({ beginRenderPass: () => pass, finish: () => ({}) }),
    queue: {
      writeTexture: (...args) => {
        upload = args
      },
      copyExternalImageToTexture() {
        throw new Error('Unexpected external image import')
      },
      submit() {
        submitted = true
      },
    },
    destroy() {
      destroyed = true
    },
  }
  const gpu = {
    api: {
      requestAdapter: async () => ({ requestDevice: async () => device }),
      getPreferredCanvasFormat: () => 'rgba8unorm',
    },
    context: {
      configure() {
        configured = true
      },
      getCurrentTexture: () => ({ createView: () => ({}) }),
      unconfigure() {},
    },
  }
  const { canvas, pixels } = installBrowser(t, gpu)
  const view = await PixelView.create(canvas, undefined, { backend: 'webgpu' })
  assert.equal(view.backend, 'webgpu')
  assert.equal(configured, true)
  view.flush()
  assert.equal(upload[1], pixels)
  assert.deepEqual(upload[2], { bytesPerRow: 8 })
  assert.deepEqual(upload[3], [2, 2])
  assert.equal(submitted, true)
  view.destroy()
  assert.equal(destroyed, true)
})
