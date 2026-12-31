import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve('.output/public')
const errors = []
for (const route of [
  'index.html',
  'docs/index.html',
  'changelog/index.html',
  'benchmarks/index.html',
]) {
  const file = resolve(root, route)
  if (!existsSync(file)) {
    errors.push('Missing ' + route)
    continue
  }
  const html = readFileSync(file, 'utf8')
  for (const [label, pattern] of [
    ['title', /<title>[^<]+<\/title>/i],
    ['description', /<meta[^>]+name="description"[^>]+content="[^"]+"/i],
    ['canonical', /<link[^>]+rel="canonical"[^>]+href="https?:\/\//i],
    ['heading', /<h1(?:\s|>)/i],
  ])
    if (!pattern.test(html)) errors.push(route + ': missing ' + label)
}
for (const asset of [
  'sitemap.xml',
  'robots.txt',
  'llms.txt',
  'og.png',
  'blood/css/home.css',
  'blood-favicon.svg',
]) {
  if (!existsSync(resolve(root, asset))) errors.push('Missing ' + asset)
}
if (errors.length) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else console.log('Nuxt static routes, SEO metadata and assets verified.')
