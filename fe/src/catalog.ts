import type { SiteLanguage } from './components/Navbar'
import { spaImages } from './spaImages'

export type ProductCategory = 'face' | 'body' | 'hair' | 'wellness' | 'gift'
export type Product = {
  id: string
  name: Record<SiteLanguage, string>
  category: ProductCategory
  categoryName: Record<SiteLanguage, string>
  description: Record<SiteLanguage, string>
  price: number
  oldPrice?: number
  image: string
  badge?: 'new' | 'best' | 'sale'
  rating: number
  reviews: number
}

export const products: Product[] = [
  { id: 'serum', name: { vi: 'Serum phục hồi da Anh Thơ Glow', en: 'Anh Tho Glow Repair Serum' }, category: 'face', categoryName: { vi: 'Chăm sóc da mặt', en: 'Face care' }, description: { vi: 'Cấp ẩm và nuôi dưỡng làn da rạng rỡ.', en: 'Hydrates and nourishes for a radiant glow.' }, price: 680000, oldPrice: 890000, image: '/products/serum.svg', badge: 'best', rating: 5, reviews: 155 },
  { id: 'cream', name: { vi: 'Kem dưỡng ẩm chuyên sâu', en: 'Deep Moisture Cream' }, category: 'face', categoryName: { vi: 'Chăm sóc da mặt', en: 'Face care' }, description: { vi: 'Dưỡng mềm, hỗ trợ hàng rào bảo vệ da.', en: 'Softens and supports the skin barrier.' }, price: 520000, image: '/products/cream.svg', badge: 'new', rating: 5, reviews: 82 },
  { id: 'cleanser', name: { vi: 'Sữa rửa mặt dịu nhẹ', en: 'Gentle Face Cleanser' }, category: 'face', categoryName: { vi: 'Chăm sóc da mặt', en: 'Face care' }, description: { vi: 'Làm sạch dịu nhẹ, không gây khô căng.', en: 'A gentle cleanse without dryness.' }, price: 320000, oldPrice: 390000, image: '/products/cleanser.svg', badge: 'sale', rating: 5, reviews: 96 },
  { id: 'body-oil', name: { vi: 'Tinh dầu dưỡng thể hoa cỏ', en: 'Botanical Body Oil' }, category: 'body', categoryName: { vi: 'Chăm sóc body', en: 'Body care' }, description: { vi: 'Nuôi dưỡng làn da mềm mại sau khi tắm.', en: 'Leaves skin feeling soft after bathing.' }, price: 450000, image: '/products/serum.svg', badge: 'new', rating: 5, reviews: 43 },
  { id: 'hair-serum', name: { vi: 'Tinh chất dưỡng tóc', en: 'Nourishing Hair Serum' }, category: 'hair', categoryName: { vi: 'Chăm sóc tóc', en: 'Hair care' }, description: { vi: 'Chăm sóc ngọn tóc khô xơ, tăng độ bóng mượt.', en: 'Nourishes dry ends for a silky finish.' }, price: 390000, image: '/products/cleanser.svg', rating: 4, reviews: 38 },
  { id: 'collagen', name: { vi: 'Thực phẩm bổ sung collagen', en: 'Collagen Wellness Blend' }, category: 'wellness', categoryName: { vi: 'Thực phẩm chức năng', en: 'Wellness' }, description: { vi: 'Bổ sung dưỡng chất cho quy trình chăm sóc toàn diện.', en: 'A thoughtful addition to your wellness routine.' }, price: 790000, image: '/products/cream.svg', badge: 'best', rating: 5, reviews: 71 },
  { id: 'gift-set', name: { vi: 'Bộ quà chăm sóc da', en: 'Skin Care Gift Set' }, category: 'gift', categoryName: { vi: 'Quà tặng', en: 'Gifts' }, description: { vi: 'Món quà dịu dàng dành cho người bạn yêu quý.', en: 'A gentle gift for someone you care about.' }, price: 980000, image: '/products/serum.svg', badge: 'new', rating: 5, reviews: 26 },
  { id: 'body-cream', name: { vi: 'Kem dưỡng thể mềm mịn', en: 'Silky Body Cream' }, category: 'body', categoryName: { vi: 'Chăm sóc body', en: 'Body care' }, description: { vi: 'Dưỡng ẩm mỗi ngày với hương thơm nhẹ nhàng.', en: 'Daily moisture with a soft, delicate scent.' }, price: 420000, oldPrice: 520000, image: '/products/cream.svg', badge: 'sale', rating: 5, reviews: 59 },
]

type Service = {
  id: string
  name: Record<SiteLanguage, string>
  description: Record<SiteLanguage, string>
  image: string
  keywords: string
}

export const services: Service[] = [
  {
    id: 'body',
    name: { vi: 'Chăm sóc body', en: 'Body care' },
    description: { vi: 'Thư giãn cơ thể với liệu trình chăm sóc toàn thân.', en: 'Relax with a restorative full body treatment.' },
    image: spaImages.body,
    keywords: 'body massage massage body toàn thân thư giãn',
  },
  {
    id: 'facial',
    name: { vi: 'Massage mặt', en: 'Facial massage' },
    description: { vi: 'Chăm sóc nhẹ nhàng, giúp làn da tươi sáng và thư thái.', en: 'A gentle facial ritual for refreshed, radiant skin.' },
    image: spaImages.facial,
    keywords: 'mặt facial da massage chăm sóc skin',
  },
  {
    id: 'acupressure',
    name: { vi: 'Bấm huyệt', en: 'Acupressure' },
    description: { vi: 'Liệu trình thư giãn tập trung vào các huyệt đạo.', en: 'A relaxing treatment focused on pressure points.' },
    image: spaImages.acupressure,
    keywords: 'bấm huyệt massage pressure thư giãn',
  },
  {
    id: 'acne',
    name: { vi: 'Nặn mụn', en: 'Acne care' },
    description: { vi: 'Làm sạch và chăm sóc da theo tình trạng của bạn.', en: 'A cleansing facial tailored to your skin needs.' },
    image: spaImages.acne,
    keywords: 'mụn acne nặn mụn chăm sóc da facial',
  },
  {
    id: 'headspa',
    name: { vi: 'Gội đầu thư giãn', en: 'Relaxing head spa' },
    description: { vi: 'Thả lỏng với liệu trình gội đầu và massage da đầu.', en: 'Unwind with a soothing wash and scalp massage.' },
    image: spaImages.headSpa,
    keywords: 'gội đầu head spa tóc massage thư giãn hair',
  },
]


function normalize(value: string) {
  return value.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ','d')
}

export function matchesSearch(item: Service | Product, query: string) {
  const keywords = 'keywords' in item ? item.keywords : item.categoryName.vi + ' ' + item.categoryName.en
  const text = [item.name.vi, item.name.en, keywords, item.description.vi, item.description.en].join(' ')
  return normalize(text).includes(normalize(query))
}
