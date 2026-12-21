/** Generate a one-file reader from the same website. No server, service worker
 * or remote asset fetches. All source and licence links remain ordinary URLs.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { extname, join } from 'node:path'
import { build } from 'esbuild'

const types = {
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
}
function data(file) {
  if (!types[extname(file)]) throw Error('Unsupported embedded asset ' + file)
  return 'data:' + types[extname(file)] + ';base64,' + readFileSync(file).toString('base64')
}
const read = (file) => readFileSync(file, 'utf8')
let page = read('dist/index.html')
const sheet = page.match(/<link rel="stylesheet" crossorigin href="([^"]+)">/)
if (!sheet) throw Error('Missing compiled stylesheet')
const style = read(join('dist', sheet[1])).replace(
  /url\(["']?([^"')]+)["']?\)/g,
  (_, uri) => 'url("' + data(join('dist/assets', uri)) + '")'
)
const script = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  target: 'es2022',
  legalComments: 'inline',
  define: {
    INLINE_MODEL: JSON.stringify(data('dist/model/tokyo.glb')),
    'import.meta.env.PROD': 'false',
    'import.meta.env.BASE_URL': '"./"',
  },
})
const licences = [
  'fonts/newsreader-OFL.txt',
  'fonts/dm-sans-OFL.txt',
  'fonts/noto-serif-jp-OFL.txt',
  'three-LICENSE.txt',
  'meshoptimizer-LICENSE.txt',
]
  .map((n) => read('dist/' + n))
  .join('\n\n')
  .replaceAll('</', '<\\/')
page = page
  .replace(/<script type="module"[^>]*><\/script>/g, '')
  .replace(/<link rel="(?:modulepreload|preload)"[^>]*>/g, '')
  .replace(sheet[0], () => '<style>' + style + '</style>')
  .replace(/<source type="image\/avif"[^>]*>/g, '')
  .replace(/\s+srcset="[^"]+"/g, '')
  .replace(/(src|content|href)="\.\/(images\/[^"]+\.(?:webp|svg)|mark.svg)"/g, (_, attr, uri) => {
    // Enlarged photographs use the already embedded source.
    if (attr === 'href' && uri.startsWith('images/')) return 'href="#credits" data-local-image'
    return attr + '="' + data('dist/' + uri) + '"'
  })
  .replace(
    '</body>',
    () => `<script type="text/plain" id="licences">${licences}</script>
    <script>
    document.querySelectorAll('[data-local-image]').forEach(a=>{a.href=a.querySelector('img').src});
    ${script.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}
    </script></body>`
  )
mkdirSync('release', { recursive: true })
writeFileSync('release/Tokyo-Tower.html', page)
console.log('Standalone HTML,', Buffer.byteLength(page), 'bytes')
