import './reading.js'
import { views, ascentIndices, flightPath, flightSeconds } from './presets.js'
import { interpolate, clamp, ease, follow, nearestAngle } from './motion.js'

const $ = (selector) => document.querySelector(selector)
const $$ = (selector) => [...document.querySelectorAll(selector)]
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const portrait = matchMedia(
  '(max-width: 760px) and (orientation: portrait), (max-width: 760px) and (min-height: 641px)'
)
const viewer = $('#viewer'),
  canvas = document.createElement('canvas')
const ascent = $('#ascent'),
  hoist = $('.hoist'),
  night = $('#night')
const scenes = { ascent, hoist, night }
const stages = Object.fromEntries($$('[data-stage]').map((el) => [el.dataset.stage, el]))
const status = $('#model-status')
const stops = $$('.stop'),
  jumpers = $$('[data-jump]')
const range = $('#lift-height'),
  select = $('#viewpoint'),
  play = $('#hoist-play')
const abort = new AbortController()
const mobile = () => matchMedia('(max-width: 760px)').matches
const peakHeight = 80.35
canvas.className = 'tower'
canvas.setAttribute('aria-hidden', 'true')

let loading,
  world,
  failed = false,
  contextLost = false,
  focusStage = null,
  attached = null
let userCamera = { ...views[0] },
  cameraGoal = { ...views[0] }
let frame = 0,
  lastFrame = 0,
  step = -1,
  percent = 0,
  target = 0
let lightingMode = 0,
  season = 1,
  brightness = 0,
  silver = 0,
  paint = 0,
  paintGoal = 0
let autoStart = null,
  paused = false,
  slowFrames = 0,
  quality = 1
let currentIndex = 0,
  dirty = true,
  width = 0,
  height = 0
let slice = 0
let wasMotion = false
const fly = $('#fly')
const shotName = $('.flight-caption')
const sequence = [
  'Tokyo Tower',
  'Approach',
  'The four feet',
  'Under the arch',
  'The open stair',
  'Main Deck',
  'Above the Main Deck',
  'Top Deck',
  'The antenna arrays',
  'The aerial',
  'Winter light',
]
let flying = false,
  elapsed = 0,
  tick = 0,
  journey = null
function tourLabel() {
  viewer.classList.toggle('flying', flying)
  const text = flying ? 'Pause ascent' : journey ? 'Resume ascent' : 'Play ascent'
  if (fly.title !== text) {
    fly.title = text
    fly.querySelector('use').setAttribute('href', flying ? '#pause' : '#play')
    fly.querySelector('span').textContent = text
  }
  const remaining = '0:' + String(Math.ceil(flightSeconds - elapsed)).padStart(2, '0')
  if (fly.querySelector('small').textContent !== remaining)
    fly.querySelector('small').textContent = remaining
  fly.style.setProperty('--flight', (elapsed / flightSeconds) * 100 + '%')
}
function pauseTour() {
  flying = false
  tick = 0
  tourLabel()
}
function leaveTour() {
  if (!journey) return
  journey = null
  elapsed = 0
  pauseTour()
}
function flightFrame(time) {
  elapsed = Math.min(flightSeconds, elapsed + (tick ? Math.min(110, time - tick) / 1000 : 0))
  tick = time
  const position = (elapsed / flightSeconds) * (journey.length - 1)
  const view = interpolate(journey, position)
  const shot = Math.round(position)
  if (shotName.textContent !== sequence[shot]) shotName.textContent = sequence[shot]
  const i = [0, 0, 1, 1, 2, 3, 3, 4, 7, 7, 0][shot]
  if (currentIndex !== i) {
    currentIndex = i
    select.value = views[i].id
  }
  userCamera = { ...view }
  cameraGoal = { ...view }
  if (elapsed >= 24 && lightingMode !== 1) changeLight(1)
  if (elapsed >= flightSeconds) leaveTour()
  else tourLabel()
}
fly.addEventListener('click', () => {
  if (flying) {
    pauseTour()
    return
  }
  viewer.classList.remove('cutaway')
  if (!journey) {
    const start = { ...userCamera }
    const heading = nearestAngle(start.azimuth, flightPath[0].azimuth) - flightPath[0].azimuth
    const path = flightPath.map((v) => ({ ...v, azimuth: v.azimuth + heading }))
    // If the user has already climbed, depart from that exact camera.
    if (start.y > 220 || start.span < 85)
      path[0] = {
        y: 147,
        span: 205,
        azimuth: (start.azimuth + path[1].azimuth) * 0.5,
        elevation: 11,
      }
    journey = [start, ...path]
    elapsed = 0
    changeLight(0)
    paintGoal = 0
    updateBands()
  }
  tick = 0
  flying = true
  if (!elapsed) shotName.textContent = sequence[0]
  tourLabel()
  drawSoon()
})
const stageSizes = new ResizeObserver(() => {
  dirty = true
  synchronise()
})
for (const el of Object.values(stages)) stageSizes.observe(el)
function markLive(active) {
  for (const section of Object.values(scenes)) section.classList.toggle('live', active)
}
function explainFallback() {
  failed = true
  markLive(false)
  document.documentElement.classList.add('no-model')
  status.textContent = 'Interactive 3D is unavailable. This still shows the full tower.'
  stages.viewer.setAttribute('aria-label', 'Static view of Tokyo Tower')
  if (attached) attached.classList.remove('ready')
  leaveTour()
  canvas.remove()
  pauseLift()
}
async function load() {
  if (failed || world) return
  if (!loading)
    loading = (async () => {
      try {
        const { createWorld } = await import('./world.js')
        world = await createWorld(canvas, abort.signal)
        if (abort.signal.aborted) {
          world.dispose()
          return
        }
        status.textContent = ''
        markLive(true)
        dirty = true
        synchronise(true)
      } catch (e) {
        if (abort.signal.aborted) return
        console.warn('Showing illustrated edition.', e)
        explainFallback()
      }
    })()
  return loading
}
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  contextLost = true
  if (flying) pauseTour()
  canvas.style.visibility = 'hidden'
  if (attached) attached.classList.remove('ready')
  status.textContent = '3D paused while graphics recover.'
  pauseLift()
})
canvas.addEventListener('webglcontextrestored', () => {
  contextLost = false
  status.textContent = ''
  dirty = true
  requestAnimationFrame(() => synchronise(true))
})

