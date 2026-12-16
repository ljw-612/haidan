import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
export async function captureGallery({ win, root }) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'haidan-frames-'))
  const web = win.webContents
  const states = ['idle', 'tap', 'dragging', 'settle', 'drinking', 'look-left']
  await web.executeJavaScript('document.body.className="capture-light"')
  const frames = []
  for (const state of states) {
    await web.executeJavaScript('window.__haidanDebug.demo(' + JSON.stringify(state) + ')')
    const bounds = await web.executeJavaScript('(()=>{const p=window.__haidanDebug.state();return {x:p.x-22,y:p.y-22,width:184,height:205}})()')
    const files = []
    for (let index = 0; index < 28; index++) {
      if (state === 'idle' && index === 9) await web.executeJavaScript('window.__haidanDebug.demo("blink")')
      const image = await web.capturePage(bounds)
      const file = path.join(directory, state + '-' + index + '.png')
      fs.writeFileSync(file, image.toPNG())
      files.push(file)
      await wait(70)
    }
    frames.push({ state, files })
  }
  const manifest = path.join(directory, 'manifest.json')
  fs.writeFileSync(manifest, JSON.stringify(frames))
  // Assembly is optional and uses Pillow; npm test has no Python dependency.
  const output = path.join(root, 'docs/actions.gif')
  console.log('Captured real animation frames:', manifest)
  console.log('Assemble preview with: python3 scripts/assemble-gallery.py ' + manifest + ' ' + output)
}
