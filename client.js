window.__ModuleLoader__.load({
  id: '@local/haidan-pet',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef, useCallback } = React

    const NS = 'haidan.pet'
    const STORAGE_KEY = 'haidan-pet/v1'
    const PET_SIZE = 140
    const EDGE = 10
    const BOTTOM_RESERVE = 36
    const SNOOZE_MS = 5 * 60 * 1000
    const INTERVALS = [15, 30, 45, 60, 90]
    const CHEEK = '#F98060'
    const INK = '#1B222B'
    const BODY = '#343C48'
    const FACE_INK = '#141A23'

    const zh = {
      'bubble.title': '该喝水啦～',
      'bubble.sub': '海胆的刺刺都干啦，快去接杯水吧！',
      'bubble.drink': '喝啦！',
      'bubble.snooze': '等会儿（5 分钟）',
      'bubble.previewSub': '预览模式：正式提醒和喝水记录都不会改变。点「知道啦」收起。',
      'bubble.previewClose': '知道啦',
      'hi.snooze': '好，5 分钟后再叫你～',
      'cheer.title': '咕嘟咕嘟～',
      'cheer.sub': '第 {n} 杯水，海胆为你鼓掌！',
      'hi.0': '咕噜～今天也要多喝水哦',
      'hi.1': '刺刺软软的，不扎人！',
      'hi.2': '要不要摸摸我的刺？',
      'hi.3': '海胆在陪你工作～',
      'hi.welcome': '嗨，我是海胆！按住我就能拖走，点下面的水滴看设置～',
      'status.paused': '已暂停',
      'status.next': '下次 {time}',
      'settings.title': '海胆喝水',
      'settings.interval': '提醒间隔（分钟）',
      'settings.minutes': '{n} 分钟',
      'settings.pause': '暂停提醒',
      'settings.notify': '系统通知',
      'settings.notifyHint': '窗口在后台时也提醒你',
      'settings.notifyDenied': '通知权限没有打开，可以在系统设置里允许。',
      'settings.notifyUnsupported': '当前环境不支持系统通知。',
      'settings.today': '今天已喝',
      'settings.cups': '{n} 杯',
      'settings.preview': '试一下提醒',
      'settings.reset': '回到默认位置',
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

    const en = {
      'bubble.title': 'Time for water!',
      'bubble.sub': 'My spines are getting dry. Grab a glass!',
      'bubble.drink': 'I drank!',
      'bubble.snooze': 'Later (5 min)',
      'bubble.previewSub': 'Preview only. Your real reminder and water count stay untouched. Tap "Got it" to close.',
      'bubble.previewClose': 'Got it',
      'hi.snooze': "Okay, I'll nudge you in 5 minutes~",
      'cheer.title': 'Glug glug~',
      'cheer.sub': 'Cup #{n}! The urchin applauds you.',
      'hi.0': 'Gurgle~ stay hydrated today!',
      'hi.1': 'Soft spines, no prickles!',
      'hi.2': 'Wanna pat my spines?',
      'hi.3': 'Your urchin buddy is here~',
      'hi.welcome': "Hi, I'm your urchin! Drag me anywhere, or tap the droplet below for settings~",
      'status.paused': 'Paused',
      'status.next': 'Next {time}',
      'settings.title': 'Urchin water buddy',
      'settings.interval': 'Reminder interval (min)',
      'settings.minutes': '{n} minutes',
      'settings.pause': 'Pause reminders',
      'settings.notify': 'System notification',
      'settings.notifyHint': 'Also remind me when the window is hidden',
      'settings.notifyDenied': 'Notification permission was not granted. Allow it in system settings and try again.',
      'settings.notifyUnsupported': 'System notifications are not available here.',
      'settings.today': 'Drank today',
      'settings.cups': '{n} cups',
      'settings.preview': 'Preview reminder',
      'settings.reset': 'Reset position',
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

    function clamp(value, low, high) {
      return Math.min(high, Math.max(low, value))
    }

    function todayKey() {
      const d = new Date()
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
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
      return {
        x: clamp(Number.isFinite(x) ? x : defaultPosition().x, EDGE, Math.max(EDGE, vw - PET_SIZE - EDGE)),
        y: clamp(Number.isFinite(y) ? y : defaultPosition().y, EDGE, Math.max(EDGE, vh - PET_SIZE - BOTTOM_RESERVE)),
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
      // Coming back from a long break should start a fresh cycle, not fire an
      // instantly overdue reminder from yesterday.
      if (state.nextAt < now - 6 * 60 * 60 * 1000) {
        state.nextAt = now + state.intervalMin * 60 * 1000
      }
      state.cups = Number.isFinite(state.cups) ? Math.max(0, Math.floor(state.cups)) : 0
      state.paused = Boolean(state.paused)
      state.notify = Boolean(state.notify)
      state.welcomed = Boolean(state.welcomed)
      return state
    }

    function saveState(state) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      } catch (_error) {
        // A private window or a disabled storage policy must not break the pet.
      }
    }

    function formatRemaining(ms) {
      const total = Math.max(0, Math.ceil(ms / 1000))
      const minutes = Math.floor(total / 60)
      const seconds = total % 60
      return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0')
    }

    function pushNotification(enabled, title, body) {
      if (!enabled) return
      try {
        if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
        if (typeof document !== 'undefined' && document.visibilityState === 'visible') return
        const note = new Notification(title, { body: body, tag: 'haidan-water' })
        note.onclick = function () {
          try {
            window.focus()
          } catch (_error) {
            // Focus is a best-effort nicety.
          }
          note.close()
        }
      } catch (_error) {
        // Notifications are optional; the speech bubble remains the fallback.
      }
    }

    const SPIKES = [
      [-90, 34, 13],
      [-64, 28, 12],
      [-38, 36, 13],
      [-12, 24, 11],
      [14, 34, 13],
      [40, 26, 12],
      [66, 36, 13],
      [92, 22, 11],
      [118, 32, 13],
      [144, 28, 12],
      [170, 36, 11],
      [196, 24, 13],
      [222, 32, 12],
      [248, 28, 13],
    ]

    function SpikeCrown(props) {
      const rim = Boolean(props && props.rim)
      return h(
        'g',
        null,
        SPIKES.map(function (spike, index) {
          return h(
            'g',
            { key: 'spike-' + index, transform: 'rotate(' + spike[0] + ' 120 122)' },
            h(
              'g',
              { className: 'hd-spike', style: { '--hd-i': String(index) } },
              h('line', {
                x1: 120,
                y1: 54,
                x2: 120,
                y2: 48 - spike[1],
                stroke: rim ? '#FFF6E8' : INK,
                strokeWidth: spike[2] + (rim ? 7 : 0),
                strokeLinecap: 'round',
              }),
            ),
          )
        }),
      )
    }

    function DropShape(props) {
      return h('path', {
        d: 'M0 -11 C6 -2 10 4 10 8 A10 10 0 0 1 -10 8 C-10 4 -6 -2 0 -11 Z',
        fill: props.fill || '#8FD3EE',
        stroke: INK,
        strokeWidth: props.strokeWidth || 2.4,
        strokeLinejoin: 'round',
        transform: props.scale && props.scale !== 1 ? 'scale(' + props.scale + ')' : undefined,
      })
    }

    function FloatingDrop(props) {
      return h(
        'g',
        { transform: 'translate(' + props.x + ' ' + props.y + ')' },
        h(
          'g',
          { className: 'hd-drop', style: { animationDelay: (props.delay || 0) + 's' } },
          h(DropShape, { scale: props.scale || 1, fill: props.fill }),
        ),
      )
    }

    function Sparkle(props) {
      return h(
        'g',
        { transform: 'translate(' + props.x + ' ' + props.y + ')' },
        h(
          'g',
          { className: 'hd-sparkle', style: { animationDelay: (props.delay || 0) + 's' } },
          h('path', {
            d: 'M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2 Z',
            fill: '#FFD36E',
            stroke: INK,
            strokeWidth: 1.6,
            strokeLinejoin: 'round',
            transform: 'scale(' + (props.scale || 1) + ')',
          }),
        ),
      )
    }

    function Cheeks(props) {
      const fill = props.muted ? '#D98A70' : CHEEK
      return h(
        'g',
        { className: 'hd-cheeks', opacity: props.muted ? 0.6 : 1 },
        h('ellipse', {
          className: 'hd-cheek',
          cx: 82,
          cy: 128,
          rx: 13,
          ry: 8,
          fill: fill,
          transform: 'rotate(-10 82 132)',
        }),
        h('ellipse', {
          className: 'hd-cheek',
          cx: 158,
          cy: 128,
          rx: 13,
          ry: 8,
          fill: fill,
          transform: 'rotate(10 158 132)',
        }),
      )
    }

    function IdleFace() {
      return h(
        React.Fragment,
        null,
        h(Cheeks, null),
        h(
          'g',
          {
            className: 'hd-eyes',
            fill: 'none',
            stroke: FACE_INK,
            strokeWidth: 9,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
          },
          h('path', { d: 'M 92 107 L 107 118 L 92 129' }),
          h('path', { d: 'M 148 107 L 133 118 L 148 129' }),
        ),
        h('path', {
          d: 'M 112 144 Q 120 153 128 144',
          fill: 'none',
          stroke: FACE_INK,
          strokeWidth: 6,
          strokeLinecap: 'round',
        }),
      )
    }

    function RemindFace() {
      return h(
        React.Fragment,
        null,
        h(Cheeks, null),
        h(
          'g',
          null,
          h('ellipse', {
            cx: 99,
            cy: 117,
            rx: 9,
            ry: 10.5,
            fill: '#FFF8EC',
            stroke: FACE_INK,
            strokeWidth: 3,
          }),
          h('circle', { cx: 100.5, cy: 118.5, r: 4.3, fill: FACE_INK }),
          h('circle', { cx: 102.2, cy: 116.2, r: 1.5, fill: '#FFFFFF' }),
          h('ellipse', {
            cx: 141,
            cy: 117,
            rx: 9,
            ry: 10.5,
            fill: '#FFF8EC',
            stroke: FACE_INK,
            strokeWidth: 3,
          }),
          h('circle', { cx: 139.5, cy: 118.5, r: 4.3, fill: FACE_INK }),
          h('circle', { cx: 141.2, cy: 116.2, r: 1.5, fill: '#FFFFFF' }),
        ),
        h('ellipse', { cx: 120, cy: 149, rx: 7.5, ry: 9.5, fill: FACE_INK, stroke: FACE_INK, strokeWidth: 2 }),
        h('path', {
          d: 'M 115 153 Q 120 157 125 153',
          fill: 'none',
          stroke: CHEEK,
          strokeWidth: 4,
          strokeLinecap: 'round',
        }),
        h(
          'g',
          { transform: 'translate(168 88)' },
          h(
            'g',
            { className: 'hd-sweat' },
            h(DropShape, { scale: 0.7, fill: '#9BDBF2' }),
          ),
        ),
      )
    }

    function HappyFace() {
      return h(
        React.Fragment,
        null,
        h(Cheeks, null),
        h(
          'g',
          {
            fill: 'none',
            stroke: FACE_INK,
            strokeWidth: 9,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
          },
          h('path', { d: 'M 92 121 Q 100 107 108 121' }),
          h('path', { d: 'M 132 121 Q 140 107 148 121' }),
        ),
        h('path', {
          d: 'M 107 143 Q 120 161 133 143 Z',
          fill: FACE_INK,
          stroke: FACE_INK,
          strokeWidth: 2,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M 114 150 Q 120 156 126 150',
          fill: 'none',
          stroke: CHEEK,
          strokeWidth: 5,
          strokeLinecap: 'round',
        }),
      )
    }

    function SleepyFace() {
      return h(
        React.Fragment,
        null,
        h(Cheeks, { muted: true }),
        h(
          'g',
          {
            fill: 'none',
            stroke: FACE_INK,
            strokeWidth: 8,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
          },
          h('path', { d: 'M 92 117 Q 100 124 108 117' }),
          h('path', { d: 'M 132 117 Q 140 124 148 117' }),
        ),
        h('ellipse', { cx: 120, cy: 149, rx: 5, ry: 6, fill: FACE_INK }),
        h(
          'g',
          { transform: 'translate(158 92)' },
          h(
            'g',
            { className: 'hd-sleep-bubble' },
            h('circle', { cx: 0, cy: 0, r: 9, fill: '#FFF8EC', stroke: INK, strokeWidth: 2.2 }),
            h('circle', { cx: -3, cy: -3, r: 2, fill: '#FFFFFF' }),
            h('path', {
              d: 'M 0 0 H 7 L 0 8 H 7',
              transform: 'translate(16 -14) scale(0.9)',
              fill: 'none',
              stroke: '#FFF8EC',
              strokeWidth: 2.2,
              strokeLinecap: 'round',
              strokeLinejoin: 'round',
            }),
          ),
        ),
      )
    }

    function Urchin(props) {
      const mood = props.mood
      let face = h(IdleFace, null)
      if (mood === 'remind') face = h(RemindFace, null)
      else if (mood === 'happy') face = h(HappyFace, null)
      else if (mood === 'sleepy') face = h(SleepyFace, null)

      return h(
        'svg',
        { className: 'hd-urchin', viewBox: '0 0 240 240', 'aria-hidden': true, focusable: false },
        h(SpikeCrown, { rim: true }),
        h('ellipse', { cx: 120, cy: 122, rx: 84, ry: 82, fill: '#FFF6E8' }),
        h(SpikeCrown, null),
        mood === 'remind'
          ? h(
              React.Fragment,
              null,
              h(FloatingDrop, { x: 44, y: 78, scale: 0.95, delay: -0.2 }),
              h(FloatingDrop, { x: 196, y: 64, scale: 0.72, delay: -1.1 }),
              h(FloatingDrop, { x: 204, y: 148, scale: 0.58, delay: -0.7 }),
            )
          : null,
        mood === 'happy'
          ? h(
              React.Fragment,
              null,
              h(Sparkle, { x: 52, y: 62, scale: 0.9, delay: 0 }),
              h(Sparkle, { x: 190, y: 54, scale: 1.1, delay: -0.35 }),
              h(Sparkle, { x: 200, y: 130, scale: 0.72, delay: -0.7 }),
            )
          : null,
        h('ellipse', { cx: 120, cy: 122, rx: 76, ry: 74, fill: BODY, stroke: INK, strokeWidth: 10 }),
        h('ellipse', { cx: 120, cy: 128, rx: 57, ry: 52, fill: '#3B4552', opacity: 0.28 }),
        face,
      )
    }

    function WaterDropIcon(props) {
      const size = props.size || 14
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 16 16',
          'aria-hidden': true,
          focusable: false,
          className: 'hd-water-icon',
        },
        h('path', {
          d: 'M8 1.2 C10.8 5.1 12.6 7.6 12.6 9.6 A4.6 4.6 0 0 1 3.4 9.6 C3.4 7.6 5.2 5.1 8 1.2 Z',
          fill: '#6FC3E4',
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeLinejoin: 'round',
        }),
      )
    }

    function GearIcon() {
      return h(
        'svg',
        {
          width: 15,
          height: 15,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 2.2,
          strokeLinecap: 'round',
          'aria-hidden': true,
          focusable: false,
        },
        h('path', { d: 'M4 7h9' }),
        h('path', { d: 'M17 7h3' }),
        h('circle', { cx: 15, cy: 7, r: 2.2 }),
        h('path', { d: 'M4 17h3' }),
        h('path', { d: 'M11 17h9' }),
        h('circle', { cx: 9, cy: 17, r: 2.2 }),
      )
    }

    function CloseIcon() {
      return h(
        'svg',
        {
          width: 13,
          height: 13,
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 2.4,
          strokeLinecap: 'round',
          'aria-hidden': true,
          focusable: false,
        },
        h('path', { d: 'M3 3l10 10' }),
        h('path', { d: 'M13 3L3 13' }),
      )
    }

    const CSS = `
      .hd-root {
        position: fixed;
        width: ${PET_SIZE}px;
        height: ${PET_SIZE}px;
        pointer-events: none;
        z-index: 40;
        font-family: "SF Pro Rounded", "Nunito", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
        color: var(--hd-ink, #1B222B);
        -webkit-font-smoothing: antialiased;
        --hd-surface: var(--dsw-alias-bg-layer-2, #FFFDF7);
        --hd-ink: var(--dsw-alias-label-primary, #1B222B);
        --hd-muted: var(--dsw-alias-label-secondary, #6B5F50);
        --hd-line: var(--dsw-alias-label-primary, #1B222B);
        --hd-soft: var(--dsw-alias-bg-layer-3, #F1E7D6);
        --hd-soft: color-mix(in srgb, #F98060 10%, var(--hd-surface));
        --hd-accent: #F98060;
        --hd-danger: #C2603C;
      }
      body[data-ds-dark-theme] .hd-root { --hd-danger: #F0A184; }
      .hd-root, .hd-root * { box-sizing: border-box; }
      .hd-sr {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
        border: 0;
      }
      .hd-pet {
        position: absolute;
        inset: 0;
        pointer-events: none;
        cursor: grab;
        touch-action: none;
        -webkit-tap-highlight-color: transparent;
        user-select: none;
        -webkit-user-select: none;
        outline: none;
        animation: hd-bob 3.8s ease-in-out infinite;
        transform-origin: 50% 82%;
        filter: drop-shadow(0 10px 9px rgba(20, 30, 40, 0.22));
        isolation: isolate;
      }
      .hd-pet::before {
        content: "";
        position: absolute;
        inset: 7%;
        border-radius: 50%;
        background: radial-gradient(circle at 50% 45%, rgba(255, 250, 240, 0.25), rgba(255, 250, 240, 0) 70%);
        filter: blur(7px);
        z-index: 0;
        pointer-events: none;
      }
      .hd-urchin {
        position: relative;
        z-index: 1;
        display: block;
        width: 100%;
        height: 100%;
        overflow: visible;
        pointer-events: none;
        transition: transform 0.24s ease;
      }
      .hd-pet, .hd-pet * { cursor: inherit; }
      .hd-urchin ellipse,
      .hd-urchin circle,
      .hd-urchin line,
      .hd-urchin path { pointer-events: auto; }
      .hd-root:hover .hd-urchin { transform: scale(1.035); }
      .hd-pet:focus-visible {
        outline: 3px solid var(--hd-accent);
        outline-offset: 5px;
        border-radius: 50%;
      }
      .hd-pet.is-dragging {
        cursor: grabbing;
        animation: none;
        transform: scale(1.035) rotate(-1.5deg);
      }
      .hd-pet.is-dragging .hd-urchin { transform: scale(1.02); }
      .hd-spike {
        transform-box: view-box;
        transform-origin: 120px 122px;
        animation: hd-spine 4.6s ease-in-out infinite;
        animation-delay: calc(var(--hd-i, 0) * -0.31s);
      }
      @keyframes hd-spine {
        0%, 100% { transform: rotate(-2.1deg); }
        50% { transform: rotate(2.1deg); }
      }
      @keyframes hd-spine-fast {
        0%, 100% { transform: rotate(-5.4deg); }
        50% { transform: rotate(5.4deg); }
      }
      @keyframes hd-spine-happy {
        0%, 100% { transform: rotate(-3.8deg); }
        50% { transform: rotate(3.8deg); }
      }
      .hd-root[data-mood="remind"] .hd-spike {
        animation-name: hd-spine-fast;
        animation-duration: 0.48s;
        animation-delay: calc(var(--hd-i, 0) * -0.045s);
      }
      .hd-root[data-mood="happy"] .hd-spike {
        animation-name: hd-spine-happy;
        animation-duration: 0.62s;
        animation-delay: calc(var(--hd-i, 0) * -0.06s);
      }
      .hd-eyes {
        transform-box: view-box;
        transform-origin: 120px 118px;
        animation: hd-blink 7s infinite;
      }
      @keyframes hd-blink {
        0%, 92%, 100% { transform: scaleY(1); }
        94%, 95.5% { transform: scaleY(0.08); }
      }
      .hd-root[data-mood="remind"] .hd-cheek { animation: hd-cheek-pulse 0.8s ease-in-out infinite alternate; }
      @keyframes hd-cheek-pulse { from { opacity: 0.72; } to { opacity: 1; } }
      .hd-drop {
        animation: hd-drop-float 2.2s ease-in-out infinite;
      }
      @keyframes hd-drop-float {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-8px); }
      }
      .hd-sweat {
        animation: hd-sweat-fall 1.35s ease-in-out infinite;
      }
      @keyframes hd-sweat-fall {
        0%, 100% { transform: translateY(0); opacity: 1; }
        70% { transform: translateY(12px); opacity: 0; }
        71% { transform: translateY(0); opacity: 0; }
        85% { opacity: 1; }
      }
      .hd-sparkle {
        transform-box: fill-box;
        transform-origin: center;
        animation: hd-sparkle-pop 1.15s ease-in-out infinite;
      }
      @keyframes hd-sparkle-pop {
        0%, 100% { transform: scale(0.3) rotate(0deg); opacity: 0; }
        45% { transform: scale(1.15) rotate(25deg); opacity: 1; }
      }
      .hd-sleep-bubble {
        animation: hd-sleep 3.2s ease-in-out infinite;
      }
      @keyframes hd-sleep {
        0%, 100% { transform: translateY(0); opacity: 0.9; }
        50% { transform: translateY(-7px); opacity: 1; }
      }
      .hd-root[data-mood="remind"] .hd-pet { animation: hd-hop 0.92s ease-in-out infinite; }
      @keyframes hd-hop {
        0%, 100% { transform: translateY(0) rotate(0deg); }
        18% { transform: translateY(-8px) rotate(-2deg); }
        38% { transform: translateY(0) rotate(0deg); }
        54% { transform: translateY(-5px) rotate(2deg); }
        72% { transform: translateY(0) rotate(0deg); }
      }
      .hd-root[data-mood="happy"] .hd-pet { animation: hd-happy 0.56s ease-in-out 3; }
      @keyframes hd-happy {
        0%, 100% { transform: translateY(0) scale(1, 1); }
        35% { transform: translateY(-9px) scale(0.97, 1.04); }
        65% { transform: translateY(1px) scale(1.04, 0.96); }
      }
      .hd-root .hd-pet.is-dragging { animation: none; transform: scale(1.035) rotate(-1.5deg); }
      .hd-root[data-mood="sleepy"] .hd-pet { animation: hd-sleepy 5s ease-in-out infinite; }
      @keyframes hd-sleepy {
        0%, 100% { transform: translateY(1px) rotate(-1deg) scale(1, 0.985); }
        50% { transform: translateY(3px) rotate(1deg) scale(1.01, 0.96); }
      }
      .hd-bubble {
        position: absolute;
        pointer-events: auto;
        --hd-fill: var(--hd-surface);
        pointer-events: none;
        background: var(--hd-fill);
        border: 2.5px solid var(--hd-line);
        border-radius: 18px;
        padding: 13px 14px 12px;
        box-shadow: 0 4px 0 rgba(15, 25, 35, 0.26), 0 14px 30px rgba(15, 25, 35, 0.18);
        z-index: 6;
        animation: hd-pop 0.42s cubic-bezier(0.2, 1.45, 0.4, 1);
      }
      .hd-bubble .hd-btn { pointer-events: auto; }
      .hd-bubble[data-kind="cheer"] { --hd-fill: var(--hd-surface); --hd-fill: color-mix(in srgb, #8FCBB2 18%, var(--hd-surface)); }
      .hd-bubble[data-kind="hi"] { padding: 10px 13px; }
      .hd-bubble[data-side="above"]::before,
      .hd-bubble[data-side="above"]::after,
      .hd-bubble[data-side="below"]::before,
      .hd-bubble[data-side="below"]::after {
        content: "";
        position: absolute;
        left: var(--hd-tail-x, 50%);
        width: 0;
        height: 0;
        transform: translateX(-50%);
        border-left: 9px solid transparent;
        border-right: 9px solid transparent;
      }
      .hd-bubble[data-side="above"]::before {
        bottom: -13px;
        border-top: 13px solid var(--hd-line);
        z-index: 1;
      }
      .hd-bubble[data-side="above"]::after {
        bottom: -8px;
        border-top: 10px solid var(--hd-fill);
        z-index: 2;
      }
      .hd-bubble[data-side="below"]::before {
        top: -13px;
        border-bottom: 13px solid var(--hd-line);
        z-index: 1;
      }
      .hd-bubble[data-side="below"]::after {
        top: -8px;
        border-bottom: 10px solid var(--hd-fill);
        z-index: 2;
      }
      @keyframes hd-pop {
        0% { opacity: 0; transform: translateY(10px) scale(0.86); }
        62% { opacity: 1; transform: translateY(-2px) scale(1.02); }
        100% { opacity: 1; transform: translateY(0) scale(1); }
      }
      .hd-bubble-title {
        font-size: 16px;
        font-weight: 800;
        letter-spacing: 0.2px;
        line-height: 1.25;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .hd-bubble-sub {
        margin-top: 4px;
        font-size: 12px;
        line-height: 1.5;
        color: var(--hd-muted);
        font-weight: 500;
      }
      .hd-bubble-actions {
        display: flex;
        gap: 8px;
        margin-top: 10px;
        flex-wrap: wrap;
      }
      .hd-btn {
        appearance: none;
        border: 2px solid var(--hd-line);
        background: var(--hd-surface);
        color: var(--hd-ink);
        border-radius: 999px;
        height: 32px;
        padding: 0 12px;
        font: inherit;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        box-shadow: 0 3px 0 rgba(15, 25, 35, 0.24);
        transition: transform 0.12s ease, box-shadow 0.12s ease, background 0.16s ease;
        white-space: nowrap;
      }
      .hd-btn:hover { transform: translateY(-1px); background: var(--hd-soft); }
      .hd-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 rgba(15, 25, 35, 0.24); }
      .hd-btn:focus-visible { outline: 3px solid rgba(249, 128, 96, 0.55); outline-offset: 2px; }
      .hd-btn-primary { background: var(--hd-accent); color: #1B222B; }
      .hd-btn-primary:hover { background: #FF967A; }
      .hd-icon-btn {
        appearance: none;
        width: 26px;
        height: 26px;
        border-radius: 50%;
        border: 2px solid var(--hd-line);
        background: var(--hd-surface);
        color: var(--hd-ink);
        display: grid;
        place-items: center;
        cursor: pointer;
        padding: 0;
        flex: 0 0 auto;
      }
      .hd-icon-btn:hover { background: var(--hd-soft); }
      .hd-icon-btn:focus-visible { outline: 3px solid rgba(249, 128, 96, 0.55); outline-offset: 2px; }
      .hd-gear {
        position: absolute;
        top: 0;
        right: 0;
        pointer-events: none;
        opacity: 0;
        transform: translateY(2px) scale(0.88);
        transition: opacity 0.16s ease, transform 0.16s ease, background 0.16s ease;
        z-index: 7;
        box-shadow: 0 2px 0 rgba(15, 25, 35, 0.22);
      }
      .hd-root:hover .hd-gear,
      .hd-gear:focus-visible,
      .hd-root[data-panel="open"] .hd-gear {
        opacity: 1;
        pointer-events: auto;
        transform: translateY(0) scale(1);
      }
      .hd-status {
        position: absolute;
        left: 50%;
        bottom: -9px;
        transform: translateX(-50%);
        pointer-events: auto;
        height: 24px;
        padding: 0 8px;
        border: 2px solid var(--hd-line);
        border-radius: 999px;
        background: var(--hd-surface);
        color: var(--hd-ink);
        display: inline-flex;
        align-items: center;
        gap: 3px;
        font: inherit;
        font-size: 11px;
        font-weight: 800;
        line-height: 1;
        cursor: pointer;
        box-shadow: 0 2px 0 rgba(15, 25, 35, 0.22);
        z-index: 7;
        white-space: nowrap;
        transition: background 0.16s ease, opacity 0.16s ease;
      }
      .hd-status:hover { background: var(--hd-soft); }
      .hd-status:focus-visible { outline: 3px solid rgba(249, 128, 96, 0.55); outline-offset: 2px; }
      .hd-status-more {
        max-width: 0;
        opacity: 0;
        overflow: hidden;
        font-weight: 600;
        color: var(--hd-muted);
        font-variant-numeric: tabular-nums;
        transition: max-width 0.24s ease, opacity 0.2s ease, margin-left 0.2s ease;
      }
      .hd-root:hover .hd-status-more,
      .hd-status:focus-visible .hd-status-more {
        max-width: 132px;
        opacity: 1;
        margin-left: 3px;
      }
      .hd-root[data-bubble="remind"] .hd-gear,
      .hd-root[data-bubble="remind"] .hd-status {
        opacity: 0;
        pointer-events: none;
      }
      .hd-root[data-panel="open"] .hd-status { opacity: 0; pointer-events: none; }
      .hd-panel {
        position: absolute;
        pointer-events: auto;
        background: var(--hd-surface);
        border: 2.5px solid var(--hd-line);
        border-radius: 20px;
        padding: 13px 14px 12px;
        box-shadow: 0 4px 0 rgba(15, 25, 35, 0.26), 0 16px 34px rgba(15, 25, 35, 0.18);
        z-index: 8;
        overflow-y: auto;
        animation: hd-pop 0.34s cubic-bezier(0.2, 1.45, 0.4, 1);
      }
      .hd-panel-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 6px;
      }
      .hd-panel-title {
        font-size: 14.5px;
        font-weight: 800;
        letter-spacing: 0.2px;
        display: flex;
        align-items: center;
        gap: 7px;
      }
      .hd-panel-title-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: var(--hd-accent);
        border: 2px solid var(--hd-line);
        flex: 0 0 auto;
      }
      .hd-panel-label {
        font-size: 11px;
        font-weight: 800;
        color: var(--hd-muted);
        letter-spacing: 0.3px;
        margin: 8px 0 6px;
        text-transform: uppercase;
      }
      .hd-segments {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 5px;
      }
      .hd-seg {
        appearance: none;
        border: 2px solid var(--hd-line);
        background: var(--hd-soft);
        color: var(--hd-ink);
        height: 29px;
        border-radius: 9px;
        font: inherit;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        padding: 0 2px;
        transition: background 0.15s ease, transform 0.12s ease;
      }
      .hd-seg:hover { background: color-mix(in srgb, var(--hd-accent) 16%, var(--hd-surface)); }
      .hd-seg.is-active { background: var(--hd-accent); color: #1B222B; box-shadow: inset 0 -2px 0 rgba(27, 34, 43, 0.18); }
      .hd-seg:focus-visible { outline: 3px solid rgba(249, 128, 96, 0.55); outline-offset: 1px; }
      .hd-switch-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 7px 0;
        border-top: 1.5px dashed color-mix(in srgb, var(--hd-ink) 14%, transparent);
        font-size: 12.5px;
        font-weight: 700;
      }
      .hd-switch-row:first-of-type { border-top: none; }
      .hd-switch-row-text { display: flex; flex-direction: column; gap: 1px; }
      .hd-switch-hint { font-size: 10.5px; font-weight: 500; color: var(--hd-muted); }
      .hd-switch {
        appearance: none;
        width: 38px;
        height: 22px;
        border: 2px solid var(--hd-line);
        border-radius: 999px;
        background: var(--hd-soft);
        padding: 0;
        position: relative;
        cursor: pointer;
        flex: 0 0 auto;
        transition: background 0.18s ease;
      }
      .hd-switch-dot {
        position: absolute;
        top: 2px;
        left: 2px;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: var(--hd-surface);
        border: 1.5px solid var(--hd-line);
        transition: transform 0.18s ease;
      }
      .hd-switch[aria-checked="true"] { background: #8FCBB2; }
      .hd-switch[aria-checked="true"] .hd-switch-dot { transform: translateX(16px); }
      .hd-switch:focus-visible { outline: 3px solid rgba(249, 128, 96, 0.55); outline-offset: 2px; }
      .hd-panel-stat {
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 7px 0 2px;
        padding: 8px 10px;
        border: 1.5px dashed color-mix(in srgb, var(--hd-ink) 16%, transparent);
        border-radius: 11px;
        font-size: 12px;
        font-weight: 600;
        color: var(--hd-muted);
        background: var(--hd-soft);
      }
      .hd-panel-stat b { color: var(--hd-ink); font-size: 13px; }
      .hd-panel-actions {
        display: flex;
        flex-direction: column;
        gap: 7px;
        margin-top: 9px;
      }
      .hd-panel-actions .hd-btn { width: 100%; flex: none; padding: 0 8px; }
      .hd-notice {
        margin-top: 8px;
        font-size: 10.5px;
        line-height: 1.45;
        color: var(--hd-danger);
        font-weight: 600;
      }
      .hd-hint {
        margin-top: 9px;
        font-size: 10.5px;
        line-height: 1.45;
        color: var(--hd-muted);
        font-weight: 500;
      }
      .hd-water-icon { flex: 0 0 auto; display: block; }
      @media (prefers-reduced-motion: reduce) {
        .hd-pet, .hd-spike, .hd-eyes, .hd-cheek, .hd-drop, .hd-sweat, .hd-sparkle, .hd-sleep-bubble, .hd-bubble, .hd-panel {
          animation: none !important;
        }
        .hd-urchin, .hd-urchin * { transition: none !important; }
      }
    `

    function Pet(props) {
      const t = props.t
      const [state, setState] = useState(loadState)
      const [now, setNow] = useState(function () { return Date.now() })
      const [mood, setMood] = useState('idle')
      const [bubble, setBubble] = useState(null)
      const [settingsOpen, setSettingsOpen] = useState(false)
      const [dragging, setDragging] = useState(false)
      const [notice, setNotice] = useState('')
      const [remindLoud, setRemindLoud] = useState(false)
      const [previewing, setPreviewing] = useState(false)
      const petRef = useRef(null)
      const panelRef = useRef(null)
      const gearRef = useRef(null)
      const statusRef = useRef(null)
      const dragRef = useRef(null)
      const bubbleTimer = useRef(null)
      const cheerTimer = useRef(null)
      const calmTimer = useRef(null)
      const firedRef = useRef(0)
      const bubbleKindRef = useRef(null)

      bubbleKindRef.current = bubble ? bubble.kind : null

      const tr = useCallback(
        function (key, vars) {
          let text
          try {
            text = typeof t === 'function' ? t(key) : undefined
          } catch (_error) {
            text = undefined
          }
          if (!text || text === key) text = zh[key] || key
          if (vars) {
            Object.keys(vars).forEach(function (name) {
              text = text.split('{' + name + '}').join(String(vars[name]))
            })
          }
          return text
        },
        [t],
      )

      const clearBubbleTimer = function () {
        if (bubbleTimer.current) {
          window.clearTimeout(bubbleTimer.current)
          bubbleTimer.current = null
        }
      }

      const clearCheerTimer = function () {
        if (cheerTimer.current) {
          window.clearTimeout(cheerTimer.current)
          cheerTimer.current = null
        }
      }

      const clearCalmTimer = function () {
        if (calmTimer.current) {
          window.clearTimeout(calmTimer.current)
          calmTimer.current = null
        }
      }

      const focusPet = function () {
        const node = petRef.current
        if (!node) return
        try {
          node.focus({ preventScroll: true })
        } catch (_error) {
          try { node.focus() } catch (_ignored) {}
        }
      }

      // The loud hop-and-wiggle is a short attention grab. After it, the pet
      // stays beside the open bubble in its calm idle pose instead of bouncing
      // for the whole interval.
      const beginReminder = function () {
        clearCalmTimer()
        setRemindLoud(true)
        setMood('remind')
        setBubble({ kind: 'remind' })
        calmTimer.current = window.setTimeout(function () {
          setRemindLoud(false)
          setMood(function (current) { return current === 'remind' ? 'idle' : current })
          calmTimer.current = null
        }, 8000)
      }

      const showTransientBubble = function (next, duration) {
        clearBubbleTimer()
        clearCheerTimer()
        clearCalmTimer()
        setPreviewing(false)
        setRemindLoud(false)
        setBubble(next)
        bubbleTimer.current = window.setTimeout(function () {
          setBubble(function (current) {
            return current === next ? null : current
          })
          setMood(function (current) {
            return current === 'happy' ? 'idle' : current
          })
          bubbleTimer.current = null
        }, duration)
      }

      const openSettings = function () {
        if (bubbleKindRef.current === 'remind') return
        clearBubbleTimer()
        clearCheerTimer()
        clearCalmTimer()
        setRemindLoud(false)
        setPreviewing(false)
        setBubble(null)
        setMood('idle')
        const nextOpen = !settingsOpen
        setSettingsOpen(nextOpen)
        if (!nextOpen) focusPet()
      }

      const closePreview = function () {
        clearBubbleTimer()
        clearCheerTimer()
        clearCalmTimer()
        setPreviewing(false)
        setRemindLoud(false)
        setBubble(null)
        setMood('idle')
        focusPet()
      }

      const tapPet = function () {
        if (bubbleKindRef.current === 'remind') return
        if (settingsOpen) {
          setSettingsOpen(false)
          focusPet()
          return
        }
        const keys = ['hi.0', 'hi.1', 'hi.2', 'hi.3']
        const key = keys[Math.floor(Math.random() * keys.length)]
        setMood('happy')
        showTransientBubble({ kind: 'hi', line: key }, 2700)
      }

      const drink = function () {
        const today = todayKey()
        clearBubbleTimer()
        clearCheerTimer()
        clearCalmTimer()
        setPreviewing(false)
        setRemindLoud(false)
        setState(function (current) {
          return Object.assign({}, current, {
            cups: (current.cupDate === today ? current.cups : 0) + 1,
            cupDate: today,
            nextAt: Date.now() + current.intervalMin * 60 * 1000,
          })
        })
        firedRef.current = 0
        setMood('happy')
        setBubble({ kind: 'cheer' })
        cheerTimer.current = window.setTimeout(function () {
          setBubble(function (current) {
            return current && current.kind === 'cheer' ? null : current
          })
          setMood('idle')
          cheerTimer.current = null
        }, 3000)
      }

      const snooze = function () {
        clearBubbleTimer()
        clearCheerTimer()
        clearCalmTimer()
        setPreviewing(false)
        setRemindLoud(false)
        setMood('happy')
        setState(function (current) {
          return Object.assign({}, current, { nextAt: Date.now() + SNOOZE_MS })
        })
        firedRef.current = 0
        showTransientBubble({ kind: 'hi', line: 'hi.snooze' }, 2400)
      }

      const preview = function () {
        setSettingsOpen(false)
        setNotice('')
        clearBubbleTimer()
        clearCheerTimer()
        setPreviewing(true)
        beginReminder()
      }

      const togglePause = function () {
        clearBubbleTimer()
        clearCheerTimer()
        clearCalmTimer()
        setPreviewing(false)
        setRemindLoud(false)
        setBubble(null)
        setMood('idle')
        setState(function (current) {
          const paused = !current.paused
          return Object.assign({}, current, {
            paused: paused,
            nextAt: paused ? current.nextAt : Date.now() + current.intervalMin * 60 * 1000,
          })
        })
        firedRef.current = 0
      }

      const chooseInterval = function (minutes) {
        clearBubbleTimer()
        clearCheerTimer()
        clearCalmTimer()
        setPreviewing(false)
        setRemindLoud(false)
        setBubble(null)
        setMood('idle')
        setState(function (current) {
          return Object.assign({}, current, {
            intervalMin: minutes,
            nextAt: Date.now() + minutes * 60 * 1000,
          })
        })
        firedRef.current = 0
        setNotice('')
      }

      const resetPosition = function () {
        const next = defaultPosition()
        setState(function (current) {
          return Object.assign({}, current, { x: next.x, y: next.y })
        })
        setSettingsOpen(false)
      }

      const toggleNotifications = function () {
        const want = !state.notify
        if (!want) {
          setState(function (current) { return Object.assign({}, current, { notify: false }) })
          setNotice('')
          return
        }
        if (typeof Notification === 'undefined') {
          setNotice(tr('settings.notifyUnsupported'))
          return
        }
        const granted = function () {
          setState(function (current) { return Object.assign({}, current, { notify: true }) })
          setNotice('')
        }
        if (Notification.permission === 'granted') {
          granted()
          return
        }
        if (Notification.permission === 'denied') {
          setNotice(tr('settings.notifyDenied'))
          return
        }
        try {
          const request = Notification.requestPermission()
          if (request && typeof request.then === 'function') {
            request.then(function (permission) {
              if (permission === 'granted') granted()
              else setNotice(tr('settings.notifyDenied'))
            }).catch(function () {
              setNotice(tr('settings.notifyDenied'))
            })
          } else {
            setNotice(tr('settings.notifyDenied'))
          }
        } catch (_error) {
          setNotice(tr('settings.notifyDenied'))
        }
      }

      const nudge = function (dx, dy) {
        setState(function (current) {
          const next = clampPosition((current.x == null ? defaultPosition().x : current.x) + dx, (current.y == null ? defaultPosition().y : current.y) + dy)
          return Object.assign({}, current, next)
        })
      }

      useEffect(function () {
        const timer = window.setInterval(function () {
          setNow(Date.now())
          const today = todayKey()
          setState(function (current) {
            if (current.cupDate === today) return current
            return Object.assign({}, current, { cups: 0, cupDate: today })
          })
        }, 1000)
        return function () { window.clearInterval(timer) }
      }, [])

      useEffect(function () {
        const timer = window.setTimeout(function () { saveState(state) }, 280)
        return function () { window.clearTimeout(timer) }
      }, [state])

      useEffect(function () {
        if (state.x != null && state.y != null) return
        const next = defaultPosition()
        setState(function (current) {
          if (current.x != null && current.y != null) return current
          return Object.assign({}, current, next)
        })
      }, [])

      useEffect(function () {
        const onResize = function () {
          setState(function (current) {
            const next = clampPosition(current.x == null ? defaultPosition().x : current.x, current.y == null ? defaultPosition().y : current.y)
            return Object.assign({}, current, next)
          })
        }
        window.addEventListener('resize', onResize)
        return function () { window.removeEventListener('resize', onResize) }
      }, [])

      useEffect(function () {
        if (!settingsOpen) return
        const onKeyDown = function (event) {
          if (event.key !== 'Escape') return
          setSettingsOpen(false)
          focusPet()
        }
        window.addEventListener('keydown', onKeyDown)
        return function () { window.removeEventListener('keydown', onKeyDown) }
      }, [settingsOpen])

      useEffect(function () {
        if (!previewing) return
        const onKeyDown = function (event) {
          if (event.key !== 'Escape') return
          closePreview()
        }
        window.addEventListener('keydown', onKeyDown)
        return function () { window.removeEventListener('keydown', onKeyDown) }
      }, [previewing])

      useEffect(function () {
        if (!settingsOpen) return
        const onPointerDown = function (event) {
          const target = event.target
          if (panelRef.current && panelRef.current.contains(target)) return
          if (gearRef.current && gearRef.current.contains(target)) return
          if (statusRef.current && statusRef.current.contains(target)) return
          if (petRef.current && petRef.current.contains(target)) return
          setSettingsOpen(false)
        }
        window.addEventListener('pointerdown', onPointerDown, true)
        return function () { window.removeEventListener('pointerdown', onPointerDown, true) }
      }, [settingsOpen])

      useEffect(function () {
        if (state.paused) return
        if (typeof state.nextAt !== 'number' || now < state.nextAt) return
        if (firedRef.current === state.nextAt) return
        firedRef.current = state.nextAt
        if (bubbleTimer.current) {
          window.clearTimeout(bubbleTimer.current)
          bubbleTimer.current = null
        }
        if (cheerTimer.current) {
          window.clearTimeout(cheerTimer.current)
          cheerTimer.current = null
        }
        const hadSettings = settingsOpen
        setSettingsOpen(false)
        setPreviewing(false)
        beginReminder()
        if (hadSettings) window.setTimeout(focusPet, 0)
        setState(function (current) {
          return Object.assign({}, current, { nextAt: Date.now() + current.intervalMin * 60 * 1000 })
        })
        pushNotification(state.notify, tr('notify.title'), tr('notify.body'))
      }, [now, state.paused, state.nextAt, state.notify, state.intervalMin, settingsOpen, tr])

      useEffect(function () {
        if (state.welcomed) return
        const shouldGreet = !state.paused && !(typeof state.nextAt === 'number' && state.nextAt <= Date.now())
        if (shouldGreet) {
          setMood('happy')
          showTransientBubble({ kind: 'hi', line: 'hi.welcome' }, 6500)
        }
        setState(function (current) {
          return current.welcomed ? current : Object.assign({}, current, { welcomed: true })
        })
      }, [])

      useEffect(function () {
        if (!dragging) return
        const move = function (event) {
          const drag = dragRef.current
          if (!drag) return
          const dx = event.clientX - drag.px
          const dy = event.clientY - drag.py
          if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true
          if (!drag.moved) return
          const next = clampPosition(drag.x + dx, drag.y + dy)
          setState(function (current) {
            return Object.assign({}, current, next)
          })
        }
        const end = function () {
          const drag = dragRef.current
          dragRef.current = null
          setDragging(false)
          if (drag && !drag.moved) tapPet()
        }
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', end)
        window.addEventListener('pointercancel', end)
        window.addEventListener('blur', end)
        return function () {
          window.removeEventListener('pointermove', move)
          window.removeEventListener('pointerup', end)
          window.removeEventListener('pointercancel', end)
          window.removeEventListener('blur', end)
        }
      }, [dragging])

      useEffect(function () {
        return function () {
          clearBubbleTimer()
          clearCheerTimer()
          clearCalmTimer()
        }
      }, [])

      const beginDrag = function (event) {
        if (event.pointerType === 'mouse' && event.button !== 0) return
        event.preventDefault()
        const position = clampPosition(
          state.x == null ? defaultPosition().x : state.x,
          state.y == null ? defaultPosition().y : state.y,
        )
        dragRef.current = {
          px: event.clientX,
          py: event.clientY,
          x: position.x,
          y: position.y,
          moved: false,
        }
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch (_error) {
          // Pointer capture is an enhancement; window listeners still track the drag.
        }
        setDragging(true)
      }

      const onPetKeyDown = function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          openSettings()
          return
        }
        const step = event.shiftKey ? 32 : 12
        if (event.key === 'ArrowLeft') { event.preventDefault(); nudge(-step, 0) }
        else if (event.key === 'ArrowRight') { event.preventDefault(); nudge(step, 0) }
        else if (event.key === 'ArrowUp') { event.preventDefault(); nudge(0, -step) }
        else if (event.key === 'ArrowDown') { event.preventDefault(); nudge(0, step) }
      }

      const basePosition = defaultPosition()
      const position = clampPosition(
        state.x == null ? basePosition.x : state.x,
        state.y == null ? basePosition.y : state.y,
      )
      const vw = window.innerWidth || 1280
      const vh = window.innerHeight || 800
      const bubbleWidth = Math.min(272, Math.max(200, vw - 20))
      const bubbleHeight = bubble && bubble.kind === 'remind' ? 172 : 96
      const aboveSpace = Math.max(0, position.y - 10 - EDGE)
      const belowSpace = Math.max(0, vh - (position.y + PET_SIZE + 10) - EDGE)
      const bubbleAbove = aboveSpace >= bubbleHeight || aboveSpace > belowSpace
      let bubbleLeft = (PET_SIZE - bubbleWidth) / 2
      bubbleLeft = clamp(bubbleLeft, 10 - position.x, vw - 10 - position.x - bubbleWidth)
      const tailX = clamp(PET_SIZE / 2 - bubbleLeft, 30, bubbleWidth - 30)
      const bubbleStyle = {
        left: bubbleLeft,
        width: bubbleWidth,
        '--hd-tail-x': tailX + 'px',
      }
      if (bubbleAbove) bubbleStyle.bottom = PET_SIZE + 10
      else bubbleStyle.top = PET_SIZE + 10

      const panelWidth = Math.min(280, Math.max(230, vw - 20))
      const panelAbove = aboveSpace >= 340 || aboveSpace > belowSpace
      let panelLeft = (PET_SIZE - panelWidth) / 2
      panelLeft = clamp(panelLeft, 10 - position.x, vw - 10 - position.x - panelWidth)
      const panelStyle = {
        left: panelLeft,
        width: panelWidth,
        maxHeight: Math.max(140, Math.min(vh - 24, panelAbove ? aboveSpace : belowSpace)),
      }
      if (panelAbove) panelStyle.bottom = PET_SIZE + 10
      else panelStyle.top = PET_SIZE + 10

      let shownMood = mood
      if (state.paused && mood === 'idle') shownMood = 'sleepy'
      if (bubble && bubble.kind === 'remind') shownMood = remindLoud ? 'remind' : 'idle'
      if (bubble && bubble.kind === 'cheer') shownMood = 'happy'

      const nextLabel = state.paused ? tr('status.paused') : tr('status.next', { time: formatRemaining(state.nextAt - now) })
      const bubbleSide = bubbleAbove ? 'above' : 'below'
      const notificationSupported = typeof Notification !== 'undefined'
      const gearHidden = Boolean(bubble && bubble.kind === 'remind')
      const statusHidden = gearHidden || settingsOpen

      const remindLike = Boolean(bubble && bubble.kind === 'remind')
      const bubbleSub = remindLike
        ? (previewing ? tr('bubble.previewSub') : tr('bubble.sub'))
        : ''
      const bubbleNode = bubble
        ? h(
            'div',
            {
              className: 'hd-bubble',
              'data-kind': bubble.kind,
              'data-side': bubbleSide,
              style: bubbleStyle,
              role: remindLike ? 'group' : 'status',
              'aria-label': remindLike ? tr('bubble.title') : undefined,
              'aria-live': remindLike ? undefined : 'polite',
            },
            bubble.kind === 'remind'
              ? h(
                  React.Fragment,
                  null,
                  h(
                    'span',
                    { className: 'hd-sr', role: 'status', 'aria-live': 'polite' },
                    tr('bubble.title') + '. ' + bubbleSub,
                  ),
                  h(
                    'div',
                    { className: 'hd-bubble-title' },
                    h(WaterDropIcon, { size: 17 }),
                    h('span', null, tr('bubble.title')),
                  ),
                  h('div', { className: 'hd-bubble-sub' }, bubbleSub),
                  h(
                    'div',
                    { className: 'hd-bubble-actions' },
                    previewing
                      ? h(
                          'button',
                          {
                            type: 'button',
                            className: 'hd-btn hd-btn-primary',
                            onClick: closePreview,
                            autoFocus: true,
                            'aria-label': tr('bubble.previewClose'),
                          },
                          tr('bubble.previewClose'),
                        )
                      : h(
                          React.Fragment,
                          null,
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'hd-btn hd-btn-primary',
                              onClick: drink,
                              'aria-label': tr('aria.drink'),
                            },
                            tr('bubble.drink'),
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'hd-btn',
                              onClick: snooze,
                              'aria-label': tr('aria.snooze'),
                            },
                            tr('bubble.snooze'),
                          ),
                        ),
                  ),
                )
              : bubble.kind === 'cheer'
                ? h(
                    React.Fragment,
                    null,
                    h(
                      'div',
                      { className: 'hd-bubble-title' },
                      h(WaterDropIcon, { size: 17 }),
                      h('span', null, tr('cheer.title')),
                    ),
                    h('div', { className: 'hd-bubble-sub' }, tr('cheer.sub', { n: state.cups })),
                  )
                : h('div', { className: 'hd-bubble-title' }, h('span', null, tr(bubble.line))),
          )
        : null

      const panelNode = settingsOpen
        ? h(
            'div',
            {
              className: 'hd-panel',
              ref: panelRef,
              style: panelStyle,
              role: 'dialog',
              'aria-modal': 'false',
              'aria-label': tr('settings.title'),
            },
            h(
              'div',
              { className: 'hd-panel-head' },
              h(
                'div',
                { className: 'hd-panel-title' },
                h('span', { className: 'hd-panel-title-dot' }),
                h('span', null, tr('settings.title')),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'hd-icon-btn',
                  onClick: function () { setSettingsOpen(false); focusPet() },
                  autoFocus: true,
                  'aria-label': tr('settings.close'),
                },
                h(CloseIcon, null),
              ),
            ),
            h(
              'div',
              null,
              h('div', { className: 'hd-panel-label' }, tr('settings.interval')),
              h(
                'div',
                { className: 'hd-segments' },
                INTERVALS.map(function (minutes) {
                  return h(
                    'button',
                    {
                      key: minutes,
                      type: 'button',
                      className: 'hd-seg' + (state.intervalMin === minutes ? ' is-active' : ''),
                      onClick: function () { chooseInterval(minutes) },
                      'aria-label': tr('settings.minutes', { n: minutes }),
                      'aria-pressed': state.intervalMin === minutes,
                    },
                    String(minutes),
                  )
                }),
              ),
            ),
            h(
              'div',
              null,
              h(
                'div',
                { className: 'hd-switch-row' },
                h('span', null, tr('settings.pause')),
                h(
                  'button',
                  {
                    type: 'button',
                    role: 'switch',
                    className: 'hd-switch',
                    'aria-checked': state.paused,
                    'aria-label': tr('settings.pause'),
                    onClick: togglePause,
                  },
                  h('span', { className: 'hd-switch-dot' }),
                ),
              ),
              notificationSupported
                ? h(
                    'div',
                    { className: 'hd-switch-row' },
                    h(
                      'span',
                      { className: 'hd-switch-row-text' },
                      h('span', null, tr('settings.notify')),
                      h('span', { className: 'hd-switch-hint' }, tr('settings.notifyHint')),
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        role: 'switch',
                        className: 'hd-switch',
                        'aria-checked': state.notify,
                        'aria-label': tr('settings.notify'),
                        onClick: toggleNotifications,
                      },
                      h('span', { className: 'hd-switch-dot' }),
                    ),
                  )
                : null,
            ),
            h(
              'div',
              { className: 'hd-panel-stat' },
              h(WaterDropIcon, { size: 14 }),
              h('span', null, tr('settings.today')),
              h('b', null, tr('settings.cups', { n: state.cups })),
            ),
            h(
              'div',
              { className: 'hd-panel-actions' },
              h(
                'button',
                { type: 'button', className: 'hd-btn hd-btn-primary', onClick: preview },
                tr('settings.preview'),
              ),
              h(
                'button',
                { type: 'button', className: 'hd-btn', onClick: resetPosition },
                tr('settings.reset'),
              ),
            ),
            notice ? h('div', { className: 'hd-notice' }, notice) : null,
            h('div', { className: 'hd-hint' }, tr('settings.hint')),
          )
        : null

      return h(
        'div',
        {
          className: 'hd-root',
          'data-mood': shownMood,
          'data-panel': settingsOpen ? 'open' : 'closed',
          'data-bubble': bubble ? bubble.kind : 'none',
          style: { left: position.x + 'px', top: position.y + 'px', pointerEvents: 'none' },
        },
        h('style', { key: 'haidan-pet-style' }, CSS),
        h(
          'div',
          {
            className: 'hd-pet' + (dragging ? ' is-dragging' : ''),
            ref: petRef,
            role: 'button',
            tabIndex: 0,
            'aria-label': tr('aria.pet'),
            title: tr('settings.hint'),
            onPointerDown: beginDrag,
            onKeyDown: onPetKeyDown,
            onContextMenu: function (event) {
              event.preventDefault()
              openSettings()
            },
          },
          h(Urchin, { mood: shownMood }),
        ),
        bubbleNode,
        h(
          'button',
          {
            type: 'button',
            className: 'hd-icon-btn hd-gear',
            ref: gearRef,
            onClick: openSettings,
            'aria-label': tr('aria.settings'),
            title: tr('aria.settings'),
            tabIndex: gearHidden ? -1 : 0,
            'aria-hidden': gearHidden || undefined,
          },
          h(GearIcon, null),
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'hd-status',
            ref: statusRef,
            onClick: openSettings,
            'aria-label': tr('aria.status', { n: state.cups, next: nextLabel }),
            title: tr('aria.status', { n: state.cups, next: nextLabel }),
            tabIndex: statusHidden ? -1 : 0,
            'aria-hidden': statusHidden || undefined,
          },
          h(WaterDropIcon, { size: 12 }),
          h('span', null, String(state.cups)),
          h('span', { className: 'hd-status-more' }, nextLabel),
        ),
        panelNode,
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(function () {
          return ctx.locale.register(NS, { zh: zh, en: en })
        }, 'haidan-pet: dictionaries')
        ctx.slots.inject('shell.overlay', function () {
          return ctx.slots.register(
            {
              name: 'shell.overlay',
              id: 'haidan-pet',
              order: 50,
              locale: NS,
            },
            Pet,
          )
        })
      },
    }
  },
})
