import { useState } from 'react'
import { spaImages } from '../spaImages'
import { Button, Card, Overlay } from './UI'

export function HomeFeatures({ en }: { en: boolean }) {
  const [reading, setReading] = useState(false)
  const [value, setValue] = useState('500.000đ')
  const article = en ? 'Your first visit to Anh Thơ' : 'Lần đầu đến Anh Thơ, cần chuẩn bị gì?'
  return <section className="spa-section" id="journal">
    <h2 className="spa-heading">{en ? 'More from Anh Thơ' : 'Khám phá thêm tại Anh Thơ'}</h2>
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="flex flex-col items-start gap-4 bg-[#61283e] text-white">
        <span className="text-xs tracking-[.22em] text-[#f7d6aa]">ANH THƠ · GIFT CARD</span>
        <h3 className="text-4xl font-medium">{en ? 'A moment to unwind' : 'Tặng một ngày thư thái'}</h3>
        <select className="spa-field" aria-label={en ? 'Gift amount' : 'Mệnh giá'} value={value} onChange={e => setValue(e.target.value)}>
          <option>500.000đ</option><option>1.000.000đ</option><option>1.500.000đ</option>
        </select>
        <a className="mt-auto text-sm text-white underline underline-offset-4" href={import.meta.env.VITE_ZALO_URL || 'https://zalo.me/8486868686'} target="_blank" rel="noreferrer">{en ? 'Ask about a gift card' : 'Hỏi mua thẻ quà tặng'} →</a>
      </Card>
      <Card className="flex flex-col items-start gap-4 bg-leaf">
        <span className="text-xs tracking-[.2em]">ANH THƠ · MEMBER</span>
        <h3 className="text-4xl font-medium">{en ? 'Membership' : 'Thành viên thân thiết'}</h3>
        <p className="spa-body">{en ? 'Create an account and ask our team about current member benefits.' : 'Tạo tài khoản và liên hệ spa để tìm hiểu quyền lợi thành viên và ưu đãi hiện hành.'}</p>
        <a className="spa-button mt-auto" href="/register">{en ? 'Join now' : 'Đăng ký thành viên'}</a>
      </Card>
      <Card className="flex flex-col items-start gap-3">
        <img loading="lazy" className="h-32 w-full rounded-2xl object-cover" src={spaImages.studio} alt=""/>
        <p className="text-xs tracking-widest text-wine">BLOG</p>
        <h3 className="text-2xl font-semibold">{article}</h3>
        <Button className="mt-auto" variant="outline" onClick={() => setReading(true)}>{en ? 'Read more' : 'Đọc bài viết'}</Button>
      </Card>
    </div>
    {reading && <Overlay title={article} close={() => setReading(false)}>
      <div className="spa-body space-y-4">
        <p>{en ? 'Start by deciding what you want from the visit. Would you prefer a quiet scalp massage or time to discuss your skincare routine?' : 'Trước khi đặt lịch, hãy nghĩ đến điều bạn muốn dành cho mình. Bạn muốn yên tĩnh khi gội đầu hay muốn trò chuyện về cách chăm sóc da hằng ngày?'}</p>
        <p>{en ? 'Choose a time that leaves room for the journey. Wait for our team to call and confirm your appointment before setting off.' : 'Hãy chọn khung giờ có đủ thời gian di chuyển. Sau khi gửi yêu cầu, bạn đợi spa gọi xác nhận lịch hẹn trước khi lên đường nhé.'}</p>
        <p>{en ? 'When you arrive, let your therapist know your preferences for music, temperature and massage pressure. You can ask for adjustments throughout the visit.' : 'Khi đến nơi, hãy nói với kỹ thuật viên về âm nhạc, nhiệt độ phòng và lực massage bạn thích. Bạn có thể yêu cầu điều chỉnh bất cứ lúc nào.'}</p>
      </div>
    </Overlay>}
  </section>
}
