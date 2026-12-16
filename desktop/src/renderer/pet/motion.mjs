const REST = 'translateY(0px) rotate(0deg) scale(1)'
const frame = (transform, offset) => ({ transform, ...(offset === undefined ? {} : { offset }) })

// Finite animations have one owner. A new action cancels the old action and
// its timers; grabbing the pet always wins over a click or drinking feedback.
export function createMotion({ root, pet, eyes, sip, reminder, environment = window }) {
  const media = environment.matchMedia('(prefers-reduced-motion: reduce)')
  let base = 'idle'
  let action = null
  let dragging = false
  let panelOpen = false
  let disposed = false
  let visible = true
  let baseAnimation = null
  let actionAnimations = []
  let eyeAnimations = []
  let blinkTimer = null
  let idleTimer = null
  let phaseTimer = null
  let turn = 1

  const later = (fn, ms) => environment.setTimeout(fn, ms)
  const clear = id => environment.clearTimeout(id)
  const active = () => !disposed && visible && !document.hidden && !media.matches
  const animate = (node, keyframes, options) => node.animate(keyframes, options)

  function stopEyes() {
    eyeAnimations.forEach(animation => animation.cancel())
    eyeAnimations = []
  }
  function stopAction() {
    clear(phaseTimer)
    phaseTimer = null
    actionAnimations.forEach(animation => animation.cancel())
    actionAnimations = []
    action = null
    sip.style.opacity = '0'
  }
  function stopBase() {
    baseAnimation?.cancel()
    baseAnimation = null
    reminder.getAnimations().forEach(animation => animation.cancel())
    reminder.style.opacity = '0'
  }
  function cancelScheduled() {
    clear(blinkTimer)
    clear(idleTimer)
    blinkTimer = idleTimer = null
  }
  function blink() {
    if (!active() || dragging || action === 'drinking') return
    stopEyes()
    eyeAnimations = eyes.map(node => animate(node, [
      frame('scaleY(1)', 0), frame('scaleY(.08)', .4),
      frame('scaleY(.08)', .55), frame('scaleY(1)', 1),
    ], { duration: 230, easing: 'ease-in-out' }))
  }
  function scheduleBlink() {
    clear(blinkTimer)
    if (!active()) return
    blinkTimer = later(() => { blink(); scheduleBlink() }, 4500 + Math.random() * 3500)
  }
  function scheduleIdle() {
    clear(idleTimer)
    if (!active()) return
    idleTimer = later(() => {
      if (base === 'idle' && !panelOpen && !dragging && !action) {
        play(turn > 0 ? 'look-left' : 'look-right')
        turn *= -1
      }
      scheduleIdle()
    }, 14000 + Math.random() * 10000)
  }
  function restore() {
    stopBase()
    root.dataset.action = action || (dragging ? 'dragging' : base)
    if (!active() || action || dragging) return
    if (base === 'remind') {
      baseAnimation = animate(pet, [
        frame(REST, 0), frame('translateY(-4px) rotate(-1.8deg)', .25),
        frame(REST, .5), frame('translateY(-2px) rotate(1.4deg)', .75), frame(REST, 1),
      ], { duration: 1400, iterations: Infinity, easing: 'ease-in-out' })
      animate(reminder, [{ opacity: .7, transform: 'translateY(0)' }, { opacity: 1, transform: 'translateY(-3px)' }], { duration: 1000, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' })
    } else {
      baseAnimation = animate(pet, [frame(REST), frame(base === 'focus' ? 'translateY(-.7px)' : 'translateY(-1.6px) rotate(.5deg)'), frame(REST)], {
        duration: ['paused', 'focus'].includes(base) ? 6200 : 4200, iterations: Infinity, easing: 'ease-in-out',
      })
    }
  }
  function finish() {
    stopAction()
    restore()
  }
  function sequence(name, keyframes, duration, then = finish) {
    stopAction()
    stopBase()
    action = name
    root.dataset.action = name
    if (!active()) { action = null; restore(); return }
    actionAnimations.push(animate(pet, keyframes, { duration, easing: 'ease-in-out', fill: 'forwards' }))
    phaseTimer = later(then, duration)
  }
  function play(name) {
    if (disposed || dragging) return false
    if (action === 'drinking' && name !== 'drinking') return false
    if (name === 'blink') { blink(); return true }
    if (name === 'tap') {
      sequence('tap', [frame(REST), frame('translateY(1px) rotate(-2deg)'), frame('translateY(-2px) rotate(2deg)'), frame(REST)], 680)
      blink()
    } else if (name === 'look-left' || name === 'look-right') {
      const sign = name === 'look-left' ? -1 : 1
      sequence(name, [frame(REST, 0), frame(`rotate(${sign * 2}deg)`, .32), frame(`rotate(${sign * 2}deg)`, .65), frame(REST, 1)], 1550)
    } else if (name === 'settle') {
      sequence('settle', [frame('translateY(-3px) rotate(-1deg)'), frame('translateY(1.4px) scale(1.012,.988)'), frame('translateY(-.6px)'), frame(REST)], 460)
    } else if (name === 'content') {
      sequence('content', [frame(REST), frame('translateY(1.2px) rotate(-1deg)'), frame('translateY(-1px) rotate(1deg)'), frame(REST)], 760)
    } else if (name === 'drinking') {
      stopEyes()
      sequence('drinking', [frame(REST), frame('translateY(1px) rotate(3deg)'), frame('translateY(0) rotate(2deg)'), frame('translateY(1px) rotate(3deg)'), frame(REST)], 1680, () => {
        stopAction()
        play('content')
      })
      if (active()) {
        actionAnimations.push(animate(sip, [
          { opacity: 0, transform: 'translate(4px,4px)' },
          { opacity: .95, transform: 'translate(0,0)', offset: .3 },
          { opacity: 0, transform: 'translate(-9px,-1px)', offset: .75 },
          { opacity: 0, transform: 'translate(-9px,-1px)' },
        ], { duration: 800, iterations: 2, easing: 'ease-in-out' }))
        eyeAnimations = eyes.map(node => animate(node, [frame('scaleY(1)'), frame('scaleY(.25)'), frame('scaleY(1)')], { duration: 800, iterations: 2, easing: 'ease-in-out' }))
      }
    } else return false
    return true
  }
  function setBase(next) {
    if (!['idle', 'paused', 'remind', 'focus'].includes(next)) next = 'idle'
    if (base === next) return
    base = next
    if (['remind', 'paused', 'focus'].includes(next)) { stopAction(); stopEyes() }
    restore()
  }
  function beginDrag() {
    if (disposed || dragging) return
    dragging = true
    stopAction(); stopBase(); stopEyes()
    clear(idleTimer)
    root.dataset.action = 'dragging'
    if (active()) actionAnimations.push(animate(pet, [frame(REST), frame('translateY(-3px) rotate(-2.5deg)')], { duration: 180, easing: 'ease-out', fill: 'forwards' }))
  }
  function endDrag() {
    if (!dragging) return
    dragging = false
    stopAction()
    play('settle')
    scheduleIdle()
  }
  function setPanel(open) {
    panelOpen = open
    if (open && action !== 'drinking') { stopAction(); restore() }
  }
  function suspend() {
    cancelScheduled(); stopAction(); stopBase(); stopEyes()
    root.dataset.action = dragging ? 'dragging' : base
  }
  function resume() {
    suspend()
    if (!active()) return
    if (dragging) { dragging = false; beginDrag() }
    else restore()
    scheduleBlink(); scheduleIdle()
  }
  const onVisibility = () => document.hidden ? suspend() : resume()
  media.addEventListener('change', resume)
  document.addEventListener('visibilitychange', onVisibility)
  resume()
  return {
    setBase, play, beginDrag, endDrag, setPanel,
    setVisible(next) {
      visible = Boolean(next)
      if (visible) resume()
      else suspend()
    },
    reset() { dragging = false; stopAction(); restore() },
    snapshot: () => ({ base, action, dragging, visible, reducedMotion: media.matches }),
    dispose() {
      disposed = true
      suspend()
      media.removeEventListener('change', resume)
      document.removeEventListener('visibilitychange', onVisibility)
    },
  }
}
