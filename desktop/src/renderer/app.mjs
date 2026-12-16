import { isZh, tr } from '../shared/i18n.mjs'
import { STORAGE_KEY, INTERVALS, SNOOZE_MS, todayKey, loadState } from '../shared/state.mjs'
import { buildUrchin } from './pet/artwork.mjs'
import { createMotion } from './pet/motion.mjs'
import { bindPetDrag } from './pet/drag.mjs'
import { createFocusPanel } from './focus-panel.mjs'
import { startFocus, completeFocus, toggleFocusPause, endFocus, remainingFocus, waterIsDeferred } from '../shared/focus.mjs'

const PET_SIZE = 140
const EDGE = 10
const BOTTOM_RESERVE = 36

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value))
}

function formatRemaining(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0')
}

function defaultPosition() {
  const vw = window.innerWidth || 1280
  const vh = window.innerHeight || 800
  return {
    x: clamp(vw - PET_SIZE - 28, EDGE, Math.max(EDGE, vw - PET_SIZE - EDGE)),
    y: clamp(vh - PET_SIZE - 150, EDGE, Math.max(EDGE, vh - PET_SIZE - BOTTOM_RESERVE)),
  }
}

function clampPosition(x, y) {
  const vw = window.innerWidth || 1280
  const vh = window.innerHeight || 800
  const fallback = defaultPosition()
  return {
    x: clamp(Number.isFinite(x) ? x : fallback.x, EDGE, Math.max(EDGE, vw - PET_SIZE - EDGE)),
    y: clamp(Number.isFinite(y) ? y : fallback.y, EDGE, Math.max(EDGE, vh - PET_SIZE - BOTTOM_RESERVE)),
  }
}

const dom = {
  root: document.getElementById('hd-root'),
  pet: document.getElementById('hd-pet'),
  urchin: document.getElementById('hd-urchin'),
  bubble: document.getElementById('hd-bubble'),
  gear: document.getElementById('hd-gear'),
  status: document.getElementById('hd-status'),
  cupCount: document.getElementById('hd-cup-count'),
  nextLabel: document.getElementById('hd-next-label'),
  statusWater: document.getElementById('hd-status-water'),
  statusClock: document.getElementById('hd-status-clock'),
  panel: document.getElementById('hd-panel'),
  panelClose: document.getElementById('hd-panel-close'),
  segments: document.getElementById('hd-segments'),
  pause: document.getElementById('hd-pause'),
  notify: document.getElementById('hd-notify'),
  cupTotal: document.getElementById('hd-cup-total'),
  preview: document.getElementById('hd-preview'),
  reset: document.getElementById('hd-reset'),
  quit: document.getElementById('hd-quit'),
  notice: document.getElementById('hd-notice'),
  sr: document.getElementById('hd-sr'),
}

const demoMode = new URLSearchParams(location.search).has('capture')
const state = loadState(window.localStorage, demoMode)
const ui = {
  mood: 'idle',
  bubble: null,
  previewing: false,
  remindLoud: false,
  settingsOpen: false,
  dragging: false,
  demo: demoMode,
}

let interactive = false
let lastPointer = { x: 0, y: 0 }
let bubbleHideTimer = null
let calmTimer = null
let saveTimer = null
let lastFired = 0
let noticeTimer = null

function saveNow() {
  if (ui.demo) return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (_error) {
    // A locked-down profile can disable storage; the pet still runs.
  }
}

function saveSoon() {
  if (saveTimer) window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(function () {
    saveTimer = null
    saveNow()
  }, 250)
}

function dropIcon(size) {
  return '<svg class="hd-water-icon" width="' + size + '" height="' + size + '" viewBox="0 0 16 16" aria-hidden="true">' +
    '<path d="M8 1.2 C10.8 5.1 12.6 7.6 12.6 9.6 A4.6 4.6 0 0 1 3.4 9.6 C3.4 7.6 5.2 5.1 8 1.2 Z" fill="#6FC3E4" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>' +
    '</svg>'
}

// -------------------------------------------------------------------------
// Rendering
// -------------------------------------------------------------------------

function position() {
  return clampPosition(state.x, state.y)
}

