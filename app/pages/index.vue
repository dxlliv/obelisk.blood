<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import { palettes } from '../data/palettes.js'
const baseURL = useRuntimeConfig().app.baseURL
usePageSeo(
  'Obelisk Blood — Pixel graphics in Blood',
  'Explore Obelisk Blood, a Blood WebAssembly pixel-isometric renderer with an interactive studio, primitives and browser rendering.',
  '/',
)
let disposed = false
let cleanups = []
onMounted(async () => {
  const [studio, setup, ink] = await Promise.all([
    import('../utils/studio.js'),
    import('../utils/setup.js'),
    import('../utils/ink.js'),
  ])
  if (disposed) return
  cleanups = [studio.mountStudio(), setup.mountSetup(), ink.mountInk(baseURL)]
})
onBeforeUnmount(() => {
  disposed = true
  cleanups.forEach((cleanup) => cleanup?.())
})
</script>
<template>
  <div class="blood-root">
    <svg class="bs-ink-defs" width="0" height="0" aria-hidden="true">
      <defs>
        <filter
          id="bs-ink"
          x="-6%"
          y="-6%"
          width="112%"
          height="112%"
          color-interpolation-filters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.025 0.0325"
            numOctaves="2"
            seed="3"
            result="n"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="n"
            scale="1.9"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <filter
          id="bs-stamp-ink"
          x="-12%"
          y="-25%"
          width="124%"
          height="150%"
          color-interpolation-filters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.055 0.085"
            numOctaves="2"
            seed="3"
            result="n"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="n"
            scale="3.4"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <filter
          id="bs-stamp-ink-2"
          x="-12%"
          y="-25%"
          width="124%"
          height="150%"
          color-interpolation-filters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.055 0.085"
            numOctaves="2"
            seed="7"
            result="n"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="n"
            scale="3.4"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <filter
          id="bs-stamp-ink-3"
          x="-12%"
          y="-25%"
          width="124%"
          height="150%"
          color-interpolation-filters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.055 0.085"
            numOctaves="2"
            seed="19"
            result="n"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="n"
            scale="3.4"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <filter
          id="bs-stamp-ink-4"
          x="-12%"
          y="-25%"
          width="124%"
          height="150%"
          color-interpolation-filters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.055 0.085"
            numOctaves="2"
            seed="31"
            result="n"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="n"
            scale="3.4"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
    <div class="blood-sheet bs-has-ink bs-full bs-home rd-page">
      <div class="bs-ink-grain" aria-hidden="true"></div>
      <div class="bs-ink-grain bs-ink-paper" aria-hidden="true"></div>
      <main class="shell bs-wide-main">
        <header class="bs-hero">
          <nav class="bs-corner" aria-label="Site">
            <NuxtLink class="bs-corner-link" to="/docs">docs</NuxtLink
            ><span aria-hidden="true" class="bs-corner-rule"></span
            ><NuxtLink class="bs-corner-link" to="/changelog">changelog</NuxtLink
            ><span class="bs-corner-rule" aria-hidden="true"></span
            ><a class="bs-corner-link" href="https://github.com/dxlliv/obelisk.blood">github ↗</a>
          </nav>
          <div class="ink-field" aria-hidden="true"><canvas id="ink-background"></canvas></div>
          <div class="bs-lockup" style="--bs-lockup-caps: 4.8">
            <svg
              class="bs-lockup-drop"
              aria-hidden="true"
              viewBox="354 297.48 316 450.54"
              fill="currentColor"
            >
              <path
                d="M494.75 307.36 A20 20 0 0 1 529.25 307.36 L648.24 510 A158 158 0 1 1 375.76 510 Z"
              />
            </svg>
            <span class="bs-lockup-mark"
              ><svg
                class="bs-lockup-word"
                aria-hidden="true"
                viewBox="0 0 1350 347.19"
                preserveAspectRatio="none"
                style="aspect-ratio: 1350 / 347.19"
              >
                <text
                  x="0"
                  y="347.19"
                  textLength="1350"
                  lengthAdjust="spacingAndGlyphs"
                  font-size="404"
                  fill="currentColor"
                >
                  OBELISK
                </text>
              </svg></span
            >
          </div>
          <h1 class="bs-sr-only">Obelisk Blood</h1>
          <div class="bs-hero-sub">
            <p class="bs-hero-lead">
              a <span class="bs-stamp">pixel isometric</span> renderer built with Blood.<br />
              a port of <a href="https://github.com/nosir/obelisk.js">Nosir’s Obelisk.js</a> with
              <span class="bs-stamp">WebAssembly</span> and optional
              <span class="bs-stamp">WebGPU</span>.<br />
              geometric primitives, cached sprites and a browser adapter.
            </p>
            <p class="hero-warning">
              <strong>early preview.</strong> API compatibility and pixel parity remain in
              development.
            </p>
            <div class="bs-install-inline">
              <div class="bs-install-bar">
                <div class="bs-tabs" role="tablist" aria-label="Setup instructions">
                  <button
                    id="agent-tab"
                    role="tab"
                    aria-selected="true"
                    aria-controls="setup"
                    data-mode="agent"
                  >
                    agent
                  </button>
                  <button
                    id="terminal-tab"
                    role="tab"
                    aria-selected="false"
                    aria-controls="setup"
                    data-mode="terminal"
                  >
                    terminal
                  </button>
                </div>
              </div>
              <div class="start-stack">
                <div class="ink-pages start-pages">
                  <div class="ink-scene">
                    <div id="setup" role="tabpanel" aria-labelledby="agent-tab">
                      <button
                        id="copy"
                        type="button"
                        class="bs-command start-command"
                        aria-label="Copy setup instructions"
                      >
                        <span class="start-lines"
                          ><span class="start-line" id="command-text"
                            >Set up
                            <span class="start-url"
                              >https://github.com/<wbr />dxlliv/<wbr />obelisk.blood</span
                            >
                            and read its README.</span
                          ></span
                        ><span class="bs-copy" id="copy-label">copy</span>
                      </button>
                    </div>
                  </div>
                </div>
                <div class="start-actions">
                  <a class="star-link" href="https://github.com/dxlliv/obelisk.blood"
                    ><span class="star-gem" aria-hidden="true"
                      ><svg viewBox="0 0 24 24" fill="#dc1f3a">
                        <path
                          d="m12 1 3.2 7.1 7.8.8-5.8 5.3 1.7 7.7-6.9-4-6.9 4 1.7-7.7L1 8.9l7.8-.8z"
                        /></svg></span
                    >GitHub</a
                  >
                  <a class="start-discord" href="https://github.com/nosir/obelisk.js"
                    >original Obelisk.js ↗</a
                  >
                </div>
              </div>
            </div>
          </div>
        </header>
        <section class="feature bs-band bs-band-first" aria-labelledby="studio-title">
          <div class="feature-intro bs-rail">
            <h2 id="studio-title">Obelisk Studio</h2>
            <p>
              <span class="bs-stamp">LIVE</span> explore and configure the primitives rendered by
              the Blood core.
            </p>
          </div>
          <div class="studio bs-body">
            <canvas
              id="scene"
              width="640"
              height="300"
              aria-label="Interactive isometric pixel scene"
            ></canvas>
            <div class="studio-toolbar">
              <div id="status" aria-live="off">Starting renderer…</div>
              <div class="studio-actions">
                <button id="randomize" type="button" disabled>Randomize</button>
                <button id="reset" type="button">Reset</button>
              </div>
            </div>
            <span id="studio-feedback" class="bs-sr-only" role="status"></span>
            <form id="controls" class="studio-controls">
              <fieldset>
                <legend>Scene</legend>
                <label
                  >Preset
                  <select id="preset">
                    <option value="scatter">Scatter</option>
                    <option value="steps">Steps</option>
                    <option value="terrain">Block terrain</option>
                    <option value="mark">Blood mark</option>
                  </select></label
                >
                <label
                  ><span id="columns-label">Columns</span> <output for="columns"></output
                  ><input id="columns" type="range" min="2" max="24" value="9"
                /></label>
                <label
                  >Rows <output for="rows"></output
                  ><input id="rows" type="range" min="2" max="24" value="9"
                /></label>
                <label
                  ><span id="height-label">Height</span> <output for="height"></output
                  ><input id="height" type="range" min="1" max="6" value="3"
                /></label>
                <label
                  >Density <output for="density"></output
                  ><input id="density" type="range" min="10" max="100" step="5" value="40"
                /></label>
              </fieldset>
              <fieldset>
                <legend>Geometry</legend>
                <label
                  >Primitive
                  <select id="shape">
                    <option>Cube</option>
                    <option>Brick</option>
                    <option>Pyramid</option>
                    <option>SlopeNorth</option>
                    <option>SlopeEast</option>
                    <option>SlopeSouth</option>
                    <option>SlopeWest</option>
                    <option>SideX</option>
                    <option>SideY</option>
                    <option>LineX</option>
                    <option>LineY</option>
                    <option>LineZ</option>
                  </select></label
                >
                <label
                  >Size <output for="size"></output
                  ><input id="size" type="range" min="8" max="48" value="28"
                /></label>
                <label
                  >Gap <output for="gap"></output
                  ><input id="gap" type="range" min="0" max="12" value="0"
                /></label>
                <div class="studio-display" role="group" aria-labelledby="grid-title">
                  <span id="grid-title">Display</span>
                  <label class="check"><input id="grid" type="checkbox" checked /> Show grid</label>
                </div>
              </fieldset>
              <fieldset>
                <legend>Color</legend>
                <label
                  >Palette
                  <select id="palette">
                    <option v-for="name in Object.keys(palettes)" :key="name" :value="name">
                      {{ name.charAt(0).toUpperCase() + name.slice(1) }}
                    </option>
                    <option value="custom">Custom</option>
                  </select></label
                >
                <div class="swatches">
                  <label>Top <input id="top-color" type="color" value="#ff3654" /></label>
                  <label>Left <input id="left-color" type="color" value="#cb1736" /></label>
                  <label>Right <input id="right-color" type="color" value="#9b102b" /></label>
                </div>
              </fieldset>
            </form>
          </div>
        </section>
        <section class="feature roadmap bs-band" aria-labelledby="roadmap-title">
          <div class="feature-intro bs-rail">
            <h2 id="roadmap-title">port roadmap</h2>
            <p>Obelisk.js compatibility.</p>
          </div>
          <ol class="roadmap-steps">
            <li>
              <span class="step-number">01</span>
              <div>
                <strong>Primitives &amp; WASM</strong> <span class="roadmap-status">available</span>
                <p>
                  Cube, brick, pyramid, slopes, sides, lines and grid rendering are implemented in
                  the preview.
                </p>
              </div>
            </li>
            <li>
              <span class="step-number">02</span>
              <div>
                <strong>API compatibility</strong> <span class="roadmap-status">partial</span>
                <p>
                  PixelView, dimensions and colors are available. Matrix, BitmapData and PixelObject
                  compatibility still needs work.
                </p>
              </div>
            </li>
            <li>
              <span class="step-number">03</span>
              <div>
                <strong>Pixel parity &amp; release</strong>
                <span class="roadmap-status">pending</span>
                <p>
                  Compare renders against Obelisk.js fixtures, resolve differences and verify the
                  release package.
                </p>
              </div>
            </li>
          </ol>
        </section>
      </main>
      <SiteFooter />
    </div>
  </div>
</template>
