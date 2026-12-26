# Thiết kế: Backend Prisma + Supabase, phân quyền, khu nhân viên, nghỉ phép & lương

Ngày: 2026-12-23 · Repo: `anhtho-spa` (`fe/` React + Vite, `be/` NestJS)

## 1. Mục đích

Hiện nay gần như toàn bộ dữ liệu của web Anh Thơ Beauty & Spa (sản phẩm, dịch vụ, khuyến mãi, mọi trang admin) được viết cứng trong frontend. Backend NestJS chạy MySQL cục bộ và chỉ được gọi ở 2 chỗ: đặt lịch (`POST /bookings`) và đăng ký (`POST /auth/register`).

Chủ spa muốn:

1. Một **database thật trên Supabase** (Postgres), truy cập qua **Prisma**. Bảng được tạo tự động (migration) theo đúng dữ liệu frontend đang dùng.
2. **Mọi trang đọc và ghi database.** Admin thêm, sửa hay xóa gì thì trang khách thay đổi theo.
3. **Trang quản trị phải đăng nhập.** Chỉ tài khoản *Quản trị viên* hoặc *Nhân viên* được vào. Admin có trang tạo và quản lý tài khoản, quyền.
4. **Khách VIP theo hạng** (admin tự gán) được giảm giá và nhận quà.
5. **Khu riêng cho nhân viên**, gồm các trang hợp với quyền nhân viên.
6. **Xin nghỉ và lương:** nhân viên xin nghỉ, admin duyệt. Nghỉ bị trừ lương. Admin thêm thưởng, phạt. Ngày 10 hằng tháng chốt bảng lương và gửi cho nhân viên.
7. **Thông báo "có người vừa đặt lịch"** hiện cho khách khác đang xem web.

## 2. Mục tiêu, ngoài phạm vi, điều cấm

**Mục tiêu:** đủ 7 điểm ở mục 1. Giao diện giữ như hiện tại, chỉ thay nguồn dữ liệu và thêm các trang hoặc phần mới cần thiết.

**Ngoài phạm vi (lần này không làm):**
- Cổng thanh toán online thật (VNPay, MoMo, ZaloPay, VietQR). Đơn chỉ ghi lại phương thức khách chọn, trạng thái chờ xác nhận.
- Đăng nhập bằng SMS OTP hoặc Google. Component `PhoneLogin` giữ nguyên, vẫn chỉ hiện khi có `VITE_OTP_URL`.
- Tự động lên hạng theo chi tiêu. Hạng do admin gán tay.
- Hoa hồng hay tua theo dịch vụ cho nhân viên.
- Gửi thông báo qua Zalo hoặc SMS, thông báo đẩy trên điện thoại.
- Email tổng kết hằng tuần. Công tắc "báo cáo tuần" ở trang Cài đặt bị bỏ. *(Quyết định của mình.)*
- Chuyển dữ liệu từ MySQL cũ sang. *(Chủ spa xác nhận: bỏ hết MySQL cũ.)*
- Tự deploy lên Vercel. Mình chuẩn bị cấu hình và hướng dẫn, chủ spa tự tạo project và điền biến môi trường.

**Điều cấm (nếu xảy ra thì coi như hỏng, dù chạy được):**
- Bảng Supabase đọc hoặc ghi được bằng key công khai (anon key) của Supabase. Số điện thoại và mật khẩu khách bị lộ.
- Thông báo đặt lịch dùng lịch giả, hoặc hiện số điện thoại hay họ tên đầy đủ của khách.
- Backend tin giá, giảm giá hay tổng tiền do trình duyệt gửi lên.
- Trang khách vẫn hiện dữ liệu viết cứng sau khi admin đã sửa trong database.
- Xóa hẳn sản phẩm hoặc dịch vụ đã có trong đơn, lịch hẹn hay hóa đơn, làm hỏng lịch sử.
- Nhân viên gọi được API chỉ dành cho admin (chặn ở backend, không chỉ ẩn nút).

## 3. Ràng buộc

- Giữ **NestJS**. **Bỏ hẳn mọi thứ liên quan đến MySQL** (chủ spa đã xác nhận, không cần chuyển dữ liệu):
  - Gỡ các gói `typeorm`, `@nestjs/typeorm`, `mysql2`.
  - Xóa toàn bộ file `*.entity.ts`, `be/database/schema.sql` (cả thư mục `be/database/`), `AdminKeyGuard` / `ADMIN_API_KEY`.
  - Bỏ các biến `DB_*` trong `be/.env.example`.
  - Sửa câu kiểm tra kết nối ở `health/db` và các đoạn nhắc MySQL trong `README.md`, `be/README.md`, `fe/src/pages/user/Home.tsx` (thông báo lỗi `bookingError`).
  - Kiểm tra sau cùng: tìm `mysql|typeorm|DB_HOST` trong repo (trừ `package-lock.json` đã sinh lại và thư mục `docs/`) không còn kết quả nào.
- **Prisma + Supabase Postgres:**
  - `DATABASE_URL` là chuỗi kết nối qua pooler của Supabase ở chế độ transaction (cổng 6543), dùng khi chạy.
  - `DIRECT_URL` là kết nối trực tiếp hoặc session (cổng 5432), dùng khi chạy migration.
  - Dùng bản Prisma ổn định mới nhất. `prisma` và `@prisma/client` phải cùng phiên bản. Lúc viết, npm đang lệch: `prisma@8.0.1` còn `@prisma/client@7.10.1`. Builder kiểm tra lại và theo hướng dẫn chính thức về cấu hình (`prisma.config.ts`, driver adapter).