function shownMood() {
  if (state.focusSession) return state.focusSession.status === 'paused' ? 'focus-paused' : 'focus'
  if (ui.bubble && ui.bubble.kind === 'remind') return ui.remindLoud ? 'remind' : 'idle'
  if (ui.bubble && ui.bubble.kind === 'cheer') return 'happy'
  if (state.paused && ui.mood === 'idle') return 'sleepy'
  return ui.mood
}

function renderMood() {
  const mood = shownMood()
  dom.root.dataset.mood = mood
  motion.setBase(mood === 'focus' ? 'focus' : mood === 'focus-paused' ? 'paused' : mood === 'remind' ? 'remind' : mood === 'sleepy' ? 'paused' : 'idle')
}

function renderPosition() {
  const p = position()
  dom.root.style.left = p.x + 'px'
  dom.root.style.top = p.y + 'px'
  updateBubblePosition()
  updatePanelPosition()
}

function bubbleWidth() {
  return Math.min(272, Math.max(200, window.innerWidth - 20))
}

function updateBubblePosition() {
  if (!ui.bubble || dom.bubble.hidden) return
  const p = position()
  const vw = window.innerWidth || 1280
  const vh = window.innerHeight || 800
  const width = bubbleWidth()
  const height = ['remind', 'focus-done'].includes(ui.bubble.kind) ? 172 : 96
  const aboveSpace = Math.max(0, p.y - 10 - EDGE)
  const belowSpace = Math.max(0, vh - (p.y + PET_SIZE + 10) - EDGE)
  const above = aboveSpace >= height || aboveSpace > belowSpace
  let left = (PET_SIZE - width) / 2
  left = clamp(left, 10 - p.x, vw - 10 - p.x - width)
  const tail = clamp(PET_SIZE / 2 - left, 30, width - 30)
  dom.bubble.style.width = width + 'px'
  dom.bubble.style.left = left + 'px'
  dom.bubble.style.bottom = above ? (PET_SIZE + 10) + 'px' : 'auto'
  dom.bubble.style.top = above ? 'auto' : (PET_SIZE + 10) + 'px'
  dom.bubble.style.setProperty('--hd-tail-x', tail + 'px')
  dom.bubble.dataset.side = above ? 'above' : 'below'
}

function updatePanelPosition() {
  if (dom.panel.hidden) return
  const p = position()
  const vw = window.innerWidth || 1280
  const vh = window.innerHeight || 800
  const width = Math.min(280, Math.max(230, vw - 20))
  const aboveSpace = Math.max(0, p.y - 10 - EDGE)
  const belowSpace = Math.max(0, vh - (p.y + PET_SIZE + 10) - EDGE)
  const above = aboveSpace >= 550 || aboveSpace > belowSpace
  let left = (PET_SIZE - width) / 2
  left = clamp(left, 10 - p.x, vw - 10 - p.x - width)
  dom.panel.style.width = width + 'px'
  dom.panel.style.left = left + 'px'
  dom.panel.style.bottom = above ? (PET_SIZE + 10) + 'px' : 'auto'
  dom.panel.style.top = above ? 'auto' : (PET_SIZE + 10) + 'px'
  dom.panel.style.maxHeight = Math.max(140, Math.min(vh - 24, above ? aboveSpace : belowSpace)) + 'px'
}

function announce(text) {
  if (!dom.sr) return
  dom.sr.textContent = ''
  window.requestAnimationFrame(function () {
    dom.sr.textContent = text
  })
}

