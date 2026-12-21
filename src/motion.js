export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
export const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x))
export const nearestAngle = (from, to) => from + ((((to - from) % 360) + 540) % 360) - 180
export function follow(a, b, rate, delta, epsilon) {
  const next = b + (a - b) * Math.exp(-rate * delta)
  return Math.abs(next - b) < epsilon ? b : next
}
// Tangents use a monotone cubic with flat extrema so reversing direction
// retraces the same path. Interpolate optical distance logarithmically.
export function interpolate(poses, position) {
  const end = poses.length - 1
  const p = clamp(position, 0, end),
    i = Math.min(Math.floor(p), end - 1)
  const u = p - i,
    v = 1 - u
  const tangent = (x, y) => (x * y <= 0 ? 0 : (2 * x * y) / (x + y))
  const view = {}
  for (const field of ['span', 'y', 'azimuth', 'elevation']) {
    const read = (i) => (field === 'span' ? Math.log(poses[i].span) : poses[i][field])
    const a = read(i),
      b = read(i + 1)
    const m = i === 0 ? 0 : tangent(a - read(i - 1), b - a)
    const n = i + 1 === end ? 0 : tangent(b - a, read(i + 2) - b)
    const value = (1 + 2 * u) * v * v * a + u * v * v * m + (1 + 2 * v) * u * u * b - v * u * u * n
    view[field] = field === 'span' ? Math.exp(value) : value
  }
  return view
}
