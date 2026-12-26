import { useState, type FormEvent } from 'react'
import { api, ApiError } from '../../api'
import { Footer } from '../../components/Footer'
import { Navbar, type SiteLanguage } from '../../components/Navbar'
import { newPasswordError } from '../../loginFlow'
import { initialLanguage } from '../../preferences'
import { spaImages } from '../../spaImages'
import '../../css/Login.css'

function LockIcon() {
  return <svg className="login-lock-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></svg>
}

/** Trang mở từ link trong email "Đặt lại mật khẩu". */
export default function ResetPassword() {
  const [language, setLanguage] = useState<SiteLanguage>(initialLanguage)
  const [highContrast, setHighContrast] = useState(false)
  const en = language === 'en'
  const token = new URLSearchParams(location.search).get('token') ?? ''
  const [notice, setNotice] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)
  const invalidLink = en ? 'This reset link is invalid or has expired.' : 'Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const password = String(data.get('password') ?? '')
    const problem = newPasswordError(password, String(data.get('confirmPassword') ?? ''), en)
    if (problem) {
      setNotice(problem)
      return
    }
    setBusy(true)
    setNotice('')
    try {
      const { message } = await api<{ message: string }>('/auth/reset', { method: 'POST', body: { token, password } })
      setNotice(message)
      setDone(true)
    } catch (caught) {
      setNotice(caught instanceof ApiError ? caught.message : (en ? 'Something went wrong. Please try again.' : 'Đã xảy ra lỗi. Vui lòng thử lại.'))
    }
    setBusy(false)
  }

  return (
    <main className={`site-shell login-page${highContrast ? ' high-contrast' : ''}`}>
      <Navbar
        page="login"
        language={language}
        highContrast={highContrast}
        onLanguageChange={setLanguage}
        onContrastChange={setHighContrast}
        onOpenAccount={() => { window.location.href = '/login' }}
      />

      <section className="login-stage">
        <img className="auth-image" src={spaImages.studio} alt="" />
        <div className="login-card">
          <p className="login-kicker">ANH THƠ BEAUTY &amp; SPA</p>
          <h1>{en ? 'Reset password' : 'Đặt lại mật khẩu'}</h1>
          <span className="login-heading-rule" />

          {!token ? (
            <div className="login-form">
              <p className="login-notice" role="alert">{invalidLink}</p>
              <a className="login-submit" href="/login?forgot=1">{en ? 'Request a new link' : 'Gửi lại link'} <span aria-hidden="true">→</span></a>
            </div>
          ) : done ? (
            <div className="login-form">
              <p className="login-notice" role="status">{notice}</p>
              <a className="login-submit" href="/login">{en ? 'Sign in' : 'Đăng nhập'} <span aria-hidden="true">→</span></a>
            </div>
          ) : (
            <form className="login-form" onSubmit={handleSubmit}>
              <label className="login-input-wrap">
                <LockIcon />
                <input name="password" type={show ? 'text' : 'password'} autoComplete="new-password" placeholder={en ? 'New password (at least 8 characters)' : 'Mật khẩu mới (ít nhất 8 ký tự)'} minLength={8} required />
                <button className="password-toggle" onClick={() => setShow(!show)} type="button" aria-label={show ? (en ? 'Hide passwords' : 'Ẩn mật khẩu') : (en ? 'Show passwords' : 'Hiện mật khẩu')}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="3" />{!show && <path d="m3 3 18 18" />}</svg>
                </button>
              </label>
              <label className="login-input-wrap">
                <LockIcon />
                <input name="confirmPassword" type={show ? 'text' : 'password'} autoComplete="new-password" placeholder={en ? 'Confirm new password' : 'Nhập lại mật khẩu mới'} minLength={8} required />
              </label>
              {notice && <p className="login-notice" role="alert">{notice}</p>}
              <button className="login-submit" type="submit" disabled={busy}>
                {busy ? (en ? 'Saving…' : 'Đang lưu…') : (en ? 'Set new password' : 'Đặt mật khẩu mới')} <span aria-hidden="true">→</span>
              </button>
            </form>
          )}
        </div>
      </section>
      <Footer language={language} />
    </main>
  )
}
