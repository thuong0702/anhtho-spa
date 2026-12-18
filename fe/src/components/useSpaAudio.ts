import { useEffect, useRef, useState } from 'react'

const preference = 'anhtho-spa-sound'
const chords = [
  [146.83, 220, 369.99, 554.37],
  [123.47, 185, 293.66, 440],
  [98, 146.83, 246.94, 369.99],
  [110, 164.81, 293.66, 493.88],
]

function createSoundscape() {
  const context = new AudioContext()
  let chord = 0
  let timer: number | undefined
  let lastHover = -Infinity

  function tone(hz: number, level: number, attack: number, duration: number, delay = 0) {
    const start = context.currentTime + delay
    const wave = context.createOscillator()
    const envelope = context.createGain()
    wave.frequency.value = hz
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(level, start + attack)
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    wave.connect(envelope).connect(context.destination)
    wave.start(start)
    wave.stop(start + duration)
  }

  function playChord() {
    chords[chord].forEach((hz, index) => tone(hz, .035 / (1 + index), 2.8, 13, index * .72))
    chord = (chord + 1) % chords.length
  }

  function resume() {
    if (document.hidden || context.state === 'closed') return
    if (context.state !== 'running') void context.resume().catch(() => {})
    if (timer === undefined) {
      playChord()
      timer = window.setInterval(playChord, 6800)
    }
  }

  function pause() {
    window.clearInterval(timer)
    timer = undefined
    if (context.state === 'running') void context.suspend().catch(() => {})
  }

  function visibility() {
    if (document.hidden) pause()
    else resume()
  }

  function chime(event: MouseEvent) {
    const control = event.target instanceof Element && event.target.closest('button:enabled, a[href]')
    if (!control || control.closest('.sound-toggle')) return
    const hover = event.type === 'pointerover'
    if (hover) {
      if (context.state !== 'running' || context.currentTime - lastHover < .4 ||
          (event.relatedTarget instanceof Node && control.contains(event.relatedTarget))) return
      lastHover = context.currentTime
    }
    tone(hover ? 659.25 : 880, hover ? .009 : .025, .025, .95)
  }

  function bowl() {
    // Slightly detuned partials give the sustained note a slow beating sound.
    tone(293.66, .07, .05, 7)
    tone(295.1, .04, .09, 6)
    tone(794, .018, .04, 4)
    tone(1450, .008, .02, 2)
  }

  document.addEventListener('pointerover', chime)
  document.addEventListener('click', chime, true)
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pagehide', pause)
  window.addEventListener('pageshow', visibility)
  window.addEventListener('spa:booked', bowl)
  resume()

  return {
    resume,
    close() {
      window.clearInterval(timer)
      document.removeEventListener('pointerover', chime)
      document.removeEventListener('click', chime, true)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', pause)
      window.removeEventListener('pageshow', visibility)
      window.removeEventListener('spa:booked', bowl)
      void context.close().catch(() => {})
    },
  }
}

export function useSpaAudio() {
  const supported = typeof AudioContext !== 'undefined'
  const [enabled, setEnabled] = useState(() => {
    try { return supported && localStorage.getItem(preference) === 'on' }
    catch { return false }
  })
  const audio = useRef<ReturnType<typeof createSoundscape> | null>(null)

  function start() {
    try {
      if (audio.current) audio.current.resume()
      else audio.current = createSoundscape()
    } catch {
      setEnabled(false)
    }
  }

  useEffect(() => {
    if (!enabled) return
    // Browsers can require a fresh gesture on every full page navigation.
    document.addEventListener('pointerdown', start, true)
    document.addEventListener('click', start, true)
    document.addEventListener('keydown', start, true)
    return () => {
      document.removeEventListener('pointerdown', start, true)
      document.removeEventListener('click', start, true)
      document.removeEventListener('keydown', start, true)
      audio.current?.close()
      audio.current = null
    }
  }, [enabled])

  function toggle() {
    setEnabled(!enabled)
    if (!enabled) start()
    try { localStorage.setItem(preference, enabled ? 'off' : 'on') }
    catch { /* Keep this page's setting when storage is unavailable. */ }
  }

  return { enabled, supported, toggle }
}
