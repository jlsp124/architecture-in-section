/* A measured diagram for the static edition. Ground datum and H27 follow
 * Miyaji fig. 1. The illustrated overlap is inferred, not a survey. */
import { writeFileSync } from 'node:fs'
const y = (h) => +(44 + (333 - h) * 4.35).toFixed(2)
const radius = (h) => (h < 270 ? 8.8 : Math.max(3.4, 8.8 - (h - 270) * 0.121))
const ink = '#b5c3ce',
  red = '#ff764c',
  cyan = '#70f2db'
let lines = ''
const path = (d, color = ink, width = 1.3) => {
  lines += '<path d="' + d + '" stroke="' + color + '" stroke-width="' + width + '" />\n'
}
const label = (x, z, copy, color = 'white', size = 18, anchor = 'start') => {
  lines +=
    '<text x="' +
    x +
    '" y="' +
    z +
    '" font-family="Arial,sans-serif" font-size="' +
    size +
    '" text-anchor="' +
    anchor +
    '" stroke="none" fill="' +
    color +
    '">' +
    copy +
    '</text>\n'
}
const left = 93,
  mid = 233
const level = y(252.65)
const foot = y(242)
const tip = y(333)
path(
  'M' +
    left +
    ' ' +
    tip +
    'V' +
    level +
    'M' +
    (left - 7) +
    ' ' +
    tip +
    'H' +
    (mid - 20) +
    'M' +
    (left - 7) +
    ' ' +
    level +
    'H' +
    (mid - 32),
  ink
)
for (const Y of [tip, level]) {
  path('M' + (left - 4) + ' ' + (Y + 6) + 'l8 -12', 'white', 2)
}
lines += '<rect y="193" x="11" width="160" height="44" fill="#222932" stroke="none"/>'
label(left, 222, '80.35 m', 'white', 22, 'middle')
for (let i = 0; i < 4; i++) {
  const yy = level + 35 * i,
    dx = 16 + 1.2 * i
  path(
    `M${mid - dx} ${yy}L${mid + dx + 1.2} ${yy + 35}H${mid - dx - 1.2}L${mid + dx} ${yy}H${mid - dx}L${mid - dx - 1.2} ${yy + 35}M${mid + dx} ${yy}L${mid + dx + 1.2} ${yy + 35}`,
    '#8a9da9',
    1.66
  )
}
path(`M${mid} ${tip}V${y(312.6)}`, red, 3)
for (let i = 0; i < 35; i++) {
  const h = 312.6 - (i * (312.6 - 242)) / 35,
    next = 312.6 - ((i + 1) * (312.6 - 242)) / 35
  const a = radius(h),
    b = radius(next),
    start = y(h),
    end = y(next)
  const hue = h > 252.65 ? (h >= 304 || h < 275 ? red : '#fff3dd') : cyan
  path(
    `M${mid - a} ${start}H${mid + a}L${mid + b} ${end}L${mid - a} ${start}L${mid - b} ${end}L${mid + a} ${start}`,
    hue,
    1.5
  )
}
path(`M${mid} ${level}V${foot}`, cyan, 5)
path(`M${mid + 7} ${tip}H288 M${mid + 16} ${level}H288`, 'white')
path(`M${mid + 13} ${foot}H288`, cyan)
label(299, tip + 6, '333 m')
label(299, tip + 31, 'Aerial tip', ink)
label(299, level + 6, '252.65 m')
label(299, level + 29, 'Frame head', ink)
label(299, foot + 8, '242 m', cyan)
label(299, foot + 32, 'Inferred end', cyan)
label(35, foot + 22, 'Overlap', ink)
label(35, foot + 51, '≈ 11 m', cyan, 27)
path(`M124 ${foot + 40}H153L192 ${(level + foot) / 2}H${mid - 8}`, cyan)
writeFileSync(
  'public/images/section.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 565" fill="none">
<title>Aerial support, drawn in section</title>
<desc>The mast rises 80.35 metres above the head of the frame. Its lower end overlaps the frame by about eleven metres.</desc>
${lines}</svg>\n`
)
