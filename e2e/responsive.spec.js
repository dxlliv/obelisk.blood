import { test, expect } from '@playwright/test'

for (const width of [320, 390, 768, 1024, 1440, 1920]) {
  test(`home and guide fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto('/')
    await expect(page.locator('#status')).toContainText('Renderer:')
    await page.evaluate(() => document.fonts.ready)
    const assertFit = async () => {
      const dimensions = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
      }))
      expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport)
      expect(dimensions.body).toBeLessThanOrEqual(dimensions.viewport)
    }
    await assertFit()
    const mark = await page.locator('.bs-lockup').boundingBox()
    expect(mark.x).toBeGreaterThanOrEqual(0)
    expect(mark.x + mark.width).toBeLessThanOrEqual(width)
    await expect(page.getByRole('heading', { name: 'port roadmap' })).toBeVisible()
    await page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: 'docs' }).click()
    await expect(page.getByRole('heading', { name: 'Documentation' })).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    await assertFit()
    await expect(page.getByRole('heading', { name: 'Layout and spacing' })).toBeVisible()
    await page.getByRole('link', { name: 'live studio' }).click()
    await expect(page).toHaveURL(/#studio-title$/)
    await expect(page.locator('#status')).toContainText('Renderer:')
    expect(errors).toEqual([])
  })
}

test('each page exposes SEO metadata in server-rendered HTML', async ({ request }) => {
  for (const [path, title] of [
    ['/', 'Obelisk Blood'],
    ['/docs', 'Documentation'],
    ['/changelog', 'Changelog'],
  ]) {
    const response = await request.get(path)
    expect(response.ok()).toBeTruthy()
    const html = await response.text()
    expect(html).toContain('<title>' + title)
    expect(html).toContain('href="/blood-favicon.svg"')
    expect(html).toMatch(/<meta[^>]+name="description"[^>]+content="[^"]+"/)
    expect(html).toMatch(/<link[^>]+rel="canonical"[^>]+href="https?:\/\//)
  }
})
