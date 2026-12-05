import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

// Test the real screen components in Electron, using synthetic tracks only.
// No account, network request, or user profile is used.
const work = mkdtempSync(join(tmpdir(), 'duet-find-test-'))
await build({
  entryPoints: ['scripts/test-find.fixture.tsx'],
  bundle: true,
  outfile: join(work, 'fixture.js'),
  jsx: 'automatic',
  loader: { '.png': 'file', '.woff2': 'file' },
  define: { 'process.env.NODE_ENV': '"production"' }
})
writeFileSync(join(work, 'index.html'), '<!doctype html><html lang="ru"><head><meta charset="utf-8"><link rel="stylesheet" href="fixture.css"></head><body><div id="root"></div><script src="fixture.js"></script></body></html>')
const env = { ...process.env, DUET_FIND_TEST_DIR: work }
delete env.ELECTRON_RUN_AS_NODE
const child = spawn(createRequire(import.meta.url)('electron'), [resolve('scripts/test-find.electron.cjs')], { env, stdio: 'inherit' })
const timeout = setTimeout(() => { child.kill(); process.exitCode = 1 }, 60_000)
child.on('exit', (code) => { clearTimeout(timeout); process.exitCode = code ?? 1 })
