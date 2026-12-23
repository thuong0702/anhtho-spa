import './css/tailwind.css'
import { preference } from './preferences'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './css/index.css'
import './css/Atmosphere.css'
import './css/Mobile.css'
import App from './App.tsx'
import { accessFor } from './access'
import { getSession, loadSession } from './session'

document.documentElement.dataset.theme = preference('theme') === 'night' ? 'night' : 'day'

// Biết ai đang đăng nhập trước khi render, để chặn trang theo quyền mà không nháy giao diện.
await loadSession()
const access = accessFor(location.pathname, location.search, getSession())

if (access.kind === 'redirect') {
  location.replace(access.to)
} else {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
