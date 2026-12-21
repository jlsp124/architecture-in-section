// Art direction for small screens. Keep the very narrow aperture aligned
// with the centre of the two-word title through the tall cover crop.
import sharp from 'sharp'
const root = 'public/images/'
await sharp(root + 'cover-1920.webp')
  .extract({ left: 528, top: 0, width: 880, height: 1485 })
  .avif({ quality: 62, effort: 6 })
  .toFile(root + 'cover-portrait.avif')
for (const [name, width] of Object.entries({ joint: 730, profile: 556, seasons: 744 })) {
  await sharp(root + name + '.webp')
    .resize({ width })
    .webp({ quality: 85 })
    .toFile(root + name + '-small.webp')
}
