'use strict'
// The actual main process, renderer, preload and native pointer events run in
// a disposable profile. No real water records or pet position are modified.
const { app, BrowserWindow } = require('electron')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'haidan-motion-test-'))
app.setPath('userData', profile)
const errors = []
let mouseIgnored = true
app.on('browser-window-created', (_event, win) => {
  const original = win.setIgnoreMouseEvents.bind(win)
  win.setIgnoreMouseEvents = (value, options) => { mouseIgnored = value; return original(value, options) }
  win.webContents.on('console-message', details => { if (details.level === 'error') errors.push(details.message) })
})
require('../src/main/index.cjs')
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
async function until(check, label, timeout = 5000) {
  const end = Date.now() + timeout
  while (Date.now() < end) { if (await check()) return; await wait(40) }
  throw new Error('Timed out: ' + label)
}
app.whenReady().then(async () => {
  const win = BrowserWindow.getAllWindows()[0], web = win.webContents
  const js = code => web.executeJavaScript(code, true)
  const state = () => js('window.__haidanDebug.state()')
  const action = () => js('document.getElementById("hd-root").dataset.action')
  const click = id => js(`document.getElementById(${JSON.stringify('hd-' + id)}).click()`)
  const ready = () => until(() => js('Boolean(window.__haidanDebug)').catch(() => false), 'renderer initialization')
  async function reload(patch = {}) {
    await js(`{ const fixture=JSON.stringify(Object.assign(window.__haidanDebug.state(),${JSON.stringify(patch)})); window.addEventListener('beforeunload',()=>localStorage.setItem('haidan-desktop/v1',fixture),{once:true}); }`)
    const loaded = new Promise(resolve => web.once('did-finish-load', resolve))
    web.reload(); await loaded; await ready()
  }
  async function point() {
    return js('(()=>{const r=document.getElementById("hd-pet").getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)}})()')
  }
  async function nativeTap() {
    // Electron requires focus for native sendInputEvent delivery on macOS.
    win.focus(); web.focus(); await wait(100)
    const p = await point()
    web.sendInputEvent({ type: 'mouseMove', ...p }); await wait(30)
    web.sendInputEvent({ type: 'mouseDown', ...p, button: 'left', clickCount: 1 })
    web.sendInputEvent({ type: 'mouseUp', ...p, button: 'left', clickCount: 1 })
    await wait(40)
  }
  async function nativePickup() {
    win.focus(); web.focus(); await wait(100)
    const p = await point()
    web.sendInputEvent({ type: 'mouseMove', ...p }); await wait(30)
    web.sendInputEvent({ type: 'mouseDown', ...p, button: 'left', clickCount: 1 })
    await wait(50)
    const next = { x: p.x - 75, y: p.y - 25 }
    web.sendInputEvent({ type: 'mouseMove', ...next, movementX: -75, movementY: -25 })
    await wait(100)
    return next
  }
  async function nativeDrop(p) {
    web.sendInputEvent({ type: 'mouseUp', ...p, button: 'left', clickCount: 1 })
    await wait(40)
  }
  try {
    await ready()
    if (process.argv.includes('--gallery')) {
      await import('./visual-gallery.mjs').then(module => module.captureGallery({ win, root }))
      app.exit(0)
      return
    }
    await reload({ welcomed: true, paused: false, nextAt: Date.now() + 3600000, cups: 2, intervalMin: 45 })
    assert.equal((await state()).cups, 2)
    assert.equal(await action(), 'idle')
    assert.equal(win.isAlwaysOnTop(), true)
    assert.equal(await js('document.querySelectorAll(".hd-eye").length'), 2)
    assert.equal(await js('(()=>{const r=document.getElementById("hd-pet").getBoundingClientRect();return !document.elementFromPoint(r.x+1,r.y+1)?.closest("[data-hd-interactive]")})()'), true)
    await nativeTap(); assert.equal(await action(), 'tap')
    await wait(760); assert.equal(await action(), 'idle')
    await nativeTap(); await nativeTap(); await nativeTap()
    await wait(760); assert.equal(await action(), 'idle')
    const beforeDrag = await state()
    let droppedAt = await nativePickup()
    assert.equal(await action(), 'dragging')
    assert.equal(mouseIgnored, false)
    await nativeDrop(droppedAt); assert.equal(await action(), 'settle')
    await wait(520); assert.equal(await action(), 'idle')
    const afterDrag = await state()
    assert.ok(afterDrag.x < beforeDrag.x - 50, JSON.stringify({ before: beforeDrag.x, after: afterDrag.x, droppedAt }))
    // Losing focus while pressed should never generate a click or stuck drag.
    const p = await point()
    web.sendInputEvent({ type: 'mouseDown', ...p, button: 'left', clickCount: 1 })
    await wait(60)
    await js('window.dispatchEvent(new Event("blur"))')
    await nativeDrop(p); assert.equal(await action(), 'idle')
    await click('status'); const beforePreview = await state()
    await click('preview'); assert.equal(await action(), 'remind')
    assert.equal((await state()).cups, beforePreview.cups)
    assert.equal((await state()).nextAt, beforePreview.nextAt)
    await js('document.querySelector("[data-action=preview-close]").click()')
    assert.equal(await action(), 'idle')
    await js('window.__haidanDebug.fire()')
    await js('document.querySelector("[data-action=drink]").click()')
    assert.equal(await action(), 'drinking')
    assert.equal((await state()).cups, beforePreview.cups + 1)
    // Grabbing during a sip cancels its pending completion callback.
    droppedAt = await nativePickup(); assert.equal(await action(), 'dragging')
    await wait(1800); assert.equal(await action(), 'dragging')
    await nativeDrop(droppedAt); await wait(520); assert.equal(await action(), 'idle')
    // Observe transient phases instead of depending on polling catching a
    // 760 ms animation while macOS is scheduling renderer processes.
    await js(`window.__motionPhases=[]; new MutationObserver(records=>{
      for(const record of records) window.__motionPhases.push(record.oldValue);
      window.__motionPhases.push(document.getElementById('hd-root').dataset.action);
    }).observe(document.getElementById('hd-root'),{attributes:true,attributeFilter:['data-action'],attributeOldValue:true})`)
    await js('window.__haidanDebug.fire()')
    await js('document.querySelector("[data-action=drink]").click()')
    assert.equal(await action(), 'drinking')
    await until(() => js('window.__motionPhases.includes("content")'), 'drinking completion')
    await until(async () => await action() === 'idle', 'content returns to idle')
    assert.equal((await state()).cups, beforePreview.cups + 2)
    await click('status'); await click('pause'); assert.equal(await action(), 'paused')
    const saved = await state()
    await reload(); const restored = await state()
    for (const key of ['cups', 'cupDate', 'intervalMin', 'paused', 'nextAt', 'x', 'y']) assert.equal(restored[key], saved[key], key + ' persists')
    assert.equal(await action(), 'paused')
    web.sendInputEvent({ type: 'mouseMove', x: 2, y: 2 }); await wait(70); assert.equal(mouseIgnored, true)
    // Check OS reduced-motion handling against Chromium's real media query.
    web.debugger.attach('1.3')
    await web.debugger.sendCommand('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await wait(100)
    assert.equal(await js('window.__haidanDebug.motion().reducedMotion'), true)
    assert.equal(await js('document.getElementById("hd-pet").getAnimations().length'), 0)
    await web.debugger.sendCommand('Emulation.setEmulatedMedia', { features: [] }); web.debugger.detach()
    await wait(80)
    assert.equal(await js('document.getElementById("hd-pet").getAnimations().length'), 1)
    win.hide()
    await until(() => js('!window.__haidanDebug.motion().visible'), 'hidden window')
    assert.equal(await js('document.getElementById("hd-pet").getAnimations().length'), 0)
    win.showInactive()
    await until(() => js('window.__haidanDebug.motion().visible && document.getElementById("hd-pet").getAnimations().length === 1'), 'motion resumes after showing')
    assert.deepEqual(errors, [])
    console.log('PASS Electron: original UI, native clicks and dragging, transparent hit testing, drag cancellation, preview isolation, sip-to-content sequence, interruptions, pause, restart persistence, reduced motion and mouse pass-through.')
    app.exit(0)
  } catch (error) {
    console.error(error)
    console.error('Renderer errors:', errors)
    console.error('Motion:', await js('window.__haidanDebug?.motion()').catch(() => null))
    app.exit(1)
  }
})
