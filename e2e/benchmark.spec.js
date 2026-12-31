import { test, expect } from '@playwright/test'

test('benchmark remains usable without WebGPU', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', { value: undefined, configurable: true })
  })
  await page.goto('/benchmarks')
  await page.getByLabel('Scene size').selectOption({ label: '8 × 8 × 2' })
  await page.getByRole('button', { name: 'Run comparison' }).click()
  await expect(page.getByRole('status')).toHaveText('Comparison complete.')
  await expect(page.locator('.bench-results')).toContainText('CPU')
  await expect(page.locator('.bench-results')).toContainText('WebGPU is unavailable')
  await expect(page.locator('.bench-results')).not.toContainText('CPU / WebGPU')
})
