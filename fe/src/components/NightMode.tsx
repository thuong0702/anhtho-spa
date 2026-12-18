import { useState } from 'react'
import { preference, remember } from '../preferences'

export function NightMode({ en = false }: { en?: boolean }) {
  const [night, setNight] = useState(() => preference('theme') === 'night')
  const label = night ? (en ? 'Day mode' : 'Chế độ sáng') : (en ? 'Night spa' : 'Spa ban đêm')
  return (
    <button type="button" className="night-toggle" aria-pressed={night} aria-label={label} title={label}
      onClick={() => {
        const theme = night ? 'day' : 'night'
        document.documentElement.dataset.theme = theme
        remember('theme', theme)
        setNight(!night)
      }}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        {night ? <><circle cx="12" cy="12" r="4" /><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3"/></> :
          <path d="M20.5 14.4A9 9 0 0 1 9.6 3.5a9 9 0 1 0 10.9 10.9Z" />}
      </svg>
    </button>
  )
}
