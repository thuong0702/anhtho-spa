import { useState, type FormEvent } from 'react'
import { ApiError } from '../../api'
import { safeNext } from '../../access'
import { ChangePasswordForm } from '../../components/ChangePasswordForm'
import { Lotus } from '../../components/Lotus'
import { afterAdminLogin } from '../../loginFlow'
import { homeFor, login, logout, useSession } from '../../session'
import '../../css/Login.css'
import '../../css/AdminLogin.css'

const DENIED = 'Tài khoản này không có quyền vào trang quản trị.'

export default function AdminLogin() {
  const params = new URLSearchParams(location.search)
  const next = params.get('next')
  const session = useSession()
  const [denied, setDenied] = useState(params.get('denied') === '1')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const mustChange = Boolean(session?.mustChangePassword && session.role !== 'customer')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    setDenied(false)
    try {
      const user = await login(String(data.get('identity') ?? ''), String(data.get('password') ?? ''), remember)
      const result = afterAdminLogin(user, next)
      if (result.kind === 'denied') setDenied(true)
      // 'change': phiên mới có mustChangePassword nên form đổi mật khẩu tự hiện ra.
      if (result.kind === 'go') {
        location.assign(result.to)
        return
      }
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Đã xảy ra lỗi. Vui lòng thử lại.')
    }
    setBusy(false)
  }

  async function useAnotherAccount() {
    await logout()
    location.assign('/admin/login')
  }

  return (
    <main className="admin-login">
      <section className="admin-login-card">
        <span className="admin-login-mark"><Lotus /></span>
        <p className="admin-login-kicker">ANH THƠ BEAUTY &amp; SPA</p>
        <h1>{mustChange ? 'Đổi mật khẩu' : 'Đăng nhập quản trị'}</h1>

        {denied && !mustChange && (
          <p className="admin-login-alert" role="alert">{DENIED} <a href="/">Về trang chủ</a></p>
        )}

        {mustChange ? (
          <>
            <ChangePasswordForm
              intro="Bạn cần đổi mật khẩu tạm trước khi tiếp tục."
              onDone={(user) => location.assign(safeNext(next) ?? homeFor(user))}
            />
            <button className="admin-login-link" type="button" onClick={useAnotherAccount}>Đăng nhập bằng tài khoản khác</button>
          </>
        ) : (
          <form className="login-form" onSubmit={handleSubmit}>
            <label className="login-input-wrap">
              <span aria-hidden="true">♙</span>
              <input name="identity" type="text" autoComplete="username" placeholder="Email hoặc số điện thoại" required />
            </label>
            <label className="login-input-wrap">
              <svg className="login-lock-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></svg>
              <input name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Mật khẩu" required />
              <button className="password-toggle" onClick={() => setShowPassword(!showPassword)} type="button" aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="3" />{!showPassword && <path d="m3 3 18 18" />}</svg>
              </button>
            </label>
            <div className="login-options">
              <label><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /> Ghi nhớ đăng nhập</label>
              <a href="/login">Quên mật khẩu?</a>
            </div>
            {error && <p className="login-notice" role="alert">{error}</p>}
            <button className="login-submit" type="submit" disabled={busy}>
              {busy ? 'Đang đăng nhập…' : 'Đăng nhập'} <span aria-hidden="true">→</span>
            </button>
          </form>
        )}
      </section>
    </main>
  )
}