function renderBubble() {
  if (!ui.bubble) {
    dom.bubble.hidden = true
    dom.bubble.innerHTML = ''
    dom.root.dataset.bubble = 'none'
    return
  }
  const kind = ui.bubble.kind
  let html = ''
  let announceText = ''
  if (kind === 'remind') {
    const sub = ui.previewing ? tr('bubble.previewSub') : tr('bubble.sub')
    const actions = ui.previewing
      ? '<button type="button" class="hd-btn hd-btn-primary" data-action="preview-close" data-hd-interactive aria-label="' + tr('bubble.previewClose') + '">' + tr('bubble.previewClose') + '</button>'
      : '<button type="button" class="hd-btn hd-btn-primary" data-action="drink" data-hd-interactive aria-label="' + tr('aria.drink') + '">' + tr('bubble.drink') + '</button>' +
        '<button type="button" class="hd-btn" data-action="snooze" data-hd-interactive aria-label="' + tr('aria.snooze') + '">' + tr('bubble.snooze') + '</button>'
    html = '<div class="hd-bubble-title">' + dropIcon(17) + '<span>' + tr('bubble.title') + '</span></div>' +
      '<div class="hd-bubble-sub">' + sub + '</div>' +
      '<div class="hd-bubble-actions">' + actions + '</div>'
    announceText = tr('bubble.title') + '. ' + sub
    dom.bubble.setAttribute('role', 'group')
    dom.bubble.setAttribute('aria-label', tr('bubble.title'))
    dom.bubble.removeAttribute('aria-live')
  } else if (kind === 'focus-done') {
    html = '<div class="hd-bubble-title"><span>' + tr('focus.doneTitle') + '</span></div>' +
      '<div class="hd-bubble-sub">' + tr('focus.doneBody') + '</div>' +
      '<div class="hd-bubble-actions"><button type="button" class="hd-btn hd-btn-primary" data-action="focus-dismiss" data-hd-interactive>' + tr('focus.dismiss') + '</button></div>'
    announceText = tr('focus.doneTitle') + '. ' + tr('focus.doneBody')
    dom.bubble.setAttribute('role', 'group')
    dom.bubble.setAttribute('aria-label', tr('focus.doneTitle'))
  } else if (kind === 'cheer') {
    const sub = tr('cheer.sub', { n: state.cups })
    html = '<div class="hd-bubble-title">' + dropIcon(17) + '<span>' + tr('cheer.title') + '</span></div>' +
      '<div class="hd-bubble-sub">' + sub + '</div>'
    announceText = tr('cheer.title') + '. ' + sub
    dom.bubble.setAttribute('role', 'group')
    dom.bubble.setAttribute('aria-label', tr('cheer.title'))
    dom.bubble.removeAttribute('aria-live')
  } else {
    const line = tr(ui.bubble.line || 'hi.0')
    html = '<div class="hd-bubble-title"><span>' + line + '</span></div>'
    announceText = line
    dom.bubble.setAttribute('role', 'group')
    dom.bubble.setAttribute('aria-label', line)
    dom.bubble.removeAttribute('aria-live')
  }
  dom.bubble.innerHTML = html
  dom.bubble.dataset.kind = kind
  dom.bubble.hidden = false
  dom.root.dataset.bubble = kind
  Array.prototype.forEach.call(dom.bubble.querySelectorAll('[data-action]'), function (button) {
    button.addEventListener('click', function (event) {
      event.stopPropagation()
      const action = button.getAttribute('data-action')
      if (action === 'drink') drink()
      else if (action === 'snooze') snooze()
      else if (action === 'preview-close') closePreview()
      else if (action === 'focus-dismiss') dismissFocus()
    })
  })
  if (ui.previewing) {
    const button = dom.bubble.querySelector('[data-action="preview-close"]')
    if (button) window.requestAnimationFrame(function () { button.focus() })
  }
  announce(announceText)
  updateBubblePosition()
}

function showBubble(kind, options, autoHideMs) {
  if (bubbleHideTimer) {
    window.clearTimeout(bubbleHideTimer)
    bubbleHideTimer = null
  }
  ui.bubble = Object.assign({ kind: kind }, options || {})
  renderBubble()
  if (autoHideMs) {
    bubbleHideTimer = window.setTimeout(function () {
      bubbleHideTimer = null
      if (ui.bubble && ui.bubble.kind === kind) {
        hideBubble()
        if (ui.mood === 'happy') {
          ui.mood = 'idle'
          renderMood()
        }
      }
    }, autoHideMs)
  }
}

function hideBubble() {
  if (bubbleHideTimer) {
    window.clearTimeout(bubbleHideTimer)
    bubbleHideTimer = null
  }
  ui.bubble = null
  renderBubble()
}

