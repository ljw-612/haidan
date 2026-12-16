export const FOCUS_DURATIONS = [15, 25, 45]
export const WATER_GRACE_MS = 60000

// Timestamps survive sleep and restarts. Paused sessions store a fixed duration
// instead of counting down behind the pause button.
export function normalizeFocus(value) {
  if (!value || !FOCUS_DURATIONS.includes(value.durationMin)) return null
  if (!['running', 'paused'].includes(value.status)) return null
  const total = value.durationMin * 60000
  if (value.status === 'running') {
    if (!Number.isFinite(value.endsAt) || value.endsAt <= 0) return null
    return { durationMin: value.durationMin, status: 'running', endsAt: value.endsAt, remainingMs: total }
  }
  if (!Number.isFinite(value.remainingMs) || value.remainingMs <= 0 || value.remainingMs > total) return null
  return { durationMin: value.durationMin, status: 'paused', endsAt: null, remainingMs: value.remainingMs }
}

export function remainingFocus(session, now = Date.now()) {
  if (!session) return 0
  return session.status === 'paused' ? session.remainingMs : Math.min(session.durationMin * 60000, Math.max(0, session.endsAt - now))
}

export function startFocus(state, durationMin = state.focusDurationMin, now = Date.now()) {
  if (state.focusSession || !FOCUS_DURATIONS.includes(durationMin)) return false
  state.focusDurationMin = durationMin
  state.focusNotice = false
  state.focusSession = { durationMin, status: 'running', endsAt: now + durationMin * 60000, remainingMs: durationMin * 60000 }
  return true
}

export function completeFocus(state, now = Date.now()) {
  const session = state.focusSession
  if (!session || session.status !== 'running' || now < session.endsAt) return false
  state.focusSession = null
  state.focusNotice = true
  return true
}

export function toggleFocusPause(state, now = Date.now()) {
  if (completeFocus(state, now)) return 'complete'
  const session = state.focusSession
  if (!session) return null
  if (session.status === 'running') {
    session.remainingMs = remainingFocus(session, now)
    session.endsAt = null
    session.status = 'paused'
  } else {
    session.endsAt = now + session.remainingMs
    session.status = 'running'
  }
  return session.status
}

export function releaseWater(state, now = Date.now()) {
  // A deferred drink reminder must not replace the completion feedback or fire
  // in the same click that ends a focus session.
  if (state.nextAt <= now) state.nextAt = now + WATER_GRACE_MS
}

export function endFocus(state, now = Date.now()) {
  const active = Boolean(state.focusSession || state.focusNotice)
  state.focusSession = null
  state.focusNotice = false
  if (active) releaseWater(state, now)
  return active
}

export function waterIsDeferred(state) {
  return Boolean(state.focusSession || state.focusNotice)
}
