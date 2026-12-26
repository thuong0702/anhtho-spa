import type { Role } from '../../session'

export type AccountStatus = 'active' | 'locked'

/** Một dòng của `GET /api/admin/users` (khớp `AdminUserRow` ở backend). */
export type AdminUserRow = {
  id: number
  fullName: string
  email: string | null
  phone: string | null
  role: Role
  status: AccountStatus
  tier: { id: number; name: string; color: string } | null
  staff: { specialtyVi: string; specialtyEn: string | null; bookable: boolean; baseSalary: number } | null
  totalSpend: number
  createdAt: string
  lockedUntil: string | null
}

export type TierOption = {
  id: number
  name: string
  color: string
  serviceDiscountPercent: number
  productDiscountPercent: number
}

export const ROLE_LABEL: Record<Role, string> = { customer: 'Khách hàng', staff: 'Nhân viên', admin: 'Quản trị viên' }
export const STATUS_LABEL: Record<AccountStatus, string> = { active: 'Hoạt động', locked: 'Đã khóa' }
export const ALL_ROLES = 'Tất cả vai trò'
export const ALL_STATUSES = 'Tất cả trạng thái'

export function tierLabel(row: AdminUserRow): string {
  if (row.role !== 'customer') return '—'
  return row.tier?.name ?? 'Thường'
}

export function spendLabel(row: AdminUserRow): string {
  if (row.role !== 'customer') return '—'
  return `${row.totalSpend.toLocaleString('vi-VN')}đ`
}

export function createdLabel(row: AdminUserRow): string {
  return new Date(row.createdAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' })
}

/** Máy chủ từ chối thao tác hàng loạt có tài khoản của chính mình, nên không cho chọn dòng đó. */
export function selectableIds(rows: AdminUserRow[], myId: number | undefined): number[] {
  return rows.filter((r) => r.id !== myId).map((r) => r.id)
}

export function accountStats(rows: AdminUserRow[]) {
  return {
    total: rows.length,
    customers: rows.filter((r) => r.role === 'customer').length,
    team: rows.filter((r) => r.role !== 'customer').length,
    locked: rows.filter((r) => r.status === 'locked').length,
  }
}

export function filterRows(rows: AdminUserRow[], query: string, roleFilter: string, statusFilter: string): AdminUserRow[] {
  const q = query.trim().toLowerCase()
  return rows.filter((r) => {
    const matchesText = !q || [r.fullName, r.email ?? '', r.phone ?? ''].some((v) => v.toLowerCase().includes(q))
    const matchesRole = roleFilter === ALL_ROLES || ROLE_LABEL[r.role] === roleFilter
    const matchesStatus = statusFilter === ALL_STATUSES || STATUS_LABEL[r.status] === statusFilter
    return matchesText && matchesRole && matchesStatus
  })
}

/** Giá trị các ô trong form thêm/sửa, đều là chuỗi như người dùng gõ. */
export type AccountForm = {
  fullName: string
  phone: string
  email: string
  role: Role
  tierId: string
  specialtyVi: string
  specialtyEn: string
  bookable: boolean
  baseSalary: string
}

export function emptyForm(): AccountForm {
  return { fullName: '', phone: '', email: '', role: 'staff', tierId: '', specialtyVi: '', specialtyEn: '', bookable: true, baseSalary: '' }
}

export function formFromRow(row: AdminUserRow): AccountForm {
  return {
    fullName: row.fullName,
    phone: row.phone ?? '',
    email: row.email ?? '',
    role: row.role,
    tierId: row.tier ? String(row.tier.id) : '',
    specialtyVi: row.staff?.specialtyVi ?? '',
    specialtyEn: row.staff?.specialtyEn ?? '',
    bookable: row.staff?.bookable ?? row.role === 'staff',
    baseSalary: row.staff ? String(row.staff.baseSalary) : '',
  }
}

/** "7.000.000" hoặc "7 000 000" → "7000000"; ô trống tính là 0. */
function salaryDigits(raw: string): string {
  return raw.replace(/[.\s,]/g, '') || '0'
}

export function formError(form: AccountForm): string | null {
  const name = form.fullName.trim()
  if (name.length < 2 || name.length > 120) return 'Vui lòng nhập họ tên từ 2 đến 120 ký tự.'
  if (!form.email.trim() && !form.phone.trim()) return 'Cần ít nhất email hoặc số điện thoại.'
  if (form.role !== 'customer') {
    const digits = salaryDigits(form.baseSalary)
    if (!/^\d{1,10}$/.test(digits) || Number(digits) > 2_147_483_647) return 'Lương cơ bản phải là số nguyên không âm.'
  }
  return null
}

/** Body cho `POST /admin/users` và `PATCH /admin/users/:id`. Gọi sau khi `formError` trả `null`. */
export function toPayload(form: AccountForm) {
  const base = {
    fullName: form.fullName.trim(),
    email: form.email.trim() || null,
    phone: form.phone.trim() || null,
    role: form.role,
  }
  if (form.role === 'customer') return { ...base, tierId: form.tierId ? Number(form.tierId) : null }
  return {
    ...base,
    staff: {
      specialtyVi: form.specialtyVi.trim(),
      specialtyEn: form.specialtyEn.trim() || null,
      bookable: form.bookable,
      baseSalary: Number(salaryDigits(form.baseSalary)),
    },
  }
}
