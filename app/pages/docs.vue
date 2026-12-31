<script setup>
definePageMeta({ alias: '/guide' })
const installCode = `git clone https://github.com/dxlliv/obelisk.blood.git
cd obelisk.blood
npm ci
npm run dev`
const cubeCode = `import { PixelView, Point, Point3D,
  Cube, CubeDimension, CubeColor } from 'obelisk-blood'

const canvas = document.querySelector('canvas')
if (!canvas) throw new Error('Canvas is required')
const view = await PixelView.create(canvas, new Point(160, 40))
const cube = new Cube(new CubeDimension(24),
  new CubeColor(0x9b102b, 0xcb1736, 0xff3654))
view.renderObject(cube, new Point3D(0, 0, 0))
view.flush()
addEventListener('pagehide', () => view.destroy(),
  { once: true })`
usePageSeo(
  'Documentation — Obelisk Blood',
  'Set up Obelisk Blood, render pixel-isometric primitives, explore Obelisk Studio and deploy the Nuxt site.',
  '/docs',
)
</script>
<template>
  <div class="blood-root">
    <div class="blood-sheet bs-full rd-page">
      <div class="bs-ink-grain" aria-hidden="true"></div>
      <div class="bs-ink-grain bs-ink-paper" aria-hidden="true"></div>
      <nav class="bs-corner" aria-label="Site">
        <NuxtLink class="bs-corner-link" to="/">home</NuxtLink
        ><span class="bs-corner-rule" aria-hidden="true"></span>
        <NuxtLink class="bs-corner-link" to="/changelog">changelog</NuxtLink>
      </nav>
      <main class="bs-wide-main guide-page">
        <PageMasthead
          title="Documentation"
          description="Set up the renderer, draw a scene and explore Obelisk Studio."
        />
        <section class="bs-band" id="start">
          <div class="bs-rail"><h2>Getting started</h2></div>
          <div class="bs-body">
            <p>
              Clone the repository with GitHub access, install the development dependencies and
              start the local studio.
            </p>
            <CodeBlock :code="installCode" language="bash" />
            <p>
              Open the address printed by the server, normally <code>http://127.0.0.1:4810</code>.
              The compiled WASM is included. Building the Blood core requires the Blood CLI.
            </p>
          </div>
        </section>
        <section class="bs-band" id="render">
          <div class="bs-rail"><h2>Render a cube</h2></div>
          <div class="bs-body">
            <p>
              In a browser module with the package installed, create a view on a canvas and flush
              after drawing.
            </p>
            <CodeBlock :code="cubeCode" />
            <p>
              Blood/WASM rasterizes on the CPU and Canvas 2D presents the image by default. Request
              WebGPU explicitly with <code>backend: 'webgpu'</code> in a secure context. The
              renderer source is in <code>src/index.js</code> and <code>src/primitives.js</code>.
            </p>
          </div>
        </section>
        <section class="bs-band" id="studio">
          <div class="bs-rail"><h2>Obelisk Studio</h2></div>
          <div class="bs-body">
            <p>
              Choose a scene preset, primitive and palette in the
              <NuxtLink to="/#studio-title">live studio</NuxtLink>. Adjust dimensions, density and
              spacing with the controls. Randomize varies the scene while preserving the selected
              primitive and geometry settings. Reset restores the defaults.
            </p>
            <p>
              Hover over the renderer status to see why Canvas was selected. The status reports CPU
              time for drawing and submission. It does not measure GPU completion. Controls that do
              not apply to a preset are disabled.
            </p>
          </div>
        </section>
        <section class="bs-band" id="benchmarks">
          <div class="bs-rail"><h2>Performance</h2></div>
          <div class="bs-body">
            <p>
              Compare the cached CPU renderer with native WebGPU cube rendering in the
              <NuxtLink to="/benchmarks">benchmark</NuxtLink>. Results include pixel parity and
              completed-frame timings.
            </p>
          </div>
        </section>
        <section class="bs-band" id="layout">
          <div class="bs-rail"><h2>Layout and spacing</h2></div>
          <div class="bs-body">
            <p>
              The Blood sheet sets the page gutters, typography and band spacing. Studio controls
              and guide spacing live in <code>app/assets/css/site.css</code>. The Blood sheet is in
              <code>public/blood/css/home.css</code>.
            </p>
            <p>
              On narrower screens the bands stack. The controls switch from three columns to two at
              850 px and one at 480 px. Code examples scroll horizontally when needed.
            </p>
          </div>
        </section>
        <section class="bs-band" id="deploy">
          <div class="bs-rail"><h2>Cloudflare Pages</h2></div>
          <div class="bs-body">
            <p>
              Build the static site with <code>npm run build:cloudflare</code>. The output is in
              <code>.output/public/</code>. Connect the repository in Cloudflare Pages and use that
              command with <code>.output/public</code> as the output directory.
            </p>
            <p>
              Branch previews become available after connecting the repository and pushing a branch.
              See the
              <a href="https://developers.cloudflare.com/pages/get-started/git-integration/"
                >Cloudflare Git integration guide</a
              >.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  </div>
</template>
