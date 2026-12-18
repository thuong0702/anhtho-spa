import { useClock } from '../../components/useClock'
import { team } from '../../team'
import { Button, Card, Field, Steps } from '../../components/UI'
import { initialLanguage } from '../../preferences'
import { BookingCelebration } from '../../components/SpaAtmosphere'
import { spaImages } from '../../spaImages'
import { useMemo, useState, type FormEvent } from 'react'
import { Footer } from '../../components/Footer'
import { Icon } from '../../components/Icon'
import { Navbar, type SiteLanguage } from '../../components/Navbar'
import '../../css/Booking.css'

const services = [
  { id: 'facial', name: { vi: 'Massage mặt', en: 'Facial massage' }, duration: 60, price: 680000, image: spaImages.facial },
  { id: 'body', name: { vi: 'Chăm sóc body', en: 'Body care' }, duration: 90, price: 890000, image: spaImages.body },
  { id: 'acupressure', name: { vi: 'Bấm huyệt', en: 'Acupressure' }, duration: 60, price: 590000, image: spaImages.acupressure },
  { id: 'acne', name: { vi: 'Chăm sóc da mụn', en: 'Acne care' }, duration: 75, price: 680000, image: spaImages.acne },
  { id: 'headspa', name: { vi: 'Gội đầu thư giãn', en: 'Relaxing head spa' }, duration: 60, price: 390000, image: spaImages.headSpa },
]
const timeSlots = ['08:00', '09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00']
const weekdays = { vi: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'], en: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] }

function sameDay(a: Date, b: Date) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate() }
function dateKey(date: Date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` }
function money(amount: number, en: boolean) { return `${new Intl.NumberFormat(en ? 'en-US' : 'vi-VN').format(amount)}${en ? ' ₫' : 'đ'}` }
function timesForDate(date: Date, now = new Date()) {
  if (!sameDay(date, now)) return timeSlots
  return timeSlots.filter((time) => {
    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes > now.getHours() * 60 + now.getMinutes()
  })
}

export default function Booking() {
  const [language, setLanguage] = useState<SiteLanguage>(initialLanguage)
  const [highContrast, setHighContrast] = useState(false)
  const [month, setMonth] = useState(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), 1) })
  const [selectedDate, setSelectedDate] = useState(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), now.getDate()) })
  const [selectedTime, setSelectedTime] = useState(() => timesForDate(new Date())[0] ?? '')
  const params = new URLSearchParams(location.search)
  const [selectedService, setSelectedService] = useState(params.get('service') ?? '')
  const [therapist, setTherapist] = useState(team[Number(params.get('staff') ?? -1)]?.name ?? '')
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [ticketId, setTicketId] = useState('')
  const steps = language === 'en'
    ? ['Treatment','Therapist','Date & time','Contact','Review']
    : ['Dịch vụ','Kỹ thuật viên','Ngày giờ','Thông tin','Xác nhận']
  function move(next: number) {
    setStep(next)
    setMessage('')
    setBookingState('idle')
    document.getElementById('booking-form')?.scrollIntoView()
  }
  const [bookingState, setBookingState] = useState<'idle' | 'sending' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const en = language === 'en'
  const today = useClock()
  const selected = services.find((service) => service.id === selectedService)
  const calendarCells = useMemo(() => {
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
    const offset = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7
    return [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)] as (number | null)[]
  }, [month])
  const availableTimes = timesForDate(selectedDate, today)

  function chooseDate(day: number) {
    const date = new Date(month.getFullYear(), month.getMonth(), day)
    setSelectedDate(date)
    setSelectedTime(timesForDate(date)[0] ?? '')
    setBookingState('idle')
    setMessage('')
  }

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (bookingState === 'sending' || !selected) return
    if (step < 4) {
      move(step + 1)
      return
    }
    if (!timesForDate(selectedDate).includes(selectedTime) || new Date(dateKey(selectedDate) + 'T' + selectedTime) <= new Date()) {
      setBookingState('error')
      setMessage(en ? 'Please select a treatment and time.' : 'Vui lòng chọn dịch vụ và khung giờ.')
      return
    }
    setBookingState('sending')
    setMessage('')
    try {
      const api = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '')
      const response = await fetch(`${api}/bookings`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, service: selected.name[language] + (therapist ? ' · KTV yêu cầu: ' + therapist : ''), appointmentAt: `${dateKey(selectedDate)}T${selectedTime}` }),
      })
      const result = await response.json().catch(() => ({})) as { id?: number; message?: string | string[] }
      if (!response.ok) throw new Error(Array.isArray(result.message) ? result.message.join(' ') : result.message || (en ? 'Could not send your request.' : 'Chưa gửi được yêu cầu. Vui lòng thử lại.'))
      setBookingState('success')
      setMessage(en ? 'Request received. We will contact you to confirm your appointment.' : 'Đã nhận yêu cầu đặt lịch. Anh Thơ sẽ liên hệ xác nhận với bạn.')
      setTicketId(result.id ? '#' + result.id : '')
    } catch (error) {
      setBookingState('error')
      setMessage(error instanceof Error ? error.message : (en ? 'Connection error.' : 'Đã xảy ra lỗi kết nối.'))
    }
  }

  return (
    <main className={`site-shell booking-page${highContrast ? ' high-contrast' : ''}`}>
      <BookingCelebration success={bookingState === 'success'} />
      <Navbar page="booking" language={language} highContrast={highContrast} onLanguageChange={setLanguage} onContrastChange={setHighContrast} onOpenAccount={() => { window.location.href = '/login' }} />
      <section className="booking-hero">
        <img src={spaImages.studio} alt="" />
        <div><p className="booking-script">{en ? 'Your visit' : 'Đặt lịch'}</p><h1>{en ? <>Choose a moment<br />to unwind</> : <>Chọn thời gian<br />thư giãn của bạn</>}</h1><p>{en ? 'Book a treatment and enjoy thoughtful care at Anh Tho Beauty & Spa.' : 'Đặt lịch ngay để trải nghiệm dịch vụ chăm sóc chuyên nghiệp tại Anh Thơ Beauty & Spa.'}</p></div>
      </section>

      <div id="booking-form" className="mx-auto max-w-5xl px-4 pb-14">
        {bookingState === 'success' ? (
          <Card className="booking-ticket mx-auto my-8 max-w-xl text-center" role="status">
            <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-leaf text-2xl">✓</div>
            <h2 className="spa-heading">{en ? 'Appointment request' : 'Phiếu hẹn'} {ticketId}</h2>
            <p className="spa-body">{message}</p>
            <div className="my-6 space-y-2 border-y border-dashed border-rim py-5">
              <strong>{name}</strong><p>{selected?.name[language]} · {therapist || (en ? 'Any therapist' : 'Spa sắp xếp')}</p>
              <p className="font-display text-3xl">{selectedTime} · {selectedDate.toLocaleDateString(en ? 'en-US' : 'vi-VN')}</p>
            </div>
            <Button onClick={() => { setSelectedService(''); setName(''); setPhone(''); setTherapist(''); move(0) }}>{en ? 'New appointment' : 'Đặt lịch khác'}</Button>
          </Card>
        ) : <>
          <Steps labels={steps} current={step}/>
          <form className="grid items-start gap-5 md:grid-cols-[1.6fr_1fr]" onSubmit={submitBooking}>
            <Card className="booking-step-panel">
              <h2><span>{step + 1}</span>{steps[step]}</h2>
              {step === 0 && <div className="grid gap-3">
                {services.map(item => <label key={item.id} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-rim p-3 has-checked:border-petal has-checked:bg-leaf">
                  <input type="radio" name="service" value={item.id} checked={item.id===selectedService} onChange={() => setSelectedService(item.id)} required/>
                  <img className="size-14 rounded-xl object-cover" src={item.image} alt=""/>
                  <span className="text-sm font-semibold">{item.name[language]}<small className="mt-1 block font-normal">{item.duration} {en ? 'min' : 'phút'} · {money(item.price,en)}</small></span>
                </label>)}
              </div>}
              {step === 1 && <div className="grid gap-3">
                {['', ...team.map(person => person.name)].map(person => <label key={person} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-rim p-4 has-checked:bg-leaf">
                  <input type="radio" name="therapist" checked={therapist === person} onChange={() => setTherapist(person)}/>
                  {person || (en ? 'No preference' : 'Để spa sắp xếp')}
                </label>)}
                <p className="spa-body">{en ? 'Our team will confirm your preferred therapist by phone.' : 'Spa sẽ gọi để xác nhận kỹ thuật viên theo nguyện vọng của bạn.'}</p>
              </div>}
              {step === 2 && <>
            <div className="booking-calendar">
              <div className="calendar-heading">
                <button type="button" disabled={month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth()} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label={en ? 'Previous month' : 'Tháng trước'}>‹</button>
                <strong>{new Intl.DateTimeFormat(en ? 'en-US' : 'vi-VN', { month: 'long', year: 'numeric' }).format(month)}</strong>
                <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label={en ? 'Next month' : 'Tháng sau'}>›</button>
              </div>
              <div className="calendar-grid">
                {weekdays[language].map((day) => <span className="calendar-weekday" key={day}>{day}</span>)}
                {calendarCells.map((day, i) => {
                  if (!day) return <span className="calendar-empty" key={`empty-${i}`} />
                  const date = new Date(month.getFullYear(), month.getMonth(), day)
                  const past = date < new Date(today.getFullYear(), today.getMonth(), today.getDate())
                  return <button key={day} type="button" disabled={past} className={sameDay(date, selectedDate) ? 'selected' : ''} onClick={() => chooseDate(day)}>{day}</button>
                })}
              </div>
            </div>
            <h3>{en ? 'Choose a time' : 'Chọn khung giờ'}</h3>
            <div className="booking-time-grid">
              {availableTimes.map((time) => <button type="button" key={time} className={selectedTime === time ? 'selected' : ''} onClick={() => setSelectedTime(time)}>{time}</button>)}
              {!availableTimes.length && <p>{en ? 'No times left today. Choose another date.' : 'Hôm nay đã hết khung giờ. Vui lòng chọn ngày khác.'}</p>}
            </div>
              </>}
              {step === 3 && <div className="grid gap-4">
                <Field label={en ? 'Full name' : 'Họ và tên'} id="booking-name" name="name" value={name} onChange={e => setName(e.target.value)} minLength={2} maxLength={120} autoComplete="name" required/>
                <Field label={en ? 'Phone number' : 'Số điện thoại'} id="booking-phone" name="phone" value={phone} onChange={e => setPhone(e.target.value)} type="tel" autoComplete="tel" pattern="[\-+0-9 \(\).]{9,20}" required/>
              </div>}
              {step === 4 && <div className="space-y-3 leading-relaxed">
                <p>{name} · {phone}</p>
                <p>{selected?.name[language]} · {therapist || (en ? 'Any therapist' : 'Spa sắp xếp')}</p>
                <p>{selectedDate.toLocaleDateString(en ? 'en-US' : 'vi-VN')} · {selectedTime}</p>
                <p className="spa-body">{en ? 'Your visit is subject to confirmation by phone.' : 'Lịch hẹn sẽ được spa xác nhận qua điện thoại.'}</p>
              </div>}
              {message && <p className="booking-page-message error" role="alert">{message}</p>}
              <div className="mt-6 flex flex-wrap justify-between gap-2">
                {step > 0 && <Button variant="outline" disabled={bookingState==='sending'} onClick={() => move(step-1)}>{en ? 'Back' : 'Quay lại'}</Button>}
                <Button type="submit" className="booking-page-submit ml-auto" disabled={bookingState==='sending' || !selected || (step===2 && !availableTimes.includes(selectedTime))}>
                  {bookingState==='sending' ? '…' : step < 4 ? (en ? 'Continue' : 'Tiếp tục') : (en ? 'Send request' : 'Gửi yêu cầu')}
                </Button>
              </div>
            </Card>
            <Card className="bg-leaf">
              <h2 className="mb-4 text-3xl">{en ? 'Your visit' : 'Lịch hẹn của bạn'}</h2>
              {selected ? <div className="space-y-3 text-sm leading-relaxed">
                <img className="aspect-[2/1] w-full rounded-2xl object-cover" src={selected.image} alt=""/>
                <strong className="block">{selected.name[language]}</strong>
                <p>{selected.duration} {en ? 'min' : 'phút'} · {money(selected.price,en)}</p>
                {step > 0 && <p>{therapist || (en ? 'Any therapist' : 'Spa sắp xếp')}</p>}
                {step >= 2 && <p>{selectedDate.toLocaleDateString(en ? 'en-US' : 'vi-VN')} · {selectedTime || '—'}</p>}
              </div> : <p className="spa-body">{en ? 'Select a treatment to begin.' : 'Chọn dịch vụ để bắt đầu.'}</p>}
            </Card>
          </form>
        </>}
      </div>

      <div className="booking-floating-links"><a className="floating-call" href="tel:08686868686" aria-label={en ? 'Call Anh Tho Spa' : 'Gọi Anh Thơ Spa'}><Icon name="phone" size={22} /></a><a className="floating-message" href="https://wa.me/8486868686" target="_blank" rel="noreferrer" aria-label={en ? 'Message on WhatsApp' : 'Nhắn tin WhatsApp'}><Icon name="whatsapp" size={24} /></a></div>
      <Footer language={language} />
    </main>
  )
}
