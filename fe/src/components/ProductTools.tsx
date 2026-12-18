import { useState } from 'react'
import { type Product, products } from '../catalog'
import { updateProducts } from '../bag'
import { Button, Card, Overlay } from './UI'
import { flyToBag } from './motion'

export function SkinQuiz({ en, close, show }: { en: boolean; close: () => void; show: (id: string) => void }) {
  const [skin, setSkin] = useState('')
  const [goal, setGoal] = useState('')
  const recommendation = goal === 'clean' ? 'cleanser' : skin === 'dry' || goal === 'soft' ? 'cream' : 'serum'
  return <Overlay title={en ? 'Find your routine' : 'Chọn sản phẩm cho da'} close={close}>
    <div className="grid gap-5">
      <label className="grid gap-2">{en ? 'How does your skin feel?' : 'Da bạn thường có cảm giác thế nào?'}
        <select className="spa-field" value={skin} onChange={e => setSkin(e.target.value)}>
          <option value="">{en ? 'Choose skin type' : 'Chọn loại da'}</option>
          <option value="dry">{en ? 'Dry' : 'Khô căng'}</option>
          <option value="oily">{en ? 'Oily' : 'Nhiều dầu'}</option>
          <option value="mixed">{en ? 'Combination' : 'Hỗn hợp'}</option>
        </select>
      </label>
      <label className="grid gap-2">{en ? 'Your focus' : 'Bạn ưu tiên bước nào?'}
        <select className="spa-field" value={goal} onChange={e => setGoal(e.target.value)}>
          <option value="">{en ? 'Choose a goal' : 'Chọn nhu cầu'}</option>
          <option value="clean">{en ? 'Cleanse' : 'Làm sạch'}</option>
          <option value="soft">{en ? 'Moisturize' : 'Dưỡng mềm'}</option>
          <option value="glow">{en ? 'Hydrate' : 'Cấp ẩm'}</option>
        </select>
      </label>
      <Button disabled={!skin || !goal} onClick={() => show(recommendation)}>{en ? 'See suggestion' : 'Xem gợi ý'}</Button>
    </div>
  </Overlay>
}

export function QuickView({ item, close, en }: { item: Product; close: () => void; en: boolean }) {
  const lang = en ? 'en' : 'vi'
  return <Overlay title={item.name[lang]} close={close}>
    <img src={item.image} alt="" className="h-60 w-full rounded-2xl bg-leaf object-contain"/>
    <p className="spa-body my-4">{item.description[lang]}</p>
    <strong>{item.price.toLocaleString('vi-VN')}đ</strong>
    <div className="mt-4 flex flex-wrap items-center gap-4">
      <Button onClick={event => {
        updateProducts(cart => ({ ...cart, [item.id]: (cart[item.id] ?? 0) + 1 }))
        flyToBag(event.currentTarget, item.image)
        close()
      }}>{en ? 'Add to bag' : 'Thêm vào giỏ'}</Button>
      <a className="text-sm text-wine" href={'/products/'+item.id}>{en ? 'Details' : 'Xem chi tiết'} →</a>
    </div>
  </Overlay>
}

export function ProductExtras({ product, en }: { product: Product; en: boolean }) {
  const lang = en ? 'en' : 'vi'
  const bundle = [product, ...products.filter(p => p.id !== product.id && p.category === product.category).slice(0,2)]
  if (bundle.length === 1) bundle.push(products.find(p => p.id === 'gift-set' && p !== product) ?? products[0])
  return <section className="spa-section grid gap-5 lg:grid-cols-[1fr_1.7fr]">
    <Card>
      <h2 className="mb-5 text-3xl">{en ? 'Guest ratings' : 'Đánh giá sản phẩm'}</h2>
      <strong className="text-4xl text-wine">{product.rating} / 5</strong>
      <div role="meter" aria-label={en ? 'Rating' : 'Điểm đánh giá'} aria-valuemin={0} aria-valuemax={5} aria-valuenow={product.rating} className="my-4 grid grid-cols-5 gap-2">
        {[1,2,3,4,5].map(i => <span key={i} className={`h-4 rounded-sm ${i<=product.rating?'bg-petal':'bg-leaf'}`}/>)}
      </div>
      <p className="spa-body">{product.reviews} {en ? 'reviews' : 'lượt đánh giá'}</p>
    </Card>
    <Card>
      <h2 className="mb-4 text-3xl">{en ? 'Pair it with' : 'Gợi ý mua cùng'}</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {bundle.map(item => <a key={item.id} className="flex items-center gap-3 text-sm no-underline sm:flex-col sm:items-start" href={'/products/'+item.id}>
          <img src={item.image} loading="lazy" className="size-20 rounded-xl object-cover" alt=""/>{item.name[lang]}
        </a>)}
      </div>
      <Button className="mt-5" onClick={event => {
        updateProducts(cart => {
          bundle.forEach(item => { cart[item.id]=(cart[item.id] ?? 0)+1 })
          return cart
        })
        flyToBag(event.currentTarget, product.image)
      }}>{en ? 'Add set' : 'Thêm cả bộ'} · {bundle.reduce((sum,item) => sum+item.price,0).toLocaleString('vi-VN')}đ</Button>
    </Card>
  </section>
}
