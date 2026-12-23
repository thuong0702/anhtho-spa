# Backend Anh Thơ Spa

NestJS 11 và Prisma 7, dữ liệu nằm trong Postgres (Supabase). Cách cài đặt, biến môi trường và kết nối Supabase xem ở [README chính](../README.md).

## Cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| `prisma/schema.prisma` | Toàn bộ bảng của dự án. |
| `prisma/migrations/` | Migration SQL, áp bằng `npm run db:migrate`. |
| `prisma/seed.ts`, `prisma/seed-data.ts` | Dữ liệu ban đầu lấy từ frontend. |
| `scripts/check-rls.ts` | `npm run db:check`: báo khi không thấy bảng, có bảng chưa bật RLS hoặc có policy. |
| `src/auth/` | Đăng ký, đăng nhập, phiên (cookie `anhtho_session`), đổi và đặt lại mật khẩu, guard phân quyền. |
| `src/users/` | Trang "Tài khoản & phân quyền" (chỉ admin). |
| `src/mail/` | Gửi email qua Gmail. |
| `src/prisma/` | Kết nối Prisma; `sqlTable()` dùng cho SQL viết tay. |

## API hiện có

Mọi route có tiền tố `/api`. Lỗi trả về `{ "message": "..." }` bằng tiếng Việt.

Mặc định mọi route đều cần đăng nhập, trừ route đánh dấu `@Public()`. Request thay đổi dữ liệu (`POST`, `PATCH`, `PUT`, `DELETE`) phải gửi body JSON.

| Method | Endpoint | Quyền | Tác dụng |
| --- | --- | --- | --- |
| `GET` | `/api`, `/api/health/db` | Ai cũng gọi được | Kiểm tra backend chạy và kết nối database (`{ "status": "ok" }`). |
| `POST` | `/api/auth/register` | Ai cũng gọi được | Khách đăng ký, đăng nhập luôn. |
| `POST` | `/api/auth/login` | Ai cũng gọi được | Body `{ identity, password, remember }`; `identity` là email hoặc số điện thoại. |
| `POST` | `/api/auth/logout` | Đã đăng nhập | Đăng xuất. |
| `GET` | `/api/auth/me` | Ai cũng gọi được | Người dùng hiện tại hoặc `{ "user": null }`. |
| `POST` | `/api/auth/forgot` | Ai cũng gọi được | Gửi email đặt lại mật khẩu (tối đa 1 email mỗi 60 giây). |
| `POST` | `/api/auth/reset` | Ai cũng gọi được | Đặt mật khẩu mới bằng token trong email (hạn 30 phút). |
| `POST` | `/api/auth/change-password` | Đã đăng nhập | Đổi mật khẩu; đăng xuất các phiên khác. |
| `GET` | `/api/admin/users`, `/api/admin/tiers` | Admin | Danh sách tài khoản và hạng thành viên. |
| `POST` | `/api/admin/users` | Admin | Tạo tài khoản, trả mật khẩu tạm. |
| `PATCH` | `/api/admin/users/:id` | Admin | Sửa thông tin, quyền, hạng, hồ sơ nhân viên. |
| `POST` | `/api/admin/users/:id/status` | Admin | Khóa hoặc mở khóa: `{ "status": "locked" }`. |
| `POST` | `/api/admin/users/bulk-status` | Admin | Khóa hoặc mở khóa nhiều tài khoản: `{ "ids": [..], "status": ".." }`. |
| `POST` | `/api/admin/users/:id/reset-password` | Admin | Tạo mật khẩu tạm mới. |

Admin không tự khóa hay tự đổi quyền của chính mình được, và hệ thống luôn giữ ít nhất một admin đang hoạt động.

## Test

- `npm test`: unit test.
- `npm run test:e2e`: test API với Postgres trên máy (cần `npm run db:local`). Cấu hình nằm trong `.env.test`, dùng schema `test`. Trước mỗi test, dữ liệu được xóa bằng `TRUNCATE`. Bước này chỉ chạy khi database là `localhost` và schema là `test`.

## Thêm hoặc sửa bảng

1. Sửa `prisma/schema.prisma`.
2. Với Postgres trên máy đã migrate (schema `dev`), tạo file migration:

   ```sh
   mkdir -p prisma/migrations/<YYYYMMDDHHMMSS>_<ten>
   npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script -o prisma/migrations/<YYYYMMDDHHMMSS>_<ten>/migration.sql
   ```

3. Cuối file migration, thêm khối bật RLS giống `prisma/migrations/20261223000100_enable_rls/migration.sql`.
4. Chạy `npm run db:migrate`, `npm run db:check` và `npm run test:e2e`.
