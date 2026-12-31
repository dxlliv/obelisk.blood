import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8')

test('Blood manifest, exported functions and bundled WASM agree', async () => {
  const manifest = await read('../core/package.blood')
  const source = await read('../core/lib.blood')
  const pkg = JSON.parse(await read('../package.json'))
  const version = manifest.match(/version:\s*"([^"]+)"/)?.[1]
  assert.equal(version, pkg.version)
  const symbols = [
    ...(manifest.match(/symbols:\s*\[([^\]]*)\]/)?.[1] ?? '').matchAll(/"([^"]+)"/g),
  ].map((m) => m[1])
  const exports = [...source.matchAll(/@export\("([^"]+)"\)/g)].map((m) => m[1])
  assert.ok(symbols.length > 0)
  assert.deepEqual([...symbols].sort(), [...exports].sort())
  const wasm = await WebAssembly.compile(
    await readFile(new URL('../src/obelisk.wasm', import.meta.url)),
  )
  const functions = WebAssembly.Module.exports(wasm)
    .filter((entry) => entry.kind === 'function')
    .map((entry) => entry.name)
  for (const symbol of symbols)
    assert.ok(functions.includes(symbol), 'Missing WASM export: ' + symbol)
})