function drawSoon() {
  if (!frame && !failed && focusStage && !contextLost && world && !document.hidden) {
    frame = requestAnimationFrame(paintScene)
  }
}
function scrollState() {
  const rect = ascent.getBoundingClientRect()
  return clamp(-rect.top / Math.max(1, rect.height - ascent.firstElementChild.offsetHeight), 0, 1)
}
function synchronise(jump = false) {
  if (failed || document.hidden) return
  let next = null
  if (viewer.open) next = 'viewer'
  else if (!document.querySelector('dialog[open]')) {
    for (const [kind, section] of Object.entries(scenes)) {
      const { top, bottom } = section.getBoundingClientRect()
      if (bottom > 0 && top < innerHeight) {
        next = kind
        break
      }
    }
  }
  if (next === 'ascent') {
    target = scrollState()
    if (target > 0.014 && !ascent.classList.contains('started')) ascent.classList.add('started')
  }
  if (next !== 'viewer' && flying) pauseTour()
  if (next !== 'hoist' && autoStart !== null) pauseLift()
  if (!next) {
    focusStage = null
    lastFrame = 0
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    return
  }
  if (next !== focusStage || jump) {
    focusStage = next
    dirty = true
    lastFrame = 0
    percent = target
    const mode = next === 'night' ? season : next === 'viewer' ? lightingMode : 0
    brightness = +(mode !== 0)
    silver = +(mode === 2)
  }
  if (!world) load()
  drawSoon()
}
let pending = false
function queueScroll() {
  if (pending) return
  pending = true
  requestAnimationFrame(() => {
    pending = false
    synchronise()
  })
}
addEventListener('scroll', queueScroll, { passive: true })
addEventListener(
  'resize',
  () => {
    dirty = true
    queueScroll()
  },
  { passive: true }
)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (flying) pauseTour()
    if (autoStart !== null) pauseLift()
    if (frame) cancelAnimationFrame(frame)
    frame = 0
  } else synchronise(true)
})
for (const d of $$('dialog')) d.addEventListener('close', () => synchronise(true))
new MutationObserver(() => synchronise(true)).observe(document.body, {
  subtree: true,
  attributes: true,
  attributeFilter: ['open'],
})

function announceStep(next) {
  if (next === step) return
  step = next
  $('.stop-count').textContent = step + 1 + ' of ' + stops.length
  for (const [j, node] of stops.entries()) {
    node.classList.toggle('show', j === step)
  }
  for (const el of jumpers) el.setAttribute('aria-current', String(+el.dataset.jump === step))
}
function jumpTo(index) {
  if (!ascent.classList.contains('live')) return
  const distance = ascent.offsetHeight - ascent.firstElementChild.offsetHeight
  // Only direct navigation moves the document. Wheel/touch scrolling stays native.
  scrollTo({
    top: ascent.offsetTop + (distance * index) / (stops.length - 1),
    behavior: reduced.matches ? 'instant' : 'smooth',
  })
}
for (const b of jumpers) b.addEventListener('click', () => jumpTo(+b.dataset.jump))

