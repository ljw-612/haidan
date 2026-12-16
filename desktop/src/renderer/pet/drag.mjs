// Pointer ownership lives here, independently of reminder state and motion.
export function bindPetDrag({ element, getPosition, move, setDragging, setInteractive, onStart, onDrop, onTap, syncInteractive }) {
  let drag = null
  let last = { x: 0, y: 0 }

  function begin(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (drag) return
    event.preventDefault()
    drag = { ...getPosition(), px: event.clientX, py: event.clientY, pointerId: event.pointerId, moved: false }
    last = { x: event.clientX, y: event.clientY }
    setDragging(true)
    setInteractive(true)
    try { element.setPointerCapture(event.pointerId) } catch (_) { /* Window listeners still finish the drag. */ }
  }
  function track(event) {
    if (!drag || drag.pointerId !== event.pointerId) return
    last = { x: event.clientX, y: event.clientY }
    const dx = event.clientX - drag.px, dy = event.clientY - drag.py
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 4) {
      drag.moved = true
      element.classList.add('is-dragging')
      onStart()
    }
    if (drag.moved) move(drag.x + dx, drag.y + dy)
  }
  function end(event) {
    if (!drag || (event?.pointerId != null && event.pointerId !== drag.pointerId)) return
    const previous = drag
    drag = null
    setDragging(false)
    element.classList.remove('is-dragging')
    try { if (element.hasPointerCapture(previous.pointerId)) element.releasePointerCapture(previous.pointerId) } catch (_) { /* Already released. */ }
    if (previous.moved) onDrop()
    // Losing focus or receiving pointercancel is never a pet click.
    else if (event?.type === 'pointerup') onTap()
    syncInteractive(last.x, last.y)
  }
  const visibility = () => { if (document.hidden) end() }
  element.addEventListener('pointerdown', begin)
  window.addEventListener('pointermove', track)
  window.addEventListener('pointerup', end)
  window.addEventListener('pointercancel', end)
  window.addEventListener('blur', end)
  document.addEventListener('visibilitychange', visibility)
  return {
    cancel() { end() },
    dispose() {
      end()
      element.removeEventListener('pointerdown', begin)
      window.removeEventListener('pointermove', track)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      window.removeEventListener('blur', end)
      document.removeEventListener('visibilitychange', visibility)
    },
  }
}
