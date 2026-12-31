# Obelisk Blood

[![MIT license](public/badges/mit.svg)](LICENSE)
[![Blood / WebAssembly](public/badges/blood-wasm.svg)](core/)
[![Nuxt](public/badges/nuxt.svg)](app/)

A pixel-isometric renderer implemented with a Blood WebAssembly geometry core and a browser adapter. The documentation and interactive Obelisk Studio are built with Nuxt 4 and Vue.

## Local development

Use Node.js 24.15 or later in the 24.x line and npm.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:4810. The documentation is at /docs and release notes are at /changelog.

## Project structure

- `app/` contains Nuxt pages, the shared footer, styles and browser-only studio code.
- `public/` contains the Blood sheet, fonts, license notices and social image.
- `server/routes/` generates the sitemap and robots file.
- `src/` contains the reusable JavaScript renderer, TypeScript declarations and compiled WASM.
- `core/` contains the Blood source and package manifest.
- `tests/` and `e2e/` cover the renderer and Nuxt site.
- `bench/` contains CPU rasterization benchmarks and an experimental native WebGPU comparison.

The studio is part of the Nuxt homepage. No separate demo server is required.

## Blood core

The Blood package manifest and source live in `core/package.blood` and
`core/lib.blood`. With the Blood CLI installed, verify the geometry core using

```sh
cd core
blood test
blood check
blood lint
```

The core exports `obelisk_box_face`, `obelisk_box_span` and projection and
triangle helpers to the browser through the compiled WebAssembly module.

## Renderer

```js
import { PixelView, Point, Point3D, Cube, CubeDimension, CubeColor } from 'obelisk-blood'

const view = await PixelView.create(canvas, new Point(100, 20))
view.renderObject(
  new Cube(new CubeDimension(16), new CubeColor(0x123456, 0x234567, 0x456789)),
  new Point3D(0, 0, 0),
)
view.flush()
view.destroy()
```

Install the npm package from a local checkout while it remains unpublished on npm. The default WASM URL is relative to the renderer module.

Blood/WASM classifies pixels on the CPU. The adapter composes and presents sprites with Canvas 2D by default. To explicitly request WebGPU presentation, pass `{ backend: 'webgpu' }` to `PixelView.create`. WebGPU requires a secure context, including localhost, and an available adapter. The studio reports CPU drawing time.

The port includes cubes, rectangular bricks, pyramids, slopes, sides, lines and grids. Full Obelisk.js API compatibility and pixel parity remain open. The production renderer uses CPU rasterization and skips fully covered cubes in contiguous cube terrain. Studio painter ordering uses buckets to avoid sorting each frame. Native GPU rasterization is experimental and is not enabled in the renderer.

## CPU and WebGPU comparison

Open `/benchmarks` in the local site to compare the cached CPU path with the experimental native WebGPU cube shader. The test compares full and visibility-culled CPU and WebGPU paths, checks exact pixel parity, and reports the median of seven warmed-up frames. Filtering time is reported separately. The solid-grid test skips cubes with all three camera-facing neighbours occupied. Both paths return CPU-readable pixels, so timings include readback. This measures screenshot-style completion and does not establish animation throughput. Software adapters cannot establish a hardware speedup. Evaluate representative scenes on a hardware GPU before considering a production change.

For repeatable browser checks, start `npm run dev` and run `npm run bench:webgpu`. Add `-- --software` to use Chromium SwiftShader for functional checks. This software adapter does not measure hardware GPU performance. Set `OBELISK_URL` to test another running site. Run `npm run bench:order` to compare painter-order sorting and buckets.

## Checks and builds

```sh
npm test
npx playwright install chromium
npm run test:e2e
npm run build:cloudflare
```

The full test command requires the Blood CLI. The compiled WASM is included. To rebuild it, run `npm run build:core` with the Blood CLI and wasm32 target installed.

Nuxt generates the static site in `.output/public`. See [DEPLOYMENT.md](./DEPLOYMENT.md) for Cloudflare Pages settings. Set `NUXT_PUBLIC_SITE_URL` to the final public origin before generating the site.

## Dependency overrides

The npm overrides pin patched versions of tar, glob and minimatch in Nuxt's build dependency tree. Recheck the overrides against upstream Nuxt releases and run the build and audit when updating dependencies.

## Contributing

Issues and pull requests are welcome. Include a reproduction or a test for
changes to the renderer or Blood geometry core.

## License

Obelisk Blood is [MIT licensed](./LICENSE), copyright 2026 dxlliv. The original Obelisk.js attribution belongs to Max Huang and is recorded separately in [Third-party notices](./THIRD_PARTY_NOTICES.md). MIT permits commercial reuse, modification and redistribution when the required notices accompany copies. See the [OSI license text](https://opensource.org/license/mit).

The Blood stylesheet and shader retain their [MIT notice](./public/blood/BLOOD-LICENSE.txt). Bundled fonts have separate SIL OFL notices in [public/blood/fonts](./public/blood/fonts/).
