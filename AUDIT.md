# Review notes

The Nuxt site exposes the studio, documentation and changelog as server-rendered pages. Static generation includes metadata, a sitemap and robots.txt.

The Blood tests and Node tests cover the geometry core and rasterization. Playwright covers studio controls, randomization, navigation, responsive layouts and the scene's exclusion from the page grain.

The renderer still calculates pixels on the CPU. Canvas 2D is used for presentation by default. WebGPU presentation is available on explicit request. Hardware GPU performance, device-loss recovery and full Obelisk.js pixel parity remain unverified.

Run `npm test`, `npm run test:e2e` and `npm run build:cloudflare` before release.
