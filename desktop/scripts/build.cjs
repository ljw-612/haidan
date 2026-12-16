'use strict'
const path = require('node:path')
const fs = require('node:fs')
const { execFileSync } = require('node:child_process')
;(async () => {
  const { packager } = await import('@electron/packager')
  const root = path.resolve(__dirname, '..')
  const paths = await packager({
    dir: root, out: path.join(root, 'dist'), name: 'Haidan',
    platform: 'darwin', arch: process.arch, overwrite: true,
    icon: path.join(root, 'assets/icon.icns'),
    appBundleId: 'local.haidan.desktop',
    ignore: [/^\/dist($|\/)/, /^\/node_modules($|\/)/, /^\/scripts($|\/)/, /^\/tests($|\/)/, /^\/docs($|\/)/, /^\/(?:package-lock\.json|pnpm-lock\.yaml|README\.md)$/],
    extendInfo: { LSUIElement: true, NSHighResolutionCapable: true },
    afterCopy: [async ({ buildPath }) => {
      await fs.promises.rm(path.join(buildPath, 'node_modules'), { recursive: true, force: true })
    }],
  })
  const target = path.join(paths[0], 'Haidan.app')
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', target], { stdio: 'inherit' })
  execFileSync('codesign', ['--verify', '--deep', '--strict', target], { stdio: 'inherit' })
  console.log('Built:', target)
})().catch(error => { console.error(error); process.exitCode = 1 })
