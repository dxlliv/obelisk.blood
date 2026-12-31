<script setup>
import wasmUrl from '../../src/obelisk.wasm?url'
import { rasterizeBoxPixels } from '../../src/box-raster.js'
import {
  benchmarkScene,
  createCpuBenchmark,
  createGpuBenchmark,
  comparePixels,
  median,
} from '../../bench/webgpu.js'

usePageSeo(
  'CPU and WebGPU benchmark — Obelisk Blood',
  'Compare cached CPU rasterization and native WebGPU cube rendering with pixel checks and end-to-end timings.',
  '/benchmarks',
)
const side = ref(24)
const busy = ref(false)
const ready = ref(false)
onMounted(() => {
  ready.value = true
})
const result = ref(null)
const message = ref('Choose a scene size and run the comparison.')
const cpuCanvas = ref(null)
const gpuCanvas = ref(null)
let disposed = false
let activeGpu
let wasm
onBeforeUnmount(() => {
  disposed = true
  activeGpu?.destroy()
  activeGpu = null
})

function display(canvas, pixels, scene) {
  if (!canvas || !pixels) return
  const ctx = canvas.getContext('2d')
  ctx.putImageData(new ImageData(pixels, scene.width, scene.height), 0, 0)
}
async function run() {
  if (busy.value) return
  busy.value = true
  result.value = null
  message.value = 'Preparing the scene and checking WebGPU…'
  let gpu
  try {
    const scene = benchmarkScene(Number(side.value))
    if (!wasm) {
      const response = await fetch(wasmUrl)
      if (!response.ok) throw new Error('Unable to load the Blood WASM module.')
      wasm = (await WebAssembly.instantiate(await response.arrayBuffer(), {})).instance.exports
    }
    const cpu = createCpuBenchmark(scene, wasm, rasterizeBoxPixels)
    let gpuError = ''
    try {
      gpu = await createGpuBenchmark(scene)
      activeGpu = gpu
    } catch (error) {
      gpuError = error.message || 'WebGPU initialization failed.'
    }
    if (disposed) return
    const cpuTimes = [],
      cpuCulledTimes = [],
      gpuTimes = [],
      culledTimes = []
    let cpuPixels, cpuCulledPixels, gpuPixels, culledPixels
    message.value = 'Measuring completed frames…'
    // Warm up both paths before collecting alternating samples.
    cpu.render()
    cpu.render(true)
    if (gpu) {
      try {
        await gpu.render()
        await gpu.render(true)
      } catch (error) {
        gpuError = error.message || 'WebGPU rendering failed.'
        gpu.destroy()
        gpu = null
        activeGpu = null
      }
    }
    for (let i = 0; i < 7; i++) {
      if (disposed) return
      let start
      for (const culled of i % 2 ? [true, false] : [false, true]) {
        start = performance.now()
        const pixels = cpu.render(culled)
        const elapsed = performance.now() - start
        if (culled) {
          cpuCulledPixels = pixels
          cpuCulledTimes.push(elapsed)
        } else {
          cpuPixels = pixels
          cpuTimes.push(elapsed)
        }
      }
      if (gpu) {
        try {
          // Alternate the GPU order to reduce systematic warm-up bias.
          for (const culled of i % 2 ? [true, false] : [false, true]) {
            start = performance.now()
            const pixels = await gpu.render(culled)
            const elapsed = performance.now() - start
            if (culled) {
              culledPixels = pixels
              culledTimes.push(elapsed)
            } else {
              gpuPixels = pixels
              gpuTimes.push(elapsed)
            }
          }
        } catch (error) {
          gpuError = error.message || 'WebGPU rendering failed.'
          gpu.destroy()
          gpu = null
          activeGpu = null
          gpuPixels = null
          culledPixels = null
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
    if (disposed) return
    const different = gpuPixels ? comparePixels(cpuPixels, gpuPixels) : null
    const culledDifferent = culledPixels ? comparePixels(cpuPixels, culledPixels) : null
    const cpuCulledDifferent = comparePixels(cpuPixels, cpuCulledPixels)
    const cpuMs = median(cpuTimes)
    const cpuCulledMs = median(cpuCulledTimes)
    const gpuMs = gpuTimes.length === 7 ? median(gpuTimes) : null
    result.value = {
      count: scene.count,
      size: scene.size,
      visibleCount: scene.visibleOrigins.length / 2,
      cullMs: scene.cullMs,
      culledMs: culledTimes.length === 7 ? median(culledTimes) : null,
      culledDifferent,
      cpuMs,
      cpuCulledMs,
      cpuCulledDifferent,
      gpuMs,
      different,
      gpuError,
      adapter: gpu?.adapter || '',
      fallback: gpu?.fallback ?? null,
      ratio:
        culledTimes.length === 7 && culledDifferent === 0 && cpuCulledDifferent === 0
          ? cpuCulledMs / median(culledTimes)
          : null,
    }
    await nextTick()
    display(cpuCanvas.value, cpuPixels, scene)
    display(gpuCanvas.value, gpuPixels, scene)
    message.value = 'Comparison complete.'
  } catch (error) {
    message.value = error.message || 'Comparison failed.'
  } finally {
    gpu?.destroy()
    activeGpu = null
    if (!disposed) busy.value = false
  }
}
</script>
<template>
  <div class="blood-root">
    <div class="blood-sheet bs-full rd-page">
      <div class="bs-ink-grain" aria-hidden="true"></div>
      <div class="bs-ink-grain bs-ink-paper" aria-hidden="true"></div>
      <nav class="bs-corner" aria-label="Site">
        <NuxtLink class="bs-corner-link" to="/">home</NuxtLink
        ><span class="bs-corner-rule" aria-hidden="true"></span>
        <NuxtLink class="bs-corner-link" to="/docs">docs</NuxtLink>
      </nav>
      <main class="bs-wide-main guide-page">
        <PageMasthead
          title="Benchmarks"
          description="Compare CPU and native WebGPU cube rendering on this device."
        />
        <section class="bs-band">
          <div class="bs-rail"><h2>Comparison</h2></div>
          <div class="bs-body">
            <div class="bench-controls">
              <label
                >Scene size
                <select v-model="side" :disabled="busy || !ready">
                  <option :value="8">8 × 8 × 2</option>
                  <option :value="24">24 × 24 × 2</option>
                  <option :value="64">64 × 64 × 2</option>
                </select>
              </label>
              <button type="button" :disabled="busy || !ready" @click="run">
                {{ busy ? 'Running…' : 'Run comparison' }}
              </button>
            </div>
            <p role="status">{{ message }}</p>
            <div v-if="result" class="bench-results">
              <p><strong>CPU</strong> {{ result.cpuMs.toFixed(2) }} ms</p>
              <p><strong>CPU, culled</strong> {{ result.cpuCulledMs.toFixed(2) }} ms</p>
              <p v-if="result.gpuMs !== null">
                <strong>WebGPU</strong> {{ result.gpuMs.toFixed(2) }} ms
              </p>
              <p v-if="result.culledMs !== null">
                <strong>WebGPU, culled</strong> {{ result.culledMs.toFixed(2) }} ms
              </p>
              <p>
                Visible cubes · {{ result.visibleCount.toLocaleString() }} /
                {{ result.count.toLocaleString() }} · visibility filtering
                {{ result.cullMs.toFixed(2) }} ms
              </p>
              <p>CPU culled pixel differences · {{ result.cpuCulledDifferent.toLocaleString() }}</p>
              <p v-if="result.culledDifferent !== null">
                Culled pixel differences · {{ result.culledDifferent.toLocaleString() }}
              </p>
              <p v-if="result.gpuError">{{ result.gpuError }} CPU results are still available.</p>
              <p v-if="result.adapter">
                {{ result.adapter }} <span v-if="result.fallback === true">· software adapter</span>
              </p>
              <p v-if="result.different !== null">
                Pixel differences · {{ result.different.toLocaleString() }}
              </p>
              <p v-if="result.ratio !== null">
                Culled CPU / WebGPU · {{ result.ratio.toFixed(2) }}×
              </p>
              <p v-if="result.different > 0">Timing ratio withheld because the images differ.</p>
              <p v-if="result.fallback === true">
                Software rendering cannot establish a hardware GPU speedup.
              </p>
              <div class="bench-previews">
                <figure>
                  <canvas ref="cpuCanvas" width="960" height="540"></canvas>
                  <figcaption>CPU · {{ result.count }} cubes</figcaption>
                </figure>
                <figure v-show="result.gpuMs !== null">
                  <canvas ref="gpuCanvas" width="960" height="540"></canvas>
                  <figcaption>WebGPU</figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>
        <section class="bs-band">
          <div class="bs-rail"><h2>Method</h2></div>
          <div class="bs-body">
            <p>
              Both paths render the same ordered cubes at 960 × 540. The CPU uses cached Blood/WASM
              sprites and Canvas 2D. WebGPU classifies fragments in a shader and draws instanced
              quads.
            </p>
            <p>
              After warm-up, the median of seven frames includes producing CPU-readable pixels on
              both paths. Initialization is excluded. Readback can dominate WebGPU time, so this
              measures screenshot-style completion and does not predict animation throughput.
            </p>
            <p>
              Both culled passes skip cubes with all three camera-facing neighbours occupied in this
              solid grid. Filtering is performed once during scene preparation and is reported
              separately. Run on a hardware adapter before deciding whether to adopt the GPU path.
              Pixel differences must be zero for the ratio to be shown.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  </div>
</template>