const motionKeys = ['azimuth', 'elevation', 'y', 'span']
function paintScene(time) {
  frame = 0
  if (!world || !focusStage || failed || contextLost || document.hidden) return
  const dt = lastFrame ? Math.min(0.09, (time - lastFrame) / 1000) : 1 / 60
  lastFrame = time
  const host = stages[focusStage]
  const changed = host !== attached
  if (changed) {
    attached?.classList.remove('ready')
    host.append(canvas)
    attached = host
    dirty = true
  }
  if (dirty) {
    width = host.clientWidth
    height = host.clientHeight
    dirty = false
  }
  if (!width || !height) return
  let view,
    offset = 0,
    moving = false,
    mode = 0
  const narrow = portrait.matches
  const converge = (a, b, rate, epsilon) => {
    const n = reduced.matches ? b : follow(a, b, rate, dt, epsilon)
    if (n !== b) moving = true
    return n
  }
  if (focusStage === 'ascent') {
    const gap = target - percent
    // A sudden wheel reversal accelerates convergence without a discontinuity.
    const rate = 14 + Math.min(14, Math.abs(gap) * 17)
    percent = converge(percent, target, rate, 0.00004)
    const progress = percent * (stops.length - 1)
    announceStep(Math.round(progress))
    view = interpolate(
      ascentIndices.map((i) => views[i]),
      reduced.matches ? step : progress
    )
    if (narrow) {
      const grow = clamp((1.2 * height) / width, 1, 2.1)
      view.span *= 1.1 + (grow - 1) * Math.min(1, progress * 1.1) * 0.55
    } else if (width / height < 1.22) {
      view.span *= clamp((1.15 * height) / width, 1, 1.67)
    }
  } else if (focusStage === 'viewer') {
    if (flying) {
      flightFrame(time)
      moving = true
    }
    for (const k of motionKeys)
      userCamera[k] = converge(userCamera[k], cameraGoal[k], pointers.size ? 32 : 10, 0.011)
    paint = converge(paint, paintGoal, 9, 0.002)
    slice = converge(slice, +(views[currentIndex].id === 'cut' && !journey), 5.6, 0.001)
    view = { ...userCamera }
    if (narrow) view.span *= clamp((height / width) * 0.78, 1, 1.6)
    else view.span *= height < 580 ? 1.28 : 1.16
    mode = lightingMode
  } else if (focusStage === 'night') {
    mode = season
    view = { ...views[0], azimuth: 29, y: 162, elevation: 8.5, span: narrow ? 395 : 398 }
  } else {
    if (autoStart !== null) {
      const f = clamp((time - autoStart) / 4800, 0, 1)
      range.value = String(Math.round(8035 * ease(f)))
      updateLift()
      if (f < 1) moving = true
      else pauseLift(true)
    }
    offset = Number(range.value) / 100 - peakHeight
    view = {
      ...views.at(-1),
      y: 277 + offset * 0.79,
      span: narrow ? 145 : 139,
      azimuth: 24,
      elevation: 2,
    }
  }
  brightness = converge(brightness, +(mode !== 0), flying ? 1.04 : 7, 0.002)
  silver = converge(silver, +(mode === 2), 7, 0.002)
  if (moving && wasMotion && dt > 0.027) slowFrames++
  if (slowFrames > 6) {
    quality = Math.max(0.64, quality * 0.85)
    slowFrames = 0
  }
  wasMotion = moving
  const dpr = Math.min(
    devicePixelRatio || 1,
    mobile() ? 2 : 1.65,
    Math.sqrt(2600000 / (width * height))
  )
  try {
    const guides = world.draw({
      w: width,
      h: height,
      ratio: dpr * (moving ? quality : 1),
      view,
      night: brightness,
      summer: silver,
      kind: focusStage,
      offset,
      coat: focusStage === 'viewer' ? paint : 0,
      slice: focusStage === 'viewer' ? slice : 0,
      portrait: narrow,
    })
    if (guides) positionGuides(guides, width, height)
    if (!host.classList.contains('ready')) {
      canvas.style.visibility = 'visible'
      host.classList.add('ready')
    }
    if (moving) drawSoon()
    else lastFrame = 0
  } catch (error) {
    console.warn('Drawing failed. The illustrated edition remains accessible.', error)
    explainFallback()
  }
}

