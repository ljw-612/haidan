'use strict'
// Capture uses the real renderer, with an isolated profile and no real records.
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

function prepareCapture(app, capturePath) {
  const session = { scheduled: false }
  if (capturePath) {
    session.profile = fs.mkdtempSync(path.join(os.tmpdir(), 'haidan-capture-'))
    app.setPath('userData', session.profile)
    app.once('will-quit', () => fs.rmSync(session.profile, { recursive: true, force: true }))
  }
  return session
}
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
async function scheduleCapture({ window, app, capturePath, demo, exitAfterCapture, session }) {
  if (session.scheduled || !capturePath || !window) return
  session.scheduled = true
  let failed = false
  try {
    for (let i = 0; i < 40; i++) {
      if (await window.webContents.executeJavaScript('Boolean(window.__haidanDebug)').catch(() => false)) break
      if (i === 39) throw new Error('Renderer did not become ready')
      await delay(100)
    }
    await window.webContents.executeJavaScript('window.__haidanDebug.demo(' + JSON.stringify(demo) + ')')
    await delay(['tap', 'dragging', 'settle', 'drinking'].includes(demo) ? 280 : 900)
    const bounds = await window.webContents.executeJavaScript('window.__haidanDebug.bounds()')
    const [w, h] = window.getContentSize()
    const x = Math.max(0, Math.floor(bounds.x - 26)), y = Math.max(0, Math.floor(bounds.y - 26))
    const rect = { x, y, width: Math.min(w - x, Math.ceil(bounds.width + 52)), height: Math.min(h - y, Math.ceil(bounds.height + 52)) }
    const image = await window.webContents.capturePage(rect)
    fs.mkdirSync(path.dirname(capturePath), { recursive: true })
    fs.writeFileSync(capturePath, image.toPNG())
    console.log('captured', capturePath, image.getSize())
  } catch (error) { failed = true; console.error('capture failed:', error) }
  if (exitAfterCapture) app.exit(failed ? 1 : 0)
}
module.exports = { prepareCapture, scheduleCapture }