- **Khóa bảng trên Supabase:** một migration SQL bật Row Level Security trên mọi bảng trong schema `public` và không tạo policy nào. Prisma kết nối bằng role `postgres` nên không bị RLS chặn.
- **Frontend** deploy trên Vercel (`fe/vercel.json`). **Backend** deploy thành một project Vercel riêng (thư mục gốc `be/`) và chạy dạng serverless, nên:
  - Không giữ trạng thái trong bộ nhớ: phiên đăng nhập và đếm số lần đăng nhập sai đều lưu trong database.
  - Việc chạy định kỳ do Vercel Cron gọi vào một endpoint có bảo vệ.
- **Cùng tên miền:** frontend gọi `/api/...`.
  - `fe/vercel.json` thêm rewrite `/api/:path*` → `<BE_URL>/api/:path*`, đặt trước rewrite SPA.
  - Vite dev thêm proxy `/api` → `http://localhost:3000`.
  - Backend dùng global prefix `api`.
  - Mục đích: cookie đăng nhập là cookie cùng trang (first-party), Safari không chặn.
  - `VITE_API_URL` vẫn dùng được để ghi đè địa chỉ.
- **Database để phát triển** *(quyết định của mình)*:
  - Dùng một project Supabase làm database dev. Chủ spa phải tạo project và điền `be/.env` trước khi kiểm tra được đợt 1.
  - Test tích hợp chạy trên cùng project nhưng ở schema Postgres riêng tên `test` (thêm `?schema=test` vào chuỗi kết nối), nên không tốn thêm project.
  - Trước khi chạy thật: tạo project production thứ hai (gói miễn phí cho 2 project), chạy migration và seed **không** có `--samples`.
- **Gói miễn phí:**
  - Supabase miễn phí tạm dừng project sau khoảng 7 ngày không có hoạt động. Vì vậy cron chạy hằng ngày (`POST /api/cron/daily`) sẽ truy vấn database để giữ project hoạt động, và cũng chính cron này chốt lương vào ngày 10.
  - Gói Hobby (miễn phí) của Vercel không cho dùng cho mục đích thương mại. Chủ spa tự quyết có nâng lên Vercel Pro hay không. Code không phụ thuộc vào gói nào.
- **Múi giờ** `Asia/Ho_Chi_Minh` cho mọi phép tính theo ngày: lịch hẹn, tháng lương, hạn quà, ngày 10.
- **Tiền** là số nguyên VND (Int), không có phần thập phân. Riêng tiền trừ nghỉ được làm tròn đến đồng.
- **Hai ngôn ngữ:** nội dung hiện cho khách có bản `vi` (bắt buộc) và `en` (không bắt buộc). Bản `en` trống thì frontend hiện `vi`.

## 4. Các cách đã cân nhắc

| Quyết định | Các phương án | Đã chọn | Lý do |
|---|---|---|---|
| Phạm vi | A. Chỉ làm backend, frontend giữ dữ liệu viết cứng · B. Làm backend và nối toàn bộ frontend, kể cả admin | **B** (chủ spa chọn) | Chỉ khi nối hết thì admin sửa gì trang khách mới đổi theo. |
| Đăng nhập | A. Tự làm trong NestJS: bảng `users`, mật khẩu scrypt, phiên lưu DB, cookie httpOnly · B. Supabase Auth, backend kiểm tra JWT của Supabase | **A** (chủ spa chọn) | Phần lớn tài khoản do admin tạo, nên để một nơi cho đơn giản. B làm người dùng nằm ở 2 nơi, admin phải tạo tài khoản qua admin API của Supabase, còn SMS OTP thì tốn phí. |
| Giảm giá VIP | Một mức chung · Chia hạng · Mức riêng từng người | **Chia hạng** (chủ spa chọn) | |
| Lên hạng | Tự động theo chi tiêu · Admin gán tay | **Admin gán tay** (chủ spa chọn) | |
| Gửi bảng lương | Chỉ trong tài khoản · Tài khoản + email · Tài khoản + thông báo đẩy | **Tài khoản + email** (mình chọn, chủ spa chưa phản đối) | Miễn phí, nhân viên nhận được dù không mở web. Đẩy thông báo lên iPhone phải cài web như ứng dụng. |
| Thông báo đặt lịch | Chỉ hiện lúc vừa có người đặt · Xoay vòng các lịch thật trong 48 giờ | **48 giờ** (mình chọn) | Lúc spa vắng vẫn có thông báo, và vẫn là lịch thật. |
| Nguồn đánh giá | A. Khách đã dùng dịch vụ hoặc mua hàng tự viết · B. Admin nhập tay · C. Để trống | **A** (chủ spa chọn) | Đánh giá chắc chắn từ khách thật, và khu đánh giá cùng số sao không bị trống. |
| Nơi chạy backend | Host luôn bật (Render, Railway, VPS) · Vercel serverless | **Vercel** (mình chọn) | Cùng chỗ với frontend, gói miễn phí đủ dùng, có Cron. |

## 5. Dữ liệu (Prisma schema)

Tên bảng và cột dạng `snake_case` (`@@map` / `@map`), model dạng PascalCase. Sản phẩm, dịch vụ và danh mục dùng **mã chữ (slug)** làm khóa chính để khớp frontend (`serum`, `facial`, `face`...). Các bảng còn lại dùng id số tự tăng, kèm **mã hiển thị** riêng.

- **User:**
  - `id`, `full_name`, `email?` (unique), `phone?` (unique, cần ít nhất một trong hai), `password_hash`.
  - `role` gồm `customer | staff | admin`, `status` gồm `active | locked`.
  - `tier_id?` (chỉ dùng cho customer, null nghĩa là hạng Thường), `must_change_password`.
  - `failed_logins`, `locked_until?`, `created_at`, `updated_at`.
