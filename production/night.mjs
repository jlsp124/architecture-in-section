/** Render both lighting treatments as an accessible fallback for static readers. */
import { chromium } from '@playwright/test'
import { build } from 'esbuild'
import sharp from 'sharp'
import { readFileSync } from 'node:fs'

const result = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    import {createWorld} from './src/world.js'
    import {views} from './src/presets.js'
    const canvas=document.createElement('canvas')
    document.body.append(canvas)
    const app=createWorld(canvas,new AbortController().signal)
    window.photo=async summer=>{
      const world=await app
      world.draw({kind:'portrait',w:660,h:1550,ratio:1,
        view:{...views[0],azimuth:29,y:162,elevation:8.5,span:395},night:1,summer})
      return canvas.toDataURL('image/png').split(',')[1]
    }
  `,
  },
  bundle: true,
  format: 'iife',
  write: false,
  define: {
    INLINE_MODEL: JSON.stringify(
      'data:model/gltf-binary;base64,' + readFileSync('public/model/tokyo.glb').toString('base64')
    ),
    'import.meta.env.PROD': 'false',
    'import.meta.env.BASE_URL': '"./"',
  },
})
const browser = await chromium.launch({
  channel: process.env.PW_BROWSER === 'bundled' ? undefined : 'chrome',
  headless: true,
})
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: result.outputFiles[0].text })
  const shots = []
  for (let i = 0; i < 2; i++) {
    const bytes = await page.evaluate((index) => window.photo(index), i)
    shots.push({ input: Buffer.from(bytes, 'base64'), left: i * 663, top: 0 })
  }
  await sharp({ create: { width: 1323, height: 1550, channels: 3, background: '#101525' } })
    .composite(shots)
    .webp({ quality: 82 })
    .toFile('public/images/seasons.webp')
} finally {
  await browser.close()
}
