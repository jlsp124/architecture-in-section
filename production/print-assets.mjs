// Compact, high-resolution JPEG streams for ReportLab. Images are placed and
// clipped in PDF coordinates, preserving the aspect ratio of every source.
import sharp from 'sharp'
import { readFileSync, mkdirSync } from 'node:fs'
const photos = JSON.parse(readFileSync('src/photos.json', 'utf8'))
mkdirSync('work/print', { recursive: true })
for (const n of [
  'cover',
  'foot',
  'city',
  'stairs',
  'through',
  'rivets',
  'window',
  'horizon',
  'blue',
  'seasons',
  'profile',
  'deck',
  'joint',
]) {
  const path = photos[n]
    ? 'public/images/' + n + '-' + photos[n].width + '.webp'
    : n === 'seasons'
      ? 'public/images/seasons.webp'
      : 'production/renders/' + n + '.png'
  await sharp(path)
    .resize({ width: 2048, withoutEnlargement: true })
    .flatten({ background: '#faf9f5' })
    .jpeg({ quality: 91, chromaSubsampling: '4:4:4' })
    .toFile('work/print/' + n + '.jpg')
}
