import { preference, remember } from '../../preferences'
import { QuickView, SkinQuiz } from '../../components/ProductTools'
import { Button } from '../../components/UI'
import { initialLanguage } from '../../preferences'
import { flyToBag } from '../../components/motion'
import { useMemo, useState } from 'react'
import { Footer } from '../../components/Footer'
import { Icon } from '../../components/Icon'
import { updateProducts } from '../../bag'
import { Navbar, type SiteLanguage } from '../../components/Navbar'
import '../../css/Products.css'

import { matchesSearch, products, type ProductCategory } from '../../catalog'

const categoryIcons: Record<ProductCategory, string> = { face: '♡', body: '♧', hair: '✿', wellness: '❋', gift: '✧' }

function formatPrice(price: number, en: boolean) {
  return `${new Intl.NumberFormat(en ? 'en-US' : 'vi-VN').format(price)}${en ? ' ₫' : 'đ'}`
}

export default function Products() {
  const [language, setLanguage] = useState<SiteLanguage>(initialLanguage)
  const [highContrast, setHighContrast] = useState(false)
  const params = new URLSearchParams(location.search)
  const [searchQuery, setSearchQuery] = useState(params.get('q') ?? '')
  const [quiz, setQuiz] = useState(false)
  const [quick, setQuick] = useState('')
  const preview = products.find(item => item.id === quick)
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(preference('favorites') ?? '[]')
      return Array.isArray(saved) ? saved : []
    } catch { return [] }
  })
  function favorite(id: string) {
    const next = favorites.includes(id) ? favorites.filter(key => key !== id) : [...favorites,id]
    remember('favorites',JSON.stringify(next))
    setFavorites(next)
  }
  const [category, setCategory] = useState<ProductCategory | 'all'>(products.find(p => p.category === params.get('category'))?.category ?? 'all')
  const [filter, setFilter] = useState<'all' | 'new' | 'sale' | 'best'>('all')
  const [featuredId, setFeaturedId] = useState('serum')
  const en = language === 'en'

  const visibleProducts = useMemo(() => products.filter((product) => {
    const matchesCategory = category === 'all' || product.category === category
    const matchesFilter = filter === 'all' || (filter === 'new' ? product.badge === 'new' : filter === 'sale' ? product.badge === 'sale' : product.badge === 'best')
    return matchesCategory && matchesFilter && matchesSearch(product, searchQuery) && (!favoritesOnly || favorites.includes(product.id))
  }), [category, filter, searchQuery, favorites, favoritesOnly])

  const featured = products.find((product) => product.id === featuredId) ?? products[0]
  function addToCart(productId: string) {
    updateProducts((current) => ({ ...current, [productId]: (current[productId] ?? 0) + 1 }))
  }

  const categories: { id: ProductCategory | 'all'; vi: string; en: string }[] = [
    { id: 'all', vi: 'Tất cả sản phẩm', en: 'All products' },
    { id: 'face', vi: 'Chăm sóc da mặt', en: 'Face care' },
    { id: 'body', vi: 'Chăm sóc body', en: 'Body care' },
    { id: 'hair', vi: 'Chăm sóc tóc', en: 'Hair care' },
    { id: 'wellness', vi: 'Thực phẩm chức năng', en: 'Wellness' },
    { id: 'gift', vi: 'Quà tặng', en: 'Gifts' },
  ]
  const filters: { id: typeof filter; vi: string; en: string }[] = [
    { id: 'all', vi: 'Tất cả', en: 'All' },
    { id: 'new', vi: 'Mới nhất', en: 'New' },
    { id: 'sale', vi: 'Giảm giá', en: 'On sale' },
    { id: 'best', vi: 'Bán chạy', en: 'Best sellers' },
  ]

  return (
    <main className={`site-shell products-page${highContrast ? ' high-contrast' : ''}`}>
      <Navbar
        page="products"
        activeHref="/products"
        language={language}
        highContrast={highContrast}

        onLanguageChange={setLanguage}
        onContrastChange={setHighContrast}
        onSearch={setSearchQuery}

        onOpenAccount={() => { window.location.href = '/login' }}
      />

      <section className="products-hero">
        <div className="products-hero-copy">
          <span className="product-pill">{en ? 'BEAUTY ESSENTIALS' : 'SẢN PHẨM'}</span>
          <h1>{en ? <>Premium beauty<br />care essentials</> : <>Sản phẩm chăm sóc<br />sắc đẹp cao cấp</>}</h1>
          <p>{en ? 'Thoughtfully selected products to care for your skin, body, and everyday wellbeing.' : 'Được tuyển chọn kỹ lưỡng từ những thương hiệu uy tín, mang đến cho bạn làn da khỏe mạnh, rạng rỡ và tự nhiên nhất.'}</p>
          <span className="products-hero-rule" />
        </div>
        <div className="products-hero-image">
          <div className="products-hero-products" aria-label={en ? 'Featured beauty products' : 'Sản phẩm chăm sóc nổi bật'}>
            <img className="hero-burst-product hero-burst-product--left" src="/products/cream.svg" alt="" />
            <img className="hero-burst-product hero-burst-product--main" src={featured.image} alt={featured.name[language]} key={`${featured.id}-hero`} />
            <img className="hero-burst-product hero-burst-product--right" src="/products/cleanser.svg" alt="" />
            <span className="hero-product-spark hero-product-spark--left" aria-hidden="true">✦</span>
            <span className="hero-product-spark hero-product-spark--right" aria-hidden="true">✧</span>
          </div>
        </div>
      </section>

      <div id="catalog" className="flex flex-wrap justify-center gap-3 bg-leaf px-4 py-6">
        <Button onClick={() => setQuiz(true)}>{en ? 'Skin quiz' : 'Tìm sản phẩm theo loại da'}</Button>
        <Button variant={favoritesOnly ? 'solid' : 'outline'} aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly(!favoritesOnly)}>
          ♡ {en ? 'Favorites' : 'Yêu thích'} ({favorites.length})
        </Button>
        {searchQuery && <Button variant="outline" onClick={() => setSearchQuery('')}>{searchQuery} ×</Button>}
      </div>
      {quiz && <SkinQuiz en={en} close={() => setQuiz(false)} show={id => {setQuiz(false); setQuick(id)}}/>}
      {preview && <QuickView en={en} item={preview} close={() => setQuick('')}/>}
      <section className="product-catalog" aria-label={en ? 'Product catalog' : 'Danh mục sản phẩm'}>
        <aside className="product-sidebar">
          <h2>{en ? 'Categories' : 'Danh mục sản phẩm'}</h2>
          {categories.map((item) => (
            <button className={category === item.id ? 'active' : ''} key={item.id} onClick={() => setCategory(item.id)} type="button">
              {item.id !== 'all' && <span className="category-icon" aria-hidden="true">{categoryIcons[item.id]}</span>}
              {en ? item.en : item.vi}
            </button>
          ))}
          <a className="product-advice" href="https://wa.me/8486868686" target="_blank" rel="noreferrer">
            <img src="/products/cream.svg" alt="" />
            <span>{en ? 'Need help choosing the right product?' : 'Tư vấn sản phẩm phù hợp với làn da của bạn'}</span>
            <b>{en ? 'Chat with us' : 'Liên hệ ngay'} →</b>
          </a>
        </aside>

        <div className="product-listing">
          <div className="product-filters" role="group" aria-label={en ? 'Filter products' : 'Lọc sản phẩm'}>
            {filters.map((item) => <button className={filter === item.id ? 'active' : ''} key={item.id} onClick={() => setFilter(item.id)} type="button">{en ? item.en : item.vi}</button>)}
          </div>
          {visibleProducts.length ? (
            <div className="product-grid" data-reveal-stagger>
              {visibleProducts.map((product) => (
                <article className={`product-card${featuredId === product.id ? ' is-featured' : ''}`} key={product.id}>
                  <button className="product-card-image" type="button" onClick={() => { window.location.href = `/products/${product.id}` }} aria-label={`${en ? 'View' : 'Xem'} ${product.name[language]}`}>
                    <img loading="lazy" src={product.image} alt="" />
                    {product.badge && <span className={`product-badge product-badge--${product.badge}`}>{product.badge === 'new' ? (en ? 'NEW' : 'Mới') : product.badge === 'sale' ? (en ? 'SALE' : 'Ưu đãi') : (en ? 'BEST SELLER' : 'Bán chạy')}</span>}
                  </button>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-wine">
                    <button className="min-h-10 text-xs underline underline-offset-4" onClick={() => setQuick(product.id)}>{en ? 'Quick view' : 'Xem nhanh'}</button>
                    <button className="spa-icon text-xl" aria-pressed={favorites.includes(product.id)} aria-label={(en ? 'Favorite ' : 'Yêu thích ') + product.name[language]} onClick={() => favorite(product.id)}>{favorites.includes(product.id) ? '♥' : '♡'}</button>
                  </div>
                  <div className="product-rating"><span aria-label={`${product.rating} ${en ? 'stars' : 'sao'}`}>{'★'.repeat(product.rating)}</span> <small>({product.reviews})</small></div>
                  <a className="product-name no-underline" href={`/products/${product.id}`}>{product.name[language]}</a>
                  <p>{formatPrice(product.price, en)} {product.oldPrice && <del>{formatPrice(product.oldPrice, en)}</del>}</p>
                  <button className="product-add" type="button" onClick={(event) => { addToCart(product.id); flyToBag(event.currentTarget, product.image) }}>{en ? 'Add to bag' : 'Thêm vào giỏ hàng'}</button>
                </article>
              ))}
            </div>
          ) : <p className="product-empty" role="status">{en ? 'No products found. Try another search.' : 'Không tìm thấy sản phẩm. Hãy thử từ khóa khác.'}</p>}
        </div>
      </section>

      <section className="product-feature" data-reveal>
        <div className="product-feature-visual" aria-label={en ? 'Featured products' : 'Các sản phẩm nổi bật'}>
          <img className="feature-product feature-product--left" src="/products/cream.svg" alt="" />
          <img className="feature-product feature-product--main" src={featured.image} alt={featured.name[language]} key={`${featured.id}-feature`} />
          <img className="feature-product feature-product--right" src="/products/cleanser.svg" alt="" />
          <span className="feature-product-spark feature-product-spark--one" aria-hidden="true">✦</span>
          <span className="feature-product-spark feature-product-spark--two" aria-hidden="true">✧</span>
        </div>
        <div>
          <p className="eyebrow">{en ? 'FEATURED PRODUCT' : 'SẢN PHẨM NỔI BẬT'}</p>
          <h2>{featured.name[language]}</h2>
          <p>{featured.description[language]} {en ? 'Carefully selected for your daily routine.' : 'Sản phẩm được tuyển chọn để bạn an tâm sử dụng mỗi ngày.'}</p>
          <div className="product-feature-buy"><strong>{formatPrice(featured.price, en)}</strong><button onClick={(event) => { addToCart(featured.id); flyToBag(event.currentTarget, featured.image) }} type="button">{en ? 'Add to bag' : 'Thêm vào giỏ hàng'}</button><button className="feature-next" onClick={() => { const index = products.findIndex((item) => item.id === featured.id); setFeaturedId(products[(index + 1) % products.length].id) }} type="button" aria-label={en ? 'Next featured product' : 'Sản phẩm nổi bật tiếp theo'}><Icon name="chevron" size={18} /></button></div>
        </div>
      </section>

      <div className="product-floating-links">
        <a className="floating-call" href="tel:08686868686" aria-label={en ? 'Call Anh Tho Spa' : 'Gọi Anh Thơ Spa'}><Icon name="phone" size={22} /></a>
        <a className="floating-message" href="https://wa.me/8486868686" target="_blank" rel="noreferrer" aria-label={en ? 'Message on WhatsApp' : 'Nhắn tin WhatsApp'}><Icon name="whatsapp" size={24} /></a>
      </div>
      <Footer language={language} />

    </main>
  )
}
