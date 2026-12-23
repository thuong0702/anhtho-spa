import { lazy, Suspense, useEffect, type ComponentType } from 'react'
import { products } from './catalog'
import { initialLanguage } from './preferences'

const extra = (name: keyof typeof import('./pages/admin/AdminExtra')) =>
  lazy(() => import('./pages/admin/AdminExtra').then(module => ({ default: module[name] })))
const Checkout = lazy(() => import('./pages/user/Checkout'))
const Detail = lazy(() => import('./pages/user/ProductDetail'))
const NotFound = lazy(() => import('./pages/user/NotFound'))

const routes: Record<string, [ComponentType, string, string?]> = {
  '/': [lazy(() => import('./pages/user/Home')), 'Anh Thơ Beauty & Spa', 'Chăm sóc da và thư giãn tại Nam Đàn, Nghệ An. Tìm dịch vụ và đặt lịch với Anh Thơ.'],
  '/about': [lazy(() => import('./pages/user/About')), 'Giới thiệu', 'Khám phá câu chuyện, đội ngũ và không gian tại Anh Thơ Beauty & Spa.'],
  '/services': [lazy(() => import('./pages/user/Services')), 'Dịch vụ', 'Khám phá các liệu trình chăm sóc da, massage, gội đầu và bảng giá dịch vụ.'],
  '/products': [lazy(() => import('./pages/user/Products')), 'Sản phẩm', 'Tìm sản phẩm dưỡng da, dưỡng thể và quà tặng cho người thân.'],
  '/booking': [lazy(() => import('./pages/user/Booking')), 'Đặt lịch', 'Chọn dịch vụ, kỹ thuật viên và khung giờ để gửi yêu cầu đặt lịch tại Anh Thơ.'],
  '/cart': [lazy(() => import('./pages/user/Cart')), 'Giỏ hàng'],
  '/login': [lazy(() => import('./pages/user/Login')), 'Đăng nhập'],
  '/register': [lazy(() => import('./pages/user/Register')), 'Đăng ký'],
  '/checkout': [Checkout, 'Thanh toán'],
  '/dathang': [Checkout, 'Thanh toán'],
  '/reset-password': [lazy(() => import('./pages/user/ResetPassword')), 'Đặt lại mật khẩu'],
  '/admin/login': [lazy(() => import('./pages/admin/AdminLogin')), 'Đăng nhập quản trị'],
  '/admin': [lazy(() => import('./pages/admin/AdminDashboard')), 'Tổng quan'],
  '/admin/users': [lazy(() => import('./pages/admin/AdminUsers')), 'Tài khoản & phân quyền'],
  '/admin/products': [lazy(() => import('./pages/admin/AdminProducts')), 'Sản phẩm'],
  '/admin/services': [lazy(() => import('./pages/admin/AdminServices')), 'Dịch vụ'],
  '/admin/transactions': [lazy(() => import('./pages/admin/AdminTransactions')), 'Giao dịch'],
  '/admin/orders': [lazy(() => import('./pages/admin/AdminOrders')), 'Đơn hàng'],
  '/admin/bookings': [lazy(() => import('./pages/admin/AdminBookings')), 'Lịch hẹn'],
  '/admin/promotions': [extra('AdminPromotions'), 'Khuyến mãi'],
  '/admin/inventory': [extra('AdminInventory'), 'Kho'],
  '/admin/reviews': [extra('AdminReviews'), 'Đánh giá'],
  '/admin/settings': [extra('AdminSettings'), 'Cài đặt'],
  '/admin/categories': [extra('AdminCategories'), 'Danh mục'],
  '/staff': [lazy(() => import('./pages/staff/StaffHome')), 'Khu nhân viên'],
}

const path = location.pathname.replace(/\/$/, '') || '/'
const product = products.find(item => path === '/products/' + item.id)
const [Page, title, description] = routes[path] ?? [NotFound, '404', undefined]
const language = initialLanguage()
const summary = product?.description[language] ?? description
const pageTitle = product?.name[language] ?? title
document.title = path === '/' ? title : pageTitle + ' | Anh Thơ Beauty & Spa'
document.querySelector('meta[name="description"]')?.setAttribute('content', summary ?? pageTitle)

function Content() {
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
  }, [])
  return product ? <Detail productId={product.id} /> : <Page />
}

export default function App() {
  return <>
    {summary ? <link rel="canonical" href={new URL(path, location.origin).href}/> : <meta name="robots" content="noindex"/>}
    <meta property="og:title" content={document.title}/>
    <meta property="og:description" content={summary ?? pageTitle}/>
    <Suspense fallback={<div className="grid min-h-screen place-items-center"><img width="62" src="/lotus.svg" alt="Anh Thơ Beauty & Spa"/></div>}>
      <Content />
    </Suspense>
  </>
}
