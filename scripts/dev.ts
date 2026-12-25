import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { ROOT } from './lib/scope.ts'

const nuxt = join(ROOT, 'node_modules/nuxt/bin/nuxt.mjs')
spawn(process.execPath, [nuxt, 'dev', '--host', '127.0.0.1', ...process.argv.slice(2)], {
  cwd: ROOT, stdio: 'inherit', env: { ...process.env, NOTES_SCOPE: 'local' },
}).on('exit', code => process.exit(code ?? 0))
