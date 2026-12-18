import { useState } from 'react'
import { spaImages } from '../spaImages'
import { team } from '../team'
import { Card, Overlay } from './UI'

export function Story({ en }: { en: boolean }) {
  const [photo, setPhoto] = useState<number | null>(null)
  const gallery = [
    [spaImages.studio, en ? 'Treatment rooms' : 'Phòng trị liệu'],
    [spaImages.body, en ? 'Massage corner' : 'Góc massage'],
    [spaImages.headSpa, en ? 'Head spa' : 'Không gian gội đầu'],
  ]
  const stages = en ? [
    ['Beginnings', 'Facial care and consultations for each guest.'],
    ['Growing together', 'Body care, massage and head spa treatments.'],
    ['Today', 'Book online or explore home care products.'],
  ] : [
    ['Khởi đầu', 'Chăm sóc da mặt và tư vấn cho từng khách hàng.'],
    ['Mở rộng', 'Thêm các liệu trình chăm sóc cơ thể, massage và gội đầu.'],
    ['Hôm nay', 'Đặt lịch trực tuyến và lựa chọn sản phẩm dùng tại nhà.'],
  ]
  return <section className="spa-section">
    <h2 className="spa-heading">{en ? 'Our milestones' : 'Dấu mốc của Anh Thơ'}</h2>
    <ol className="mb-14 grid list-none gap-6 sm:grid-cols-3">
      {stages.map(([title, copy],i) => <li key={title} className="border-t border-rim pt-4">
        <span className="text-sm font-semibold text-wine">0{i+1}</span>
        <h3 className="my-3 text-3xl">{title}</h3><p className="spa-body">{copy}</p>
      </li>)}
    </ol>
    <h2 className="spa-heading">{en ? 'Meet the therapists' : 'Đội ngũ kỹ thuật viên'}</h2>
    <div className="mb-14 grid gap-4 md:grid-cols-2">
      {team.map((person,i) => <Card className="flex flex-wrap items-center gap-5" key={person.name}>
        <span className="grid size-16 place-items-center rounded-full bg-leaf font-display text-3xl">{person.name.split(' ').at(-1)?.[0]}</span>
        <div><h3 className="text-2xl">{person.name}</h3><p className="spa-body">{en ? person.en : person.vi}</p></div>
        <a href={'/booking?staff=' + i} className="text-sm text-wine">{en ? 'Request a visit' : 'Đặt lịch'} →</a>
      </Card>)}
    </div>
    <h2 className="spa-heading">{en ? 'Inside the spa' : 'Góc nhỏ tại spa'}</h2>
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {gallery.map(([src,label],i) => <button key={src} className="group overflow-hidden rounded-2xl first:col-span-2 sm:first:col-span-1" onClick={() => setPhoto(i)}>
        <img src={src} alt={label} loading="lazy" className="block aspect-square w-full object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105"/>
      </button>)}
    </div>
    {photo !== null && <Overlay title={gallery[photo][1]} close={() => setPhoto(null)}>
      <img className="block max-h-[60vh] w-full rounded-xl object-contain" src={gallery[photo][0]} alt={gallery[photo][1]}/>
      <div className="mt-4 flex justify-between">{[-1,1].map(d => <button className="spa-icon" key={d} onClick={() => setPhoto((photo+d+gallery.length)%gallery.length)}>{d < 0 ? '←' : '→'}</button>)}</div>
    </Overlay>}
  </section>
}