- **StaffProfile** (1-1 với user có role staff, hoặc admin nếu admin cũng nhận khách): `user_id`, `specialty_vi`, `specialty_en?`, `bookable` (hiện ở bước chọn kỹ thuật viên), `base_salary`.
- **Session:** `id`, `user_id`, `token_hash` (sha256 của token ngẫu nhiên 32 byte), `expires_at`, `created_at`. Khóa tài khoản hoặc đổi mật khẩu thì xóa mọi phiên của người đó.
- **PasswordReset:** `user_id`, `token_hash`, `expires_at`, `used_at?`.
- **MemberTier:** `id`, `name`, `color`, `service_discount_percent`, `product_discount_percent`, `sort_order`, `active`. Dữ liệu ban đầu: Bạc 5%/3%, Vàng 10%/5%, Kim cương 15%/10%.
- **Category:** `id` (slug), `type` gồm `product | service`, `name_vi`, `name_en?`, `description?`, `active`, `created_at`.
- **Product:**
  - `id` (slug), `category_id`, `sku?`, `name_vi/en`, `description_vi/en`.
  - `price`, `old_price?`, `image`, `badge?` gồm `new | best | sale`.
  - `stock`, `low_stock_threshold`, `status` gồm `active | discontinued`, `deleted_at?`, `created_at`.
  - "Sắp hết hàng" được tính ra (`stock <= low_stock_threshold`), không lưu.
- **Service:**
  - `id` (slug), `category_id`, `name_vi/en`.
  - `short_vi/en`, `subtitle_vi/en`, `description_vi/en` (là phần `detail` ở trang Dịch vụ).
  - `price`, `duration_minutes`, `image`, `gallery` (mảng ảnh, là phần `secondary`), `keywords`.
  - `featured` (hiện ở khu ưu đãi trang chủ), `status` gồm `active | paused`, `deleted_at?`, `sort_order`.
- **Booking:**
  - `id`, `code` (`LS00001`...), `customer_id?`, `name`, `phone`, `service_id`, `service_name` (lưu lại tên lúc đặt), `staff_id?`.
  - `appointment_at`, `quoted_price` (giá dự kiến, đã trừ VIP hoặc mã nếu có), `coupon_code?`, `status` gồm `pending | confirmed | arrived | cancelled`, `note?`, `created_at`.
- **Order:**
  - `id`, `code` (`DH00001`...), `customer_id?`, `customer_name`, `phone`, `address`, `note?`, `gift_wrap`.
  - `payment_method` gồm `cod | bank | VietQR | MoMo | ZaloPay | VNPay`, `coupon_code?`.
  - `subtotal`, `discount`, `discount_source` gồm `none | vip | coupon`, `shipping_fee`, `total`.
  - `status` gồm `pending | shipping | delivered | cancelled`, `created_at`.
- **OrderItem:** `order_id`, `product_id`, `name` (tên lúc mua), `unit_price`, `quantity`, `is_gift` (quà VIP, giá 0).
- **StoreTransaction** (bán tại quầy):
  - `id`, `code` (`GD00001`...), `customer_id?`, `customer_label` ("Khách lẻ" khi không chọn khách), `staff_id`, `created_by`, `date`.
  - `subtotal`, `discount`, `discount_source` gồm `none | vip | manual`, `total`.
  - `payment` gồm `cash | transfer | card | ewallet`, `status` lấy theo các giá trị đang có ở `AdminTransactions`, `note?`.
- **StoreTransactionItem:** `transaction_id`, `product_id?` hoặc `service_id?` (đúng một trong hai), `name`, `unit_price`, `quantity`.
- **Promotion:**
  - `code` (unique), `name`, `target_type` gồm `order | product | service`, `product_id?`, `service_id?`.
  - `discount_mode` gồm `percent | amount`, `discount_value`, `starts_on`, `ends_on`.
  - `vip_only`, `active`, `uses` (tăng mỗi khi được áp dụng thành công).
- **Gift:** `id`, `name`, `description?`, `kind` gồm `product | service | other`, `product_id?`, `service_id?`, `expires_on`, `created_by`.
- **GiftGrant:**
  - `id`, `gift_id`, `user_id`, `status` gồm `available | used`.
  - `used_at?`, `used_order_id?`, `used_transaction_id?`, `used_by?`, `granted_by`, `created_at`.
  - Hết hạn được tính ra từ `expires_on`. Tặng cho cả một hạng thì tạo một grant cho mỗi khách đang ở hạng đó lúc tặng.
- **Review:**
  - `id`, `product_id?` hoặc `service_id?` (đúng một trong hai), `user_id`, `reviewer_name`, `stars` (1–5), `content`.
  - `order_id?` (khi đánh giá sản phẩm) hoặc `booking_id?` (khi đánh giá dịch vụ), dùng để xác minh đã mua hay đã dùng.
  - `reply?`, `replied_by?`, `status` gồm `published | hidden`, `created_at`.
  - Mỗi khách đánh giá một sản phẩm một lần cho mỗi đơn, và một dịch vụ một lần cho mỗi lịch hẹn: unique theo (user, product, order) và (user, service, booking).
- **InventoryMovement:** `product_id`, `type` gồm `in | out | adjust | sale | return`, `quantity`, `note?`, `ref?` (mã đơn hoặc hóa đơn), `created_by?`, `created_at`.
- **LeaveRequest:**
  - `id`, `staff_id`, `start_date`, `end_date`, `half_day?` gồm `morning | afternoon` (chỉ khi nghỉ 1 ngày).
  - `reason`, `status` gồm `pending | approved | rejected | cancelled`.
  - `decided_by?`, `decided_at?`, `reject_reason?`, `created_at`.
