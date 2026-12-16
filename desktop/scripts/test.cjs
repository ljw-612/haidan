'use strict'
const { spawnSync } = require('node:child_process')
const path = require('node:path')
const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
const root = path.resolve(__dirname, '..')
const gallery = process.argv.includes('--gallery')
const focusOnly = process.argv.includes('--focus')
const checks = gallery
  ? [[require('electron'), [path.join(root, 'tests/runtime.cjs'), '--gallery']]]
  : [
      [process.execPath, ['--test', path.join(root, 'tests/focus.test.mjs')]],
      ...(!focusOnly ? [[require('electron'), [path.join(root, 'tests/runtime.cjs')]]] : []),
      [require('electron'), [path.join(root, 'tests/focus-runtime.cjs')]],
    ]
for (const [program, args] of checks) {
  const result = spawnSync(program, args, { env, stdio: 'inherit', timeout: 60000 })
  if (result.error) console.error(result.error)
  if (result.status !== 0) { process.exitCode = 1; break }
}
