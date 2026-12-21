import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
await mkdir('public/images', { recursive: true })
for (const [id, width] of Object.entries({
  profile: 860,
  arch: 1440,
  deck: 1200,
  crown: 820,
  joint: 1200,
})) {
  const result = await sharp('production/renders/' + id + '.png')
    .resize({ width })
    .webp({ quality: 89, alphaQuality: 95 })
    .toFile('public/images/' + id + '.webp')
  console.log(id, result.width, result.height, result.size)
}
