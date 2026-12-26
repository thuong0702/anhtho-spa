import { describe, expect, it } from 'vitest'
import { accountStats, createdLabel, emptyForm, filterRows, formError, formFromRow, selectableIds, spendLabel, tierLabel, toPayload, type AdminUserRow } from './accounts'

const row = (over: Partial<AdminUserRow> = {}): AdminUserRow => ({
  id: 1, fullName: 'Nguyễn Thị Lan', email: 'lan@gmail.com', phone: '0987654321', role: 'customer', status: 'active',
  tier: null, staff: null, totalSpend: 0, createdAt: '2026-12-01T03:00:00.000Z', lockedUntil: null, ...over,
})

describe('nhãn trong bảng', () => {
  it('hạng: khách có hạng, khách thường, nhân viên', () => {
    expect(tierLabel(row({ tier: { id: 2, name: 'Vàng', color: '#D4A017' } }))).toBe('Vàng')
    expect(tierLabel(row())).toBe('Thường')
    expect(tierLabel(row({ role: 'staff' }))).toBe('—')
    expect(tierLabel(row({ role: 'admin' }))).toBe('—')
  })
  it('ngày tạo theo giờ Việt Nam', () => {
    expect(createdLabel(row({ createdAt: '2026-12-01T18:30:00.000Z' }))).toBe('02/12/2026')
  })
  it('tổng chi tiêu chỉ cho khách, định dạng vi-VN', () => {
    expect(spendLabel(row({ totalSpend: 1234000 }))).toBe('1.234.000đ')
    expect(spendLabel(row({ totalSpend: 0 }))).toBe('0đ')
    expect(spendLabel(row({ role: 'staff', totalSpend: 500000 }))).toBe('—')
  })
})

describe('thống kê và lọc', () => {
  const rows = [
    row({ id: 1 }), row({ id: 2, status: 'locked' }), row({ id: 3, role: 'staff', fullName: 'Trần Thị Bích', email: 'bich@spa.com', phone: null }),
    row({ id: 4, role: 'admin', fullName: 'Quản trị viên', email: 'admin@x.vn', phone: null }),
  ]
  it('đếm thật', () => expect(accountStats(rows)).toEqual({ total: 4, customers: 2, team: 2, locked: 1 }))
  it('chọn tất cả bỏ qua tài khoản của chính mình', () => {
    expect(selectableIds(rows, 4)).toEqual([1, 2, 3])
    expect(selectableIds(rows, undefined)).toEqual([1, 2, 3, 4])
  })
  it('lọc theo chữ, vai trò, trạng thái', () => {
    expect(filterRows(rows, 'bích', 'Tất cả vai trò', 'Tất cả trạng thái').map((r) => r.id)).toEqual([3])
    expect(filterRows(rows, '0987', 'Tất cả vai trò', 'Tất cả trạng thái').map((r) => r.id)).toEqual([1, 2])
    expect(filterRows(rows, '', 'Quản trị viên', 'Tất cả trạng thái').map((r) => r.id)).toEqual([4])
    expect(filterRows(rows, '', 'Khách hàng', 'Đã khóa').map((r) => r.id)).toEqual([2])
  })
})

describe('form thêm/sửa', () => {
  it('kiểm tra tên, liên hệ, lương', () => {
    expect(formError({ ...emptyForm(), fullName: 'A', email: 'a@x.vn' })).toBe('Vui lòng nhập họ tên từ 2 đến 120 ký tự.')
    expect(formError({ ...emptyForm(), fullName: 'An Bình' })).toBe('Cần ít nhất email hoặc số điện thoại.')
    expect(formError({ ...emptyForm(), fullName: 'An Bình', phone: '0909', baseSalary: '-5' })).toBe('Lương cơ bản phải là số nguyên không âm.')
    expect(formError({ ...emptyForm(), fullName: 'An Bình', phone: '0909', baseSalary: '7.000.000' })).toBeNull()
    expect(formError({ ...emptyForm(), role: 'customer', fullName: 'An Bình', phone: '0909', baseSalary: 'abc' })).toBeNull()
  })
  it('payload nhân viên: không có hạng, lương bỏ dấu chấm', () => {
    expect(toPayload({ ...emptyForm(), fullName: ' Lê Thị Dung ', phone: '0977 222 333', specialtyVi: 'Gội đầu', baseSalary: '7.000.000' })).toEqual({
      fullName: 'Lê Thị Dung', email: null, phone: '0977 222 333', role: 'staff',
      staff: { specialtyVi: 'Gội đầu', specialtyEn: null, bookable: true, baseSalary: 7000000 },
    })
  })
  it('payload khách: có hạng hoặc Thường, không có khối nhân viên', () => {
    expect(toPayload({ ...emptyForm(), role: 'customer', fullName: 'Khách VIP', email: 'vip@x.vn', tierId: '2' })).toEqual({
      fullName: 'Khách VIP', email: 'vip@x.vn', phone: null, role: 'customer', tierId: 2,
    })
    expect(toPayload({ ...emptyForm(), role: 'customer', fullName: 'Khách', email: 'k@x.vn' })).toMatchObject({ tierId: null })
  })
  it('form mặc định là nhân viên nhận lịch; sửa thì lấy từ dòng', () => {
    expect(emptyForm()).toMatchObject({ role: 'staff', bookable: true, tierId: '' })
    expect(formFromRow(row({ role: 'staff', phone: null, staff: { specialtyVi: 'Massage', specialtyEn: null, bookable: false, baseSalary: 6500000 } }))).toMatchObject({
      role: 'staff', phone: '', email: 'lan@gmail.com', specialtyVi: 'Massage', specialtyEn: '', bookable: false, baseSalary: '6500000',
    })
    expect(formFromRow(row({ tier: { id: 3, name: 'Kim cương', color: '#5B8DEF' } }))).toMatchObject({ role: 'customer', tierId: '3' })
  })
})
