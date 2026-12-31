# GitHub Pages

The `Deploy GitHub Pages` workflow builds the Nuxt site and publishes `.output/public` on pushes to `main`. In repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**.

The site is at [dxlliv.github.io/obelisk.blood](https://dxlliv.github.io/obelisk.blood/). The workflow sets the project base path and SEO URL automatically.

To verify the same build locally, use Node 24 and run

```sh
npm ci
NUXT_APP_BASE_URL=/obelisk.blood/ \
NUXT_PUBLIC_SITE_URL=https://dxlliv.github.io/obelisk.blood \
npm run build:pages
```
