export default defineNuxtConfig({
  ssr: true,
  buildDir: process.env.NUXT_BUILD_DIR || '.nuxt',
  devtools: { enabled: false },
  css: ['~/assets/css/site.css'],
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#090909' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/blood-favicon.svg' },
        { rel: 'stylesheet', href: '/blood/css/home.css' },
      ],
    },
  },
  runtimeConfig: {
    public: { siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://obelisk-blood.pages.dev' },
  },
  nitro: {
    prerender: {
      routes: ['/', '/docs', '/changelog', '/benchmarks', '/sitemap.xml', '/robots.txt'],
    },
  },
  compatibilityDate: '2026-12-30',
})
