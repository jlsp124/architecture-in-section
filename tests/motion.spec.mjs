import { test, expect } from '@playwright/test'
import sharp from 'sharp'

async function pixels(page) {
  const image = await page.locator('.study-stage canvas').screenshot()
  return sharp(image).resize(480, 300, { fit: 'fill' }).removeAlpha().raw().toBuffer()
}
const delta = (a, b) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
]) {
  test(
    'Scroll reversal, rest and return to the same camera at ' + viewport.width,
    async ({ page }) => {
      await page.setViewportSize(viewport)
      await page.goto('/')
      await page.locator('.cover-nav .explore').click()
      await expect(page.locator('#viewer .ready')).toBeVisible({ timeout: 15000 })
      await page.keyboard.press('Escape')
      const set = async (progress) =>
        page.evaluate((f) => {
          const section = document.querySelector('.ascent')
          scrollTo(
            0,
            section.offsetTop + f * (section.offsetHeight - section.firstElementChild.offsetHeight)
          )
        }, progress)
      const stop = async (n) => {
        await set(n / 4)
        await expect(page.locator('.stop.show')).toHaveAttribute('data-stop', String(n))
        await page.waitForTimeout(830)
        return pixels(page)
      }
      const a = await stop(0)
      const b = await stop(2)
      const c = await stop(4)
      await page.mouse.move(100, 320)
      for (const dy of [-430, -720, 880, -150, -300]) {
        await page.mouse.wheel(0, dy)
        await page.waitForTimeout(32)
      }
      const b2 = await stop(2)
      const a2 = await stop(0)
      console.log('Mean RGB delta (0–255)', {
        a: delta(a, a2),
        b: delta(b, b2),
        different: delta(a, b),
        peak: delta(b, c),
      })
      expect(delta(b, b2)).toBeLessThan(2)
      expect(delta(a, a2)).toBeLessThan(2)
      expect(delta(a, b)).toBeGreaterThan(4)
      expect(delta(b, c)).toBeGreaterThan(4)
      await page.evaluate(() => {
        const gl = document.querySelector('canvas').getContext('webgl2')
        const old = gl.drawElements.bind(gl)
        window.drawCount = 0
        gl.drawElements = (...args) => {
          window.drawCount++
          return old(...args)
        }
      })
      await page.waitForTimeout(380)
      expect(await page.evaluate(() => window.drawCount)).toBe(0)
      await page.locator('#records').evaluate((el) => el.scrollIntoView())
      await page.waitForTimeout(350)
      await page.evaluate(() => {
        window.drawCount = 0
      })
      await page.waitForTimeout(420)
      expect(await page.evaluate(() => window.drawCount)).toBe(0)
    }
  )
}
test('The lighting switch keeps legible foreground and background colours in both directions', async ({
  page,
}) => {
  await page.goto('/')
  await page.locator('.cover-nav .explore').click()
  await expect(page.locator('#viewer .ready')).toBeVisible({ timeout: 15000 })
  const ratios = await page.evaluate(async () => {
    function luminance(s) {
      const c = s
        .match(/[\d.]+/g)
        .map(Number)
        .slice(0, 3)
        .map((n) => n / 255)
      const y = c.map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4))
      return y[0] * 0.2126 + y[1] * 0.7152 + y[2] * 0.0722
    }
    const samples = []
    for (const mode of [1, 0, 2, 0]) {
      document.querySelector('[data-light="' + mode + '"]').click()
      for (let n = 0; n < 22; n++) {
        await new Promise(requestAnimationFrame)
        for (const el of document.querySelectorAll('#viewer button')) {
          const fg = luminance(getComputedStyle(el).color)
          let parent = el
          while (
            getComputedStyle(parent).backgroundColor === 'rgba(0, 0, 0, 0)' &&
            parent.parentElement
          )
            parent = parent.parentElement
          const bg = luminance(getComputedStyle(parent).backgroundColor)
          samples.push((Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05))
        }
      }
    }
    return [Math.min(...samples), samples.length]
  })
  console.log('Lowest button contrast, samples', ratios)
  expect(ratios[0]).toBeGreaterThan(4.5)
})
