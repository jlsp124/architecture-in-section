import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { defineConfig } from 'vite'
import { article, reader, menu, icons } from './src/publication.mjs'

// The text, footnotes and model alternatives are HTML before the first request.
export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', strictPort: true, port: 5180 },
  preview: { host: '127.0.0.1', strictPort: true, port: 4180 },
  plugins: [
    {
      name: 'print-edition',
      generateBundle() {
        // A static host need not know how to compress GLBs. Keep the standard
        // model alongside this stream for editors and older clients.
        this.emitFile({
          type: 'asset',
          fileName: 'model/tokyo.glb.gz',
          source: gzipSync(readFileSync('public/model/tokyo.glb'), { level: 9 }),
        })
      },
      transformIndexHtml: {
        order: 'pre',
        handler: (html) =>
          html
            .replace('<!--ICON-SET-->', icons)
            .replace('<!--FEATURE-->', article())
            .replace('<!--CONTENTS-->', menu())
            .replace('<!--VIEWER-->', reader()),
      },
    },
  ],
  build: {
    target: 'es2022',
    assetsInlineLimit: 2048,
    // Keep Three's stable vendor code cacheable when a scene changes.
    rolldownOptions: {
      output: {
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            { name: 'geometry', test: /three[\\/]build[\\/]three\.core\.js$/ },
            { name: 'renderer', test: /three[\\/]build[\\/]three\.module\.js$/ },
            { name: 'model-loader', test: /three[\\/]examples[\\/]jsm[\\/]/ },
          ],
        },
      },
    },
  },
})