function renderStatus() {
  const session = state.focusSession
  const focusing = Boolean(session || state.focusNotice)
  dom.root.dataset.focus = session ? session.status : state.focusNotice ? 'complete' : 'idle'
  dom.statusWater.toggleAttribute('hidden', focusing)
  dom.statusClock.toggleAttribute('hidden', !focusing)
  dom.nextLabel.hidden = focusing
  if (focusing) {
    const label = state.focusNotice ? tr('focus.complete') : tr(session.status === 'paused' ? 'focus.paused' : 'focus.status', { time: formatRemaining(remainingFocus(session)) })
    dom.cupCount.textContent = label
    dom.status.setAttribute('aria-label', label)
    dom.status.title = label
    return
  }
  const next = state.paused ? tr('status.paused') : tr('status.next', { time: formatRemaining(state.nextAt - Date.now()) })
  dom.cupCount.textContent = String(state.cups)
  dom.nextLabel.textContent = next
  const label = tr('aria.status', { n: state.cups, next: next })
  dom.status.setAttribute('aria-label', label)
  dom.status.title = label
}

function updateSegments() {
  Array.prototype.forEach.call(dom.segments.querySelectorAll('.hd-seg'), function (button) {
    const minutes = Number(button.getAttribute('data-minutes'))
    const active = minutes === state.intervalMin
    button.classList.toggle('is-active', active)
    button.setAttribute('aria-pressed', active ? 'true' : 'false')
  })
}

function renderPanel() {
  focusPanel.render()
  updateSegments()
  dom.pause.setAttribute('aria-checked', state.paused ? 'true' : 'false')
  dom.notify.setAttribute('aria-checked', state.notify ? 'true' : 'false')
  dom.cupTotal.textContent = tr('settings.cups', { n: state.cups })
  dom.preview.disabled = waterIsDeferred(state)
  updatePanelPosition()
}

function showNotice(text) {
  if (noticeTimer) {
    window.clearTimeout(noticeTimer)
    noticeTimer = null
  }
  dom.notice.textContent = text || ''
  dom.notice.hidden = !text
  if (text) {
    noticeTimer = window.setTimeout(function () {
      dom.notice.hidden = true
      dom.notice.textContent = ''
      noticeTimer = null
    }, 3800)
  }
}

// -------------------------------------------------------------------------
// Timers and actions
// -------------------------------------------------------------------------

function startFocusSession() {
  if (!startFocus(state)) return
  clearCalmTimer()
  hideBubble()
  ui.previewing = false
  ui.remindLoud = false
  ui.mood = 'idle'
  closePanel(false)
  saveNow()
  renderMood()
  renderStatus()
  renderPanel()
  announce(tr('focus.status', { time: formatRemaining(remainingFocus(state.focusSession)) }))
}

function focusCompleted() {
  saveNow()
  renderMood()
  renderStatus()
  renderPanel()
  if (!ui.demo && state.notify) window.haidanHost?.notify?.(tr('focus.doneTitle'), tr('focus.doneBody'))
}

function pauseFocusSession() {
  if (toggleFocusPause(state) === 'complete') focusCompleted()
  else {
    saveNow()
    renderMood()
    renderStatus()
    renderPanel()
  }
}

function stopFocusSession() {
  if (!endFocus(state)) return
  saveNow()
  renderMood()
  renderStatus()
  renderPanel()
  showNotice(tr('focus.stopped'))
}

function dismissFocus() {
  endFocus(state)
  hideBubble()
  saveNow()
  renderMood()
  renderStatus()
  renderPanel()
}

function maybeShowFocusCompletion() {
  if (!state.focusNotice || ui.settingsOpen || ui.dragging || ui.bubble?.kind === 'focus-done') return
  clearCalmTimer()
  ui.previewing = false
  ui.remindLoud = false
  ui.mood = 'idle'
  showBubble('focus-done')
  renderMood()
  motion.play('content')
}

function clearCalmTimer() {
  if (calmTimer) {
    window.clearTimeout(calmTimer)
    calmTimer = null
  }
}

function beginReminder() {
  clearCalmTimer()
  ui.remindLoud = true
  ui.mood = 'remind'
  showBubble('remind')
  renderMood()
  calmTimer = window.setTimeout(function () {
    ui.remindLoud = false
    if (ui.mood === 'remind') ui.mood = 'idle'
    calmer()
    calmTimer = null
  }, 8000)
}

