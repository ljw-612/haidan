import { FOCUS_DURATIONS, remainingFocus } from '../shared/focus.mjs'
import { tr } from '../shared/i18n.mjs'

export function createFocusPanel(state, { start, pause, stop, dismiss, chooseDuration, format }) {
  const get = name => document.getElementById('hd-focus-' + name)
  const options = get('options')
  for (const duration of FOCUS_DURATIONS) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'hd-seg'
    button.dataset.focusMinutes = String(duration)
    button.textContent = tr('settings.minutes', { n: duration })
    button.setAttribute('aria-label', tr('focus.minutes', { n: duration }))
    button.addEventListener('click', () => chooseDuration(duration))
    options.appendChild(button)
  }
  get('start').addEventListener('click', start)
  get('pause').addEventListener('click', pause)
  get('stop').addEventListener('click', stop)
  get('dismiss').addEventListener('click', dismiss)
  return {
    render(now = Date.now()) {
      const session = state.focusSession
      options.hidden = Boolean(session || state.focusNotice)
      for (const button of options.children) {
        const active = Number(button.dataset.focusMinutes) === state.focusDurationMin
        button.classList.toggle('is-active', active)
        button.setAttribute('aria-pressed', String(active))
      }
      get('clock').textContent = state.focusNotice ? '00:00' : format(session ? remainingFocus(session, now) : state.focusDurationMin * 60000)
      get('hint').textContent = tr(state.focusNotice ? 'focus.pending' : !session ? 'focus.hint' : session.status === 'paused' ? 'focus.pausedHint' : 'focus.runningHint')
      get('start').hidden = Boolean(session || state.focusNotice)
      get('pause').hidden = !session
      get('pause').textContent = tr(session?.status === 'paused' ? 'focus.resume' : 'focus.pause')
      get('stop').hidden = !session
      get('dismiss').hidden = !state.focusNotice
    },
    focus() {
      document.getElementById('hd-focus').scrollIntoView({ block: 'nearest' })
      const target = state.focusNotice ? get('dismiss') : state.focusSession ? get('pause') : get('start')
      target.focus({ preventScroll: true })
    },
  }
}
