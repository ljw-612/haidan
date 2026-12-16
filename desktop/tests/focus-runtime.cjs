'use strict'
const { app, BrowserWindow } = require('electron')
const assert = require('node:assert/strict')
const fs = require('node:fs'), os = require('node:os'), path = require('node:path')
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'haidan-focus-test-')))
const errors = [], notifications = []
let focusWindow
app.on('browser-window-created', (_event, win) => {
  focusWindow = win
  win.webContents.on('console-message', details => { if (details.level === 'error') errors.push(details.message) })
})
require('../src/main/index.cjs')
// Observe notifications without sending actual operating-system notifications.
const { ipcMain } = require('electron')
ipcMain.removeAllListeners('haidan:notify')
ipcMain.on('haidan:notify', (_event, title, body) => notifications.push({ title, body }))
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
async function until(check, label) {
  const end = Date.now() + 5000
  while (Date.now() < end) { if (await check()) return; await wait(60) }
  throw new Error('Timed out: ' + label)
}
app.whenReady().then(async () => {
  const win = focusWindow, web = win.webContents
  const js = async code => {
    try { return await web.executeJavaScript(code, true) }
    catch (error) { console.error('Failed renderer check:', code); throw error }
  }
  const state = () => js('window.__haidanDebug.state()')
  const click = id => js(`document.getElementById(${JSON.stringify('hd-' + id)}).click()`)
  const ready = () => until(() => js('Boolean(window.__haidanDebug)').catch(() => false), 'renderer')
  async function reload(patch = {}) {
    await js(`{ const fixture=JSON.stringify(Object.assign(window.__haidanDebug.state(),${JSON.stringify(patch)}));window.addEventListener('beforeunload',()=>localStorage.setItem('haidan-desktop/v1',fixture),{once:true}); }`)
    const loaded = new Promise(resolve => web.once('did-finish-load', resolve))
    web.reload(); await loaded; await ready()
  }
  const jump = ms => js(`window.__focusRealNow ||= Date.now; Date.now=()=>window.__focusRealNow()+${ms}; true`)
  const resetTime = () => js('if(window.__focusRealNow) Date.now=window.__focusRealNow; true')
  try {
    await ready()
    await reload({ welcomed: true, paused: false, notify: true, nextAt: Date.now() + 2000, cups: 2, focusSession: null, focusNotice: false })
    // Native tray IPC opens the same focus controls as the status badge.
    web.send('haidan:focus-open')
    await until(() => js('!document.getElementById("hd-panel").hidden'), 'tray focus entry')
    await js("document.querySelector('[data-focus-minutes=\"15\"]').click()")
    await click('focus-start')
    assert.equal((await state()).focusSession.durationMin, 15)
    assert.equal(await js('window.__haidanDebug.motion().base'), 'focus')
    assert.equal(await js('getComputedStyle(document.getElementById("hd-status-water")).display'), 'none')
    assert.notEqual(await js('getComputedStyle(document.getElementById("hd-status-clock")).display'), 'none')
    assert.equal(await js('document.getElementById("hd-panel").hidden'), true)
    assert.ok((await js('document.getElementById("hd-cup-count").textContent')).includes('15:'))
    await jump(120000); await wait(1100)
    assert.equal(await js('document.getElementById("hd-bubble").hidden'), true)
    assert.equal(notifications.length, 0)
    await click('status'); await click('focus-pause')
    const remaining = (await state()).focusSession.remainingMs
    await jump(3600000); await wait(1100)
    assert.equal((await state()).focusSession.remainingMs, remaining)
    assert.equal((await state()).focusSession.status, 'paused')
    assert.equal(await js('document.getElementById("hd-preview").disabled'), true)
    await resetTime(); await reload()
    assert.equal((await state()).focusSession.remainingMs, remaining)
    assert.equal((await state()).focusSession.status, 'paused')
    assert.equal((await state()).cups, 2)
    await click('status'); await click('focus-pause')
    assert.equal((await state()).focusSession.status, 'running')
    const untilEnd = (await state()).focusSession.endsAt - Date.now()
    await reload()
    assert.equal((await state()).focusSession.status, 'running')
    // Hide the pet: the timer must still expire and notify once, without showing it.
    win.hide(); await jump(untilEnd + 2000)
    await until(async () => (await state()).focusNotice, 'completion while hidden')
    assert.equal((await state()).focusSession, null)
    assert.equal(notifications.length, 1)
    assert.equal(win.isVisible(), false)
    await wait(1100); assert.equal(notifications.length, 1)
    win.showInactive()
    assert.equal(await js('document.getElementById("hd-bubble").dataset.kind'), 'focus-done')
    await resetTime(); await reload()
    assert.equal((await state()).focusNotice, true)
    assert.equal(notifications.length, 1)
    await click('status'); assert.equal(await js('document.getElementById("hd-focus-dismiss").hidden'), false)
    await click('focus-dismiss')
    assert.equal((await state()).focusNotice, false)
    assert.ok((await state()).nextAt > Date.now())
    await click('focus-start'); await click('status'); await click('focus-stop')
    assert.equal((await state()).focusSession, null)
    assert.equal((await state()).focusNotice, false)
    assert.equal(notifications.length, 1)
    // A due drink follows only after focus completion was acknowledged.
    await click('panel-close'); await jump(61000)
    await until(() => js('document.getElementById("hd-bubble").dataset.kind === "remind"'), 'deferred drink reminder')
    await js('document.querySelector("[data-action=drink]").click()')
    assert.equal((await state()).cups, 3)
    await resetTime()
    assert.deepEqual(errors, [])
    console.log('PASS focus UI: presets, start, badge countdown, quiet motion, water deferral, pause/resume, restart, hidden completion, single notification, acknowledgement, early end and resumed water reminders.')
    app.exit(0)
  } catch (error) {
    console.error(error)
    console.error('Renderer errors:', errors)
    console.error('State:', await state().catch(() => null))
    app.exit(1)
  }
})
