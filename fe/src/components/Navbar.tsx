import { matchesSearch, products, services } from '../catalog'
import { remember } from '../preferences'
import { useBag } from '../bag'
import { Discovery } from './Discovery'
import { ShoppingBag } from './ShoppingBag'
import { NightMode } from './NightMode'
import '../css/App.css'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Icon } from './Icon'
import { Lotus } from './Lotus'
import { SpaAtmosphere } from './SpaAtmosphere'
import { useSpaAudio } from './useSpaAudio'
import '../css/Navbar.css'

export type SiteLanguage = 'vi' | 'en'

type NavbarProps = {
  page?: 'home' | 'about' | 'services' | 'products' | 'login' | 'register' | 'booking' | 'missing'
  activeHref?: string
  language?: SiteLanguage
  highContrast?: boolean
  onSearch?: (query: string) => void
  onLanguageChange?: (language: SiteLanguage) => void
  onContrastChange?: (enabled: boolean) => void
  onBookService?: (id: string) => void
  onOpenAccount?: () => void
}

export function Navbar({
  page = 'home',
  activeHref = '#home',
  language = 'vi',
  highContrast = false,
  onSearch,
  onLanguageChange,
  onContrastChange,
  onBookService,
  onOpenAccount,
}: NavbarProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [panel, setPanel] = useState<'menu' | 'search' | 'preferences' | 'services' | 'products' | null>(null)
  const [mobileGroup, setMobileGroup] = useState<string | null>(null)
  const [bagOpen, setBagOpen] = useState(() => new URLSearchParams(location.search).get('cart') === '1')
  const { count: cartCount } = useBag()
  const [scrolled, setScrolled] = useState(false)
  const header = useRef<HTMLElement>(null)
  const sound = useSpaAudio()
  const en = language === 'en'
  const home = page === 'home' ? '#home' : '/'
  const links = [
    { href: home, label: en ? 'Home' : 'Trang chủ' },
    { href: '/about', label: en ? 'About' : 'Giới thiệu' },
    { href: '/services', label: en ? 'Services' : 'Dịch vụ' },
    { href: '/products', label: en ? 'Products' : 'Sản phẩm' },
  ]
  const searchLabel = en ? 'Search products and treatments' : 'Tìm dịch vụ và sản phẩm'
  const soundLabel = sound.enabled ? (en ? 'Mute sound' : 'Tắt âm thanh') : (en ? 'Enable sound' : 'Bật âm thanh')
  const bookLabel = en ? 'Book now' : 'Đặt lịch ngay'

  useEffect(() => {
    // Pages that already have their own primary action hide the mobile bottom dock.
    const focused = /^\/(booking|cart|checkout|dathang|login|register)\b/.test(location.pathname)
    document.documentElement.toggleAttribute('data-focus-page', focused)
  }, [])

  useEffect(() => {
    document.documentElement.lang = language
    remember('language', language)
  }, [language])

  useEffect(() => {
    function update() { setScrolled(window.scrollY > 12) }
    const compact = matchMedia('(max-width: 1020px)')
    function resetPanel() { setPanel(null) }
    function dismiss(event: Event) {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setPanel(null)
    }
    update()
    compact.addEventListener('change', resetPanel)
    window.addEventListener('scroll', update, { passive: true })
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      compact.removeEventListener('change', resetPanel)
      window.removeEventListener('scroll', update)
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [])

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPanel(null)
    const query = searchTerm.trim()
    const treatment = query && services.find(item => matchesSearch(item, query))
    const hasProducts = query && products.some(item => matchesSearch(item, query))
    if (treatment && (!hasProducts || page === 'home')) {
      if (page === 'home' && onSearch) {
        onSearch(query)
        document.getElementById('services')?.scrollIntoView()
      } else {
        window.location.assign('/booking?service=' + treatment.id)
      }
      return
    }
    if (!onSearch || (page === 'home' && hasProducts)) {
      window.location.assign('/products?q=' + encodeURIComponent(query) + '#catalog')
      return
    }
    onSearch(query)
    document.querySelector(page === 'products' ? '.product-catalog' : '#services')?.scrollIntoView()
  }

  return (
    <>
      <SpaAtmosphere />
      <a href="/products" className="offer-strip flex min-h-8 items-center justify-center gap-3 bg-[#662d40] px-3 py-2 text-center text-[11px] tracking-wide text-[#fff4e0] no-underline sm:text-xs">
        <span aria-hidden="true">✧</span>{en ? 'Free shipping on orders from 500,000 ₫' : 'Miễn phí giao hàng cho đơn từ 500.000đ'} <Icon name="arrow" size={15}/>
      </a>
      {bagOpen && <ShoppingBag en={en} close={() => setBagOpen(false)} onBook={onBookService} />}
      <header
        ref={header}
        className={scrolled ? 'site-header is-scrolled' : 'site-header'}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && panel) {
            header.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus()
            setPanel(null)
          }
        }}
      >
        <div className="topbar">
          <a className="brand-mark" href={home} aria-label="Anh Thơ Beauty & Spa" onClick={() => setPanel(null)}>
            <Lotus />
            <span>ANH THƠ<small>BEAUTY &amp; SPA</small></span>
          </a>
          <button
            className="icon-button menu-toggle"
            type="button"
            aria-label={panel === 'menu' ? (en ? 'Close menu' : 'Đóng menu') : (en ? 'Open menu' : 'Mở menu')}
            aria-expanded={panel === 'menu'}
            aria-controls="main-menu"
            onClick={() => setPanel(panel === 'menu' ? null : 'menu')}
          >
            <Icon name={panel === 'menu' ? 'close' : 'menu'} />
          </button>
          <nav id="main-menu" className={panel === 'menu' ? 'main-nav is-open' : 'main-nav'} aria-label={en ? 'Main navigation' : 'Điều hướng chính'}>
            {links.map(({ href, label }) => {
              const group = href === '/services' ? 'services' : href === '/products' ? 'products' : null
              return <div className="nav-group" key={href}>
                <a href={href} onClick={() => setPanel(null)}
                  aria-current={(page === 'home' ? href === activeHref : href === '/' + page) ? 'page' : undefined}>{label}</a>
                {group && <button type="button" aria-label={label + ' ▾'} aria-expanded={panel === 'menu' ? mobileGroup === group : panel === group}
                  onClick={() => panel === 'menu' ? setMobileGroup(mobileGroup === group ? null : group) : setPanel(panel === group ? null : group)}>
                  <Icon name="chevron" size={13}/>
                </button>}
                {group && (panel === group || (panel === 'menu' && mobileGroup === group)) && <div className="header-popover nav-discovery">
                  <Discovery en={en} group={group} close={() => setPanel(null)} />
                </div>}
              </div>
            })}
            <a className="mobile-only" href="/booking" aria-current={page === 'booking' ? 'page' : undefined}>{bookLabel}</a>
            <button className="mobile-only" type="button" onClick={onOpenAccount}><Icon name="user" size={18} />{en ? 'My account' : 'Tài khoản'}</button>
            <div className="mobile-prefs" role="group" aria-label={en ? 'Display settings' : 'Tùy chỉnh hiển thị'}>
              <button className="icon-button sound-toggle" type="button" aria-label={soundLabel} title={soundLabel}
                aria-pressed={sound.enabled} disabled={!sound.supported} onClick={sound.toggle}>
                <Icon name={sound.enabled ? 'audio' : 'muted'} size={19} />
              </button>
              <NightMode en={en} />
              {(['vi', 'en'] as const).map((locale) => (
                <button key={locale} type="button" className="mobile-lang" lang={locale} aria-pressed={language === locale}
                  onClick={() => { onLanguageChange?.(locale); setPanel(null) }}>
                  {locale === 'vi' ? 'VI' : 'EN'}
                </button>
              ))}
            </div>
          </nav>
          <div className="header-tools">
            <button type="button" className="icon-button quick-search" aria-label={searchLabel} aria-expanded={panel === 'search'}
              onClick={() => setPanel(panel === 'search' ? null : 'search')}><Icon name="search" /><span>{en ? 'Search' : 'Tìm nhanh'}</span></button>
            {panel === 'search' && (
              <div className="header-popover search-popover"><form className="search-control" role="search" onSubmit={submitSearch}>
                <input autoFocus type="search" aria-label={searchLabel} placeholder={searchLabel}
                  value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
                <button className="icon-button" type="submit" aria-label={en ? 'Search' : 'Tìm kiếm'}><Icon name="arrow" /></button>
              </form>
              <Discovery en={en} query={searchTerm} close={() => setPanel(null)} />
              </div>
            )}
            <button type="button" className="icon-button account-link" onClick={onOpenAccount} aria-label={en ? 'My account' : 'Tài khoản'}><Icon name="user" /></button>
            <button type="button" className="icon-button cart-button" onClick={() => { setPanel(null); setBagOpen(true) }}
              aria-label={en ? 'Shopping bag' : 'Giỏ hàng'}>
              <Icon name="bag" />
              {cartCount > 0 && <span className="cart-count" aria-live="polite">{cartCount}</span>}
            </button>
            <button className="icon-button sound-toggle" type="button" aria-label={soundLabel} title={soundLabel}
              aria-pressed={sound.enabled} disabled={!sound.supported} onClick={sound.toggle}>
              <Icon name={sound.enabled ? 'audio' : 'muted'} size={19} />
            </button>
            <NightMode en={en} />
            <button className="language-picker" type="button" aria-label={en ? 'Language and display settings' : 'Ngôn ngữ và tùy chỉnh giao diện'}
              aria-expanded={panel === 'preferences'} onClick={() => setPanel(panel === 'preferences' ? null : 'preferences')}>
              {en ? 'EN' : 'VI'} <Icon name="chevron" size={14} />
            </button>
            {panel === 'preferences' && (
              <div className="header-popover preferences">
                {(['vi', 'en'] as const).map((locale) => (
                  <button key={locale} type="button" lang={locale} aria-pressed={language === locale}
                    onClick={() => { onLanguageChange?.(locale); setPanel(null) }}>
                    {locale === 'vi' ? 'Tiếng Việt' : 'English'}
                  </button>
                ))}
                <label>
                  <input type="checkbox" checked={highContrast} onChange={(event) => onContrastChange?.(event.target.checked)} />
                  {en ? 'High contrast' : 'Tăng độ tương phản'}
                </label>
              </div>
            )}
          </div>
          <a className="top-booking" href="/booking"><Icon name="calendar" size={17} /> {bookLabel}</a>
        </div>
      </header>
      <a className="floating-zalo" href={import.meta.env.VITE_ZALO_URL || 'https://zalo.me/8486868686'} target="_blank" rel="noreferrer">Zalo</a>
      <a className="mobile-booking" href={page === 'booking' ? '#booking-form' : '/booking'}>
        <Icon name="calendar" size={18} /> {bookLabel}
      </a>
    </>
  )
}
