import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { views } from '../src/presets.js'

const cover = '.cover-nav .explore'
const visibleModel = '#viewer .ready canvas'
const waitFrames = (p, n = 3) =>
  p.evaluate(
    (n) =>
      new Promise((resolve) => {
        function tick() {
          if (--n <= 0) resolve()
          else requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      }),
    n
  )
async function start(page) {
  await page.goto('/')
  await page.locator(cover).click()
  await expect(page.locator(visibleModel)).toBeVisible({ timeout: 12000 })
  await waitFrames(page)
}
async function axe(page, name) {
  const res = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  const errors = res.violations.map((rule) => ({
    id: rule.id,
    nodes: rule.nodes.map((n) => [n.target, n.failureSummary]),
  }))
  console.log(
    name,
    'rules passed',
    res.passes.length,
    'manual review',
    res.incomplete.map((rule) => rule.id)
  )
  expect(errors).toEqual([])
}
test('The entire essay, photographs and source notes work without JavaScript', async ({
  browser,
}) => {
  const page = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  })
  try {
    await page.goto('/')
    await expect(page.locator('h1')).toContainText('Tokyo Tower')
    await expect(page.locator('.stop')).toHaveCount(5)
    await expect(page.locator('.stop').last()).toBeVisible()
    await expect(page.locator('.references li')).toHaveCount(17)
    await expect(page.locator(cover)).toBeHidden()
    await page.locator('.cover-nav .menu-link').click()
    await page.locator('#chapters summary').click()
    await expect(page.locator('#chapters ol')).toBeVisible()
    await page.locator('#sources summary').click()
    await expect(page.locator('#note-9')).toContainText('Ohsawa')
    await expect(page.locator('canvas')).toHaveCount(0)
  } finally {
    await page.close()
  }
})
test('Keyboard entry, orbit, paint, lighting, viewpoint, Escape and return', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.locator('.skip')).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(page.locator(cover)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator(visibleModel)).toBeVisible({ timeout: 12000 })
  await expect(page.locator('.close-viewer')).toBeFocused()
  const semantics = await page.locator('#viewer').ariaSnapshot()
  expect(semantics).toContain('Explore Tokyo Tower in 3D')
  expect(semantics).toContain('Viewpoint')
  expect(semantics).toContain('Zoom in')
  await page.keyboard.press('Tab')
  await expect(page.locator('.visual')).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('+')
  for (const id of ['fly', 'bands']) {
    await page.keyboard.press('Tab')
    await expect(page.locator('#' + id)).toBeFocused()
  }
  await page.keyboard.press('Space')
  await expect(page.locator('#bands')).toHaveText(/11 bands/)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('select')).toHaveValue('peak')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Home')
  await expect(page.locator('#viewpoint')).toHaveValue('overall')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  await expect(page.locator('[data-light="1"]')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(page.locator(cover)).toBeFocused()
  expect(await page.evaluate(() => scrollY)).toBe(0)
})
test('Model controls, flight pause, drag takeover and lamp changes keep a single canvas', async ({
  page,
}) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await start(page)
  await page.locator('#fly').click()
  await expect(page.locator('#viewer')).toHaveClass(/flying/)
  await page.waitForTimeout(550)
  await page.locator('#fly').click()
  await expect(page.locator('#fly')).toContainText('Resume')
  await page.locator('#fly').click()
  await page.mouse.move(730, 460)
  await page.mouse.down()
  await page.mouse.move(872, 380, { steps: 6 })
  await page.mouse.up()
  await expect(page.locator('#fly')).toContainText('Play')
  for (const v of views) await page.selectOption('#viewpoint', v.id)
  await page.locator('[data-zoom]').first().click()
  await page.locator('[data-zoom]').last().click()
  await page.locator('#reset-view').click()
  for (const i of [1, 2, 0]) {
    await page.locator('[data-light="' + i + '"]').click()
    await expect(page.locator('[data-light="' + i + '"]')).toHaveAttribute('aria-pressed', 'true')
    await waitFrames(page)
  }
  await page.keyboard.press('Escape')
  await page.locator('.hoist').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await expect(page.locator('.hoist .ready canvas')).toBeVisible()
  await page.locator('#hoist-play').click()
  await page.waitForTimeout(350)
  await page.locator('#hoist-play').click()
  const reading = await page.locator('#lift-height').inputValue()
  expect(+reading).toBeLessThan(8035)
  await page.waitForTimeout(200)
  expect(await page.locator('#lift-height').inputValue()).toEqual(reading)
  await page.locator('#lift-height').focus()
  await page.keyboard.press('Home')
  await expect(page.locator('output')).toHaveText('0.00 m')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('output')).toHaveText('1.00 m')
  await page.keyboard.press('End')
  await expect(page.locator('output')).toHaveText('80.35 m')
  const pos = await page.evaluate(() => scrollY)
  await page.locator('.hoist .explore').click()
  await expect(page.locator(visibleModel)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.hoist .explore')).toBeFocused()
  expect(Math.abs((await page.evaluate(() => scrollY)) - pos)).toBeLessThan(2)
  await page.locator('[data-season="2"]').click()
  await expect(page.locator('.night-view.ready')).toBeVisible()
  await expect(page.locator('[data-season="2"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('canvas')).toHaveCount(1)
  expect(errors).toEqual([])
})
test('Reduced motion uses discrete poses and an instant lift', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await start(page)
  await expect(page.locator('#fly')).toBeHidden()
  await page.keyboard.press('Escape')
  await page.locator('#ascent').evaluate((el) => el.scrollIntoView())
  for (const i of [0, 1, 4, 2, 0]) {
    await page.locator('[data-jump="' + i + '"]').click()
    await expect(page.locator('.stop.show')).toHaveAttribute('data-stop', String(i))
  }
  await page.locator('.ascent-head a').click()
  await expect(page).toHaveURL(/#span$/)
  await page.locator('#hoist-play').click()
  await expect(page.locator('output')).toHaveText('0.00 m')
  await page.locator('#hoist-play').click()
  await expect(page.locator('output')).toHaveText('80.35 m')
})
test('Contents, back, sources, photography and internal destinations', async ({ page }) => {
  await page.goto('/')
  const faults = await page.evaluate(() => {
    const links = Array.from(document.querySelectorAll('a[href^="#"]'), (x) => x.hash.slice(1))
    const ids = Array.from(document.querySelectorAll('[id]'), (x) => x.id)
    return [...ids.filter((x, i) => ids.indexOf(x) !== i), ...links.filter((x) => !ids.includes(x))]
  })
  expect(faults).toEqual([])
  await page.locator('.cover-nav .menu-link').click()
  await page.locator('#menu a[href="#paint"]').click()
  await expect(page).toHaveURL(/#paint$/)
  await expect(page.locator('#menu')).toBeHidden()
  await expect(page.locator('#paint h2')).toBeInViewport()
  await page.locator('#paint .note-ref').first().click()
  await expect(page.locator('#note-9')).toBeInViewport()
  await page.goBack()
  await expect(page).toHaveURL(/#paint$/)
  await page.locator('[data-photo="window"]').click()
  await expect(page.locator('#lightbox')).toBeVisible()
  await expect(page.locator('#large-image')).toHaveAttribute('alt', /Silhouettes/)
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-photo="window"]')).toBeFocused()
  await page.goto('/#credit-stairs')
  await expect(page.locator('#credit-stairs')).toBeInViewport()
  await page.evaluate(async () =>
    Promise.all(
      Array.from(document.querySelectorAll('img[src]'), (i) => {
        i.loading = 'eager'
        return i.decode()
      })
    )
  )
})

for (const failure of ['missing GLB', 'no WebGL']) {
  test('Readable fallback with ' + failure, async ({ page }) => {
    if (failure === 'missing GLB') await page.route('**/*.glb*', (route) => route.abort())
    else
      await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return /^webgl/.test(type) ? null : get.apply(this, [type, ...args])
        }
      })
    await page.goto('/')
    await page.locator(cover).click()
    await expect(page.locator('#model-status')).toContainText('unavailable')
    await expect(page.locator('#viewer img')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('.stop').last()).toBeVisible()
    await expect(page.locator('.hoist-view img')).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(0)
    await expect(page.locator('#model-note')).toContainText('Miyaji')
  })
}
test('Lost graphics context, illustrated standby and recovery', async ({ page }) => {
  await start(page)
  await page.locator(visibleModel).evaluate((c) => {
    window.extension = c.getContext('webgl2').getExtension('WEBGL_lose_context')
    window.extension.loseContext()
  })
  await expect(page.locator('#model-status')).toContainText('paused')
  await expect(page.locator('#viewer img')).toHaveCSS('opacity', '1')
  await page.evaluate(() => window.extension.restoreContext())
  await expect(page.locator(visibleModel)).toBeVisible()
  await expect(page.locator('#model-status')).toBeEmpty()
  await page.locator('[data-light="2"]').click()
  await page.keyboard.press('Escape')
  await expect(page.locator(cover)).toBeFocused()
})
test('Touch drag, two-finger pinch and mobile mast legibility', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  })
  try {
    await start(page)
    const client = await page.context().newCDPSession(page)
    const dispatch = (type, xy) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: xy.map(([x, y], id) => ({ x, y, id })),
      })
    await dispatch('touchStart', [[90, 260]])
    await dispatch('touchMove', [[230, 298]])
    await dispatch('touchEnd', [])
    await dispatch('touchStart', [
      [100, 350],
      [260, 410],
    ])
    await dispatch('touchMove', [
      [54, 262],
      [310, 456],
    ])
    await dispatch('touchEnd', [])
    await page.waitForTimeout(360)
    expect(await page.evaluate(() => scrollY)).toBe(0)
    await page.locator('.close-viewer').tap()
    await page.locator('#lift-study').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await expect(page.locator('.w0')).toBeInViewport()
    await expect(page.locator('#lift-height')).toBeInViewport()
    await page.locator('#hoist-play').tap()
    await expect(page.locator('#hoist-play')).toContainText('Pause')
  } finally {
    await page.close()
  }
})
test('Semantic checks for the feature, menu, active model and its dark mode', async ({ page }) => {
  await page.goto('/')
  await page.evaluate('document.fonts.ready')
  await page.waitForTimeout(1600)
  await axe(page, 'article')
  await page.locator('.cover-nav .menu-link').click()
  await page.waitForTimeout(500)
  await axe(page, 'contents')
  await page.keyboard.press('Escape')
  await page.locator(cover).click()
  await expect(page.locator(visibleModel)).toBeVisible({ timeout: 12000 })
  await axe(page, 'model')
  await page.locator('[data-light="1"]').click()
  await page.waitForTimeout(950)
  await axe(page, 'night')
})
for (const [w, h] of [
  [320, 568],
  [390, 844],
  [430, 932],
  [768, 1024],
  [820, 1180],
  [844, 390],
  [1024, 768],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
]) {
  test('Layout, geometry and mast endpoints at ' + w + ' × ' + h, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await start(page)
    await page.keyboard.press('Escape')
    await page.locator('#lift-study').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await expect(page.locator('.hoist-view.ready')).toBeVisible()
    const issues = await page.evaluate(() => {
      const problems = []
      if (document.documentElement.scrollWidth > innerWidth) problems.push('horizontal overflow')
      const overlaps = (a, b) =>
        a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
      const rect = (s) => document.querySelector(s).getBoundingClientRect()
      const clip = rect('.hoist-view')
      for (const mark of ['.w0', '.w1', '.w2']) {
        const r = rect(mark)
        if (
          r.width <= 0 ||
          r.left < clip.left ||
          r.right > clip.right ||
          r.top < clip.top ||
          r.bottom > clip.bottom
        )
          problems.push(mark + ' beyond figure')
      }
      if (overlaps(rect('.model-note'), rect('.scroll-cue')) && rect('.scroll-cue').width > 0)
        problems.push('ascent footer overlap')
      if (overlaps(rect('.cover-foot p'), rect('.read-story'))) problems.push('cover actions')
      if (rect('.cover-title h1').bottom > rect('.cover-foot p').top)
        problems.push('cover title too deep')
      return problems
    })
    expect(issues).toEqual([])
  })
}
test('The section, its paint comparison and the overhead view can be reached directly', async ({
  page,
}) => {
  await start(page)
  await page.keyboard.press('Escape')
  await page.locator('[data-explore="cut"]').click()
  await expect(page.locator('#viewer .slice-note')).toBeVisible()
  await expect(page.locator('#viewpoint')).toHaveValue('cut')
  await page.locator('#viewpoint').selectOption('plan')
  await expect(page.locator('#viewer .slice-note')).toBeHidden()
  await page.locator('.close-viewer').click()
  await page.locator('[data-explore="paint"]').click()
  await expect(page.locator('#viewpoint')).toHaveValue('peak')
  await expect(page.locator('#bands')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('#bands').click()
  await expect(page.locator('#bands')).toHaveAttribute('aria-pressed', 'false')
})
test('An ordinary GLB is used when the host declines precompressed files', async ({ page }) => {
  const requested = []
  page.on('request', (r) => {
    if (r.url().includes('tokyo.glb')) requested.push(new URL(r.url()).pathname)
  })
  await page.route('**/tokyo.glb.gz', (route) =>
    route.fulfill({ status: 404, body: 'No static gzip support' })
  )
  await start(page)
  expect(requested).toEqual(['/model/tokyo.glb.gz', '/model/tokyo.glb'])
})
test('An already decoded response is not decompressed a second time', async ({ page }) => {
  const requested = []
  page.on('request', (r) => {
    if (r.url().includes('tokyo.glb')) requested.push(new URL(r.url()).pathname)
  })
  await page.route('**/tokyo.glb.gz', (route) =>
    route.fulfill({ status: 200, path: 'public/model/tokyo.glb', contentType: 'model/gltf-binary' })
  )
  await start(page)
  expect(requested).toEqual(['/model/tokyo.glb.gz'])
})
