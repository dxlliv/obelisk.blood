import { test, expect } from '@playwright/test'
import { palettes } from '../app/data/palettes.js'
test('studio controls, presets and reset', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('#status')).toContainText('Renderer:')
  await expect(page.locator('#shape')).toHaveCount(1)
  const scene = page.locator('#scene')
  const before = await scene.screenshot()
  await page.locator('#shape').selectOption('Pyramid')
  expect(await scene.screenshot()).not.toEqual(before)
  await page.locator('#preset').selectOption('mark')
  await expect(page.locator('#shape')).toBeDisabled()
  await expect(page.locator('#status')).toContainText('blocks')
  await page.locator('#reset').click()
  await expect(page.locator('#shape')).toHaveValue('Cube')
  await expect(page.locator('#palette')).toHaveValue('blood')
  await expect(page.locator('#shape')).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Screenshot' })).toHaveCount(0)
  expect(errors).toEqual([])
})
test('navigation back and mobile layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.locator('#status')).toContainText('Renderer:')
  await page.getByRole('link', { name: 'changelog' }).first().click()
  await expect(page).toHaveURL(/\/changelog$/)
  await expect(page).toHaveTitle(/Changelog/)
  await page.goBack()
  await expect(page).toHaveURL(/\/$/)
  await page.locator('#preset').selectOption('terrain')
  await expect(page.locator('#density')).toBeDisabled()
  await expect(page.locator('#status')).toContainText('blocks')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})
test('canvas presentation clears the previous scene', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#status')).toContainText('Renderer:')
  await page.locator('#preset').selectOption('mark')
  await page.locator('#palette').selectOption('blood')
  const result = await page.locator('#scene').evaluate((canvas) => {
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
    let blue = 0
    for (let i = 0; i < pixels.length; i += 4)
      if (pixels[i + 2] > pixels[i] && pixels[i + 3]) blue++
    return blue
  })
  if (result !== null) expect(result).toBe(0)
})

test('sheet grain does not texture the pixel scene', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#status')).toContainText('Renderer:')
  await page.locator('#palette').selectOption('ice')
  const scene = page.locator('#scene')
  const before = await scene.screenshot()
  await page.locator('.bs-ink-grain').evaluateAll((elements) => {
    elements.forEach((element) => {
      element.style.display = 'none'
    })
  })
  const after = await scene.screenshot()
  const result = await page.evaluate(
    async ([first, second]) => {
      async function pixels(data) {
        const image = new Image()
        image.src = 'data:image/png;base64,' + data
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = image.width
        canvas.height = image.height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(image, 0, 0)
        return ctx.getImageData(0, 0, canvas.width, canvas.height).data
      }
      const a = await pixels(first),
        b = await pixels(second)
      let colored = 0,
        changed = 0
      for (let i = 0; i < b.length; i += 4) {
        if (b[i + 2] > 100 && b[i + 1] > 60) {
          colored++
          if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) changed++
        }
      }
      return { colored, changed }
    },
    [before.toString('base64'), after.toString('base64')],
  )
  expect(result.colored).toBeGreaterThan(0)
  expect(result.changed).toBe(0)
})

test('renderer explains the selected presentation path', async ({ page }) => {
  await page.goto('/')
  const status = page.locator('#status')
  await expect(status).toContainText('CPU raster')
  await expect(status).toHaveAttribute('title', /.+/)
})

test('additional palettes update the studio colors', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#status')).toContainText('Renderer:')
  await page.locator('#palette').selectOption('violet')
  await expect(page.locator('#top-color')).toHaveValue(palettes.violet[0])
  await expect(page.locator('#left-color')).toHaveValue(palettes.violet[1])
  await page.locator('#reset').click()
  await expect(page.locator('#palette')).toHaveValue('blood')
})

test('randomize changes the scene and reset restores the default', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#status')).toContainText('Renderer:')
  const scene = page.locator('#scene')
  const pixels = () => scene.evaluate((canvas) => canvas.toDataURL())
  const initial = await pixels()
  await page.locator('#shape').selectOption('Pyramid')
  await page.locator('#preset').selectOption('steps')
  await page.locator('#size').fill('32')
  await page.locator('#gap').fill('3')
  await page.locator('#grid').uncheck()
  await page.evaluate(() => {
    Math.random = () => 0
  })
  await page.getByRole('button', { name: 'Randomize' }).click()
  await expect(page.locator('#columns')).toHaveValue('5')
  await expect(page.locator('#rows')).toHaveValue('5')
  await expect(page.locator('#height')).toHaveValue('1')
  await expect(page.locator('#shape')).toHaveValue('Pyramid')
  await expect(page.locator('#preset')).toHaveValue('steps')
  await expect(page.locator('#size')).toHaveValue('32')
  await expect(page.locator('#gap')).toHaveValue('3')
  await expect(page.locator('#grid')).not.toBeChecked()
  await expect(page.locator('#studio-feedback')).toContainText('Scene randomized.')
  expect(await pixels()).not.toEqual(initial)
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect(page.locator('#columns')).toHaveValue('9')
  await expect(page.locator('#palette')).toHaveValue('blood')
  expect(await pixels()).toEqual(initial)
})

test('studio renders crisp opaque pixels at different scene sizes', async ({ page }) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page.locator('#status')).toContainText('Renderer: Canvas')
  for (const preset of ['scatter', 'terrain', 'mark']) {
    await page.locator('#preset').selectOption(preset)
    const result = await page.locator('#scene').evaluate((canvas) => {
      const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
      let opaque = 0
      let partial = 0
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] === 255) opaque++
        else if (data[i] !== 0) partial++
      }
      return { opaque, partial }
    })
    expect(result.opaque).toBeGreaterThan(0)
    expect(result.partial).toBe(0)
  }
  expect(errors).toEqual([])
})
