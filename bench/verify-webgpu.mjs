import { chromium } from 'playwright'
import assert from 'node:assert/strict'

// Start the Nuxt dev server first. Software mode is for functional checks only.
const software = process.argv.includes('--software')
const browser = await chromium.launch({
  args: software
    ? [
        '--enable-unsafe-webgpu',
        '--enable-features=Vulkan',
        '--use-angle=swiftshader',
        '--disable-vulkan-surface',
      ]
    : [],
})
try {
  const page = await browser.newPage()
  await page.goto(process.env.OBELISK_URL || 'http://127.0.0.1:4810/benchmarks', {
    waitUntil: 'networkidle',
  })
  for (const size of ['8 × 8 × 2', '24 × 24 × 2', '64 × 64 × 2']) {
    await page.getByLabel('Scene size').selectOption({ label: size })
    await page.getByRole('button', { name: 'Run comparison' }).click()
    await page.getByText('Comparison complete.').waitFor({ timeout: 120000 })
    const results = await page.locator('.bench-results').innerText()
    assert.match(results, /WebGPU, culled/)
    assert.match(results, /CPU culled pixel differences · 0(?:\n|$)/)
    assert.match(results, /Culled pixel differences · 0(?:\n|$)/)
    assert.match(results, /Pixel differences · 0(?:\n|$)/)
    console.log(size + '\n' + results + '\n')
  }
} finally {
  await browser.close()
}
