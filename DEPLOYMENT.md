# Cloudflare Pages

The Nuxt application is statically generated. No server runtime is needed for the published site.

## Local verification

```sh
npm ci
NUXT_PUBLIC_SITE_URL=https://your-domain.example npm run build:cloudflare
```

The command runs Nuxt generation and checks the generated HTML, SEO metadata, sitemap, robots file and assets. Output is in `.output/public`.

## Pages settings

Connect the intended Git repository in Cloudflare Workers & Pages and select Pages.

- Framework preset: Nuxt, or None with the commands below
- Build command: `npm run build:cloudflare`
- Build output directory: `.output/public`
- Node version: 24 (24.15 or later)
- Environment variable `NUXT_PUBLIC_SITE_URL`: the final HTTPS origin, without a path

The default SEO origin is `https://obelisk.blog`, a proposed domain. Set the environment variable to the actual domain before deployment. Cloudflare assigns the pages.dev address after deployment.

See the [Cloudflare Git integration guide](https://developers.cloudflare.com/pages/get-started/git-integration/). No deployment is performed by the build command.