- **Payslip:**
  - `id`, `staff_id`, `month` (`YYYY-MM`), unique theo (staff, month).
  - `base_salary`, `standard_days`, `leave_days`, `leave_deduction`, `bonus_total`, `penalty_total`, `net` (các số được chụp lại lúc chốt).
  - `status` gồm `draft | finalized`, `finalized_at?`, `emailed_at?`, `revision` (tăng mỗi lần sửa sau khi đã chốt).
- **PayAdjustment:** `id`, `staff_id`, `month`, `type` gồm `bonus | penalty`, `amount`, `reason`, `created_by`, `created_at`.
- **Notification:** `id`, `user_id`, `type`, `title`, `body`, `link?`, `read_at?`, `created_at`.
- **Settings** (một dòng duy nhất):
  - Thông tin cửa hàng: tên, điện thoại, email, địa chỉ, giờ mở cửa, giờ đóng cửa, link Zalo.
  - Bán hàng: mốc miễn phí giao hàng (500.000đ), phí giao hàng (30.000đ), các khung giờ đặt lịch.
  - Lương: số công chuẩn mỗi tháng (26).
- **Sequence** cho mã hiển thị: dùng Postgres sequence, hoặc một bảng đếm cập nhật trong cùng transaction.

**Dữ liệu ban đầu (`prisma db seed`)**, chia làm 2 phần.

Phần chung, luôn chạy:
- Settings.
- 3 hạng thành viên.
- Danh mục:
  - Sản phẩm: `face`, `body`, `hair`, `wellness`, `gift`, tên Việt và Anh lấy từ `catalog.ts`.
  - Dịch vụ: `skin-service`, `relax-service`, `technology-service`, lấy từ trang admin Danh mục.
- 8 sản phẩm lấy từ `fe/src/catalog.ts`. Tồn kho lấy từ `AdminProducts`, `sku` dạng `SP001`...
- 5 dịch vụ khách đang thấy (`body`, `facial`, `acupressure`, `acne`, `headspa`):
  - Tên, mô tả, ảnh và từ khóa lấy từ `catalog.ts`.
  - **Giá và thời lượng lấy từ `pages/user/Booking.tsx`** *(quyết định của mình: trang Dịch vụ ghi giá khác, ví dụ 299.000đ so với 680.000đ. Mình lấy giá ở trang Đặt lịch vì đó là giá khách đặt thật. Admin sửa lại được.)*
  - `short`, `subtitle`, `detail` và `secondary` lấy từ `pages/user/Services.tsx` theo id trùng. Mục `massage` ở trang đó gắn vào `acupressure`.
- Danh mục dịch vụ được gắn như sau: facial và acne vào `skin-service`, còn body, acupressure và headspa vào `relax-service`.
- 2 kỹ thuật viên lấy từ `team.ts`, có thể đặt lịch.
- 1 tài khoản admin lấy từ biến `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`, bắt buộc đổi mật khẩu ở lần đăng nhập đầu.

Phần mẫu, chỉ chạy khi có `--samples` để dev và demo:
- Khuyến mãi lấy từ `AdminExtra`.
- Đơn hàng, lịch hẹn, đánh giá, người dùng mẫu lấy từ các trang admin.
- 10 dịch vụ ở `AdminServices` **không** được seed. Đó là dữ liệu demo, admin tự thêm nếu muốn.

## 6. Đăng nhập và phân quyền

- **Đăng nhập** bằng email hoặc số điện thoại cùng mật khẩu (scrypt, giữ định dạng `scrypt$salt$hash` đang có).
  - Thành công thì tạo Session và đặt cookie `anhtho_session`: httpOnly, Secure (khi chạy production), SameSite=Lax, Path=/, sống 30 ngày nếu chọn "ghi nhớ", không thì 12 giờ.
  - Sai 5 lần liên tiếp thì khóa tài khoản 15 phút.
- **Chống CSRF:** mọi request thay đổi dữ liệu phải có `Content-Type: application/json` (hoặc multipart khi tải ảnh, kèm header `X-Requested-With`). Nhờ cùng tên miền và SameSite=Lax nên chừng đó là đủ.
- **Guard ở backend:**
  - `@Public()` cho API công khai.
  - `@Roles('customer'|'staff'|'admin')` cho API cần quyền.
  - Admin có mọi quyền của staff.
  - Tài khoản bị khóa thì bị từ chối ngay, vì phiên được kiểm tra trong database mỗi request.
- **Các trang đăng nhập:**
  - `/login`: trang đang có, nay được nối thật. Khách và cả nhân viên, admin đều đăng nhập ở đây được. Khách đăng nhập xong về `/account`.
  - `/admin/login`: trang mới, dùng giao diện admin.
  - Đăng nhập bằng role admin thì vào `/admin`, role staff thì vào `/staff`, role customer thì báo "Tài khoản không có quyền quản trị".
- **Chặn trang ở frontend:**
  - `/admin/*` (trừ `/admin/login`) cần role admin. Staff vào thì bị chuyển sang `/staff`.
  - `/staff/*` cần role staff hoặc admin.
  - Chưa đăng nhập thì chuyển về `/admin/login?next=...`.
  - Lớp chặn này chỉ để dễ dùng. Lớp bảo vệ thật nằm ở guard backend.
- **Đăng ký** (`/register`, `POST /api/auth/register`): giữ nguyên dữ liệu frontend đang gửi. Tài khoản tạo ra có role customer, không hạng.
- **Quên mật khẩu:**
  - Khách: nhập email, nhận link đặt lại có hạn 30 phút qua Gmail SMTP. Nếu email không có trong hệ thống vẫn trả lời giống hệt, để không lộ email nào đã đăng ký.
  - Nhân viên và admin: admin bấm "Đặt lại mật khẩu", hệ thống tạo mật khẩu tạm và bắt đổi ở lần đăng nhập sau.
