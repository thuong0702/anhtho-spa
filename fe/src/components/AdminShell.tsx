import { useEffect, useState, type ReactNode } from 'react'
import { preference, remember } from '../preferences'
import { avatarInitial, logout, useSession } from '../session'
import { ChangePasswordForm } from './ChangePasswordForm'
import { Icon } from './Icon'
import { Modal } from './Modal'
import { NightMode } from './NightMode'
import { Lotus } from './Lotus'
import '../css/AdminDashboard.css'
import '../css/Workspace.css'

const navigation = [
  ['⌂', 'Tổng quan', '/admin'], ['♙', 'Tài khoản & phân quyền', '/admin/users'],
  ['▧', 'Sản phẩm', '/admin/products'], ['✧', 'Dịch vụ', '/admin/services'],
  ['▦', 'Danh mục', '/admin/categories'], ['▤', 'Đơn hàng', '/admin/orders'],
  ['◷', 'Đặt lịch', '/admin/bookings'], ['◇', 'Khuyến mãi', '/admin/promotions'],
  ['▥', 'Kho hàng', '/admin/inventory'], ['☆', 'Đánh giá', '/admin/reviews'],
  ['▣', 'Giao dịch tại cửa hàng', '/admin/transactions'], ['⚙', 'Cài đặt', '/admin/settings'],
]

const staffNavigation = [['⌂', 'Tổng quan ca', '/staff']]

type Props = { children: ReactNode; page: string; query?: string; search?: (value: string) => void; area?: 'admin' | 'staff' }
export function AdminShell({ children, page, query, search, area = 'admin' }: Props) {
  const user = useSession()
  const [changing, setChanging] = useState(false)
  const [changed, setChanged] = useState(false)
  const home = area === 'staff' ? '/staff' : '/admin'
  const menu = area === 'staff' ? staffNavigation : navigation
  const fullName = user?.fullName ?? ''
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
      <a href={home} className="flex items-center justify-center gap-3 py-6 text-wine no-underline" aria-label={area === 'staff' ? 'Anh Thơ – Khu nhân viên' : 'Anh Thơ Admin'}>
        <Lotus/><b className="sidebar-text font-display text-2xl tracking-wider">ANH THƠ</b>
      </a>
      <nav className="admin-nav" aria-label={area === 'staff' ? 'Điều hướng khu nhân viên' : 'Điều hướng quản trị'}>
        {menu.map(([symbol,label,href]) => <a key={href} href={href} aria-label={label} title={label}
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
          {area === 'admin' && <div className="admin-popover-wrap">
            <button className="spa-icon" onClick={() => {setNotifications(!notifications); setProfile(false)}} aria-label="Thông báo"><Icon name="calendar" size={18}/></button>
            {notifications && <div className="admin-popover grid gap-4">
              <a href="/admin/orders">Kiểm tra đơn hàng</a><a href="/admin/bookings">Xem lịch hẹn</a>
            </div>}
          </div>}
          <div className="admin-popover-wrap">
            <button className="admin-profile" type="button" onClick={() => {setProfile(!profile); setNotifications(false)}} aria-label="Tài khoản của bạn">
              <span className="admin-avatar">{avatarInitial(fullName)}</span>
              <span><b>{fullName}</b><small>{user?.role === 'admin' ? 'Quản trị viên' : 'Nhân viên'}</small></span>
            </button>
            {profile && <div className="admin-popover admin-profile-popover">
              <button type="button" onClick={() => {setProfile(false); setChanged(false); setChanging(true)}}>Đổi mật khẩu</button>
              <a href="/">Về website người dùng ↗</a>
              <button type="button" onClick={() => void logout().then(() => location.assign('/admin/login'))}>Đăng xuất</button>
            </div>}
          </div>
        </div>
      </header>
      {changed && <p className="admin-shell-notice" role="status">Đã đổi mật khẩu.
        <button type="button" aria-label="Đóng thông báo" onClick={() => setChanged(false)}>×</button></p>}
      {changing && <Modal title="Đổi mật khẩu" onClose={() => setChanging(false)}>
        <ChangePasswordForm onDone={() => {setChanging(false); setChanged(true)}}/>
      </Modal>}
      {children}
      <footer className="mt-auto flex flex-wrap justify-between gap-3 border-t border-rim p-5 text-xs text-muted">
        <span>Anh Thơ Beauty &amp; Spa · Nam Đàn, Nghệ An</span><a href="tel:08686868686">08686868686</a>
      </footer>
    </div>
  </div>
}
