import { AdminShell } from '../../components/AdminShell'
import { useSession } from '../../session'

export default function StaffHome() {
  const user = useSession()
  return <AdminShell page="staff-home-page" area="staff">
    <main className="admin-main">
      <section className="admin-panel p-6">
        <div className="admin-panel-heading"><div>
          <h2>Xin chào, {user?.fullName}</h2>
          <p>Các trang của khu nhân viên sẽ có ở bản cập nhật tiếp theo.</p>
        </div></div>
      </section>
    </main>
  </AdminShell>
}
