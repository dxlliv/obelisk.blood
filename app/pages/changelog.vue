<script setup>
usePageSeo(
  'Changelog — Obelisk Blood',
  'Release notes for the Obelisk Blood renderer and studio.',
  '/changelog',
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
        <NuxtLink class="bs-corner-link" to="/docs">docs</NuxtLink>
      </nav>
      <main class="bs-wide-main guide-page">
        <PageMasthead
          title="Changelog"
          description="Changes to the renderer, studio and documentation."
        />
        <section class="bs-band">
          <div class="bs-rail">
            <h2>0.1.0</h2>
            <p><span class="bs-stamp">Early preview</span></p>
          </div>
          <div class="bs-body release-notes">
            <h3>Renderer</h3>
            <p>
              Blood WebAssembly geometry, cached cube sprites, rectangular bricks, pyramids, slopes,
              sides and lines.
            </p>
            <h3>Obelisk Studio</h3>
            <p>
              Scene presets, color palettes, grid controls and randomization. Canvas is the default
              presentation path, with optional WebGPU support.
            </p>
            <h3>Site</h3>
            <p>
              Nuxt documentation, responsive layouts and static generation for Cloudflare Pages.
            </p>
            <NuxtLink class="text-link" to="/docs">Read the documentation →</NuxtLink>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  </div>
</template>
