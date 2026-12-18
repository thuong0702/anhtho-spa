import './css/tailwind.css'
import { preference } from './preferences'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './css/index.css'
import './css/Atmosphere.css'
import './css/Mobile.css'
import App from './App.tsx'

document.documentElement.dataset.theme = preference('theme') === 'night' ? 'night' : 'day'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
