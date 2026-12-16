'use strict'

const { app, BrowserWindow, Notification, Tray, Menu, nativeImage, ipcMain, screen } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { prepareCapture, scheduleCapture } = require('./capture.cjs')
const ASSETS = path.join(__dirname, '../../assets')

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

const captureSession = prepareCapture(app, capturePath)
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
      preload: path.join(__dirname, 'preload.cjs'),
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
    if (capturePath) capture()
  })

  mainWindow.webContents.on('did-finish-load', () => {
    if (capturePath) capture()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
    if (!quitting) app.quit()
  })

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    console.error('renderer gone:', details && details.reason)
  })

  // backgroundThrottling:false keeps reminder timers alive, but Electron then
  // leaves document.hidden false. Send actual window visibility separately.
  mainWindow.on('hide', () => mainWindow.webContents.send('haidan:visibility', false))
  mainWindow.on('show', () => mainWindow.webContents.send('haidan:visibility', true))

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'), Object.keys(query).length ? { query } : undefined)

  screen.on('display-metrics-changed', () => {
    if (!mainWindow) return
    const next = screen.getPrimaryDisplay().workArea
    mainWindow.setBounds({ x: next.x, y: next.y, width: next.width, height: next.height })
    mainWindow.setAlwaysOnTop(true, 'floating', 1)
  })
}

function createTray() {
  const iconPath = path.join(ASSETS, 'trayTemplate.png')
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
        label: zh ? '专注计时' : 'Focus timer',
        click: () => {
          if (!mainWindow) return
          mainWindow.showInactive()
          mainWindow.webContents.send('haidan:focus-open')
        },
      },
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


function capture() {
  scheduleCapture({ window: mainWindow, app, capturePath, demo, captureBackground, exitAfterCapture, session: captureSession })
}
