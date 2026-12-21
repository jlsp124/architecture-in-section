/** Re-encode from the documented Wikimedia Commons renditions.
 * Run once with a directory of properly attributed source files as argument.
 * Ordinary builds use the checked-in WebP files and need no download.
 */
import sharp from 'sharp'
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const dir = process.argv[2]
if (!dir) throw Error('Supply a directory of Commons source files. See PHOTOS.md.')
const photos = JSON.parse(await readFile('src/photos.json', 'utf8'))
await mkdir('public/images', { recursive: true })
for (const [name, p] of Object.entries(photos)) {
  const jpeg = join(dir, p.filename)
  const { width, height } = await sharp(jpeg).metadata()
  if (width !== p.width || height !== p.height) throw Error('Unexpected size for ' + name)
  const sizes = [...new Set([Math.min(width, 800), width])]
  const avif = { cover: 58, foot: 44, stairs: 52, rivets: 53, blue: 55, through: 51, down: 48 }
  for (const pixels of sizes) {
    const file = 'public/images/' + name + '-' + pixels + '.webp'
    const info = await sharp(jpeg)
      .resize({ width: pixels })
      .webp({ quality: name === 'cover' ? 88 : 82, effort: 5 })
      .toFile(file)
    console.log(name, pixels, info.size)
    if (avif[name]) {
      const alt = await sharp(jpeg)
        .resize({ width: pixels })
        .avif({ quality: avif[name], effort: 6 })
        .toFile(file.replace('.webp', '.avif'))
      console.log('AVIF', name, pixels, alt.size)
    }
  }
}
