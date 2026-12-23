# Anh Thơ Spa — React + NestJS + Supabase

Dự án gồm hai ứng dụng:

- `fe`: React, TypeScript và Vite (http://localhost:5173).
- `be`: NestJS và Prisma, dữ liệu nằm trong Postgres của Supabase (http://localhost:3000). Mọi API có tiền tố `/api`.

Frontend gọi `/api` trên cùng tên miền. Khi chạy trên máy, Vite chuyển `/api` sang `http://localhost:3000`, nên `fe/.env` không cần gì (`VITE_API_URL` để trống).

## Chạy trên máy (không cần Supabase)

Yêu cầu Node.js 22 và npm.

1. Cài và bật Postgres trên máy (chạy nền, cổng 51214):

   ```sh
   cd be
   npm install
   npm run db:local
   ```

2. Sao chép `be/.env.example` thành `be/.env`, rồi:
   - Bỏ dấu `#` ở 3 dòng `DATABASE_URL`, `DIRECT_URL`, `DATABASE_SCHEMA` của khối "Postgres chạy trên máy" và xóa 3 dòng trống cùng tên phía trên.
   - Điền `SEED_ADMIN_EMAIL` và `SEED_ADMIN_PASSWORD` (ít nhất 8 ký tự).

   Dữ liệu trên máy nằm trong schema `dev`. Postgres này dùng chung `search_path` giữa các kết nối, nên đừng dùng schema `public` ở đây.

3. Tạo bảng, thêm dữ liệu rồi chạy backend:

   ```sh
   npm run db:migrate
   npm run db:seed:samples
   npm run start:dev
   ```

4. Mở terminal khác cho frontend:

   ```sh
   cd fe
   npm install
   npm run dev
   ```

## Kết nối Supabase

1. Tạo project ở [supabase.com](https://supabase.com). Nên chọn region Singapore cho gần Việt Nam, và ghi lại mật khẩu database.
2. Vào **Project Settings → Database → Connection string** (hoặc nút **Connect** ở đầu trang) rồi chép 2 chuỗi vào `be/.env`:
   - **Transaction pooler** (cổng 6543) → `DATABASE_URL`. Backend dùng chuỗi này khi chạy.
   - **Session pooler** (cổng 5432) → `DIRECT_URL`. Dùng khi tạo bảng (migration).
   - Thay `[YOUR-PASSWORD]` trong cả hai chuỗi bằng mật khẩu database.
   - Không dùng **Direct connection** (`db.xxx.supabase.co`) vì nó chỉ có IPv6.
3. Để trống `DATABASE_SCHEMA` (dùng schema `public`).
4. Tạo bảng, thêm dữ liệu ban đầu và kiểm tra:

   ```sh
   cd be
   npm run db:migrate
   npm run db:seed
   npm run db:check
   ```

   `db:seed` chỉ tạo phần còn thiếu, chạy lại không ghi đè dữ liệu đã sửa.

Không gửi chuỗi kết nối hay khóa qua chat hoặc email. Chỉ điền vào `be/.env`; file này không được commit.

**Bảo mật dữ liệu:** mọi bảng đều bật Row Level Security và không có policy nào. Vì vậy Data API của Supabase (dùng `anon key`) không đọc hay ghi được gì; chỉ backend, kết nối thẳng vào Postgres, mới dùng được dữ liệu. `npm run db:check` báo lỗi nếu không thấy bảng nào, có bảng chưa bật RLS, hoặc có policy.

## Biến môi trường (`be/.env`)

| Biến | Ý nghĩa |
| --- | --- |
| `PORT` | Cổng backend, mặc định `3000`. |
| `NODE_ENV` | `development` trên máy, `production` khi deploy (cookie chỉ gửi qua HTTPS). |
| `APP_URL` | Địa chỉ frontend, dùng trong link email đặt lại mật khẩu. |
| `FE_ORIGIN` | Chỉ cần khi frontend gọi backend ở tên miền khác. Bình thường để trống. |
| `DATABASE_URL` | Chuỗi kết nối khi chạy app (Supabase: Transaction pooler). |
| `DIRECT_URL` | Chuỗi kết nối khi chạy migration (Supabase: Session pooler). |
| `DATABASE_SCHEMA` | Để trống trên Supabase; `dev` khi dùng Postgres trên máy. |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Tài khoản admin đầu tiên do `npm run db:seed` tạo. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Tải ảnh lên Supabase Storage (dùng từ đợt 2). |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Gmail gửi email quên mật khẩu. Bật xác minh 2 bước rồi tạo "Mật khẩu ứng dụng". Nếu để trống, khi chạy trên máy nội dung email được in ra log backend. |

## Tài khoản admin đầu tiên

- `npm run db:seed` tạo admin từ `SEED_ADMIN_EMAIL` và `SEED_ADMIN_PASSWORD`.
- Lần đầu đăng nhập ở `/admin/login`, hệ thống bắt đổi mật khẩu trước khi vào trang quản trị.
- Sau đó vào **Tài khoản & phân quyền** (`/admin/users`) để tạo tài khoản nhân viên, quản trị viên hoặc gán hạng thành viên cho khách. Mỗi tài khoản mới có một mật khẩu tạm chỉ hiện một lần. Người dùng phải đổi mật khẩu đó ở lần đăng nhập đầu.

## Phân quyền

- **Khách hàng:** dùng website, đăng ký ở `/register`, đăng nhập ở `/login`.
- **Nhân viên:** vào khu nhân viên `/staff`.
- **Quản trị viên:** vào `/admin` và có mọi quyền của nhân viên.
- Đăng nhập sai 5 lần liên tiếp thì tài khoản bị khóa 15 phút.
- Quên mật khẩu: ở `/login` chọn "Quên mật khẩu", link đặt lại có hạn 30 phút.

## Lệnh thường dùng

Trong `be/`:

| Lệnh | Tác dụng |
| --- | --- |
| `npm run db:local` | Bật Postgres trên máy (chạy nền). |
| `npm run db:migrate` | Tạo hoặc cập nhật bảng theo `prisma/migrations`. |
| `npm run db:seed` | Thêm dữ liệu ban đầu: cài đặt, hạng thành viên, danh mục, sản phẩm, dịch vụ, kỹ thuật viên, admin. |
| `npm run db:seed:samples` | Như trên, thêm khách hàng mẫu (chỉ nên dùng trên máy). |
| `npm run db:check` | Kiểm tra mọi bảng đã bật RLS và không có policy nào. |
| `npm run start:dev` | Chạy backend, tự tải lại khi sửa code. |
| `npm test` | Unit test. |
| `npm run test:e2e` | Test API với database thật. Cần `npm run db:local`; dùng schema `test` riêng. |

Trong `fe/`: `npm run dev`, `npm test`, `npm run build`, `npm run lint`.

## Hạn chế hiện tại (đợt 1)

- Form đặt lịch ở trang chủ và `/booking` vẫn gọi API cũ nên chưa gửi được. Phần này được nối lại ở đợt 2.
- Các trang quản trị khác (sản phẩm, dịch vụ, đơn hàng, lịch hẹn…) vẫn dùng dữ liệu mẫu cho đến đợt 2.
- Cấu hình deploy backend và rewrite `/api` trên Vercel làm khi deploy, sau khi có địa chỉ backend thật.

## CI/CD

GitHub Actions chạy khi push lên `develop` hoặc `main`, và khi mở pull request vào một trong hai nhánh:

- **Backend:** `npm ci`, `npm run build`, `npm test`.
- **Frontend:** `npm ci`, `npm test`, `npm run build`.

Test e2e chưa chạy trên CI vì cần Postgres. Vercel đã kết nối với GitHub để tự tạo preview deployment cho `develop` và production deployment cho `main`.
