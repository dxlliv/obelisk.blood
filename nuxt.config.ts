const baseURL = (process.env.NUXT_APP_BASE_URL || '/').replace(/\/?$/, '/')

export default defineNuxtConfig({
  ssr: true,
  buildDir: process.env.NUXT_BUILD_DIR || '.nuxt',
  devtools: { enabled: false },
  css: ['~/assets/css/site.css'],
  app: {
    baseURL,
    head: {
      htmlAttrs: { lang: 'en' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#090909' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: baseURL + 'blood-favicon.svg' },
        { rel: 'stylesheet', href: baseURL + 'blood/css/home.css' },
      ],
    },
  },
  runtimeConfig: {
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://dxlliv.github.io/obelisk.blood',
    },
  },
  nitro: {
    prerender: {
      routes: ['/', '/docs', '/changelog', '/benchmarks', '/sitemap.xml', '/robots.txt'],
    },
  },
  compatibilityDate: '2026-12-30',
})
