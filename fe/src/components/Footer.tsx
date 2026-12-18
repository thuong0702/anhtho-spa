import { useState } from 'react'
import { useClock } from './useClock'
import { Icon } from './Icon'
import { Lotus } from './Lotus'
import { Overlay } from './UI'
import '../css/Footer.css'

type FooterProps = {
  address?: string
  phoneNumber?: string
  phoneHref?: string
  year?: number
  language?: 'vi' | 'en'
}

function SocialLinks({ en }: { en: boolean }) {
  return (
    <nav className="footer-social" aria-label={en ? 'Social media' : 'Mạng xã hội'}>
      <a href="https://www.facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook">
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M14 22v-9h3l.5-3.5H14V7c0-1.2.4-2 2-2h2V2.1c-.7-.1-1.5-.2-2.8-.2-3 0-5.1 1.9-5.1 5.2v2.4H7V13h3.1v9z"/>
        </svg>
      </a>
      <a href="https://www.instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.3"/><circle cx="17.6" cy="6.6" r=".6"/>
        </svg>
      </a>
      <a href="https://www.tiktok.com" target="_blank" rel="noreferrer" aria-label="TikTok">
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M13 2h3a5.4 5.4 0 0 0 5 5.1v3.4a9 9 0 0 1-5-1.8v7A6.5 6.5 0 1 1 9.6 9v3.5a3.1 3.1 0 1 0 3.4 3.1z"/>
        </svg>
      </a>
    </nav>
  )
}

export function Footer({
  address = 'Số 8386, Nam Đàn, Nghệ An',
  phoneNumber = '8686868686',
  phoneHref = 'tel:08686868686',
  year,
  language = 'vi',
}: FooterProps) {
  const en = language === 'en'
  const [mapOpen, setMapOpen] = useState(false)
  const now = useClock()
  const time = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(now)
  const opens = import.meta.env.VITE_OPEN_TIME || '08:00'
  const closes = import.meta.env.VITE_CLOSE_TIME || '18:00'
  const open = opens <= closes ? opens <= time && time < closes : time >= opens || time < closes
  const mapQuery = encodeURIComponent(address + ', Vietnam')
  const explore = en ? 'Explore' : 'Khám phá'

  return (
    <>
      <footer className="site-footer" id="footer">
        <div className="footer-columns">
          <div className="footer-identity">
            <a className="footer-logo" href="/" aria-label="Anh Thơ Beauty & Spa">
              <Lotus />
              <span>ANH THƠ<small>BEAUTY &amp; SPA</small></span>
            </a>
            <p>{en ? 'A quiet space to unwind and make time for yourself.' : 'Một khoảng lặng để bạn thư giãn và dành thời gian chăm sóc chính mình.'}</p>
            <SocialLinks en={en} />
          </div>

          <nav className="footer-explore" aria-label={explore}>
            <h2>{explore}</h2>
            <a href="/about">{en ? 'Our story' : 'Về Anh Thơ'}</a>
            <a href="/services">{en ? 'Treatments' : 'Dịch vụ'}</a>
            <a href="/products">{en ? 'Products' : 'Sản phẩm'}</a>
            <a href="/#journal">{en ? 'Spa journal' : 'Góc thư giãn'}</a>
          </nav>

          <section className="footer-contact">
            <h2>{en ? 'Get in touch' : 'Liên hệ'}</h2>
            <div className="footer-contact-row footer-address">
              <Icon name="location" size={18}/>
              <div>
                <p>{address}</p>
                <button type="button" className="footer-map-link" aria-haspopup="dialog" onClick={() => setMapOpen(true)}>
                  {en ? 'View map' : 'Xem bản đồ'} <Icon name="arrow" size={15}/>
                </button>
              </div>
            </div>
            <a className="footer-contact-row" href={phoneHref}><Icon name="phone" size={17}/>{phoneNumber}</a>
            <div className="footer-contact-row">
              <Icon name="whatsapp" size={18}/>
              <a href="https://wa.me/8486868686" target="_blank" rel="noreferrer">WhatsApp</a>
              <span className="footer-dot" aria-hidden="true"/>
              <a href={import.meta.env.VITE_ZALO_URL || 'https://zalo.me/8486868686'} target="_blank" rel="noreferrer">Zalo</a>
            </div>
          </section>

          <section className="footer-hours">
            <h2>{en ? 'Opening hours' : 'Giờ mở cửa'}</h2>
            <p>{en ? 'Daily' : 'Hằng ngày'} <span className="ml-1 font-medium">{opens} – {closes}</span></p>
            <p className="footer-status">
              <span className="footer-dot" data-open={open} aria-hidden="true"/>
              {open ? (en ? 'Open now' : 'Đang mở cửa') : (en ? 'Closed' : 'Đã đóng cửa')}
              <span>·</span> <time dateTime={now.toISOString()}>{time} GMT+7</time>
            </p>
            <a className="footer-book" href="/booking"><Icon name="calendar" size={17}/>{en ? 'Book a visit' : 'Đặt lịch ngay'}<Icon name="arrow" size={17}/></a>
          </section>
        </div>

        <div className="footer-base">
          <p>© {year ?? now.getFullYear()} Anh Thơ Beauty &amp; Spa. <span>{en ? 'All rights reserved.' : 'Bảo lưu mọi quyền.'}</span></p>
          <button type="button" onClick={() => window.scrollTo({top: 0})}>
            {en ? 'Back to top' : 'Lên đầu trang'} <Icon name="arrow" size={16}/>
          </button>
        </div>
      </footer>
      {mapOpen && (
        <Overlay title={en ? 'Find Anh Thơ' : 'Đường đến Anh Thơ'} close={() => setMapOpen(false)}>
          <p className="spa-body mb-4">{address}</p>
          <iframe className="aspect-[3/2] w-full rounded-2xl border-0" title={en ? 'Spa location' : 'Bản đồ khu vực spa'}
            src={'https://maps.google.com/maps?q=' + mapQuery + '&z=15&output=embed'}
            referrerPolicy="no-referrer-when-downgrade" allowFullScreen/>
          <a href={'https://www.google.com/maps/search/?api=1&query=' + mapQuery}
            className="spa-button mt-4" target="_blank" rel="noreferrer">
            {en ? 'Open in Google Maps' : 'Mở Google Maps'} <Icon name="arrow" size={17}/>
          </a>
        </Overlay>
      )}
    </>
  )
}