- **Đổi mật khẩu:** có ở trang tài khoản của mọi role.

## 7. Trang khách (nối dữ liệu)

- **Tải dữ liệu khi mở web:**
  - Frontend gọi `GET /api/public/bootstrap` một lần trước khi hiện trang. Request trả về danh mục, sản phẩm và dịch vụ đang bán, settings, danh sách kỹ thuật viên có thể đặt lịch, và người dùng hiện tại (nếu đã đăng nhập, kèm hạng).
  - Dữ liệu được giữ trong một store của frontend, thay cho các mảng viết cứng trong `catalog.ts`, `team.ts`, `commerce.ts` và trong các trang. `App.tsx`, `bag.ts`, Navbar search, `ProductDetail`, `Checkout` đều đọc từ store này.
  - Nếu request lỗi: hiện màn hình "Không tải được dữ liệu" kèm nút thử lại. **Không** quay về dữ liệu viết cứng.
- **Trang chủ, Dịch vụ, Sản phẩm, Chi tiết sản phẩm:** hiện dữ liệu từ store.
  - Khu ưu đãi trang chủ hiện các dịch vụ có `featured = true`.
  - Footer và nút Zalo lấy thông tin từ settings (không còn lấy `VITE_*`).
  - Khu đánh giá trang chủ hiện các đánh giá `published` có từ 4 sao, mới nhất trước. Không có đánh giá nào thì ẩn khu này.
  - Điểm sao và số lượt đánh giá của sản phẩm được tính từ đánh giá thật. Chưa có đánh giá thì không hiện sao. *(Quyết định của mình.)*
- **Giá VIP:** khách đang đăng nhập có hạng thì thấy "Giá VIP" bên cạnh giá gốc trên thẻ sản phẩm, dịch vụ, giỏ hàng, bước đặt lịch và thanh toán.
- **Đặt lịch** (trang chủ và `/booking`):
  - Vẫn gọi `POST /api/bookings` với dữ liệu như cũ, thêm `serviceId` và `staffId?`.
  - Nếu khách đã đăng nhập: tự điền tên và số điện thoại, lịch được gắn với tài khoản.
  - Backend từ chối nếu kỹ thuật viên đã chọn đã có lịch không bị hủy trùng giờ đó, hoặc có đơn nghỉ đã duyệt trùng ngày. Bước chọn kỹ thuật viên ẩn những người nghỉ hôm đó. *(Quyết định của mình.)*
  - Khung giờ lấy từ settings.
- **Giỏ hàng và thanh toán:**
  - Mã giảm giá không còn đọc từ localStorage. Giỏ gọi `POST /api/orders/quote` để xem trước và kiểm tra mã.
  - Thanh toán gọi `POST /api/orders` với đúng dữ liệu trang thanh toán đang gửi (`contact, payment, gift, coupon, items[{id, quantity}]`), thêm `giftGrantIds?`. Backend trả về `{ orderCode, total }`.
  - **Backend tự tính lại mọi khoản** theo quy tắc ở mục 9.
  - Trừ tồn kho trong cùng transaction. Hết hàng thì báo lỗi rõ là sản phẩm nào.
  - Đường gửi đơn qua Zalo khi không cấu hình địa chỉ thanh toán được bỏ. Thanh toán luôn đi qua backend.
- **`/account`** (trang mới, chỉ cho khách):
  - Thông tin cá nhân và đổi mật khẩu.
  - Hạng hiện tại và mức giảm.
  - **"Quà của tôi"**: quà còn dùng được, đã dùng, đã hết hạn. Quà sản phẩm có nút "Dùng cho đơn tiếp theo" để thêm vào giỏ dưới dạng quà 0đ. Quà dịch vụ hoặc quà khác ghi "Dùng tại spa".
  - Thông báo của tôi.
  - **Viết đánh giá:**
    - Mục này liệt kê các sản phẩm trong đơn "Đã giao" và các dịch vụ trong lịch "Đã đến" của khách mà khách chưa đánh giá.
    - Khách chọn số sao (1–5) và viết nội dung (10–1000 ký tự). Đánh giá được đăng ngay (`published`), admin ẩn được nếu không phù hợp.
    - Backend kiểm tra lại đúng là khách đó đã mua hoặc đã dùng. Không tin dữ liệu trình duyệt gửi lên.
    - Lịch hẹn hay đơn hàng không gắn với tài khoản (đặt khi chưa đăng nhập) thì không đánh giá được. *(Quyết định của mình: muốn nhận lại lịch hay đơn cũ theo số điện thoại thì cần xác minh số điện thoại, việc này nằm ngoài phạm vi.)*

## 8. Khu admin (`/admin`) và khu nhân viên (`/staff`)

Cả hai khu dùng chung `AdminShell`. Menu được dựng theo role. Chuông thông báo đã có sẵn trong shell nay đọc bảng Notification.

**Admin**, gồm 12 trang hiện có (nối database) và các trang mới:

