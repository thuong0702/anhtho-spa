import { homeFor, type Role, type SessionUser } from './session'

export type Access = { kind: 'allow' } | { kind: 'redirect'; to: string }

const allow: Access = { kind: 'allow' }
const redirect = (to: string): Access => ({ kind: 'redirect', to })

/**
 * Chỉ nhận đường dẫn nội bộ: chặn `//evil.com`, `/\evil.com`, `https://evil.com`.
 * Trình duyệt bỏ tab/xuống dòng và coi `\` như `/` trước khi đọc URL (`/\t/evil.com` → `//evil.com`),
 * nên từ chối mọi ký tự điều khiển, khoảng trắng và `\`, rồi kiểm tra lại bằng chính bộ đọc URL.
 */
export function safeNext(next: string | null | undefined): string | null {
  if (typeof next !== 'string') return null
  // eslint-disable-next-line no-control-regex
  if (!next.startsWith('/') || /[\x00-\x20\x7f\\]/.test(next) || next.startsWith('//') || next.includes('://')) return null
  const base = 'https://anhtho.invalid'
  try {
    if (new URL(next, base).origin !== base) return null
  } catch {
    return null
  }
  return next
}

function normalize(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/'
}

function areaOf(path: string): 'admin' | 'staff' | null {
  if (path === '/admin' || path.startsWith('/admin/')) return 'admin'
  if (path === '/staff' || path.startsWith('/staff/')) return 'staff'
  return null
}

function allowedFor(path: string, role: Role): boolean {
  const area = areaOf(path)
  if (area === 'admin') return role === 'admin'
  if (area === 'staff') return role === 'staff' || role === 'admin'
  return true
}

/** Quyết định trước khi render: cho vào trang, hay chuyển đi đâu. Thứ tự quy tắc theo plan Task 7. */
export function accessFor(pathname: string, search: string, user: SessionUser | null): Access {
  const path = normalize(pathname)

  if (path === '/reset-password') return allow

  if (user?.mustChangePassword) {
    const changePage = user.role === 'customer' ? '/login' : '/admin/login'
    return path === changePage ? allow : redirect(`${changePage}?change=1`)
  }

  if (path === '/admin/login') {
    if (!user || user.role === 'customer') return allow
    const next = safeNext(new URLSearchParams(search).get('next'))
    const nextPath = next ? normalize(next.split(/[?#]/)[0]) : null
    const usable = next && nextPath && nextPath !== '/admin/login' && allowedFor(nextPath, user.role)
    return redirect(usable ? next : homeFor(user))
  }

  const area = areaOf(path)
  if (!area) return allow
  if (!user) return redirect(`/admin/login?next=${encodeURIComponent(pathname + search)}`)
  if (user.role === 'customer') return redirect('/admin/login?denied=1')
  if (area === 'admin' && user.role !== 'admin') return redirect('/staff')
  return allow
}
