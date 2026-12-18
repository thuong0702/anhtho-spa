import { useRef, useState, type FormEvent } from 'react'
import { Button, Field, Overlay } from './UI'

const endpoint = import.meta.env.VITE_OTP_URL?.replace(/\/$/, '')

export function PhoneLogin({ en }: { en: boolean }) {
  const request = useRef<AbortController | null>(null)
  const [open, setOpen] = useState(false)
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [challenge, setChallenge] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const label = en ? 'Sign in with phone OTP' : 'Đăng nhập bằng OTP'
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!endpoint || pending) return
    const controller = new AbortController()
    request.current = controller
    setError(false)
    setPending(true)
    try {
      const response = await fetch(endpoint + (challenge ? '/verify' : '/request'), {
        signal: controller.signal, method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(challenge ? { phone, challenge, otp } : { phone }),
      })
      if (!response.ok) throw new Error()
      const result = await response.json()
      if (controller.signal.aborted) return
      if (!challenge && typeof result.challenge === 'string' && result.challenge) {
        setChallenge(result.challenge)
      } else if (challenge && result.authenticated === true) {
        location.assign('/')
      } else throw new Error()
    } catch { if (!controller.signal.aborted) setError(true) }
    finally { if (request.current === controller) setPending(false) }
  }
  return <>
    <Button variant="outline" className="mb-5 w-full" onClick={() => setOpen(true)}>{label}</Button>
    {open && <Overlay title={label} close={() => { request.current?.abort(); setPending(false); setOpen(false); setOtp(''); setChallenge(''); setError(false) }}>
      <form className="grid gap-4 text-left" onSubmit={submit}>
        <Field label={en ? 'Phone number' : 'Số điện thoại'} type="tel" autoComplete="tel" value={phone}
          readOnly={!!challenge || pending} onChange={e => setPhone(e.target.value)} pattern="\+?[0-9]{9,15}" required/>
        {challenge && <Field label={en ? 'SMS code' : 'Mã OTP từ SMS'} autoComplete="one-time-code" value={otp}
          onChange={e => setOtp(e.target.value)} inputMode="numeric" pattern="[0-9]{4,8}" required/>}
        {!endpoint && <p className="spa-body" role="status">{en ? 'SMS sign-in is not configured. No code will be sent.' : 'Spa chưa kết nối dịch vụ OTP. Hiện chưa thể gửi mã SMS.'}</p>}
        {error && <p className="text-sm text-wine" role="alert">{en ? 'Request failed. Check the details or request another code.' : 'Chưa thực hiện được. Kiểm tra thông tin hoặc yêu cầu mã mới.'}</p>}
        <Button type="submit" disabled={!endpoint || pending}>{pending ? '…' : challenge ? (en ? 'Verify' : 'Xác minh') : (en ? 'Send code' : 'Gửi mã OTP')}</Button>
        {challenge && <Button disabled={pending} variant="outline" onClick={() => {setChallenge(''); setOtp(''); setError(false)}}>{en ? 'Start over' : 'Yêu cầu mã mới'}</Button>}
      </form>
    </Overlay>}
  </>
}
