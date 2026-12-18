import { useState } from 'react'
import { spaImages } from '../spaImages'
import { Card } from './UI'

type Service = { id: string; name: {vi: string; en: string}; price: string }
export function TreatmentGuide({ items, en }: { items: Service[]; en: boolean }) {
  const [split, setSplit] = useState(50)
  const questions = en ? [
    ['How do I book?', 'Choose your treatment and preferred time. We will call to confirm.'],
    ['Can I choose a therapist?', 'Yes. Leave your preference at the second step of booking.'],
    ['Can I change my visit?', 'Call the spa with your name and appointment time so we can help you reschedule.'],
  ] : [
    ['Làm thế nào để đặt lịch?', 'Bạn chọn dịch vụ và khung giờ mong muốn. Spa sẽ gọi lại để xác nhận.'],
    ['Tôi có thể chọn kỹ thuật viên không?', 'Có. Bạn có thể chọn người mong muốn ở bước thứ hai của biểu mẫu đặt lịch.'],
    ['Tôi có thể đổi lịch đã đặt không?', 'Bạn gọi cho spa, cho biết tên và giờ hẹn để được hỗ trợ đổi lịch.'],
  ]
  return <section className="spa-section">
    <h2 className="spa-heading">{en ? 'Treatment packages' : 'Bảng giá theo gói'}</h2>
    <Card>
      <p className="spa-body">{en ? 'Starting prices, calculated per session. Confirm the exact treatment with the spa.' : 'Giá tham khảo từ đơn giá mỗi buổi. Spa sẽ xác nhận giá theo liệu trình bạn chọn.'}</p>
      <div className="mt-4 grid grid-cols-[1.5fr_1fr_1fr] gap-2 text-xs font-semibold sm:text-base">
        <span>{en ? 'Treatment' : 'Dịch vụ'}</span><span>{en ? '1 visit' : '1 buổi'}</span><span>{en ? '3 visits' : '3 buổi'}</span>
      </div>
      {items.map(item => <div key={item.id} className="mt-4 grid grid-cols-[1.5fr_1fr_1fr] gap-2 border-t border-rim pt-4 text-xs sm:text-base">
        <span>{item.name[en ? 'en' : 'vi']}</span><span>{item.price}</span>
        <span>{(Number(item.price.replace(/\D/g,''))*3).toLocaleString('vi-VN')}đ</span>
      </div>)}
    </Card>
    <div className="mt-14 grid gap-10 md:grid-cols-2">
      <div>
        <h2 className="spa-heading">{en ? 'Before & after' : 'Trước và sau'}</h2>
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
          {[spaImages.before, spaImages.after].map((src,i) => <img key={i} loading="lazy" className="absolute inset-0 size-full object-cover" src={src} alt="" style={i ? {clipPath: 'inset(0 0 0 '+split+'%)'} : undefined}/>)}
          <div className="absolute inset-x-4 top-4 flex justify-between text-sm">
            <span className="rounded-full bg-cream px-4 py-2">{en ? 'Before' : 'Trước'}</span><span className="rounded-full bg-cream px-4 py-2">{en ? 'After' : 'Sau'}</span>
          </div>
          <span className="absolute inset-y-0 grid w-0.5 place-content-center bg-white" style={{left: split+'%'}}><span className="spa-icon">↔</span></span>
          <input type="range" value={split} onChange={e => setSplit(+e.target.value)} aria-label={en ? 'Compare images' : 'So sánh ảnh'} className="absolute inset-0 m-0 size-full cursor-ew-resize opacity-0"/>
        </div>
        <p className="spa-body mt-2">{en ? 'Illustrations only. These photos do not document a treatment outcome.' : 'Ảnh minh họa thao tác so sánh, không thể hiện kết quả điều trị.'}</p>
      </div>
      <div>
        <h2 className="spa-heading">{en ? 'Common questions' : 'Câu hỏi thường gặp'}</h2>
        {questions.map(([q,a]) => <details key={q} className="border-b border-rim py-5">
          <summary className="font-medium">{q}</summary><p className="spa-body mt-4">{a}</p>
        </details>)}
      </div>
    </div>
  </section>
}