function calmer() {
  renderMood()
}

function fireReminder() {
  if (waterIsDeferred(state)) return
  lastFired = state.nextAt
  if (bubbleHideTimer) {
    window.clearTimeout(bubbleHideTimer)
    bubbleHideTimer = null
  }
  clearCalmTimer()
  closePanel(false)
  ui.previewing = false
  beginReminder()
  state.nextAt = Date.now() + state.intervalMin * 60 * 1000
  saveNow()
  renderStatus()
  renderPanel()
  if (state.notify && window.haidanHost && typeof window.haidanHost.notify === 'function') {
    window.haidanHost.notify(tr('notify.title'), tr('notify.body'))
  }
}

function previewReminder() {
  if (waterIsDeferred(state)) return
  closePanel(false)
  if (bubbleHideTimer) {
    window.clearTimeout(bubbleHideTimer)
    bubbleHideTimer = null
  }
  clearCalmTimer()
  ui.previewing = true
  beginReminder()
}

function closePreview() {
  if (bubbleHideTimer) {
    window.clearTimeout(bubbleHideTimer)
    bubbleHideTimer = null
  }
  clearCalmTimer()
  ui.previewing = false
  ui.remindLoud = false
  ui.mood = 'idle'
  hideBubble()
  renderMood()
  try { dom.pet.focus({ preventScroll: true }) } catch (_error) { /* ignore */ }
}

function drink() {
  const today = todayKey()
  if (bubbleHideTimer) {
    window.clearTimeout(bubbleHideTimer)
    bubbleHideTimer = null
  }
  clearCalmTimer()
  ui.previewing = false
  ui.remindLoud = false
  state.cups = (state.cupDate === today ? state.cups : 0) + 1
  state.cupDate = today
  state.nextAt = Date.now() + state.intervalMin * 60 * 1000
  saveNow()
  ui.mood = 'happy'
  showBubble('cheer', null, 3000)
  renderMood()
  renderStatus()
  renderPanel()
  motion.play('drinking')
}

function snooze() {
  if (bubbleHideTimer) {
    window.clearTimeout(bubbleHideTimer)
    bubbleHideTimer = null
  }
  clearCalmTimer()
  ui.previewing = false
  ui.remindLoud = false
  state.nextAt = Date.now() + SNOOZE_MS
  saveNow()
  ui.mood = 'happy'
  showBubble('hi', { line: 'hi.snooze' }, 2400)
  renderMood()
  renderStatus()
  renderPanel()
}

function togglePause() {
  if (bubbleHideTimer) {
    window.clearTimeout(bubbleHideTimer)
    bubbleHideTimer = null
  }
  clearCalmTimer()
  hideBubble()
  ui.previewing = false
  ui.remindLoud = false
  ui.mood = 'idle'
  state.paused = !state.paused
  if (!state.paused) state.nextAt = Date.now() + state.intervalMin * 60 * 1000
  saveNow()
  renderMood()
  renderStatus()
  renderPanel()
}

function chooseInterval(minutes) {
  if (bubbleHideTimer) {
    window.clearTimeout(bubbleHideTimer)
    bubbleHideTimer = null
  }
  clearCalmTimer()
  hideBubble()
  ui.previewing = false
  ui.remindLoud = false
  ui.mood = 'idle'
  state.intervalMin = minutes
  state.nextAt = Date.now() + minutes * 60 * 1000
  saveNow()
  renderMood()
  renderStatus()
  renderPanel()
}

function toggleNotify() {
  state.notify = !state.notify
  saveNow()
  renderPanel()
}

function resetPosition() {
  const next = defaultPosition()
  state.x = next.x
  state.y = next.y
  saveNow()
  renderPosition()
  closePanel(true)
}

function tapPet() {
  if (ui.settingsOpen) {
    closePanel(true)
    return
  }
  if (ui.bubble && ui.bubble.kind === 'remind') { motion.play('tap'); return }
  if (waterIsDeferred(state)) { motion.play('tap'); return }
  const keys = ['hi.0', 'hi.1', 'hi.2', 'hi.3']
  const key = keys[Math.floor(Math.random() * keys.length)]
  ui.mood = 'happy'
  showBubble('hi', { line: key }, 2700)
  renderMood()
  motion.play('tap')
}

