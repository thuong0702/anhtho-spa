import { useEffect, useState } from 'react'
import { Lotus } from './Lotus'

function showIntro() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || location.hash) return false
  try { return !sessionStorage.getItem('anhtho-intro') }
  catch { return !document.referrer }
}

function Petals({ shower = false }) {
  const count = shower ? 26 : 8
  return (
    <div className={shower ? 'petals shower' : 'petals'} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i key={i} style={{
          left: (i + .5) * 100 / count + '%',
          animationDuration: (shower ? 2.4 + i % 4 * .25 : 19 + i % 5 * 3) + 's',
          animationDelay: (shower ? i * 7 % 13 * .067 : -i * 7.7 - 3) + 's',
        }} />
      ))}
    </div>
  )
}

export function SpaAtmosphere() {
  const [intro, setIntro] = useState(showIntro)

  useEffect(() => {
    if (!intro) return
    try { sessionStorage.setItem('anhtho-intro', '1') }
    catch { /* The intro also works without session storage. */ }
    const dismiss = () => setIntro(false)
    const timer = window.setTimeout(dismiss, 1300)
    window.addEventListener('pointerdown', dismiss)
    window.addEventListener('keydown', dismiss)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pointerdown', dismiss)
      window.removeEventListener('keydown', dismiss)
    }
  }, [intro])

  return (
    <>
      {intro && <div className="spa-intro" aria-hidden="true"><Lotus /><span>ANH THƠ</span></div>}
      <Petals />
    </>
  )
}

export function BookingCelebration({ success }: { success: boolean }) {
  useEffect(() => {
    if (success) window.dispatchEvent(new Event('spa:booked'))
  }, [success])
  return success ? <Petals shower /> : null
}
