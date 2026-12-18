import { useEffect, useState, type ReactNode } from 'react'
import { preference, remember } from '../preferences'
import { Icon } from './Icon'
import { NightMode } from './NightMode'
import { Lotus } from './Lotus'
import '../css/AdminDashboard.css'
import '../css/Workspace.css'

const navigation = [
  ['⌂', 'Tổng quan', '/admin'], ['♙', 'Người dùng', '/admin/users'],
  ['▧', 'Sản phẩm', '/admin/products'], ['✧', 'Dịch vụ', '/admin/services'],
  ['▦', 'Danh mục', '/admin/categories'], ['▤', 'Đơn hàng', '/admin/orders'],
  ['◷', 'Đặt lịch', '/admin/bookings'], ['◇', 'Khuyến mãi', '/admin/promotions'],
  ['▥', 'Kho hàng', '/admin/inventory'], ['☆', 'Đánh giá', '/admin/reviews'],
  ['▣', 'Giao dịch tại cửa hàng', '/admin/transactions'], ['⚙', 'Cài đặt', '/admin/settings'],
]

type Props = { children: ReactNode; page: string; query?: string; search?: (value: string) => void }
export function AdminShell({ children, page, query, search }: Props) {
  const [compact, setCompact] = useState(() => preference('sidebar') === 'compact')
  const [open, setOpen] = useState(false)
  const [profile, setProfile] = useState(false)
  const [notifications, setNotifications] = useState(false)
  const path = location.pathname.replace(/\/$/, '')
  useEffect(() => {
    const dismiss = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {setOpen(false); setProfile(false); setNotifications(false)}
    }
    window.addEventListener('keydown', dismiss)
    return () => window.removeEventListener('keydown', dismiss)
  }, [])
  function toggle() {
    if (matchMedia('(max-width:850px)').matches) setOpen(!open)
    else {
      remember('sidebar', compact ? 'wide' : 'compact')
      setCompact(!compact)
    }
  }
  return <div className={`admin-page ${page} ${compact ? 'sidebar-compact' : ''}`}>
    {open && <button className="admin-scrim" aria-label="Đóng menu" onClick={() => setOpen(false)}/>}
    <aside className={`admin-sidebar ${open ? 'admin-sidebar--open' : ''}`}>
      <a href="/admin" className="flex items-center justify-center gap-3 py-6 text-wine no-underline" aria-label="Anh Thơ Admin">
        <Lotus/><b className="sidebar-text font-display text-2xl tracking-wider">ANH THƠ</b>
      </a>
      <nav className="admin-nav" aria-label="Điều hướng quản trị">
        {navigation.map(([symbol,label,href]) => <a key={href} href={href} aria-label={label} title={label}
          aria-current={path===href?'page':undefined} className={path===href?'active':''}>
          <span aria-hidden="true">{symbol}</span><b className="sidebar-text font-medium">{label}</b>
        </a>)}
      </nav>
      <div className="admin-sidebar-bottom"><a href="/" title="Về website"><span>↗</span><b className="sidebar-text">Về website</b></a></div>
    </aside>
    <div className="admin-workspace">
      <header className="admin-topbar">
        <button className="spa-icon" type="button" onClick={toggle} aria-label="Thu gọn hoặc mở menu"><Icon name="menu" size={18}/></button>
        {search && <label className="admin-search">
          <Icon name="search" size={18}/><input value={query} type="search" onChange={e => search(e.target.value)} placeholder="Tìm kiếm…"/>
        </label>}
        <div className="admin-topbar-actions">
          <NightMode/>
          <div className="admin-popover-wrap">
            <button className="spa-icon" onClick={() => {setNotifications(!notifications); setProfile(false)}} aria-label="Thông báo"><Icon name="calendar" size={18}/></button>
            {notifications && <div className="admin-popover grid gap-4">
              <a href="/admin/orders">Kiểm tra đơn hàng</a><a href="/admin/bookings">Xem lịch hẹn</a>
            </div>}
          </div>
          <div className="admin-popover-wrap">
            <button className="admin-profile" type="button" onClick={() => {setProfile(!profile); setNotifications(false)}} aria-label="Tài khoản quản trị">
              <span className="admin-avatar">A</span><span><b>Admin</b><small>Quản trị viên</small></span>
            </button>
            {profile && <div className="admin-popover admin-profile-popover">
              <a href="/admin/settings">Cài đặt tài khoản</a><a href="/">Về website người dùng ↗</a><a href="/login">Đăng xuất</a>
            </div>}
          </div>
        </div>
      </header>
      {children}
      <footer className="mt-auto flex flex-wrap justify-between gap-3 border-t border-rim p-5 text-xs text-muted">
        <span>Anh Thơ Beauty &amp; Spa · Nam Đàn, Nghệ An</span><a href="tel:08686868686">08686868686</a>
      </footer>
    </div>
  </div>
}
