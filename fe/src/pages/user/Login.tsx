import { PhoneLogin } from '../../components/PhoneLogin'
import { initialLanguage } from '../../preferences'
import { spaImages } from '../../spaImages'
import { useState, type FormEvent } from 'react'
import { Footer } from '../../components/Footer'
import { Icon } from '../../components/Icon'
import { Navbar, type SiteLanguage } from '../../components/Navbar'
import { ChangePasswordForm } from '../../components/ChangePasswordForm'
import { api, ApiError } from '../../api'
import { safeNext } from '../../access'
import { afterCustomerLogin, forgotEmailError } from '../../loginFlow'
import { getSession, homeFor, login } from '../../session'
import '../../css/Login.css'

type LoginMode = 'login' | 'register' | 'forgot' | 'change'

function initialMode(): LoginMode {
  if (getSession()?.mustChangePassword) return 'change'
  return new URLSearchParams(location.search).get('forgot') === '1' ? 'forgot' : 'login'
}

export default function Login() {
  const [language, setLanguage] = useState<SiteLanguage>(initialLanguage)
  const [highContrast, setHighContrast] = useState(false)
  const [mode, setMode] = useState<LoginMode>(initialMode)
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(false)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const en = language === 'en'
  const next = new URLSearchParams(location.search).get('next')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mode === 'register') {
      location.assign('/register')
      return
    }
    const data = new FormData(event.currentTarget)
    const identity = String(data.get('identity') ?? '').trim()
    setNotice('')
    if (mode === 'forgot') {
      const problem = forgotEmailError(identity, en)
      if (problem) {
        setNotice(problem)
        return
      }
    }
    setBusy(true)
    try {
      if (mode === 'forgot') {
        const { message } = await api<{ message: string }>('/auth/forgot', { method: 'POST', body: { email: identity } })
        setNotice(message)
      } else {
        const user = await login(identity, String(data.get('password') ?? ''), remember)
        const result = afterCustomerLogin(user, next)
        if (result.kind === 'go') {
          location.assign(result.to)
          return
        }
        setMode('change')
      }
    } catch (caught) {
      setNotice(caught instanceof ApiError ? caught.message : (en ? 'Something went wrong. Please try again.' : 'Đã xảy ra lỗi. Vui lòng thử lại.'))
    }
    setBusy(false)
  }

  function switchMode(nextMode: LoginMode) {
    setMode(nextMode)
    setNotice('')
  }

  const heading = mode === 'register'
    ? (en ? 'Create account' : 'Đăng ký tài khoản')
    : mode === 'change'
      ? (en ? 'Change password' : 'Đổi mật khẩu')
      : mode === 'forgot'
        ? (en ? 'Reset password' : 'Quên mật khẩu')
        : (en ? 'Sign in' : 'Đăng Nhập')

  return (
    <main className={`site-shell login-page${highContrast ? ' high-contrast' : ''}`}>
      <Navbar
        page="login"
        language={language}
        highContrast={highContrast}
        onLanguageChange={setLanguage}
        onContrastChange={setHighContrast}

        onOpenAccount={() => { setMode('login'); setNotice('') }}
      />

      <section className="login-stage">
        <img className="auth-image" src={spaImages.studio} alt=""/>
        <div className="login-card">
          <p className="login-kicker">ANH THƠ BEAUTY &amp; SPA</p>
          <h1>{heading}</h1>
          <span className="login-heading-rule" />
          {mode === 'change' ? (
            <ChangePasswordForm
              en={en}
              intro={en ? 'Please change your temporary password to continue.' : 'Bạn cần đổi mật khẩu tạm trước khi tiếp tục.'}
              onDone={(user) => location.assign(safeNext(next) ?? homeFor(user))}
            />
          ) : <>
          <PhoneLogin en={en}/>

          <form className="login-form" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <label className="login-input-wrap">
                <span aria-hidden="true">♙</span>
                <input name="name" autoComplete="name" placeholder={en ? 'Full name' : 'Họ và tên'} minLength={2} required />
              </label>
            )}
            <label className="login-input-wrap">
              <span aria-hidden="true">♙</span>
              <input name="identity" type="text" autoComplete="username" placeholder={en ? 'Phone number or email' : 'Số điện thoại hoặc email'} required />
            </label>

            {mode !== 'forgot' && (
              <label className="login-input-wrap">
                <svg className="login-lock-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></svg>
                <input name="password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} placeholder={en ? 'Password' : 'Mật khẩu'} minLength={8} required />
                <button className="password-toggle" onClick={() => setShowPassword(!showPassword)} type="button" aria-label={showPassword ? (en ? 'Hide password' : 'Ẩn mật khẩu') : (en ? 'Show password' : 'Hiện mật khẩu')}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" />
                    <circle cx="12" cy="12" r="3" />
                    {!showPassword && <path d="m3 3 18 18" />}
                  </svg>
                </button>
              </label>
            )}

            {mode === 'register' && (
              <label className="login-input-wrap">
                <svg className="login-lock-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></svg>
                <input name="confirmPassword" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder={en ? 'Confirm password' : 'Nhập lại mật khẩu'} minLength={8} required />
              </label>
            )}

            {mode === 'login' && (
              <div className="login-options">
                <label><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /> {en ? 'Remember me' : 'Ghi nhớ đăng nhập'}</label>
                <button type="button" onClick={() => switchMode('forgot')}>{en ? 'Forgot password?' : 'Quên mật khẩu?'}</button>
              </div>
            )}

            {notice && <p className="login-notice" role="status">{notice}</p>}
            <button className="login-submit" type="submit" disabled={busy}>
              {mode === 'register' ? (en ? 'Create account' : 'Đăng ký ngay') : mode === 'forgot' ? (en ? 'Send reset request' : 'Gửi yêu cầu') : (en ? 'Sign in' : 'Đăng nhập')} <span aria-hidden="true">→</span>
            </button>
          </form>

          {mode === 'login' && (
            <>
              <div className="login-divider"><span />{en ? 'Or continue with' : 'Hoặc đăng nhập với'}<span /></div>
              <div className="social-login">
                <button type="button" onClick={() => setNotice(en ? 'Google sign-in is not configured yet.' : 'Đăng nhập Google chưa được kết nối.') }><b className="google-mark">G</b> Google</button>
                <button type="button" onClick={() => setNotice(en ? 'Facebook sign-in is not configured yet.' : 'Đăng nhập Facebook chưa được kết nối.') }><b className="facebook-mark">f</b> Facebook</button>
              </div>
            </>
          )}

          </>}

          {mode !== 'change' && <p className="login-switch">
            {mode === 'login' ? (en ? 'New here?' : 'Chưa có tài khoản?') : mode === 'forgot' ? (en ? 'Remembered it?' : 'Bạn đã nhớ mật khẩu?') : (en ? 'Already have an account?' : 'Đã có tài khoản?')}
            <button type="button" onClick={() => { if (mode === 'login') window.location.href = '/register'; else switchMode('login') }}>
              {mode === 'login' ? (en ? 'Create an account' : 'Đăng ký ngay') : (en ? 'Sign in' : 'Đăng nhập')} <span aria-hidden="true">→</span>
            </button>
          </p>}
        </div>
      </section>

      <div className="login-floating-links">
        <a className="floating-call" href="tel:08686868686" aria-label={en ? 'Call Anh Tho Spa' : 'Gọi Anh Thơ Spa'}><Icon name="phone" size={22} /></a>
      </div>
      <Footer language={language} />
    </main>
  )
}