| Trang | Thay đổi |
|---|---|
| Tổng quan | Số liệu thật theo kỳ đã chọn: doanh thu online (đơn đã giao), doanh thu tại quầy (hóa đơn hoàn thành), số đơn, số lịch hôm nay, khách mới. Biểu đồ 7 ngày. Đơn, lịch và giao dịch gần đây. |
| **Tài khoản & phân quyền** (thay trang "Người dùng") | Tạo, sửa, khóa, mở khóa tài khoản. Đặt role (Khách hàng / Nhân viên / Quản trị viên). Gán hạng cho khách. Đặt lại mật khẩu. Với nhân viên: chuyên môn, có thể đặt lịch, lương cơ bản. Xem tổng chi tiêu của khách. Admin không tự hạ quyền hay khóa chính mình. Phải luôn còn ít nhất 1 admin đang hoạt động. |
| Sản phẩm, Dịch vụ, Danh mục | CRUD với ô vi và en, tải ảnh lên Supabase Storage. "Xóa" một mục đã có trong lịch sử thì chỉ đặt `deleted_at`, ẩn khỏi web. Mục chưa dùng thì xóa hẳn. Không xóa danh mục còn mục liên kết, phải ẩn hoặc chuyển mục trước. |
| Đơn hàng | Danh sách, chi tiết, đổi trạng thái. Hủy thì cộng lại tồn kho và trả lại quà VIP đã dùng. |
| Đặt lịch | Danh sách, lịch tháng, đổi trạng thái, gán hoặc đổi kỹ thuật viên, tạo lịch cho khách gọi điện. |
| Khuyến mãi | CRUD theo đúng các trường hiện có, thêm ô "Chỉ dành cho VIP". |
| **Quà tặng VIP** (mới) | Tạo quà và tặng cho một khách hoặc cả một hạng. Xem quà đã tặng và trạng thái. |
| Kho hàng | Tồn kho từ bảng sản phẩm, nhập, xuất, điều chỉnh (ghi InventoryMovement), lịch sử. |
| Đánh giá | Trả lời, ẩn hoặc hiện. |
| Giao dịch tại cửa hàng | Ghi hóa đơn tại quầy vào database: chọn khách (tự áp giảm VIP), nhân viên, dịch vụ và sản phẩm (trừ tồn kho), giảm giá tay, đánh dấu quà VIP đã dùng. |
| Cài đặt | Thông tin cửa hàng, giờ mở cửa, khung giờ đặt lịch, phí giao hàng, công chuẩn. Có thêm phần **Hạng thành viên** (CRUD hạng). |
| **Nghỉ phép & Lương** (mới) | Tab *Đơn xin nghỉ*: duyệt hoặc từ chối kèm lý do; khi duyệt, cảnh báo nếu nhân viên có lịch hẹn trong những ngày nghỉ. Tab *Bảng lương*: chọn tháng, xem mọi nhân viên, sửa lương cơ bản, thêm hoặc xóa thưởng, phạt kèm lý do, nút "Chốt & gửi". |

**Nhân viên** (`/staff`):

| Trang | Quyền |
|---|---|
| Tổng quan ca | Lịch hôm nay, đơn chờ xử lý, sản phẩm sắp hết. Không có số liệu doanh thu. |
| Lịch của tôi (mới) | Các lịch hẹn được giao cho chính mình, xem theo ngày hoặc tuần. |
| Đặt lịch | Như admin: xem tất cả, đổi trạng thái, gán kỹ thuật viên, tạo lịch. |
| Bán tại quầy | Như admin. |
| Đơn hàng | Xem, đổi trạng thái. Không xóa. |
| Kho hàng | Xem, nhập, xuất kho. Không sửa giá hay thông tin sản phẩm. |
| Đánh giá | Trả lời. Không ẩn hay hiện. |
| Khách hàng (mới) | Tra cứu khách: hạng, quà còn lại, lịch sử lịch hẹn, đơn hàng và hóa đơn. Chỉ xem. |
| Tài khoản của tôi | Đổi mật khẩu. **Xin nghỉ** (chọn ngày hoặc khoảng ngày, cả ngày hoặc nửa ngày, lý do; hủy được khi còn chờ duyệt). **Lịch sử nghỉ theo tháng** kèm trạng thái ("Thành công" nghĩa là đã duyệt). **Lương:** bảng lương tháng đã chốt và bảng nháp của tháng hiện tại. |

Nhân viên **không** truy cập được: tài khoản và phân quyền, sửa sản phẩm, dịch vụ, danh mục, giá, khuyến mãi, quà tặng, cài đặt, doanh thu, lương của người khác. Backend chặn những thứ này.

## 9. Quy tắc tính tiền (backend, tách thành hàm thuần để viết unit test)

1. Giá dòng = `unit_price × quantity`. Quà VIP có giá 0 và không được giảm thêm.
2. **Giảm VIP** = với mỗi dòng: `round(dòng × % của hạng theo loại sản phẩm hoặc dịch vụ)`.
3. **Giảm theo mã:**
   - Mã phải đang bật, hôm nay nằm trong khoảng `starts_on`–`ends_on`, và nếu `vip_only` thì khách phải có hạng.
   - `order` tính trên toàn bộ tạm tính. `product` hoặc `service` chỉ tính trên các dòng của mục đó.
   - `percent` thì làm tròn. `amount` thì không vượt quá phần được giảm.
4. **Không cộng dồn:** `discount = max(giảm VIP, giảm theo mã)`. Lưu lại `discount_source`. Nếu mã không thắng thì không tăng `uses` của mã.
5. **Phí giao hàng** (chỉ đơn online): 0 nếu `subtotal − discount >= mốc miễn phí`, không thì bằng phí trong settings. *(Frontend hiện so sánh `subtotal` trước khi giảm. Mình đổi sang so sau khi giảm để khách không lợi dụng được. Đây là quyết định của mình.)*
6. **Tổng** = `subtotal − discount + shipping`, không bao giờ âm.
7. **Bán tại quầy:**
   - Có ô nhập mã giảm giá. Mã loại `order`, `product` hoặc `service` đều dùng được ở đây.
   - Giảm giá tay (số tiền hoặc %), giảm VIP và giảm theo mã không cộng dồn. Lấy mức lớn nhất, trừ khi admin hoặc nhân viên chọn "dùng giảm tay".
   - `uses` của mã chỉ tăng khi mã thắng.
