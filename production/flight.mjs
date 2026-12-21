/** A clean 30-second plate of the same camera path as Play ascent.
 * No screen capture dependency. Every frame is rendered from the real GLB,
 * with a clock independent of machine speed. ffmpeg must be on PATH.
 */
import { chromium } from '@playwright/test'
import { build } from 'esbuild'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { flightSeconds } from '../src/presets.js'
const draft = process.argv.includes('--proof')
const w = draft ? 960 : 1920,
  h = draft ? 540 : 1080,
  fps = draft ? 4 : 60
const file = draft ? 'work/flight-proof.mp4' : 'release/Tokyo-Tower-Flight.mp4'
mkdirSync('work', { recursive: true })
mkdirSync('release', { recursive: true })
const glb =
  'data:model/gltf-binary;base64,' + readFileSync('public/model/tokyo.glb').toString('base64')
const result = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    import {createWorld} from './src/world.js'
    import {views,flightPath,flightSeconds} from './src/presets.js'
    import {interpolate,clamp,ease} from './src/motion.js'
    const canvas=document.createElement('canvas')
    document.body.append(canvas)
    const world=createWorld(canvas,new AbortController().signal)
    const path=[views[0],...flightPath]
    window.drawShot=async(time,w,h)=>{
      const ctx=await world
      // Short establishing and closing holds without frozen frames.
      const f=clamp((time-1.15)/(flightSeconds-2.7),0,1)
      const view=interpolate(path,f*(path.length-1))
      view.azimuth+=1.5*(time/flightSeconds-.5)
      view.span*=1.064
      const night=ease(clamp((time-21.8)/5.1,0,1))
      ctx.draw({w,h,view,ratio:1,night,summer:0,kind:'film'})
      return canvas.toDataURL('image/jpeg',.975).split(',')[1]
    }
  `,
  },
  format: 'iife',
  bundle: true,
  write: false,
  define: {
    INLINE_MODEL: JSON.stringify(glb),
    'import.meta.env.PROD': 'false',
    'import.meta.env.BASE_URL': '"./"',
  },
})
const browser = await chromium.launch({
  channel: process.env.PW_BROWSER === 'bundled' ? undefined : 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
const ff = spawn(
  'ffmpeg',
  [
    '-nostdin',
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-f',
    'image2pipe',
    '-vcodec',
    'mjpeg',
    '-framerate',
    String(fps),
    '-i',
    'pipe:0',
    '-vf',
    'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-threads',
    '6',
    '-colorspace',
    'bt709',
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709',
    '-preset',
    'fast',
    '-crf',
    '16',
    '-an',
    '-movflags',
    '+faststart',
    '-metadata',
    'title=Tokyo Tower | Architecture in Section',
    file,
  ],
  { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] }
)
const closed = once(ff, 'close')
try {
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  page.on('pageerror', (e) => console.error(e.message))
  await page.addScriptTag({ content: result.outputFiles[0].text })
  for (let i = 0; i < fps * flightSeconds; i++) {
    const frame = await page.evaluate(([t, w, h]) => window.drawShot(t, w, h), [i / fps, w, h])
    if (!ff.stdin.write(Buffer.from(frame, 'base64'))) await once(ff.stdin, 'drain')
    if (i % (fps * 3) === 0) console.log('Rendered', i, 'of', fps * flightSeconds)
  }
} finally {
  ff.stdin.end()
  await browser.close()
}
const [code] = await closed
if (code) throw Error('ffmpeg exited ' + code)
console.log(file)