// Lift model. The cyan part is the length which remains overlapped when seated.
const guides = ['Aerial tip', 'Frame head', 'Inserted end'].map((text, i) => {
  const el = document.createElement('span')
  el.className = 'witness w' + i
  el.textContent = text
  el.setAttribute('aria-hidden', 'true')
  stages.hoist.append(el)
  return el
})
function positionGuides(positions, w, h) {
  positions.forEach((p, i) => {
    const x = p.x * w + (i === 1 ? -1 : 1) * w * (portrait.matches ? 0.101 : 0.061)
    const y = p.y * h
    guides[i].style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)'
    guides[i].hidden = y < 8 || y > h - 16
  })
}
function updateLift() {
  const meters = (Number(range.value) / 100).toFixed(2)
  $('output[for="lift-height"]').value = meters + ' m'
  range.setAttribute('aria-valuetext', meters + ' metres above the frame')
}
function pauseLift(finished = false) {
  if (autoStart === null) return
  autoStart = null
  paused = !finished
  play.querySelector('use').setAttribute('href', '#play')
  play.querySelector('span').textContent = finished ? 'Replay lift' : 'Resume lift'
}
play.addEventListener('click', () => {
  if (autoStart !== null) {
    pauseLift()
    return
  }
  if (reduced.matches) {
    range.value = +range.value === 8035 ? '0' : '8035'
    play.querySelector('span').textContent = +range.value === 8035 ? 'Lower mast' : 'Raise mast'
    updateLift()
    drawSoon()
    return
  }
  if (!paused || +range.value >= 8035) range.value = '0'
  const f = +range.value / 8035
  autoStart = performance.now() - 4800 * (f < 0.5 ? Math.sqrt(f / 2) : 1 - Math.sqrt((1 - f) / 2))
  paused = false
  play.querySelector('span').textContent = 'Pause lift'
  play.querySelector('use').setAttribute('href', '#pause')
  drawSoon()
})
range.addEventListener('keydown', (event) => {
  const deltas = { ArrowRight: 100, ArrowLeft: -100, ArrowUp: 100, ArrowDown: -100 }
  if (event.key in deltas && !event.shiftKey) {
    event.preventDefault()
    range.value = String(Number(range.value) + deltas[event.key])
    range.dispatchEvent(new Event('input'))
  }
})
range.addEventListener('input', () => {
  pauseLift()
  paused = true
  play.querySelector('span').textContent = reduced.matches
    ? +range.value === 8035
      ? 'Lower mast'
      : 'Raise mast'
    : +range.value === 8035
      ? 'Replay lift'
      : 'Resume lift'
  updateLift()
  drawSoon()
})
function preferMotion() {
  if (reduced.matches) leaveTour()
  pauseLift()
  if (reduced.matches)
    play.querySelector('span').textContent = +range.value === 8035 ? 'Lower mast' : 'Raise mast'
  else play.querySelector('span').textContent = paused ? 'Resume lift' : 'Replay lift'
  synchronise(true)
}
reduced.addEventListener('change', preferMotion)
for (const el of $$('[data-season]')) {
  el.addEventListener('click', () => {
    season = +el.dataset.season
    for (const b of $$('[data-season]')) b.setAttribute('aria-pressed', String(b === el))
    drawSoon()
  })
}

// The dialog borrows the same canvas. Zoom and spin never affect page scroll.
function resetPose(index, immediate = false) {
  leaveTour()
  currentIndex = (index + views.length) % views.length
  cameraGoal = { ...views[currentIndex] }
  cameraGoal.azimuth = nearestAngle(userCamera.azimuth, cameraGoal.azimuth)
  select.value = cameraGoal.id
  viewer.classList.toggle('cutaway', views[currentIndex].id === 'cut')
  if (immediate) {
    userCamera = { ...cameraGoal }
    slice = +(views[currentIndex].id === 'cut')
  }
  drawSoon()
}
function changeLight(i) {
  lightingMode = i
  for (const b of $$('[data-light]')) b.setAttribute('aria-pressed', String(+b.dataset.light === i))
  viewer.classList.toggle('night', i !== 0)
  drawSoon()
}
for (const el of $$('[data-explore]'))
  el.addEventListener('click', () => {
    if (failed) return
    const id = el.dataset.explore
    const index =
      id === 'active'
        ? ascentIndices[Math.max(step, 0)]
        : id === 'paint'
          ? 7
          : views.findIndex((v) => v.id === id)
    resetPose(Math.max(0, index), true)
    changeLight(id === 'night' ? season : 0)
    paintGoal = paint = +(id === 'paint')
    updateBands()
    status.textContent = world ? '' : 'Preparing the 3D view…'
    viewer.showModal()
    synchronise(true)
  })
