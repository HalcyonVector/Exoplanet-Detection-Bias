import {readFileSync} from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { summarise } from './src/data.ts'

/** Puts the totals the text needs in the page. The full planet list is only for the star map and loads after. */
const summary = {
  name: 'summary',
  transformIndexHtml() {
    const results = JSON.parse(readFileSync(new URL('./public/results.json', import.meta.url), 'utf8'))
    return [{
      tag: 'script',
      attrs: {type: 'application/json', id: 'summary'},
      children: JSON.stringify(summarise(results)).replaceAll('<', '\\u003c'),
      injectTo: 'head' as const,
    }]
  },
}

// Relative paths, so the build works under the GitHub Pages project folder.
export default defineConfig({
  base: './',
  plugins: [react(), summary],
  ssr: {noExternal: [/^@astryxdesign/, /^@stylexjs/]},
})
