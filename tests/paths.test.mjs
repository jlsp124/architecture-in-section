import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { views, ascentIndices, flightPath } from '../src/presets.js'
import { nearestAngle, interpolate, follow, ease } from '../src/motion.js'
import { notes, sections } from '../src/feature.mjs'
import { readFileSync } from 'node:fs'

test('Exponential damping is independent of display rate', () => {
  for (const fps of [30, 60, 90, 120, 144]) {
    let p = 0
    for (let n = 0; n < fps; n++) p = follow(p, 1, 5, 1 / fps, 0)
    assert.ok(Math.abs(p - 1 + Math.exp(-5)) < 1e-11)
  }
})
test('Viewpoint changes take the shorter angular path', () => {
  for (const [a, b] of [
    [1, 359],
    [723, 358],
    [-1110, 15],
    [0, 180],
    [188, 20],
  ]) {
    const n = nearestAngle(a, b)
    assert.ok(Math.abs(n - a) <= 180)
    assert.equal(Math.abs((n - b) % 360), 0)
  }
})
test('Both camera paths are reversible with no overshooting or discontinuities', () => {
  for (const path of [ascentIndices.map((i) => views[i]), [views[0], ...flightPath]]) {
    let prev = interpolate(path, 0)
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i],
        b = path[i + 1]
      for (let frame = 0; frame <= 120; frame++) {
        const p = interpolate(path, i + frame / 120)
        const inverse = interpolate([...path].reverse(), path.length - 1 - i - frame / 120)
        for (const key in p) {
          assert.ok(Math.abs(inverse[key] - p[key]) < 1e-6)
          assert.ok(
            p[key] >= Math.min(a[key], b[key]) - 1e-6 && p[key] <= Math.max(a[key], b[key]) + 1e-6
          )
          assert.ok(Math.abs(prev[key] - p[key]) < 6)
        }
        prev = p
      }
    }
  }
})
test('Mast lift has symmetric easing, endpoints and no step backwards', () => {
  for (let i = 0; i <= 1000; i++) {
    const t = i / 1000
    assert.ok(Math.abs(ease(t) + ease(1 - t) - 1) < 1e-8)
    if (i) assert.ok(ease(t) > ease(t - 0.001))
  }
  assert.equal(ease(0), 0)
  assert.equal(ease(1), 1)
})
test('All editorial references have linked records and the long read is intact', () => {
  const text = Object.values(sections)
    .flatMap((s) => s.paragraphs)
    .join(' ')
  assert.ok(text.split(/\s+/).length >= 1800)
  const cited = new Set(Array.from(text.matchAll(/\[(\d+)\]/g), (m) => +m[1]))
  assert.equal(cited.size, notes.length)
  notes.forEach(([, ...links], i) => {
    assert.ok(cited.has(i + 1))
    assert.ok(links.length)
    for (const [, url] of links) assert.equal(new URL(url).protocol, 'https:')
  })
})
test('Shipping GLB is compressed, dimensioned and has named sections', () => {
  const file = readFileSync('public/model/tokyo.glb')
  assert.equal(file.toString('ascii', 0, 4), 'glTF')
  assert.equal(file.readUInt32LE(8), file.length)
  const json = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)))
  assert.ok(json.extensionsRequired.includes('EXT_meshopt_compression'))
  assert.ok(file.byteLength < 1800000)
  const assemblies = new Set(json.nodes.map((n) => n.extras?.assembly))
  for (const name of ['Ground', 'Legs', 'MainDeck', 'TopDeck', 'Mast', 'Lift', 'Stairs'])
    assert.ok(assemblies.has(name))
  let bottom = Infinity,
    top = -Infinity
  for (const n of json.nodes)
    if (n.mesh !== undefined) {
      const xyz = json.accessors[json.meshes[n.mesh].primitives[0].attributes.POSITION]
      const scale = n.scale[1],
        offset = n.translation[1]
      bottom = Math.min(bottom, xyz.min[1] * scale + offset)
      top = Math.max(top, xyz.max[1] * scale + offset)
    }
  assert.ok(Math.abs(bottom) < 0.01 && Math.abs(top - 333) < 0.01)
})
