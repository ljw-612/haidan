import test from 'node:test'
import assert from 'node:assert/strict'
import { startFocus, completeFocus, toggleFocusPause, endFocus, remainingFocus, normalizeFocus, waterIsDeferred, WATER_GRACE_MS } from '../src/shared/focus.mjs'
import { loadState, todayKey } from '../src/shared/state.mjs'

const blank = () => ({ focusDurationMin: 25, focusSession: null, focusNotice: false, nextAt: 500 })
const load = state => loadState({ getItem: () => JSON.stringify(state) })

test('starting a second session cannot reset a running or paused clock', () => {
  const s = blank()
  assert.equal(startFocus(s, 25, 1000), true)
  assert.equal(s.focusSession.endsAt, 1501000)
  assert.equal(startFocus(s, 45, 6000), false)
  toggleFocusPause(s, 6000)
  assert.equal(startFocus(s, 15, 9000), false)
  assert.equal(s.focusSession.remainingMs, 1495000)
})

test('pause and resume keep exact remaining time through a restart', () => {
  const s = blank()
  startFocus(s, 15, 1000)
  assert.equal(toggleFocusPause(s, 45100), 'paused')
  assert.equal(remainingFocus(s.focusSession, 99999999), 855900)
  const restored = load(s)
  assert.equal(restored.focusSession.remainingMs, 855900)
  assert.equal(toggleFocusPause(restored, 8000000), 'running')
  assert.equal(restored.focusSession.endsAt, 8855900)
})

test('expiry completes once, including on restart or at the pause boundary', () => {
  const s = blank()
  startFocus(s, 25, 1000)
  const end = s.focusSession.endsAt
  assert.equal(completeFocus(s, end - 1), false)
  const restored = load(s)
  assert.equal(completeFocus(restored, end), true)
  assert.equal(restored.focusNotice, true)
  assert.equal(completeFocus(restored, end + 100000), false)
  assert.equal(load(restored).focusNotice, true)
  assert.equal(toggleFocusPause(s, end), 'complete')
  assert.equal(s.focusSession, null)
})

test('paused focus never completes or releases water reminders', () => {
  const s = blank()
  startFocus(s, 15, 1000)
  toggleFocusPause(s, 2000)
  assert.equal(completeFocus(s, 99999999), false)
  assert.equal(waterIsDeferred(s), true)
})

test('a clock moving backwards never inflates the session beyond its chosen duration', () => {
  const s = blank()
  startFocus(s, 15, 1000)
  assert.equal(remainingFocus(s.focusSession, -100000), 900000)
  toggleFocusPause(s, -100000)
  assert.notEqual(normalizeFocus(s.focusSession), null)
})

test('stopping early gives water a grace period and does not claim completion', () => {
  const s = blank()
  startFocus(s, 15, 1000)
  assert.equal(endFocus(s, 4000), true)
  assert.equal(s.focusNotice, false)
  assert.equal(s.nextAt, 4000 + WATER_GRACE_MS)
  assert.equal(waterIsDeferred(s), false)
  assert.equal(completeFocus(s, 99999999), false)
  assert.equal(endFocus(s, 99999999), false)
})

test('completion waits for acknowledgement, keeping future water deadlines', () => {
  const s = blank()
  startFocus(s, 15, 1000)
  const end = s.focusSession.endsAt
  completeFocus(s, end)
  assert.equal(waterIsDeferred(s), true)
  s.nextAt = end + 300000
  endFocus(s, end)
  assert.equal(s.nextAt, end + 300000)
  assert.equal(s.focusNotice, false)
})

test('existing water records migrate and corrupt focus values are discarded', () => {
  const now = Date.now()
  const old = { intervalMin: 45, cups: 3, cupDate: todayKey(), paused: true, nextAt: now + 20000, x: 200, y: 300 }
  const migrated = load(old)
  for (const key of Object.keys(old)) assert.equal(migrated[key], old[key])
  assert.equal(migrated.focusSession, null)
  assert.equal(migrated.focusDurationMin, 25)
  for (const value of [null, {}, { durationMin: 15, status: 'paused', remainingMs: -1 }, { durationMin: 25, status: 'running', endsAt: 'tomorrow' }, { durationMin: 9, status: 'running', endsAt: now }]) assert.equal(normalizeFocus(value), null)
})
