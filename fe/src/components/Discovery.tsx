import { matchesSearch, products, services } from '../catalog'

export function Discovery({ en, query, group, close }: {
  en: boolean; query?: string; group?: string; close: () => void
}) {
  const language = en ? 'en' : 'vi'
  const items = [
    ...services.map(s => ({ ...s, href: '/booking?service=' + s.id })),
    ...products.map(p => ({ ...p, href: '/products/' + p.id })),
  ].filter(item => group ? item.href.startsWith(group === 'services' ? '/booking' : '/products') :
    matchesSearch(item, query ?? ''))
  return <div className="discovery grid max-h-[55dvh] gap-2 overflow-y-auto p-2">
    {items.length === 0 && <p className="spa-body p-2">{en ? 'No results' : 'Không tìm thấy kết quả'}</p>}
    {items.map(item => <a key={item.href} onClick={close} href={item.href} className="flex items-center gap-3 rounded-xl p-2 text-sm hover:bg-leaf">
      <img src={item.image} loading="lazy" className="size-12 rounded-lg object-cover" alt=""/>
      <span className="whitespace-normal">{item.name[language]}<small className="mt-1 block text-muted">
        {('price' in item && typeof item.price === 'number') ? item.price.toLocaleString('vi-VN') + 'đ' : en ? 'Book treatment' : 'Đặt dịch vụ'}
      </small></span>
    </a>)}
  </div>
}
