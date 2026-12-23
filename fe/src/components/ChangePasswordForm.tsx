import { useState, type FormEvent } from 'react'
import { api, ApiError } from '../api'
import { newPasswordError } from '../loginFlow'
import { setSession, type SessionUser } from '../session'

function LockIcon() {
  return <svg className="login-lock-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></svg>
}

/** Form đổi mật khẩu (dùng ở /login và /admin/login). Class theo Login.css; AdminLogin.css tô lại cho khu quản trị. */
export function ChangePasswordForm({ en = false, intro, onDone }: { en?: boolean; intro?: string; onDone: (user: SessionUser) => void }) {
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const currentPassword = String(data.get('currentPassword') ?? '')
    const newPassword = String(data.get('newPassword') ?? '')
    const problem = newPasswordError(newPassword, String(data.get('confirmPassword') ?? ''), en)
    if (problem) {
      setError(problem)
      return
    }
    setBusy(true)
    setError('')
    try {
      const { user } = await api<{ user: SessionUser }>('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } })
      setSession(user)
      onDone(user)
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : en ? 'Something went wrong. Please try again.' : 'Đã xảy ra lỗi. Vui lòng thử lại.')
      setBusy(false)
    }
  }

  const type = show ? 'text' : 'password'
  return (
    <form className="login-form change-password-form" onSubmit={submit}>
      {intro && <p className="login-notice" role="status">{intro}</p>}
      <label className="login-input-wrap">
        <LockIcon />
        <input name="currentPassword" type={type} autoComplete="current-password" placeholder={en ? 'Current password' : 'Mật khẩu hiện tại'} required />
        <button className="password-toggle" onClick={() => setShow(!show)} type="button" aria-label={show ? (en ? 'Hide passwords' : 'Ẩn mật khẩu') : (en ? 'Show passwords' : 'Hiện mật khẩu')}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="3" />{!show && <path d="m3 3 18 18" />}</svg>
        </button>
      </label>
      <label className="login-input-wrap">
        <LockIcon />
        <input name="newPassword" type={type} autoComplete="new-password" placeholder={en ? 'New password (at least 8 characters)' : 'Mật khẩu mới (ít nhất 8 ký tự)'} minLength={8} required />
      </label>
      <label className="login-input-wrap">
        <LockIcon />
        <input name="confirmPassword" type={type} autoComplete="new-password" placeholder={en ? 'Confirm new password' : 'Nhập lại mật khẩu mới'} minLength={8} required />
      </label>
      {error && <p className="login-notice" role="alert">{error}</p>}
      <button className="login-submit" type="submit" disabled={busy}>
        {busy ? (en ? 'Saving…' : 'Đang lưu…') : (en ? 'Change password' : 'Đổi mật khẩu')} <span aria-hidden="true">→</span>
      </button>
    </form>
  )
}
