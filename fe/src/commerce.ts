import { preference } from './preferences'

export const freeShipping = 500000
export const payments = ['VietQR', 'MoMo', 'ZaloPay', 'VNPay'] as const
export type Payment = 'cod' | 'bank' | typeof payments[number]
export type Promotion = {
  code: string; name: string; targetType: 'Voucher' | 'Sản phẩm' | 'Dịch vụ'
  targetName: string; discountMode: 'percent' | 'amount'; discountValue: number
  period: string; uses: number; active: boolean
}

export function promotions(fallback: Promotion[] = []): Promotion[] {
  try {
    const saved = JSON.parse(preference('promotions') ?? 'null')
    return Array.isArray(saved) ? saved.filter(p => typeof p?.period === 'string' && p.code) : fallback
  } catch { return fallback }
}

function iso(date: string) {
  return date.includes('/') ? date.split('/').reverse().join('-') : date
}

export function eligible(p: Promotion) {
  const [start, end] = p.period.split(' – ')
  const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Ho_Chi_Minh'}).format(new Date())
  return p.active && !!end && iso(start) <= today && today <= iso(end)
}

export function quote(subtotal: number, code: string, lines: {name: string; amount: number}[]) {
  const promo = promotions().find(p => p.code === code && eligible(p))
  const eligibleTotal = promo?.targetType === 'Voucher' ? subtotal :
    promo?.targetType === 'Sản phẩm' ? lines.find(l => l.name === promo.targetName)?.amount ?? 0 : 0
  const discount = promo && Number.isFinite(promo.discountValue) && promo.discountValue > 0
    ? Math.min(eligibleTotal, promo.discountMode === 'percent' ? Math.round(eligibleTotal * promo.discountValue / 100) : promo.discountValue) : 0
  const shipping = subtotal > 0 && subtotal < freeShipping ? 30000 : 0
  return { discount, shipping, total: subtotal - discount + shipping }
}
