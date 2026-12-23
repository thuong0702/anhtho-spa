import { safeNext } from './access'
import { homeFor, type SessionUser } from './session'

export const MIN_PASSWORD_LENGTH = 8

export type AfterLogin = { kind: 'change' } | { kind: 'denied' } | { kind: 'go'; to: string }

function destination(user: SessionUser, next: string | null): string {
  return safeNext(next) ?? homeFor(user)
}

/** Trang /admin/login: khách bị từ chối, mật khẩu tạm thì phải đổi trước. */
export function afterAdminLogin(user: SessionUser, next: string | null): AfterLogin {
  if (user.role === 'customer') return { kind: 'denied' }
  if (user.mustChangePassword) return { kind: 'change' }
  return { kind: 'go', to: destination(user, next) }
}

/** Trang /login của khách. */
export function afterCustomerLogin(user: SessionUser, next: string | null): AfterLogin {
  if (user.mustChangePassword) return { kind: 'change' }
  return { kind: 'go', to: destination(user, next) }
}

export function newPasswordError(password: string, confirm: string, en = false): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return en ? 'Password must be at least 8 characters.' : 'Mật khẩu phải có ít nhất 8 ký tự.'
  }
  if (password !== confirm) return en ? 'The passwords do not match.' : 'Mật khẩu xác nhận chưa khớp.'
  return null
}

export function forgotEmailError(identity: string, en = false): string | null {
  if (identity.includes('@')) return null
  return en ? 'Please enter your email to receive a reset link.' : 'Vui lòng nhập email để nhận link đặt lại mật khẩu.'
}