function tick() {
  const now = Date.now()
  const today = todayKey()
  if (state.cupDate !== today) {
    state.cups = 0
    state.cupDate = today
    saveSoon()
    renderPanel()
  }
  if (!ui.demo && completeFocus(state, now)) focusCompleted()
  focusPanel.render(now)
  renderStatus()
  if (!ui.demo) maybeShowFocusCompletion()
  if (!ui.demo && !waterIsDeferred(state) && !state.paused && typeof state.nextAt === 'number' && now >= state.nextAt && lastFired !== state.nextAt) {
    fireReminder()
  }
}

// -------------------------------------------------------------------------
// Panel and popup lifecycle
// -------------------------------------------------------------------------

function openPanel() {
  if (ui.bubble && ui.bubble.kind === 'remind') return
  if (bubbleHideTimer) {
    window.clearTimeout(bubbleHideTimer)
    bubbleHideTimer = null
  }
  clearCalmTimer()
  hideBubble()
  ui.previewing = false
  ui.remindLoud = false
  ui.mood = 'idle'
  renderMood()
  ui.settingsOpen = true
  motion.setPanel(true)
  dom.panel.hidden = false
  dom.root.dataset.panel = 'open'
  renderPanel()
  window.requestAnimationFrame(function () {
    updatePanelPosition()
    try { dom.panelClose.focus({ preventScroll: true }) } catch (_error) { /* ignore */ }
  })
}

function closePanel(focusPet) {
  if (!ui.settingsOpen) return
  ui.settingsOpen = false
  motion.setPanel(false)
  dom.panel.hidden = true
  dom.root.dataset.panel = 'closed'
  showNotice('')
  if (focusPet) {
    try { dom.pet.focus({ preventScroll: true }) } catch (_error) { /* ignore */ }
  }
}

function togglePanel() {
  if (ui.settingsOpen) closePanel(true)
  else openPanel()
}

// -------------------------------------------------------------------------
// Mouse pass-through and dragging
// -------------------------------------------------------------------------

function setInteractive(next) {
  if (next === interactive) return
  interactive = next
  if (window.haidanHost && typeof window.haidanHost.setIgnore === 'function') {
    window.haidanHost.setIgnore(!next)
  }
}

function syncInteractive(x, y) {
  if (ui.dragging) return
  const element = document.elementFromPoint(x, y)
  const hit = element && element.closest ? element.closest('[data-hd-interactive]') : null
  setInteractive(Boolean(hit))
}

function nudge(dx, dy) {
  const p = clampPosition((state.x == null ? defaultPosition().x : state.x) + dx, (state.y == null ? defaultPosition().y : state.y) + dy)
  state.x = p.x
  state.y = p.y
  renderPosition()
  saveSoon()
}

// -------------------------------------------------------------------------
// Wiring
// -------------------------------------------------------------------------

function applyStaticText() {
  document.documentElement.lang = isZh ? 'zh-CN' : 'en'
  document.title = tr('settings.title')
  Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (element) {
    element.textContent = tr(element.getAttribute('data-i18n'))
  })
  dom.pet.setAttribute('aria-label', tr('aria.pet'))
  dom.gear.setAttribute('aria-label', tr('aria.settings'))
  dom.gear.title = tr('aria.settings')
  dom.panel.setAttribute('aria-label', tr('settings.title'))
  dom.panelClose.setAttribute('aria-label', tr('settings.close'))
  dom.pause.setAttribute('aria-label', tr('settings.pause'))
  dom.notify.setAttribute('aria-label', tr('settings.notify'))
}

function buildSegments() {
  INTERVALS.forEach(function (minutes) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'hd-seg'
    button.setAttribute('data-minutes', String(minutes))
    button.setAttribute('aria-label', tr('settings.minutes', { n: minutes }))
    button.textContent = String(minutes)
    button.addEventListener('click', function () { chooseInterval(minutes) })
    dom.segments.appendChild(button)
  })
}

