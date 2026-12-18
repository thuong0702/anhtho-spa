import { payments, quote, type Payment } from '../../commerce'
import { Button, Card, Steps } from '../../components/UI'
import { useProductBag } from '../../bag'
import { initialLanguage } from '../../preferences'
import { useState, type FormEvent } from 'react'
import { Footer } from '../../components/Footer'
import { Icon } from '../../components/Icon'
import { Navbar, type SiteLanguage } from '../../components/Navbar'
import { products } from '../../catalog'
import '../../css/Checkout.css'

type CartMap = Record<string, number>
type CheckoutContact = { name: string; phone: string; address: string; note: string }

function readOrderItems(cart: CartMap) {
  const ids = Object.keys(cart)
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem('anhtho-checkout-items') ?? '[]')
    const selectedIds = Array.isArray(saved) && saved.length ? ids.filter(id => saved.includes(id)) : ids
    return { cart, selectedIds }
  } catch { return { cart, selectedIds: ids } }
}

function formatPrice(price: number) {
  return `${new Intl.NumberFormat('vi-VN').format(price)}đ`
}

export default function Checkout() {
  const [language, setLanguage] = useState<SiteLanguage>(initialLanguage)
  const [highContrast, setHighContrast] = useState(false)
  const orderItems = readOrderItems(useProductBag())
  const [payment, setPayment] = useState<Payment>('cod')
  const [result, setResult] = useState<{ link?: string; order?: string; amount: number; message?: string; copied?: boolean } | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const gift = sessionStorage.getItem('anhtho-gift') === 'yes'
  const coupon = sessionStorage.getItem('anhtho-coupon') ?? ''
  const checkoutUrl = import.meta.env.VITE_CHECKOUT_URL
  const [contact, setContact] = useState<CheckoutContact>({ name: '', phone: '', address: '', note: '' })
  const en = language === 'en'
  const items = orderItems.selectedIds.flatMap((id) => {
    const product = products.find((item) => item.id === id)
    return product ? [{ product, quantity: orderItems.cart[id] }] : []
  })
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
  const { shipping, total, discount } = quote(subtotal, coupon, items.map(({product, quantity}) =>
    ({name: product.name.vi, amount: product.price * quantity})))

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !items.length) return
    if (checkoutUrl) {
      setPending(true)
      setError(false)
      try {
        const response = await fetch(checkoutUrl, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contact, payment, gift, coupon: discount ? coupon : '',
            items: items.map(({ product, quantity }) => ({ id: product.id, quantity })) }),
        })
        if (!response.ok) throw new Error()
        const data = await response.json()
        if (typeof data.orderCode !== 'string' || !data.orderCode.trim() || !Number.isFinite(data.total) || data.total < 0) throw new Error()
        const link = data.paymentUrl ? new URL(data.paymentUrl) : undefined
        if (link && link.protocol !== 'https:') throw new Error()
        setResult({ order: data.orderCode, amount: data.total, link: link?.href })
      } catch { setError(true) }
      finally { setPending(false) }
      return
    }
    const itemLines = items.map(({ product, quantity }) => `• ${product.name.vi} × ${quantity}: ${formatPrice(product.price * quantity)}`)
    const paymentLabel = payment === 'cod' ? 'Thanh toán khi nhận hàng' : payment === 'bank' ? 'Chuyển khoản ngân hàng' : payment
    const message = [
      'ĐƠN ĐẶT HÀNG — ANH THƠ BEAUTY & SPA',
      `Họ tên: ${contact.name}`,
      `Số điện thoại: ${contact.phone}`,
      `Địa chỉ: ${contact.address}`,
      contact.note ? `Ghi chú: ${contact.note}` : '',
      '',
      ...itemLines,
      gift ? 'Yêu cầu gói quà' : '',
      discount ? `Mã ưu đãi ${coupon}: -${formatPrice(discount)}` : '',
      '',
      `Tạm tính: ${formatPrice(subtotal)}`,
      `Phí vận chuyển: ${formatPrice(shipping)}`,
      `Tổng thanh toán: ${formatPrice(total)}`,
      `Phương thức: ${paymentLabel}`,
    ].filter(Boolean).join('\n')
    // Zalo links cannot carry a prefilled message: copy the order, then open the spa's Zalo chat.
    const link = import.meta.env.VITE_ZALO_URL || 'https://zalo.me/8486868686'
    const copied = await navigator.clipboard?.writeText(message).then(() => true, () => false) ?? false
    window.open(link, '_blank', 'noopener,noreferrer')
    setResult({ link, amount: total, message, copied })
  }

  return (
    <main className={`site-shell checkout-page${highContrast ? ' high-contrast' : ''}`}>
      <Navbar page="products" activeHref="/products" language={language} highContrast={highContrast} onLanguageChange={setLanguage} onContrastChange={setHighContrast} onOpenAccount={() => { window.location.href = '/login' }} />

      <div className="checkout-back"><a href="/cart">← <span>{en ? 'Back to cart' : 'Quay lại giỏ hàng'}</span></a></div>
      <Steps labels={en ? ['Cart','Delivery & payment','Request'] : ['Giỏ hàng','Giao và thanh toán','Yêu cầu']} current={result ? 2 : 1}/>
      {result ? <Card className="order-receipt mx-auto my-10 max-w-xl space-y-5 text-center" role="status">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-leaf text-3xl">✓</div>
        <h1 className="text-4xl">{result.order ? (en ? 'Order received' : 'Đặt hàng thành công') : (en ? 'Order request ready' : 'Đã tạo yêu cầu đặt hàng')}</h1>
        <p>{result.order && result.order + ' · '}{formatPrice(result.amount)}</p>
        <p className="spa-body">{result.order ? (en ? 'Payment status will be confirmed separately.' : 'Trạng thái thanh toán sẽ được xác nhận riêng.') :
          result.copied
            ? (en ? 'Your order has been copied. Paste it into the Zalo chat with the spa and send it to confirm. Payment has not been taken.' : 'Đơn hàng đã được sao chép. Hãy dán vào khung chat Zalo với spa và gửi để được xác nhận. Bạn chưa bị trừ tiền.')
            : (en ? 'Copy the order below and send it to the spa on Zalo to confirm. Payment has not been taken.' : 'Hãy sao chép đơn hàng bên dưới và gửi cho spa qua Zalo để được xác nhận. Bạn chưa bị trừ tiền.')}</p>
        {result.message && <textarea className="spa-field min-h-40 w-full text-left text-sm" readOnly value={result.message} aria-label={en ? 'Order details' : 'Nội dung đơn hàng'} onFocus={(event) => event.currentTarget.select()} />}
        {result.link && <a className="spa-button" rel="noopener noreferrer" target="_blank" href={result.link}>{result.order ? (en ? 'Continue to payment' : 'Tiếp tục thanh toán') : (en ? 'Open Zalo ↗' : 'Mở Zalo ↗')}</a>}
        <div>{result.order ? <a href="/products" className="text-wine">{en ? 'Keep shopping' : 'Tiếp tục mua sắm'}</a> :
          <Button variant="outline" onClick={() => setResult(null)}>{en ? 'Edit request' : 'Sửa yêu cầu'}</Button>}</div>
      </Card> : <form className="checkout-layout" onSubmit={submitOrder}>
        <div className="checkout-main-column">
          <section className="checkout-address-card">
            <div className="checkout-section-heading"><h1>{en ? 'Delivery address' : 'Địa chỉ giao hàng'}</h1><Icon name="location" size={21} /></div>
            <div className="checkout-contact-fields">
              <label>{en ? 'Full name' : 'Họ và tên'}<input autoComplete="name" required value={contact.name} onChange={(event) => setContact({ ...contact, name: event.target.value })} placeholder={en ? 'Enter your full name' : 'Nhập họ và tên'} /></label>
              <label>{en ? 'Phone number' : 'Số điện thoại'}<input autoComplete="tel" type="tel" inputMode="tel" pattern="[\-+0-9 \(\).]{9,20}" required value={contact.phone} onChange={(event) => setContact({ ...contact, phone: event.target.value })} placeholder={en ? 'Enter your phone number' : 'Nhập số điện thoại'} /></label>
              <label className="checkout-address-input">{en ? 'Street address' : 'Địa chỉ nhận hàng'}<input autoComplete="street-address" required value={contact.address} onChange={(event) => setContact({ ...contact, address: event.target.value })} placeholder={en ? 'House number, street, ward, district, province' : 'Số nhà, đường, xã/phường, quận/huyện, tỉnh/thành'} /></label>
              <label className="checkout-note-input">{en ? 'Order note (optional)' : 'Ghi chú (không bắt buộc)'}<input value={contact.note} onChange={(event) => setContact({ ...contact, note: event.target.value })} placeholder={en ? 'Delivery instructions...' : 'Dặn dò giao hàng...'} /></label>
            </div>
          </section>

          <section className="checkout-items-card">
            <div className="checkout-section-heading"><h2>{en ? 'Your order' : 'Sản phẩm đặt mua'}</h2><span>{items.length} {en ? 'items' : 'mặt hàng'}</span></div>
            {items.length ? items.map(({ product, quantity }) => <article className="checkout-item" key={product.id}><a href={`/products/${product.id}`} className="checkout-item-image"><img src={product.image} alt={product.name[language]} /></a><div className="checkout-item-copy"><a href={`/products/${product.id}`}>{product.name[language]}</a><span>{en ? 'Quantity' : 'Số lượng'}: {quantity}</span><strong>{formatPrice(product.price * quantity)}</strong></div></article>) : <div className="checkout-no-items"><p>{en ? 'No items selected.' : 'Chưa chọn sản phẩm để thanh toán.'}</p><a href="/cart">{en ? 'Review cart' : 'Xem giỏ hàng'} →</a></div>}
          </section>

          <section className="checkout-payment-card">
            <h2>{en ? 'Payment method' : 'Phương thức thanh toán'}</h2>
            <label className={`checkout-payment-option${payment === 'cod' ? ' selected' : ''}`}><input type="radio" name="payment" checked={payment === 'cod'} onChange={() => setPayment('cod')} /><span><b>{en ? 'Cash on delivery' : 'Thanh toán khi nhận hàng'}</b><small>{en ? 'Pay the courier when your order arrives.' : 'Thanh toán cho nhân viên giao hàng khi nhận đơn.'}</small></span></label>
            <label className={`checkout-payment-option${payment === 'bank' ? ' selected' : ''}`}><input type="radio" name="payment" checked={payment === 'bank'} onChange={() => setPayment('bank')} /><span><b>{en ? 'Bank transfer' : 'Thanh toán bằng tài khoản'}</b><small>{en ? 'We will send transfer details after confirming your order.' : 'Spa sẽ gửi thông tin chuyển khoản sau khi xác nhận đơn hàng.'}</small></span></label>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {payments.map(method => <label key={method} className="flex cursor-pointer items-center gap-2 rounded-xl border border-rim px-3 py-4 text-sm font-semibold has-checked:border-petal has-checked:bg-leaf">
                <input type="radio" name="payment" value={method} checked={payment===method} onChange={() => setPayment(method)}/>{method}
              </label>)}
            </div>
            {!checkoutUrl && <p className="spa-body mt-4">{en ? 'Choose your preferred method. The spa will send payment instructions after confirming your request on Zalo.' : 'Chọn phương thức mong muốn. Spa sẽ gửi hướng dẫn thanh toán sau khi xác nhận yêu cầu qua Zalo.'}</p>}
          </section>
        </div>

        <aside className="checkout-summary-card">
          <h2>{en ? 'Payment summary' : 'Chi tiết thanh toán'}</h2>
          <div><span>{en ? 'Subtotal' : 'Tổng tiền hàng'}</span><strong>{formatPrice(subtotal)}</strong></div>
          <div><span>{en ? 'Shipping fee' : 'Tổng phí vận chuyển'}</span><strong>{formatPrice(shipping)}</strong></div>
          {discount > 0 && <div><span>{coupon}</span><strong>−{formatPrice(discount)}</strong></div>}
          {gift && <p className="spa-body">{en ? 'Gift wrapping requested' : 'Có yêu cầu gói quà'}</p>}
          <div className="checkout-grand-total"><span>{en ? 'Total payment' : 'Tổng thanh toán'}</span><strong>{formatPrice(total)}</strong></div>
          <button type="submit" disabled={!items.length || pending}>{pending ? '…' : checkoutUrl ? (en ? 'Place order' : 'Đặt hàng ngay') : (en ? 'Send order via Zalo' : 'Gửi đơn qua Zalo')} →</button>
          {error && <p role="alert">{en ? 'Could not confirm the order. Contact the spa before retrying.' : 'Chưa xác nhận được đơn hàng. Vui lòng liên hệ spa trước khi thử lại.'}</p>}
          <p className="checkout-secure-note">♧ {en ? 'Your information is kept private and only used to deliver your order.' : 'Thông tin của bạn được bảo mật và chỉ dùng để giao hàng.'}</p>
        </aside>
      </form>}

      <div className="checkout-floating-links"><a className="floating-call" href="tel:08686868686" aria-label={en ? 'Call Anh Tho Spa' : 'Gọi Anh Thơ Spa'}><Icon name="phone" size={22} /></a></div>
      <Footer language={language} />
    </main>
  )
}
