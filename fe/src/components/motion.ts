import type { PointerEvent } from 'react'

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

export const cardTilt = {
  onPointerMove(event: PointerEvent<HTMLElement>) {
    if (reduceMotion.matches || event.pointerType !== 'mouse') return
    const element = event.currentTarget
    const box = element.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width - .5
    const y = (event.clientY - box.top) / box.height - .5
    element.style.setProperty('--tilt', `${-y} ${x} 0 ${Math.hypot(x, y) * 10}deg`)
  },
  onPointerLeave(event: PointerEvent<HTMLElement>) {
    event.currentTarget.style.removeProperty('--tilt')
  },
}

export function flyToBag(button: HTMLElement, image: string) {
  const target = document.querySelector('.cart-button')
  if (!target || reduceMotion.matches || !button.animate) return
  const from = button.getBoundingClientRect()
  const to = target.getBoundingClientRect()
  const x = from.left + from.width / 2
  const y = from.top + from.height / 2
  const dx = to.left + to.width / 2 - x
  const dy = to.top + to.height / 2 - y
  const preview = new Image()
  preview.src = image
  preview.alt = ''
  preview.className = 'flying-image'
  preview.style.left = x - 32 + 'px'
  preview.style.top = y - 32 + 'px'
  document.body.append(preview)
  const flight = preview.animate([
    { transform: 'scale(.65)' },
    { transform: `translate(${dx * .35}px, ${Math.min(-60, dy * .65)}px) scale(1)`, offset: .4 },
    { transform: `translate(${dx}px, ${dy}px) scale(.14)`, opacity: .3 },
  ], { duration: 670, easing: 'cubic-bezier(.2,.5,.38,1)' })
  const cancel = () => flight.cancel()
  reduceMotion.addEventListener('change', cancel)
  flight.onfinish = flight.oncancel = () => {
    preview.remove()
    reduceMotion.removeEventListener('change', cancel)
  }
}