8. **Mã giảm giá cho dịch vụ khi đặt lịch** *(quyết định của mình)*:
   - Form đặt lịch có ô mã (không bắt buộc). Backend kiểm tra mã: chỉ chấp nhận mã `service` của đúng dịch vụ đó, hoặc mã `order`, kèm điều kiện `vip_only`.
   - `quoted_price` = giá đã trừ mức giảm lớn hơn giữa VIP và mã. Mã được lưu trong `Booking.coupon_code` (cột mới) và hiện trong chi tiết lịch hẹn ở admin.
   - Đặt lịch **không** làm tăng `uses`, vì khách chưa trả tiền. Mã chỉ được tính là đã dùng khi nhân viên nhập nó ở bán tại quầy.

## 10. Nghỉ phép và lương

- **Số ngày nghỉ của một đơn:** mỗi ngày trong khoảng tính 1 công, nghỉ nửa ngày tính 0,5. Đơn kéo qua 2 tháng thì chia ngày theo từng tháng.
- **Ngày được xin nghỉ:** từ ngày 1 của tháng hiện tại trở đi, nên xin bù cho ngày đã nghỉ trong tháng được. Không xin cho những tháng đã chốt lương.
- **Chỉ đơn `approved` mới bị trừ lương.**
- **Công thức:** `leave_deduction = round(base_salary / standard_days × leave_days)`. `net = base_salary − leave_deduction + bonus_total − penalty_total` (có thể âm, kèm cảnh báo trong bảng của admin).
- **Bảng tháng hiện tại** được tính khi có người xem (dạng nháp) từ dữ liệu đang có. Thưởng và phạt được thêm vào bất kỳ tháng nào chưa chốt, và cả tháng đã chốt (xem bên dưới).
- **Chốt lương ngày 10, lúc 08:00 giờ Việt Nam (01:00 UTC):**
  - Vercel Cron gọi `POST /api/cron/payroll`, xác thực bằng header `Authorization: Bearer ${CRON_SECRET}`.
  - Endpoint chốt tháng trước cho mọi nhân viên đang hoạt động hoặc có lương cơ bản trong tháng đó: tạo hoặc cập nhật Payslip `finalized`, chụp lại các số.
  - Sau đó tạo Notification "Bảng lương tháng MM/YYYY", và gửi email nếu nhân viên có email.
  - Chạy lại nhiều lần không sao: tháng đã chốt thì bỏ qua.
  - Admin có nút "Chốt & gửi" cho một tháng bất kỳ đã kết thúc, phòng khi cron không chạy.
- **Sửa sau khi đã chốt:**
  - Thêm thưởng hoặc phạt, đổi lương cơ bản của tháng đó, hoặc duyệt hay hủy đơn nghỉ thuộc tháng đó đều được.
  - Hệ thống tính lại, tăng `revision`, rồi gửi lại thông báo và email có tiêu đề "đã điều chỉnh".
- **Admin ghi nghỉ thay nhân viên** *(quyết định của mình)*:
  - Dùng khi nhân viên nghỉ mà không xin. Admin tạo đơn nghỉ cho nhân viên vào ngày bất kỳ, đơn được duyệt ngay và ghi chú "Admin ghi nhận".
  - Nếu ngày đó thuộc tháng đã chốt thì áp dụng quy tắc sửa sau khi chốt.
  - Muốn phạt thêm thì admin thêm khoản phạt riêng.
- **Bản tổng hợp cho admin** *(quyết định của mình)*: ngày 10, ngoài bảng lương gửi từng nhân viên, mọi admin nhận thêm thông báo và email "Tổng kết lương tháng MM/YYYY". Bản này là một bảng gồm mọi nhân viên: lương cơ bản, trừ nghỉ, thưởng, phạt, thực nhận và tổng cộng.
- **Lương cơ bản** lấy theo StaffProfile tại thời điểm chốt. Admin muốn đổi cho riêng một tháng thì sửa trong bảng lương của tháng đó.
- **Email:** gửi bằng Nodemailer qua Gmail SMTP (`GMAIL_USER`, `GMAIL_APP_PASSWORD`). Nội dung giống thẻ lương trên web. Gửi lỗi thì ghi log và để `emailed_at` trống, admin bấm gửi lại được.

## 11. Thông báo "có người vừa đặt lịch"

- **API:** `GET /api/public/activity/recent` (công khai) trả về tối đa 10 sự kiện trong 48 giờ gần nhất, trừ lịch hoặc đơn đã hủy.
  - Sự kiện gồm cả **lịch hẹn và đơn hàng**, vì yêu cầu ban đầu là "có người đặt đơn". *(Quyết định của mình.)*
  - Mỗi sự kiện chỉ gồm `{ kind: 'booking'|'order', firstName|null, itemName_vi, itemName_en, extraCount, createdAt }`.
  - Với đơn hàng, `itemName` là sản phẩm đầu tiên trong đơn và `extraCount` là số sản phẩm còn lại.
  - `firstName` là chữ cuối trong họ tên, **và chỉ có khi lịch đã được xác nhận hoặc khách đã đến (đơn hàng: đang giao hoặc đã giao)**. Lịch hay đơn còn chờ thì `firstName = null` và web hiện "Một khách". Như vậy tên rác hay tên tục do ai đó gõ bừa không bao giờ hiện cho người khác.
  - Không trả số điện thoại, mã lịch hay đơn, kỹ thuật viên, địa chỉ.
- **Hiện thông báo:** một component hiện trên mọi trang khách, không hiện ở `/admin`, `/staff`, `/login`, `/account`.
  - Gọi API khi mở trang, sau đó cứ 30 giây gọi lại.
  - Mỗi thẻ hiện khoảng 6 giây, các thẻ cách nhau khoảng 20 giây, mỗi lần vào web tối đa 5 thẻ. Lịch mới xuất hiện thì được ưu tiên hiện.
  - Nút × tắt thông báo cho cả phiên truy cập (sessionStorage).
  - Tôn trọng cài đặt `prefers-reduced-motion`.
