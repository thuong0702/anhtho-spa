import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { ApiError, api } from '../../api'
import { AdminShell } from '../../components/AdminShell'
import { BulkActions } from '../../components/BulkActions'
import { Clock } from '../../components/Clock'
import { Modal } from '../../components/Modal'
import { avatarInitial, useSession, type Role } from '../../session'
import {
  ALL_ROLES, ALL_STATUSES, ROLE_LABEL, STATUS_LABEL, accountStats, createdLabel, emptyForm, filterRows, formError, formFromRow,
  selectableIds, spendLabel, tierLabel, toPayload, type AccountForm, type AdminUserRow, type TierOption,
} from './accounts'
import '../../css/AdminUsers.css'

type Notice = { text: string; error?: boolean }

function errorText(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.'
}

function RoleTag({ role }: { role: Role }) {
  return <span className={`user-role-tag user-role-tag--${role}`}>{ROLE_LABEL[role]}</span>
}

function TierCell({ row }: { row: AdminUserRow }) {
  if (row.role !== 'customer') return <>{tierLabel(row)}</>
  return <span className="admin-user-tier"><i aria-hidden="true" style={{ background: row.tier?.color ?? '#cbb9b2' }}/>{tierLabel(row)}</span>
}

export default function AdminUsers() {
  const me = useSession()
  const [rows, setRows] = useState<AdminUserRow[] | null>(null)
  const [tiers, setTiers] = useState<TierOption[]>([])
  const [loadError, setLoadError] = useState('')
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState(ALL_ROLES)
  const [statusFilter, setStatusFilter] = useState(ALL_STATUSES)
  const [selected, setSelected] = useState<number[]>([])
  const [notice, setNotice] = useState<Notice | null>(null)
  const [editing, setEditing] = useState<AdminUserRow | 'new' | null>(null)
  const [form, setForm] = useState<AccountForm>(emptyForm)
  const [formMessage, setFormMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [temp, setTemp] = useState<{ name: string; password: string } | null>(null)
  const [copyMessage, setCopyMessage] = useState('')

  const reload = useCallback(() => Promise.all([api<AdminUserRow[]>('/admin/users'), api<TierOption[]>('/admin/tiers')]).then(
    ([users, tierList]) => {
      setRows(users)
      setTiers(tierList)
      setLoadError('')
      setSelected((current) => current.filter((id) => users.some((u) => u.id === id)))
    },
    (error: unknown) => setLoadError(errorText(error)),
  ), [])
  useEffect(() => { void reload() }, [reload])

  const all = useMemo(() => rows ?? [], [rows])
  const visible = useMemo(() => filterRows(all, query, roleFilter, statusFilter), [all, query, roleFilter, statusFilter])
  const visibleIds = selectableIds(visible, me?.id)
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.includes(id))
  const stats = accountStats(all)
  const isSelf = (row: AdminUserRow) => row.id === me?.id
  const editingSelf = editing !== null && editing !== 'new' && isSelf(editing)

  async function run(action: () => Promise<string>) {
    try {
      setNotice({ text: await action() })
      await reload()
    } catch (error) {
      setNotice({ text: errorText(error), error: true })
    }
  }

  function toggleStatus(row: AdminUserRow) {
    const status = row.status === 'active' ? 'locked' : 'active'
    void run(async () => {
      await api(`/admin/users/${row.id}/status`, { method: 'POST', body: { status } })
      return status === 'locked' ? `Đã khóa tài khoản ${row.fullName}.` : `Đã mở khóa tài khoản ${row.fullName}.`
    })
  }

  function resetPassword(row: AdminUserRow) {
    if (!confirm(`Đặt lại mật khẩu cho ${row.fullName}? Mật khẩu hiện tại sẽ không dùng được nữa.`)) return
    void run(async () => {
      const result = await api<{ tempPassword: string }>(`/admin/users/${row.id}/reset-password`, { method: 'POST' })
      setCopyMessage('')
      setTemp({ name: row.fullName, password: result.tempPassword })
      return `Đã đặt lại mật khẩu cho ${row.fullName}.`
    })
  }

  function openForm(row: AdminUserRow | 'new') {
    setForm(row === 'new' ? emptyForm() : formFromRow(row))
    setFormMessage('')
    setEditing(row)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = formError(form)
    if (problem) {setFormMessage(problem); return}
    setSaving(true)
    setFormMessage('')
    try {
      const body = toPayload(form)
      if (editing === 'new') {
        const created = await api<{ user: AdminUserRow; tempPassword: string }>('/admin/users', { method: 'POST', body })
        setCopyMessage('')
        setTemp({ name: created.user.fullName, password: created.tempPassword })
        setNotice({ text: `Đã tạo tài khoản ${created.user.fullName} (${ROLE_LABEL[created.user.role]}).` })
      } else if (editing) {
        await api(`/admin/users/${editing.id}`, { method: 'PATCH', body })
        setNotice({ text: `Đã cập nhật tài khoản ${body.fullName}.` })
      }
      setEditing(null)
      await reload()
    } catch (error) {
      setFormMessage(errorText(error))
    } finally {
      setSaving(false)
    }
  }

  async function copyTemp(password: string) {
    try {
      await navigator.clipboard.writeText(password)
      setCopyMessage('Đã sao chép.')
    } catch {
      setCopyMessage('Không sao chép được. Hãy bôi đen mật khẩu và sao chép thủ công.')
    }
  }

  const statCards: [string, string, number, string][] = [
    ['♙', 'Tổng số tài khoản', stats.total, 'rose'], ['♧', 'Khách hàng', stats.customers, 'pink'],
    ['♙', 'Nhân viên & quản trị', stats.team, 'blue'], ['▣', 'Tài khoản bị khóa', stats.locked, 'orange'],
  ]

  return <AdminShell page="admin-users-page" query={query} search={setQuery}>
    <main className="admin-users-main">
      <header className="admin-users-heading"><div><h1>Tài khoản &amp; phân quyền</h1><p>Tạo tài khoản, phân quyền nhân viên, quản trị viên và gán hạng thành viên cho khách hàng.</p></div><Clock/></header>

      <section className="admin-user-stats">{statCards.map(([icon, label, value, tone]) =>
        <article className="admin-panel admin-user-stat" key={label}><span className={`admin-stat-icon admin-stat-icon--${tone}`}>{icon}</span><div><p>{label}</p><strong>{rows ? value : '…'}</strong></div></article>)}
      </section>

      <section className="admin-panel admin-user-table-panel">
        <div className="admin-user-toolbar">
          <label className="admin-user-search"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm kiếm theo tên, SĐT, email..."/></label>
          <select aria-label="Lọc theo vai trò" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}><option>{ALL_ROLES}</option><option>Khách hàng</option><option>Nhân viên</option><option>Quản trị viên</option></select>
          <select aria-label="Lọc theo trạng thái" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option>{ALL_STATUSES}</option><option>Hoạt động</option><option>Đã khóa</option></select>
          <button className="admin-add-user" type="button" onClick={() => openForm('new')}><span>＋</span>Thêm tài khoản</button>
        </div>
        {loadError && <p className="admin-user-notice error" role="alert">{loadError}<button type="button" onClick={() => void reload()}>Thử lại</button></p>}
        {notice && <p className={`admin-user-notice${notice.error ? ' error' : ''}`} role="status">{notice.text}<button type="button" onClick={() => setNotice(null)} aria-label="Đóng">×</button></p>}
        <BulkActions count={selected.length} options={['Hoạt động', 'Đã khóa'] as const} apply={(label) => {
          const status = label === 'Đã khóa' ? 'locked' : 'active'
          const ids = selected
          void run(async () => {
            const result = await api<{ updated: number }>('/admin/users/bulk-status', { method: 'POST', body: { ids, status } })
            setSelected([])
            return `Đã chuyển ${result.updated} tài khoản sang "${label}".`
          })
        }}/>
        <div className="admin-users-table-scroll">
          <table className="admin-users-table manageable">
            <thead><tr>
              <th><input type="checkbox" aria-label="Chọn tất cả tài khoản" checked={allVisibleSelected} onChange={(e) => setSelected(e.target.checked ? [...new Set([...selected, ...visibleIds])] : selected.filter((id) => !visibleIds.includes(id)))}/></th>
              <th>STT</th><th>Tên</th><th>SĐT</th><th>Email</th><th>Vai trò</th><th>Hạng</th><th>Trạng thái</th><th>Tổng chi tiêu</th><th>Ngày tạo</th><th>Thao tác</th>
            </tr></thead>
            <tbody>{visible.map((row, index) => <tr key={row.id}>
              <td><input type="checkbox" aria-label={`Chọn ${row.fullName}`} disabled={isSelf(row)} checked={selected.includes(row.id)} onChange={(e) => setSelected((current) => e.target.checked ? [...current, row.id] : current.filter((id) => id !== row.id))}/></td>
              <td>{index + 1}</td>
              <td><span className="admin-user-person"><i>{avatarInitial(row.fullName)}</i><b>{row.fullName}{isSelf(row) && ' (bạn)'}</b></span></td>
              <td>{row.phone ?? '—'}</td>
              <td>{row.email ?? '—'}</td>
              <td><RoleTag role={row.role}/></td>
              <td><TierCell row={row}/></td>
              <td><span className={`admin-user-status${row.status === 'locked' ? ' locked' : ''}`}>{STATUS_LABEL[row.status]}</span></td>
              <td>{spendLabel(row)}</td>
              <td>{createdLabel(row)}</td>
              <td><div className="admin-user-actions">
                <button type="button" title="Sửa" aria-label={`Sửa ${row.fullName}`} onClick={() => openForm(row)}>✎</button>
                <button type="button" title={isSelf(row) ? 'Bạn không thể tự khóa mình' : row.status === 'active' ? 'Khóa' : 'Mở khóa'}
                  aria-label={`${row.status === 'active' ? 'Khóa' : 'Mở khóa'} ${row.fullName}`} disabled={isSelf(row)} onClick={() => toggleStatus(row)}>{row.status === 'active' ? '⊘' : '↺'}</button>
                <button type="button" title={isSelf(row) ? 'Dùng "Đổi mật khẩu" trong menu tài khoản' : 'Đặt lại mật khẩu'}
                  aria-label={`Đặt lại mật khẩu cho ${row.fullName}`} disabled={isSelf(row)} onClick={() => resetPassword(row)}>⚿</button>
              </div></td>
            </tr>)}</tbody>
          </table>
          {!rows && !loadError && <p className="admin-no-results">Đang tải…</p>}
          {rows && visible.length === 0 && <p className="admin-no-results">Không tìm thấy tài khoản phù hợp.</p>}
        </div>
        <div className="admin-users-pagination"><span>Hiển thị {visible.length} trong tổng {all.length} tài khoản</span></div>
      </section>
    </main>

    {editing && <Modal title={editing === 'new' ? 'Thêm tài khoản' : 'Sửa tài khoản'} onClose={() => setEditing(null)}>
      <form className="admin-user-form" onSubmit={(e) => void submit(e)} noValidate>
        <label>Họ và tên<input value={form.fullName} maxLength={120} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Nhập họ tên"/></label>
        <label>Số điện thoại<input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Ví dụ 0987 654 321"/></label>
        <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com"/></label>
        <label>Vai trò<select value={form.role} disabled={editingSelf} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
          <option value="staff">Nhân viên</option><option value="admin">Quản trị viên</option><option value="customer">Khách hàng</option>
        </select></label>
        {form.role === 'customer'
          ? <label>Hạng thành viên<select value={form.tierId} onChange={(e) => setForm({ ...form, tierId: e.target.value })}>
            <option value="">Thường</option>{tiers.map((t) => <option key={t.id} value={String(t.id)}>{t.name}</option>)}
          </select></label>
          : <>
            <label>Chuyên môn (VI)<input value={form.specialtyVi} maxLength={120} onChange={(e) => setForm({ ...form, specialtyVi: e.target.value })} placeholder="Ví dụ: Chăm sóc da"/></label>
            <label>Chuyên môn (EN)<input value={form.specialtyEn} maxLength={120} onChange={(e) => setForm({ ...form, specialtyEn: e.target.value })} placeholder="e.g. Skin care"/></label>
            <label className="admin-user-check"><input type="checkbox" checked={form.bookable} onChange={(e) => setForm({ ...form, bookable: e.target.checked })}/>Nhận khách đặt lịch</label>
            <label>Lương cơ bản (đ)<input inputMode="numeric" value={form.baseSalary} onChange={(e) => setForm({ ...form, baseSalary: e.target.value })} placeholder="Ví dụ 7.000.000"/></label>
          </>}
        {formMessage && <p className="admin-user-form-error" role="alert">{formMessage}</p>}
        <p>Cần ít nhất email hoặc số điện thoại.{editing === 'new' && ' Sau khi tạo, mật khẩu tạm hiện một lần; người dùng phải đổi mật khẩu ở lần đăng nhập đầu.'}</p>
        <div className="admin-user-form-actions">
          <button type="button" onClick={() => setEditing(null)}>Hủy</button>
          <button type="submit" disabled={saving}>{saving ? 'Đang lưu…' : editing === 'new' ? 'Tạo tài khoản' : 'Lưu thay đổi'}</button>
        </div>
      </form>
    </Modal>}

    {temp && <Modal title="Mật khẩu tạm" onClose={() => setTemp(null)}>
      <form className="admin-user-form" onSubmit={(e) => {e.preventDefault(); setTemp(null)}}>
        <label>Mật khẩu tạm của {temp.name}<code className="admin-temp-password">{temp.password}</code></label>
        <p>Mật khẩu chỉ hiện một lần. Gửi cho người dùng và nhắc họ đổi mật khẩu khi đăng nhập.</p>
        {copyMessage && <p role="status">{copyMessage}</p>}
        <div className="admin-user-form-actions">
          <button type="button" onClick={() => void copyTemp(temp.password)}>Sao chép</button>
          <button type="submit">Xong</button>
        </div>
      </form>
    </Modal>}
  </AdminShell>
}
