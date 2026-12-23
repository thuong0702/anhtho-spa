import { describe, expect, it } from 'vitest'
import { accessFor, safeNext } from './access'
import { u } from './test/fixtures'

const R = (to: string) => ({ kind: 'redirect', to })
const OK = { kind: 'allow' }

describe('accessFor', () => {
  it.each([
    ['/', '', null, OK],
    ['/admin', '', null, R('/admin/login?next=%2Fadmin')],
    ['/admin/users', '?x=1', null, R('/admin/login?next=%2Fadmin%2Fusers%3Fx%3D1')],
    ['/admin', '', u('customer'), R('/admin/login?denied=1')],
    ['/admin/users', '', u('staff'), R('/staff')],
    ['/admin', '', u('admin'), OK],
    ['/staff', '', null, R('/admin/login?next=%2Fstaff')],
    ['/staff', '', u('customer'), R('/admin/login?denied=1')],
    ['/staff', '', u('staff'), OK],
    ['/staff', '', u('admin'), OK],
    ['/admin/login', '', null, OK],
    ['/admin/login', '', u('customer'), OK],
    ['/admin/login', '', u('admin'), R('/admin')],
    ['/admin/login', '', u('staff'), R('/staff')],
    ['/admin/login', '?next=%2Fadmin%2Fusers', u('admin'), R('/admin/users')],
    ['/admin/login', '?next=%2Fadmin%2Fusers', u('staff'), R('/staff')],
    ['/admin/login', '?next=%2F%2Fevil.com', u('admin'), R('/admin')],
    ['/admin', '', u('admin', true), R('/admin/login?change=1')],
    ['/admin/login', '?change=1', u('admin', true), OK],
    ['/', '', u('customer', true), R('/login?change=1')],
    ['/login', '?change=1', u('customer', true), OK],
    ['/reset-password', '?token=x', u('admin', true), OK],
    // thêm: đường dẫn có dấu / ở cuối và trang staff con
    ['/admin/', '', null, R('/admin/login?next=%2Fadmin%2F')],
    ['/staff/leave', '', u('staff'), OK],
    ['/admin/login', '?next=%2Fstaff', u('admin'), R('/staff')],
    ['/admin/login', '?next=%2Fproducts', u('staff'), R('/products')],
    ['/administrator', '', null, OK],
    ['/staffing', '', null, OK],
    ['/login', '', u('admin', true), R('/admin/login?change=1')],
  ] as const)('accessFor(%s%s, %o)', (p, s, user, want) => {
    expect(accessFor(p, s, user)).toEqual(want)
  })
})

describe('safeNext', () => {
  it.each(['//evil.com', 'https://evil.com', '/\\evil.com', '/x?u=https://evil.com', 'evil', '', null, undefined])(
    'safeNext(%s) = null',
    (n) => expect(safeNext(n)).toBeNull(),
  )
  it('giữ đường dẫn nội bộ', () => expect(safeNext('/admin/users?x=1')).toBe('/admin/users?x=1'))
  it.each(['/\t/evil.com', '/\n/evil.com', '/\r\\evil.com', '/\t\\evil.com', '/admin\\..\\/evil.com', ' //evil.com'])(
    'trình duyệt bỏ tab/xuống dòng rồi mới đọc URL: safeNext(%j) = null',
    (n) => expect(safeNext(n)).toBeNull(),
  )
  it('next có tab bị bỏ qua ở /admin/login', () =>
    expect(accessFor('/admin/login', '?next=%2F%09%2Fevil.com', u('admin'))).toEqual({ kind: 'redirect', to: '/admin' }))
})
