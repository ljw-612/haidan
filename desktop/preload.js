'use strict'

const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('haidanHost', {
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
