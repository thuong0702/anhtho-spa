import { products, services } from '../catalog'
import { changeService, updateProducts, useBag } from '../bag'
import { Button, Overlay } from './UI'

type BagProps = { en: boolean; close: () => void; onBook?: (id: string) => void }

export function ShoppingBag({ en, close, onBook }: BagProps) {
  const { cart, treatments, count } = useBag()
  const language = en ? 'en' : 'vi'
  const total = products.reduce((sum, p) => sum + p.price * (cart[p.id] ?? 0), 0)
  return (
    <Overlay drawer title={en ? 'Your bag' : 'Giỏ hàng của bạn'} close={close}>
      {!count && <p className="spa-body my-6">{en ? 'Your bag is empty.' : 'Bạn chưa chọn dịch vụ hoặc sản phẩm nào.'}</p>}
      {[...services, ...products].map(item => {
        const { id, name, image } = item
        const isProduct = 'price' in item
        const qty = isProduct ? cart[id] : treatments[id]
        if (!qty) return null
        function change(amount: number) {
          if (!isProduct) return changeService(id, amount)
          updateProducts(current => {
            current[id] += amount
            if (current[id] <= 0) delete current[id]
            return current
          })
        }
        return <article key={id} className="cart-item flex gap-4 border-b border-rim py-5">
          <img className="size-20 rounded-xl object-cover" src={image} alt="" />
          <div className="min-w-0 flex-1 space-y-2 text-sm">
            <strong>{name[language]}</strong>
            {isProduct ? <p>{(item.price * qty).toLocaleString('vi-VN')}đ</p> :
              <div className="cart-item-actions"><button className="text-wine underline" onClick={() => {
                close()
                if (onBook) onBook(id)
                else window.location.assign('/booking?service=' + id)
              }}>{en ? 'Book' : 'Đặt lịch'}</button></div>}
            <div className="flex flex-wrap items-center gap-3">
              <button className="spa-icon" aria-label={en ? 'Decrease' : 'Giảm'} onClick={() => change(-1)}>−</button>
              {qty}
              <button className="spa-icon" aria-label={en ? 'Increase' : 'Tăng'} onClick={() => change(1)}>+</button>
              <button className="text-wine" onClick={() => change(-qty)}>{en ? 'Remove' : 'Xóa'}</button>
            </div>
          </div>
        </article>
      })}
      {total > 0 && <div className="my-6 grid gap-4">
        <strong>{en ? 'Product subtotal' : 'Tạm tính sản phẩm'} · {total.toLocaleString('vi-VN')}đ</strong>
        <a className="spa-button" href="/cart">{en ? 'Review cart' : 'Xem giỏ hàng'}</a>
      </div>}
      <div className="mt-5 grid gap-3">
        <a className="spa-button spa-outline" href="/products">{en ? 'Explore products' : 'Chọn sản phẩm'}</a>
        <Button variant="outline" onClick={close}>{en ? 'Continue browsing' : 'Tiếp tục xem'}</Button>
      </div>
    </Overlay>
  )
}
