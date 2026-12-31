import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://127.0.0.1:4816' },
  webServer: {
    command: 'npx nuxt dev --host 127.0.0.1 --port 4816',
    url: 'http://127.0.0.1:4816',
    env: { NUXT_BUILD_DIR: '.nuxt-test' },
    reuseExistingServer: !process.env.CI,
  },
})
