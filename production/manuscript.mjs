import { sections, title, standfirst, notes } from '../src/feature.mjs'
import { writeFileSync } from 'node:fs'
const markdown = [
  '# ' + title,
  '*' + standfirst + '*',
  '![Tokyo Tower at dusk, seen from Hamamatsuchō](public/images/cover-1920.webp)',
  'Photograph by [Kakidai](https://commons.wikimedia.org/wiki/File:Tokyo_Tower_Afterglow.JPG), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0). Resized and encoded in WebP.',
  ...Object.entries(sections).flatMap(([id, s]) => [
    '## ' + s.title,
    ...s.paragraphs.map((p) => p.replace(/\[(\d+)\]/g, '[^$1]')),
  ]),
  '## Notes and further reading',
  ...notes.map(
    ([label, ...links], index) =>
      '[^' +
      (index + 1) +
      ']: ' +
      label +
      '. ' +
      links.map(([t, url]) => '[' + t + '](' + url + ')').join(' · ') +
      '.'
  ),
  'Independent architectural essay. [Photography credits](PHOTOS.md) · [Interactive edition and model](README.md)',
].join('\n\n')
writeFileSync('TOKYO-TOWER.md', markdown + '\n')
