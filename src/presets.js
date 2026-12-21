// Metres. azimuth and altitude locate the observer, angles in degrees.
// The paths are independent of the text and can be reauthored for a new model.
export const views = [
  { id: 'overall', label: 'Overview', y: 162, span: 382, azimuth: 21, elevation: 6 },
  { id: 'feet', label: 'The arch', y: 40, span: 104, azimuth: 32, elevation: 9 },
  { id: 'aisle', label: 'Open stairs', y: 73, span: 45, azimuth: 48, elevation: -13 },
  { id: 'main', label: 'Main Deck', y: 121.8, span: 54, azimuth: 65, elevation: 12 },
  { id: 'top', label: 'Top Deck', y: 226, span: 34, azimuth: 107, elevation: 6 },
  { id: 'cut', label: 'Deck cutaway', y: 124, span: 39, azimuth: 87, elevation: 8 },
  { id: 'plan', label: 'From above', y: 85, span: 261, azimuth: 90, elevation: 82 },
  { id: 'peak', label: 'The aerial', y: 278, span: 129, azimuth: 136, elevation: 5 },
]
export const ascentIndices = [0, 1, 3, 4, 7]
export const lighting = ['Daylight', 'Winter', 'Summer']

// One take. First a wide descending arc, then a close vertical crossing of
// the braces, a slower look at the antenna and an evening pull-back.
export const flightPath = [
  [119, 249, 13, 7],
  [64, 119, 19, 1],
  [43, 65, 30, -13.7],
  [73, 31, 47, -11],
  [121, 46, 72, 9],
  [165, 39, 91, 4],
  [224, 26, 109, 8],
  [259, 61, 129, 4],
  [274, 158, 145, 6],
  [162, 382, 162, 7],
].map(([y, span, azimuth, elevation]) => ({ y, span, azimuth, elevation }))
export const flightSeconds = 30