function wire() {
  dragBinding = bindPetDrag({
    element: dom.pet,
    getPosition: position,
    setDragging(value) { ui.dragging = value },
    setInteractive,
    onStart() { motion.beginDrag() },
    move(x, y) {
      const next = clampPosition(x, y)
      state.x = next.x; state.y = next.y
      renderPosition(); saveSoon()
    },
    onDrop() { saveNow(); motion.endDrag() },
    onTap: tapPet,
    syncInteractive,
  })
  dom.pet.addEventListener('contextmenu', function (event) {
    event.preventDefault()
    togglePanel()
  })
  dom.pet.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      togglePanel()
      return
    }
    const step = event.shiftKey ? 32 : 12
    if (event.key === 'ArrowLeft') { event.preventDefault(); nudge(-step, 0) }
    else if (event.key === 'ArrowRight') { event.preventDefault(); nudge(step, 0) }
    else if (event.key === 'ArrowUp') { event.preventDefault(); nudge(0, -step) }
    else if (event.key === 'ArrowDown') { event.preventDefault(); nudge(0, step) }
  })
  dom.gear.addEventListener('click', function (event) { event.stopPropagation(); togglePanel() })
  dom.status.addEventListener('click', function (event) { event.stopPropagation(); togglePanel() })
  dom.panelClose.addEventListener('click', function () { closePanel(true) })
  dom.pause.addEventListener('click', togglePause)
  dom.notify.addEventListener('click', toggleNotify)
  dom.preview.addEventListener('click', previewReminder)
  dom.reset.addEventListener('click', resetPosition)
  dom.quit.addEventListener('click', function () {
    if (window.haidanHost && typeof window.haidanHost.quit === 'function') window.haidanHost.quit()
  })

  window.addEventListener('mousemove', function (event) {
    lastPointer = { x: event.clientX, y: event.clientY }
    syncInteractive(event.clientX, event.clientY)
  }, { passive: true })

  window.addEventListener('mouseleave', function () {
    if (!ui.dragging) setInteractive(false)
  })

  window.addEventListener('resize', function () {
    const p = clampPosition(state.x, state.y)
    state.x = p.x
    state.y = p.y
    renderPosition()
    updatePanelPosition()
  })

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return
    if (ui.settingsOpen) closePanel(true)
    else if (ui.previewing) closePreview()
  })

  document.addEventListener('pointerdown', function (event) {
    if (!ui.settingsOpen) return
    const target = event.target
    if (dom.panel.contains(target) || dom.gear.contains(target) || dom.status.contains(target) || dom.pet.contains(target)) return
    closePanel(false)
  }, true)

  if (window.haidanHost && typeof window.haidanHost.onDemo === 'function') {
    window.haidanHost.onDemo(function () {
      if (waterIsDeferred(state)) { openPanel(); showNotice(tr('focus.waterDeferred')) }
      else fireReminder()
    })
  }
  window.haidanHost?.onFocusOpen?.(() => { openPanel(); focusPanel.focus() })
}

function maybeWelcome() {
  if (state.welcomed) return
  const overdue = typeof state.nextAt === 'number' && state.nextAt <= Date.now()
  state.welcomed = true
  saveNow()
  if (state.paused || overdue || waterIsDeferred(state)) return
  ui.mood = 'happy'
  showBubble('hi', { line: 'hi.welcome' }, 7000)
  renderMood()
}

function maybeCaptureBackground() {
  try {
    const params = new URLSearchParams(window.location.search)
    if (!params.get('capture')) return
    const bg = params.get('bg')
    const allowed = { sage: true, dark: true, light: true }
    document.body.classList.add('capture-' + (allowed[bg] ? bg : 'sage'))
  } catch (_error) {
    // Query parsing is only a development aid.
  }
}

