import { useState } from 'react'
import { initialLanguage } from '../../preferences'
import { Navbar, type SiteLanguage } from '../../components/Navbar'
import { Footer } from '../../components/Footer'
import { Lotus } from '../../components/Lotus'

export default function NotFound() {
  const [language, setLanguage] = useState<SiteLanguage>(initialLanguage)
  const [contrast, setContrast] = useState(false)
  const en = language === 'en'
  return <main className={'site-shell' + (contrast ? ' high-contrast' : '')}>
    <Navbar page="missing" language={language} onLanguageChange={setLanguage} highContrast={contrast} onContrastChange={setContrast} onOpenAccount={() => location.assign('/login')} />
    <section className="spa-section grid min-h-[60vh] place-content-center justify-items-center gap-5 text-center">
      <Lotus/><strong className="font-display text-8xl text-wine">404</strong>
      <h1 className="spa-heading">{en ? 'We couldn’t find this page' : 'Không tìm thấy trang bạn cần'}</h1>
      <a href="/" className="spa-button">{en ? 'Back home' : 'Về trang chủ'}</a>
    </section>
    <Footer language={language}/>
  </main>
}
