'use strict'

const { app, BrowserWindow, Notification, Tray, Menu, nativeImage, ipcMain, screen } = require('electron')
const fs = require('node:fs')
const path = require('node:path')

const argv = process.argv.slice(1)

function argValue(name) {
  const prefix = '--' + name + '='
  const found = argv.find((value) => value.startsWith(prefix))
  return found ? found.slice(prefix.length) : ''
}

const capturePath = argValue('capture')
const demo = argValue('demo') || 'idle'
const captureBackground = argValue('bg') || 'sage'
const exitAfterCapture = argv.includes('--exit')

let mainWindow = null
let tray = null
let quitting = false

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return
    mainWindow.showInactive()
  })

  app.whenReady().then(() => {
    app.setName('Haidan')
    if (process.platform === 'darwin') {
      app.setActivationPolicy('accessory')
      app.dock.hide()
    }
    createWindow()
    createTray()
  })
}

function createWindow() {
  const area = screen.getPrimaryDisplay().workArea
  const query = {}
  if (capturePath) {
    query.capture = '1'
    query.bg = captureBackground
  }

  mainWindow = new BrowserWindow({
    x: area.x,
    y: area.y,
    width: area.width,
    height: area.height,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    hasShadow: false,
    skipTaskbar: true,
    show: false,
    focusable: true,
    acceptFirstMouse: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  })

  mainWindow.setAlwaysOnTop(true, 'floating', 1)
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  mainWindow.setIgnoreMouseEvents(true, { forward: true })

  mainWindow.once('ready-to-show', () => {
    mainWindow.showInactive()
    if (capturePath) scheduleCapture()
  })

  mainWindow.webContents.on('did-finish-load', () => {
    if (capturePath) scheduleCapture()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
    if (!quitting) app.quit()
  })

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    console.error('renderer gone:', details && details.reason)
  })

  mainWindow.loadFile(path.join(__dirname, 'index.html'), Object.keys(query).length ? { query } : undefined)

  screen.on('display-metrics-changed', () => {
    if (!mainWindow) return
    const next = screen.getPrimaryDisplay().workArea
    mainWindow.setBounds({ x: next.x, y: next.y, width: next.width, height: next.height })
    mainWindow.setAlwaysOnTop(true, 'floating', 1)
  })
}

function createTray() {
  const iconPath = path.join(__dirname, 'assets', 'trayTemplate.png')
  if (!fs.existsSync(iconPath)) {
    console.warn('tray icon missing:', iconPath)
    if (process.platform === 'darwin') app.dock.show()
    return
  }
  try {
    const icon = nativeImage.createFromPath(iconPath)
    icon.setTemplateImage(true)
    tray = new Tray(icon)
    tray.setToolTip('海胆喝水提醒')
    const zh = (app.getLocale() || '').toLowerCase().startsWith('zh')
    const menu = Menu.buildFromTemplate([
      { label: zh ? '海胆喝水提醒' : 'Urchin water buddy', enabled: false },
      { type: 'separator' },
      {
        label: zh ? '现在提醒我' : 'Remind me now',
        click: () => {
          if (!mainWindow) return
          mainWindow.showInactive()
          mainWindow.webContents.send('haidan:demo')
        },
      },
      {
        label: zh ? '显示 / 隐藏海胆' : 'Show / hide urchin',
        click: () => {
          if (!mainWindow) return
          if (mainWindow.isVisible()) {
            mainWindow.hide()
          } else {
            mainWindow.showInactive()
          }
        },
      },
      { type: 'separator' },
      { label: zh ? '退出' : 'Quit', click: () => { quitting = true; app.quit() } },
    ])
    tray.setContextMenu(menu)
  } catch (error) {
    console.error('tray setup failed:', error)
    if (process.platform === 'darwin') app.dock.show()
  }
}

ipcMain.on('haidan:set-ignore', (_event, ignore) => {
  if (!mainWindow) return
  mainWindow.setIgnoreMouseEvents(Boolean(ignore), { forward: true })
})

ipcMain.on('haidan:quit', () => {
  quitting = true
  app.quit()
})

ipcMain.on('haidan:notify', (_event, title, body) => {
  if (!Notification.isSupported()) return
  try {
    const notification = new Notification({ title: String(title || ''), body: String(body || '') })
    notification.on('click', () => {
      if (mainWindow) mainWindow.showInactive()
    })
    notification.show()
  } catch (error) {
    console.error('notification failed:', error)
  }
})

ipcMain.on('haidan:show', () => {
  if (!mainWindow) return
  mainWindow.showInactive()
})

app.on('before-quit', () => {
  quitting = true
})

app.on('window-all-closed', () => {
  app.quit()
})

// ---------------------------------------------------------------------------
// Development-only visual capture. It renders the real app in a transparent
// window, asks the renderer for the demo state and its bounding box, and writes
// a PNG. This also lets a reviewer verify the UI without macOS screen-capture
// permission because the page belongs to this app.
// ---------------------------------------------------------------------------

let captureScheduled = false

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function waitForDebug() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const ready = await mainWindow.webContents.executeJavaScript('Boolean(window.__haidanDebug)')
      if (ready) return true
    } catch (_error) {
      // The renderer may not have finished loading yet.
    }
    await delay(100)
  }
  return false
}

async function scheduleCapture() {
  if (captureScheduled || !capturePath || !mainWindow) return
  captureScheduled = true
  try {
    mainWindow.showInactive()
    await delay(500)
    await waitForDebug()
    await mainWindow.webContents.executeJavaScript(
      'window.__haidanDebug && window.__haidanDebug.demo(' + JSON.stringify(demo) + ')',
    )
    await delay(1300)
    const bounds = await mainWindow.webContents.executeJavaScript(
      'window.__haidanDebug && window.__haidanDebug.bounds()',
    )
    const size = mainWindow.getContentSize()
    let rect
    if (bounds && Number.isFinite(bounds.x)) {
      const padding = 26
      const x = Math.max(0, Math.floor(bounds.x - padding))
      const y = Math.max(0, Math.floor(bounds.y - padding))
      const width = Math.min(size[0] - x, Math.ceil(bounds.width + padding * 2))
      const height = Math.min(size[1] - y, Math.ceil(bounds.height + padding * 2))
      rect = { x, y, width, height }
    }
    const image = await mainWindow.webContents.capturePage(rect)
    fs.mkdirSync(path.dirname(capturePath), { recursive: true })
    fs.writeFileSync(capturePath, image.toPNG())
    console.log('captured', capturePath, image.getSize(), 'rect', rect || 'full')
  } catch (error) {
    console.error('capture failed:', error)
  } finally {
    if (exitAfterCapture) {
      quitting = true
      app.quit()
    }
  }
}