- **Vị trí:** góc dưới bên trái, không che nút Zalo. Trên điện thoại thẻ thu gọn.
- **Nội dung:** "**Lan** vừa đặt lịch *Gội đầu thư giãn* · 5 phút trước" hoặc "**Một khách** vừa đặt mua *Serum phục hồi da* và 1 sản phẩm khác · 12 phút trước", theo ngôn ngữ đang chọn.

## 11b. Sự kiện tạo thông báo trong hệ thống *(quyết định của mình)*

| Sự kiện | Ai nhận |
|---|---|
| Lịch hẹn mới | Admin và nhân viên. Admin có công tắc "Thông báo khi có lịch hẹn mới" ở Cài đặt để tắt. Kỹ thuật viên được chọn cũng nhận. |
| Đơn hàng mới | Admin và nhân viên |
| Sản phẩm xuống dưới ngưỡng tồn | Admin và nhân viên. Admin có công tắc "Cảnh báo sắp hết hàng" ở Cài đặt. |
| Đơn xin nghỉ mới | Admin |
| Đơn nghỉ được duyệt hoặc từ chối | Nhân viên đã xin |
| Bảng lương đã chốt hoặc đã điều chỉnh | Nhân viên đó, và admin nhận bản tổng hợp |
| Lịch hẹn được xác nhận hoặc bị hủy | Khách (nếu lịch gắn với tài khoản) |
| Đơn hàng đổi trạng thái | Khách (nếu đơn gắn với tài khoản) |
| Nhận quà VIP, được gán hoặc đổi hạng | Khách |
| Đánh giá mới | Admin và nhân viên |
| Đánh giá được spa trả lời | Khách đã viết đánh giá đó |

## 12. API (tóm tắt, chi tiết để builder quyết)

Mọi đường dẫn có tiền tố `/api`.
- **Public:** `GET public/bootstrap`, `GET public/bookings/recent`, `POST bookings`, `POST orders/quote`, `POST orders`.
- **Auth:** `POST auth/register|login|logout|forgot|reset`, `GET auth/me`, `POST auth/change-password`.
- **Khách:** `GET me/gifts`, `GET me/notifications`, `POST me/notifications/read`, `GET me/reviewable`, `POST me/reviews`.
- **Staff + admin:** bookings, orders (xem, đổi trạng thái), store-transactions, inventory, reviews (trả lời), customers (xem), `me/leave-requests`, `me/payslips`.
- **Chỉ admin:** users, tiers, categories, products, services, promotions, gifts, settings, uploads, dashboard, leave-requests (duyệt), payroll.
- **Cron:** `POST cron/payroll`.
- Lỗi kiểm tra dữ liệu trả `{ message }` bằng tiếng Việt, giống định dạng frontend đang đọc.

## 13. Những gì chủ spa cần chuẩn bị

1. Tạo project Supabase.
   - Chép 2 chuỗi kết nối (pooler 6543 và direct 5432) vào `be/.env` dưới tên `DATABASE_URL` và `DIRECT_URL`.
   - Chép `SUPABASE_URL` và `SUPABASE_SERVICE_ROLE_KEY` vào `be/.env` (dùng để tải ảnh).
   - Bucket ảnh do script setup tự tạo.
2. Gmail của spa: bật xác minh 2 bước, tạo "Mật khẩu ứng dụng", rồi điền `GMAIL_USER` và `GMAIL_APP_PASSWORD`.
3. Điền `SEED_ADMIN_EMAIL` và `SEED_ADMIN_PASSWORD` cho tài khoản admin đầu tiên.
4. Khi deploy:
   - Tạo project Vercel thứ hai cho `be/` và điền các biến trên cùng `CRON_SECRET`.
   - Đặt địa chỉ backend vào rewrite trong `fe/vercel.json`.

Không ai cần gửi các khóa này qua chat.

## 14. Thứ tự làm (mỗi đợt chạy được và kiểm tra được)

1. **Nền tảng:**
   - Prisma schema, migration, migration khóa RLS, seed.
   - Đăng nhập, đăng xuất, đăng ký, quên mật khẩu, guard.
   - `/admin/login`, trang Tài khoản & phân quyền, chặn trang theo role.
   - Proxy và rewrite `/api`.
2. **Nối dữ liệu:**
   - bootstrap và store ở frontend, các trang khách, đặt lịch, đơn hàng và tính tiền, `/account`, hạng, quà.
   - Toàn bộ trang admin.
3. **Khu nhân viên** `/staff`.
4. **Nghỉ phép và lương:** đơn nghỉ, bảng lương, cron, email, thông báo.
5. **Thông báo có người đặt lịch.**

## 15. Để builder tự quyết

- Cấu trúc module NestJS, tên route chi tiết, cách kiểm tra dữ liệu đầu vào (giữ kiểu kiểm tra tay như hiện tại hoặc dùng thư viện).
- Cách viết store ở frontend (hook dùng `useSyncExternalStore` giống `bag.ts`, hoặc cách khác), miễn không thêm framework lớn.
- Cách test: hàm tính tiền và tính lương tách thuần và có unit test. Test tích hợp chạy với một database Supabase riêng cho test (`TEST_DATABASE_URL`). Máy hiện không có Postgres hay Docker.
- Chi tiết giao diện các trang hoặc phần mới, theo đúng phong cách CSS admin và khách đang có.
- Tạo bucket Storage bằng script hay hướng dẫn tạo tay.