function demo(name) {
  ui.demo = true
  motion.reset()
  if (bubbleHideTimer) {
    window.clearTimeout(bubbleHideTimer)
    bubbleHideTimer = null
  }
  clearCalmTimer()
  closePanel(false)
  hideBubble()
  ui.previewing = false
  ui.remindLoud = false
  ui.mood = 'idle'
  state.paused = false
  state.focusSession = null
  state.focusNotice = false
  state.nextAt = Date.now() + 60 * 60 * 1000
  state.x = Math.round((window.innerWidth - PET_SIZE) / 2)
  state.y = Math.round((window.innerHeight - PET_SIZE) / 2)
  if (name === 'settings' || name === 'focus-settings') state.y = Math.max(EDGE, window.innerHeight - PET_SIZE - 55)
  renderPosition()
  renderMood()
  renderStatus()
  renderPanel()
  if (name === 'remind') {
    ui.mood = 'remind'
    ui.remindLoud = true
    ui.previewing = false
    ui.bubble = { kind: 'remind' }
    renderBubble()
    renderMood()
  } else if (name === 'preview') {
    ui.previewing = true
    ui.mood = 'remind'
    ui.remindLoud = true
    ui.bubble = { kind: 'remind' }
    renderBubble()
    renderMood()
  } else if (name === 'cheer') {
    state.cups = 3
    ui.mood = 'happy'
    showBubble('cheer', null, 600000)
    renderMood()
    renderStatus()
    renderPanel()
  } else if (['tap', 'look-left', 'look-right', 'settle', 'drinking', 'blink', 'content'].includes(name)) {
    motion.play(name)
  } else if (name === 'dragging') {
    motion.beginDrag()
  } else if (name === 'focus' || name === 'focus-settings') {
    startFocus(state, 25)
    renderStatus()
    renderMood()
    renderPanel()
    if (name === 'focus-settings') openPanel()
  } else if (name === 'focus-done') {
    state.focusNotice = true
    renderStatus()
    maybeShowFocusCompletion()
  } else if (name === 'settings') {
    openPanel()
  } else if (name === 'welcome') {
    ui.mood = 'happy'
    showBubble('hi', { line: 'hi.welcome' }, 600000)
    renderMood()
  }
}

function debugBounds() {
  const rects = [dom.pet.getBoundingClientRect()]
  if (!dom.bubble.hidden) rects.push(dom.bubble.getBoundingClientRect())
  if (!dom.panel.hidden) rects.push(dom.panel.getBoundingClientRect())
  rects.push(dom.status.getBoundingClientRect())
  let left = Infinity
  let top = Infinity
  let right = -Infinity
  let bottom = -Infinity
  rects.forEach(function (rect) {
    if (!rect || !rect.width) return
    left = Math.min(left, rect.left)
    top = Math.min(top, rect.top)
    right = Math.max(right, rect.right)
    bottom = Math.max(bottom, rect.bottom)
  })
  return { x: left, y: top, width: right - left, height: bottom - top }
}

// -------------------------------------------------------------------------
// Boot
// -------------------------------------------------------------------------

const artwork = buildUrchin(dom.urchin)
const motion = createMotion({ root: dom.root, pet: dom.pet, ...artwork })
const focusPanel = createFocusPanel(state, {
  start: startFocusSession,
  pause: pauseFocusSession,
  stop: stopFocusSession,
  dismiss: dismissFocus,
  chooseDuration(minutes) { state.focusDurationMin = minutes; saveNow(); focusPanel.render() },
  format: formatRemaining,
})
let dragBinding
buildSegments()
applyStaticText()
maybeCaptureBackground()
wire()
const stopVisibility = window.haidanHost?.onVisibility?.(visible => {
  if (!visible) dragBinding?.cancel()
  motion.setVisible(visible)
})

const initial = clampPosition(state.x, state.y)
state.x = initial.x
state.y = initial.y
renderPosition()
renderMood()
renderStatus()
renderPanel()
maybeWelcome()
tick()

if (window.haidanHost && typeof window.haidanHost.setIgnore === 'function') {
  window.haidanHost.setIgnore(true)
}

const tickTimer = window.setInterval(tick, 1000)
window.addEventListener('beforeunload', () => {
  clearTimeout(saveTimer)
  clearTimeout(bubbleHideTimer)
  clearTimeout(calmTimer)
  clearTimeout(noticeTimer)
  clearInterval(tickTimer)
  saveNow()
  dragBinding?.dispose()
  stopVisibility?.()
  motion.dispose()
})

window.__haidanDebug = {
  demo: demo,
  bounds: debugBounds,
  state: function () { return Object.assign({}, state) },
  fire: fireReminder,
  motion: () => motion.snapshot(),
}
