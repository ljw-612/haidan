'use strict'
;(function () {
  const STORAGE_KEY = 'haidan-desktop/v1'
  const PET_SIZE = 140
  const EDGE = 10
  const BOTTOM_RESERVE = 36
  const SNOOZE_MS = 5 * 60 * 1000
  const INTERVALS = [15, 30, 45, 60, 90]
  const INK = '#1B222B'
  const BODY = '#343C48'
  const FACE_INK = '#141A23'
  const CHEEK = '#F98060'

  const isZh = (navigator.language || '').toLowerCase().startsWith('zh')

  const ZH = {
    'bubble.title': '该喝水啦～',
    'bubble.sub': '海胆的刺刺都干啦，快去接杯水吧！',
    'bubble.drink': '喝啦！',
    'bubble.snooze': '等会儿（5 分钟）',
    'bubble.previewSub': '预览模式：不会改正式提醒和杯数，点「知道啦」收起。',
    'bubble.previewClose': '知道啦',
    'cheer.title': '咕嘟咕嘟～',
    'cheer.sub': '第 {n} 杯水，海胆为你鼓掌！',
    'hi.0': '咕噜～今天也要多喝水哦',
    'hi.1': '刺刺软软的，不扎人！',
    'hi.2': '要不要摸摸我的刺？',
    'hi.3': '海胆在陪你工作～',
    'hi.welcome': '嗨，我是海胆！拖动我随便放，关掉 DSH 我也在～',
    'hi.snooze': '好，5 分钟后再叫你～',
    'status.paused': '已暂停',
    'status.next': '下次 {time}',
    'settings.title': '海胆喝水',
    'settings.interval': '提醒间隔（分钟）',
    'settings.minutes': '{n} 分钟',
    'settings.pause': '暂停提醒',
    'settings.notify': '系统通知',
    'settings.notifyHint': '在忙别的应用时也提醒你',
    'settings.today': '今天已喝',
    'settings.cups': '{n} 杯',
    'settings.preview': '试一下提醒',
    'settings.reset': '回到默认位置',
    'settings.quit': '退出海胆',
    'settings.close': '关闭设置',
    'settings.hint': '按住海胆可以拖到任意位置，右键也能打开设置。',
    'notify.title': '该喝水啦～',
    'notify.body': '海胆提醒你：补充一杯水吧！',
    'aria.pet': '海胆喝水提醒。拖动可以移动位置，按回车打开设置。',
    'aria.settings': '打开海胆设置',
    'aria.status': '今天已喝 {n} 杯，{next}。点击打开设置。',
    'aria.drink': '记录喝了一杯水',
    'aria.snooze': '五分钟后再提醒',
  }

  const EN = {
    'bubble.title': 'Time for water!',
    'bubble.sub': 'My spines are getting dry. Grab a glass!',
    'bubble.drink': 'I drank!',
    'bubble.snooze': 'Later (5 min)',
    'bubble.previewSub': 'Preview only. Your real reminder and water count stay untouched. Tap "Got it" to close.',
    'bubble.previewClose': 'Got it',
    'cheer.title': 'Glug glug~',
    'cheer.sub': 'Cup #{n}! The urchin applauds you.',
    'hi.0': 'Gurgle~ stay hydrated today!',
    'hi.1': 'Soft spines, no prickles!',
    'hi.2': 'Wanna pat my spines?',
    'hi.3': 'Your urchin buddy is here~',
    'hi.welcome': "Hi, I'm your urchin! Drag me anywhere; I stay when DSH closes~",
    'hi.snooze': "Okay, I'll nudge you in 5 minutes~",
    'status.paused': 'Paused',
    'status.next': 'Next {time}',
    'settings.title': 'Urchin water buddy',
    'settings.interval': 'Reminder interval (min)',
    'settings.minutes': '{n} minutes',
    'settings.pause': 'Pause reminders',
    'settings.notify': 'System notification',
    'settings.notifyHint': 'Also remind me while I am in another app',
    'settings.today': 'Drank today',
    'settings.cups': '{n} cups',
    'settings.preview': 'Preview reminder',
    'settings.reset': 'Reset position',
    'settings.quit': 'Quit urchin',
    'settings.close': 'Close settings',
    'settings.hint': 'Drag the urchin anywhere, or right-click it for settings.',
    'notify.title': 'Time for water!',
    'notify.body': 'Your urchin buddy says: drink a glass of water!',
    'aria.pet': 'Urchin water reminder. Drag to move, press Enter for settings.',
    'aria.settings': 'Open urchin settings',
    'aria.status': 'Drank {n} cups today, {next}. Click to open settings.',
    'aria.drink': 'Log a cup of water',
    'aria.snooze': 'Remind me in five minutes',
  }

  const DICT = isZh ? ZH : EN

  function tr(key, vars) {
    let text = DICT[key] || ZH[key] || key
    if (vars) {
      Object.keys(vars).forEach(function (name) {
        text = text.split('{' + name + '}').join(String(vars[name]))
      })
    }
    return text
  }

  function clamp(value, low, high) {
    return Math.min(high, Math.max(low, value))
  }

  function todayKey() {
    const d = new Date()
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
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

  function loadState() {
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
    }
    let saved = null
    try {
      saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null')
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
    return state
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

  const state = loadState()
  const ui = {
    mood: 'idle',
    bubble: null,
    previewing: false,
    remindLoud: false,
    settingsOpen: false,
    dragging: false,
    demo: false,
  }

  let interactive = false
  let dragging = null
  let lastPointer = { x: 0, y: 0 }
  let bubbleHideTimer = null
  let calmTimer = null
  let saveTimer = null
  let lastFired = 0
  let noticeTimer = null

  function saveNow() {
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

  // -------------------------------------------------------------------------
  // Urchin artwork
  // -------------------------------------------------------------------------

  const SPIKES = [
    [-90, 24, 14], [-64, 20, 13], [-38, 26, 14], [-12, 17, 12],
    [14, 24, 14], [40, 19, 13], [66, 26, 14], [92, 16, 12],
    [118, 23, 14], [144, 20, 13], [170, 26, 12], [196, 17, 14],
    [222, 23, 13], [248, 20, 14],
  ]

  function dropShape(scale, fill) {
    return '<path d="M0 -11 C6 -2 10 4 10 8 A10 10 0 0 1 -10 8 C-10 4 -6 -2 0 -11 Z" fill="' +
      fill + '" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round" transform="scale(' + scale + ')"/>'
  }

  function dropIcon(size) {
    return '<svg class="hd-water-icon" width="' + size + '" height="' + size + '" viewBox="0 0 16 16" aria-hidden="true">' +
      '<path d="M8 1.2 C10.8 5.1 12.6 7.6 12.6 9.6 A4.6 4.6 0 0 1 3.4 9.6 C3.4 7.6 5.2 5.1 8 1.2 Z" fill="#6FC3E4" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>' +
      '</svg>'
  }

  function spikeMarkup(rim) {
    return SPIKES.map(function (spike, index) {
      return '<g transform="rotate(' + spike[0] + ' 120 122)">' +
        '<g class="hd-spike" style="--hd-i:' + index + '">' +
        '<line x1="120" y1="54" x2="120" y2="' + (48 - spike[1]) + '" stroke="' + (rim ? '#FFF6E8' : INK) +
        '" stroke-width="' + (spike[2] + (rim ? 5 : 0)) + '" stroke-linecap="round"/></g></g>'
    }).join('')
  }

  function cheeksMarkup(muted) {
    const fill = muted ? '#D98A70' : CHEEK
    const opacity = muted ? ' opacity="0.6"' : ''
    return '<g class="hd-cheeks"' + opacity + '>' +
      '<ellipse class="hd-cheek" cx="82" cy="128" rx="13" ry="8" fill="' + fill + '" transform="rotate(-10 82 128)"/>' +
      '<ellipse class="hd-cheek" cx="158" cy="128" rx="13" ry="8" fill="' + fill + '" transform="rotate(10 158 128)"/>' +
      '</g>'
  }

  const FACES = {
    idle: cheeksMarkup(false) +
      '<g class="hd-eyes" fill="none" stroke="' + FACE_INK + '" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M92 107 L107 118 L92 129"/><path d="M148 107 L133 118 L148 129"/></g>' +
      '<path d="M112 144 Q120 153 128 144" fill="none" stroke="' + FACE_INK + '" stroke-width="6" stroke-linecap="round"/>',
    remind: cheeksMarkup(false) +
      '<g>' +
      '<ellipse cx="99" cy="117" rx="9" ry="10.5" fill="#FFF8EC" stroke="' + FACE_INK + '" stroke-width="3"/>' +
      '<circle cx="100.5" cy="118.5" r="4.3" fill="' + FACE_INK + '"/><circle cx="102.2" cy="116.2" r="1.5" fill="#FFFFFF"/>' +
      '<ellipse cx="141" cy="117" rx="9" ry="10.5" fill="#FFF8EC" stroke="' + FACE_INK + '" stroke-width="3"/>' +
      '<circle cx="139.5" cy="118.5" r="4.3" fill="' + FACE_INK + '"/><circle cx="141.2" cy="116.2" r="1.5" fill="#FFFFFF"/>' +
      '</g>' +
      '<ellipse cx="120" cy="149" rx="7.5" ry="9.5" fill="' + FACE_INK + '" stroke="' + FACE_INK + '" stroke-width="2"/>' +
      '<path d="M115 153 Q120 157 125 153" fill="none" stroke="' + CHEEK + '" stroke-width="4" stroke-linecap="round"/>' +
      '<g transform="translate(168 88)"><g class="hd-sweat">' + dropShape(0.7, '#9BDBF2') + '</g></g>',
    happy: cheeksMarkup(false) +
      '<g fill="none" stroke="' + FACE_INK + '" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M92 121 Q100 107 108 121"/><path d="M132 121 Q140 107 148 121"/></g>' +
      '<path d="M107 143 Q120 161 133 143 Z" fill="' + FACE_INK + '" stroke="' + FACE_INK + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M114 150 Q120 156 126 150" fill="none" stroke="' + CHEEK + '" stroke-width="5" stroke-linecap="round"/>',
    sleepy: cheeksMarkup(true) +
      '<g fill="none" stroke="' + FACE_INK + '" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M92 117 Q100 124 108 117"/><path d="M132 117 Q140 124 148 117"/></g>' +
      '<ellipse cx="120" cy="149" rx="5" ry="6" fill="' + FACE_INK + '"/>' +
      '<g transform="translate(158 92)"><g class="hd-sleep-bubble">' +
      '<circle cx="0" cy="0" r="9" fill="#FFF8EC" stroke="' + INK + '" stroke-width="2.2"/>' +
      '<circle cx="-3" cy="-3" r="2" fill="#FFFFFF"/>' +
      '<path d="M0 0 H7 L0 8 H7" transform="translate(16 -14) scale(0.9)" fill="none" stroke="#FFF8EC" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</g></g>',
  }

  function buildUrchin() {
    const drops = [
      [44, 78, 0.95, -0.2], [196, 64, 0.72, -1.1], [204, 148, 0.58, -0.7],
    ].map(function (d) {
      return '<g transform="translate(' + d[0] + ' ' + d[1] + ')"><g class="hd-drop" style="animation-delay:' + d[3] + 's">' + dropShape(d[2], '#8FD3EE') + '</g></g>'
    }).join('')
    const sparkles = [
      [52, 62, 0.9, 0], [190, 54, 1.1, -0.35], [200, 130, 0.72, -0.7],
    ].map(function (s) {
      return '<g transform="translate(' + s[0] + ' ' + s[1] + ')"><g class="hd-sparkle" style="animation-delay:' + s[3] + 's">' +
        '<path d="M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2 Z" fill="#FFD36E" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round" transform="scale(' + s[2] + ')"/>' +
        '</g></g>'
    }).join('')

    dom.urchin.innerHTML =
      spikeMarkup(true) +
      '<ellipse cx="120" cy="122" rx="83" ry="81" fill="#FFF6E8"/>' +
      spikeMarkup(false) +
      '<g class="hd-drops">' + drops + '</g>' +
      '<g class="hd-sparkles">' + sparkles + '</g>' +
      '<ellipse cx="120" cy="122" rx="76" ry="74" fill="' + BODY + '" stroke="' + INK + '" stroke-width="10"/>' +
      '<ellipse cx="120" cy="128" rx="57" ry="52" fill="#3B4552" opacity="0.28"/>' +
      Object.keys(FACES).map(function (name) {
        return '<g class="hd-face' + (name === 'idle' ? ' is-active' : '') + '" data-face="' + name + '">' + FACES[name] + '</g>'
      }).join('')
  }

  // -------------------------------------------------------------------------
  // Rendering
  // -------------------------------------------------------------------------

  function position() {
    return clampPosition(state.x, state.y)
  }

  function shownMood() {
    if (ui.bubble && ui.bubble.kind === 'remind') return ui.remindLoud ? 'remind' : 'idle'
    if (ui.bubble && ui.bubble.kind === 'cheer') return 'happy'
    if (state.paused && ui.mood === 'idle') return 'sleepy'
    return ui.mood
  }

  function renderMood() {
    const mood = shownMood()
    dom.root.dataset.mood = mood
    Array.prototype.forEach.call(dom.urchin.querySelectorAll('.hd-face'), function (face) {
      face.classList.toggle('is-active', face.dataset.face === mood)
    })
    const drops = dom.urchin.querySelector('.hd-drops')
    const sparkles = dom.urchin.querySelector('.hd-sparkles')
    if (drops) drops.classList.toggle('is-active', mood === 'remind')
    if (sparkles) sparkles.classList.toggle('is-active', mood === 'happy')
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
    const height = ui.bubble.kind === 'remind' ? 172 : 96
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
    const above = aboveSpace >= 340 || aboveSpace > belowSpace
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
    updateSegments()
    dom.pause.setAttribute('aria-checked', state.paused ? 'true' : 'false')
    dom.notify.setAttribute('aria-checked', state.notify ? 'true' : 'false')
    dom.cupTotal.textContent = tr('settings.cups', { n: state.cups })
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
    if (ui.bubble && ui.bubble.kind === 'remind') return
    const keys = ['hi.0', 'hi.1', 'hi.2', 'hi.3']
    const key = keys[Math.floor(Math.random() * keys.length)]
    ui.mood = 'happy'
    showBubble('hi', { line: key }, 2700)
    renderMood()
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
    renderStatus()
    if (!ui.demo && !state.paused && typeof state.nextAt === 'number' && now >= state.nextAt && lastFired !== state.nextAt) {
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

  function beginDrag(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.preventDefault()
    const p = position()
    dragging = {
      px: event.clientX,
      py: event.clientY,
      x: p.x,
      y: p.y,
      moved: false,
    }
    ui.dragging = true
    dom.pet.classList.add('is-dragging')
    setInteractive(true)
    try { dom.pet.setPointerCapture(event.pointerId) } catch (_error) { /* ignore */ }
    window.addEventListener('pointermove', onDragMove)
    window.addEventListener('pointerup', onDragEnd)
    window.addEventListener('pointercancel', onDragEnd)
    window.addEventListener('blur', onDragEnd)
  }

  function onDragMove(event) {
    if (!dragging) return
    const dx = event.clientX - dragging.px
    const dy = event.clientY - dragging.py
    if (!dragging.moved && Math.abs(dx) + Math.abs(dy) > 4) dragging.moved = true
    if (!dragging.moved) return
    const p = clampPosition(dragging.x + dx, dragging.y + dy)
    state.x = p.x
    state.y = p.y
    lastPointer = { x: event.clientX, y: event.clientY }
    renderPosition()
    saveSoon()
  }

  function onDragEnd() {
    if (!dragging) return
    const moved = dragging.moved
    dragging = null
    ui.dragging = false
    dom.pet.classList.remove('is-dragging')
    window.removeEventListener('pointermove', onDragMove)
    window.removeEventListener('pointerup', onDragEnd)
    window.removeEventListener('pointercancel', onDragEnd)
    window.removeEventListener('blur', onDragEnd)
    if (moved) saveNow()
    else tapPet()
    syncInteractive(lastPointer.x, lastPointer.y)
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
    dom.pet.addEventListener('pointerdown', beginDrag)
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
      window.haidanHost.onDemo(function () { fireReminder() })
    }
  }

  function maybeWelcome() {
    if (state.welcomed) return
    const overdue = typeof state.nextAt === 'number' && state.nextAt <= Date.now()
    state.welcomed = true
    saveNow()
    if (state.paused || overdue) return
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
    state.nextAt = Date.now() + 60 * 60 * 1000
    state.x = Math.round((window.innerWidth - PET_SIZE) / 2)
    state.y = Math.round((window.innerHeight - PET_SIZE) / 2)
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

  buildUrchin()
  buildSegments()
  applyStaticText()
  maybeCaptureBackground()
  wire()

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

  window.setInterval(tick, 1000)

  window.__haidanDebug = {
    demo: demo,
    bounds: debugBounds,
    state: function () { return Object.assign({}, state) },
    fire: fireReminder,
  }
})()
