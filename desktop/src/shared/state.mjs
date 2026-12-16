import { FOCUS_DURATIONS, normalizeFocus } from './focus.mjs'

export const STORAGE_KEY = 'haidan-desktop/v1'
export const INTERVALS = [15, 30, 45, 60, 90]
export const SNOOZE_MS = 5 * 60 * 1000

export function todayKey() {
  const d = new Date()
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

export function loadState(storage = window.localStorage, demo = false) {
  const now = Date.now()
  const fallback = {
    intervalMin: 30,
    paused: false,
    nextAt: now + 30 * 60 * 1000,
    cups: 0,
    cupDate: todayKey(),
    x: null,
    y: null,
    notify: false,
    welcomed: false,
    focusDurationMin: 25,
    focusSession: null,
    focusNotice: false,
  }
  let saved = null
  try {
    saved = demo ? null : JSON.parse(storage.getItem(STORAGE_KEY) || 'null')
  } catch (_error) {
    saved = null
  }
  const state = Object.assign({}, fallback, saved && typeof saved === 'object' ? saved : {})
  if (!INTERVALS.includes(state.intervalMin)) state.intervalMin = 30
  if (state.cupDate !== todayKey()) {
    state.cups = 0
    state.cupDate = todayKey()
  }
  if (typeof state.nextAt !== 'number' || !Number.isFinite(state.nextAt)) {
    state.nextAt = now + state.intervalMin * 60 * 1000
  }
  if (state.nextAt < now - 6 * 60 * 60 * 1000) {
    state.nextAt = now + state.intervalMin * 60 * 1000
  }
  state.cups = Number.isFinite(state.cups) ? Math.max(0, Math.floor(state.cups)) : 0
  state.paused = Boolean(state.paused)
  state.notify = Boolean(state.notify)
  state.welcomed = Boolean(state.welcomed)
  state.focusDurationMin = FOCUS_DURATIONS.includes(state.focusDurationMin) ? state.focusDurationMin : 25
  state.focusSession = normalizeFocus(state.focusSession)
  state.focusNotice = !state.focusSession && Boolean(state.focusNotice)
  return state
}