for (const b of $$('[data-light]'))
  b.addEventListener('click', () => {
    leaveTour()
    changeLight(+b.dataset.light)
  })
for (const b of $$('[data-move]'))
  b.addEventListener('click', () => resetPose(currentIndex + Number(b.dataset.move)))
select.addEventListener('change', () => resetPose(select.selectedIndex))
$('#reset-view').addEventListener('click', () => resetPose(currentIndex))
function updateBands() {
  const toggle = $('#bands')
  toggle.setAttribute(
    'aria-label',
    paintGoal
      ? '1958 · 11 bands. Show today’s paint scheme'
      : 'Today · 7 bands. Compare the 1958 paint scheme'
  )
  toggle.setAttribute('aria-pressed', String(Boolean(paintGoal)))
  toggle.querySelector('span').textContent = paintGoal ? '1958 · 11 bands' : 'Today · 7 bands'
}
$('#bands').addEventListener('click', () => {
  leaveTour()
  paintGoal = 1 - paintGoal
  if (lightingMode) changeLight(0)
  if (![0, 4, 7].includes(currentIndex)) resetPose(0)
  updateBands()
  drawSoon()
})

const stage = stages.viewer
const pointers = new Map()
function zoomBy(factor) {
  leaveTour()
  // Avoid moving through the truss at low viewpoints.
  const minSpan = [68, 43, 24, 18, 10, 18, 204, 7][currentIndex]
  cameraGoal.span = clamp(cameraGoal.span * factor, minSpan, 470)
  limitElevation()
  drawSoon()
}
function limitElevation() {
  const radians =
    ((cameraGoal.y - 3) * 2 * Math.tan((16 * Math.PI) / 180)) /
    (cameraGoal.span * (portrait.matches ? 1.6 : 1))
  cameraGoal.elevation = clamp(
    cameraGoal.elevation,
    -Math.min(66, (Math.asin(Math.min(1, radians)) * 180) / Math.PI),
    86
  )
}
function orbit(x, y) {
  leaveTour()
  cameraGoal.azimuth += x
  cameraGoal.elevation += y
  limitElevation()
  drawSoon()
}
for (const b of $$('[data-zoom]')) b.addEventListener('click', () => zoomBy(+b.dataset.zoom))
stage.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    zoomBy(Math.exp(clamp(e.deltaY * (e.deltaMode ? 0.04 : 0.00175), -0.35, 0.35)))
  },
  { passive: false }
)
stage.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return
  leaveTour()
  stage.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, [e.clientX, e.clientY])
})
function pinch() {
  const [[a, b], [c, d]] = pointers.values()
  return Math.hypot(c - a, d - b)
}
stage.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId)) return
  const [x, y] = pointers.get(e.pointerId)
  const before = pointers.size === 2 ? pinch() : 0
  pointers.set(e.pointerId, [e.clientX, e.clientY])
  if (pointers.size === 1) orbit((x - e.clientX) * 0.32, (e.clientY - y) * 0.21)
  if (pointers.size === 2 && before > 4) zoomBy(clamp(before / Math.max(4, pinch()), 0.75, 1.33))
})
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  stage.addEventListener(event, (e) => pointers.delete(e.pointerId))
}
viewer.addEventListener('close', () => {
  pointers.clear()
  leaveTour()
})
viewer.addEventListener('keydown', (e) => {
  if (e.target === select || e.metaKey || e.ctrlKey || e.altKey) return
  const keys = {
    ArrowUp: () => orbit(0, 5),
    ArrowDown: () => orbit(0, -5),
    ArrowLeft: () => orbit(-10, 0),
    ArrowRight: () => orbit(10, 0),
    '+': () => zoomBy(0.82),
    '=': () => zoomBy(0.82),
    '-': () => zoomBy(1.22),
    Home: () => resetPose(currentIndex),
  }
  const act = keys[e.key]
  if (act) {
    act()
    e.preventDefault()
  }
})
// Near-article preloading. A reduced-data reader loads it only on reaching a figure.
const preload = new IntersectionObserver(
  (entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return
    preload.disconnect()
    load()
  },
  { rootMargin: navigator.connection?.saveData ? '0px' : '1250px 0px' }
)
preload.observe(ascent)
for (const b of $$('[data-explore]')) {
  b.addEventListener('pointerenter', load, { once: true })
  b.addEventListener('focus', load, { once: true })
}
addEventListener('pagehide', (event) => {
  if (event.persisted) return
  abort.abort()
  stageSizes.disconnect()
  preload.disconnect()
  world?.dispose()
})
addEventListener('pageshow', () => synchronise(true))
preferMotion()
updateLift()
