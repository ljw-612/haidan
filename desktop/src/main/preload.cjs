'use strict'

const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('haidanHost', {
  onFocusOpen(callback) {
    const listener = () => callback()
    ipcRenderer.on('haidan:focus-open', listener)
    return () => ipcRenderer.removeListener('haidan:focus-open', listener)
  },
  onVisibility(callback) {
    const listener = (_event, visible) => callback(Boolean(visible))
    ipcRenderer.on('haidan:visibility', listener)
    return () => ipcRenderer.removeListener('haidan:visibility', listener)
  },
  setIgnore(ignore) {
    ipcRenderer.send('haidan:set-ignore', Boolean(ignore))
  },
  quit() {
    ipcRenderer.send('haidan:quit')
  },
  notify(title, body) {
    ipcRenderer.send('haidan:notify', String(title || ''), String(body || ''))
  },
  show() {
    ipcRenderer.send('haidan:show')
  },
  onDemo(callback) {
    ipcRenderer.on('haidan:demo', () => {
      try {
        callback()
      } catch (error) {
        console.error(error)
      }
    })
  },
})
