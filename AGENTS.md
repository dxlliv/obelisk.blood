# Obelisk Blood

The project combines a Blood/WASM geometry core, a JavaScript renderer and a Nuxt studio. Start with README.md and public/llms.txt.

## Working locally

- Use Node 24 and npm. Run `npm ci` and `npm run dev` for the site.
- Run `npm test` with the Blood CLI on PATH. This checks Blood and Node tests.
- Run `npm run test:e2e` with Chromium installed through Playwright.
- Run `npm run build:pages` to verify static output. Set `NUXT_APP_BASE_URL` and `NUXT_PUBLIC_SITE_URL` for a project-site production build.

## Source and contracts

- Edit geometry in `core/lib.blood`. Keep `core/package.blood` FFI symbols and `src/obelisk.wasm` in sync with `npm run build:core`.
- Keep public JavaScript exports in `src/` aligned with the corresponding `.d.ts` files.
- Canvas 2D is the default presentation. WebGPU presentation is opt-in. The native GPU benchmark is experimental.
- Studio controls live in `app/utils/studio.js`. Shared page styles live in `app/assets/css/site.css`.
- Full Obelisk.js API compatibility and pixel parity remain open. Update documentation and tests when changing behavior.
- Preserve the MIT and font notices in LICENSE and THIRD_PARTY_NOTICES.md.
