# Đợt 1 — Nền tảng: Prisma + Supabase, đăng nhập, phân quyền — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay MySQL/TypeORM bằng Prisma + Postgres, có đủ schema của cả dự án (đã khóa RLS) và dữ liệu ban đầu lấy từ frontend. Thêm đăng nhập bằng cookie, phân quyền khách / nhân viên / quản trị, trang `/admin/login`, trang "Tài khoản & phân quyền" và chặn trang theo role ở frontend.

**Architecture:**
- **Backend:** NestJS 11 với global prefix `/api`. Prisma 7.10.1 dùng driver adapter `@prisma/adapter-pg`.
- **Phiên đăng nhập:** lưu trong bảng `sessions`, cookie httpOnly `anhtho_session`.
- **Guard toàn cục:** mặc định mọi route đều cần đăng nhập, trừ route có `@Public()`. `@Roles()` kiểm tra quyền.
- **Frontend:** gọi `/api` cùng tên miền (Vite proxy ở dev). Khi mở web, frontend tải phiên đăng nhập trước khi render, rồi quyết định chuyển hướng bằng một hàm thuần `accessFor()`.
- **Database khi dev và test:** chạy local bằng `prisma dev` (Postgres trên máy, không cần Docker). Test chạy trong schema `test`. Supabase chỉ cần ở Task 10.

**Tech Stack:** NestJS 11, Prisma 7.10.1 (`prisma`, `@prisma/client`, `@prisma/adapter-pg`), Postgres (Supabase), cookie-parser, nodemailer, Jest + supertest; React 19 + Vite 8, Vitest 5.

**Spec:** `docs/superpowers/specs/2026-12-23-supabase-backend-roles-payroll-design.md` (mục 3, 5, 6, 8 "Tài khoản & phân quyền", 13, 14-đợt 1)

**Khoảng trống đã biết sau đợt 1:** form đặt lịch ở trang chủ và `/booking` vẫn gọi `/bookings` cũ, nên sẽ báo lỗi cho đến đợt 2. Hiện production cũng đang gọi `localhost:3000`, tức là vốn đã lỗi. Rewrite `/api` trong `fe/vercel.json` và cấu hình deploy backend được làm lúc deploy, sau khi có URL backend thật, vì để URL đoán sẵn trong cấu hình production còn nguy hiểm hơn.

## Global Constraints

- Ghim chính xác phiên bản: `prisma@7.10.1`, `@prisma/client@7.10.1`, `@prisma/adapter-pg@7.10.1`. Không dùng Prisma 8.
- **Không chạy `prisma init`.** Lệnh này sinh thêm các thư mục `.claude/`, `.agents/`, `.windsurf/` không mong muốn.
- Mọi route backend có tiền tố `/api`. Lỗi trả về `{ message: string }` bằng tiếng Việt.
- Tiền là `Int` VND. Múi giờ nghiệp vụ là `Asia/Ho_Chi_Minh`.
- Role gồm `customer | staff | admin`. Admin có mọi quyền của staff.
- **Cookie:** tên `anhtho_session`, httpOnly, SameSite=Lax, Path=/, Secure khi `NODE_ENV=production`. Sống 30 ngày nếu chọn ghi nhớ, không thì 12 giờ.
- **Khóa khi đăng nhập sai:** sai 5 lần liên tiếp thì khóa 15 phút.
- **Mật khẩu:** tối thiểu 8 ký tự. Lưu dạng `scrypt$<saltHex>$<keyHex>` với salt 16 byte và keylen 64, giống `be/src/auth/auth.service.ts` hiện tại.
- **Token đặt lại mật khẩu** sống 30 phút. Mỗi người dùng chỉ được gửi tối đa 1 email trong 60 giây.
- **RLS:** mọi bảng trong schema phải bật Row Level Security và không có policy nào. Mọi migration sau này phải kết thúc bằng khối SQL RLS ở Task 1.
- Không còn chữ `mysql`, `typeorm` hay `DB_HOST` trong repo, trừ `package-lock.json` (đã sinh lại) và thư mục `docs/`.
- Không commit `be/.env`. File `be/.env.test` được commit vì chỉ chứa thông tin của Postgres local, không bí mật.
- Chữ trên giao diện bằng tiếng Việt, giữ class CSS và phong cách hiện có.

## Review Focus

1. **Số điện thoại gõ khác kiểu** (`0987 654 321`, `0987.654.321`, `+84 987 654 321`) phải là cùng một tài khoản khi đăng ký, đăng nhập và kiểm tra trùng. Test thuộc Task 2 và Task 4.
2. **`?next=` dùng để chuyển hướng ra ngoài** (`//evil.com`, `https://evil.com`, `/\evil.com`) phải bị bỏ qua, người dùng về trang mặc định của role. Test thuộc Task 7.
3. **Tài khoản bị khóa hoặc bị hạ quyền khi đang đăng nhập** thì request kế tiếp phải bị từ chối ngay. Test thuộc Task 4 và Task 6.
4. **Lần đầu đăng nhập bằng mật khẩu tạm** phải bắt đổi mật khẩu, nhưng không được chuyển hướng vòng vòng giữa `/admin` và `/admin/login`. Test thuộc Task 7.
5. **Hai admin khóa nhau cùng lúc** thì vẫn phải còn ít nhất 1 admin đang hoạt động. Test thuộc Task 6.

---

### Task 1: Gỡ MySQL, dựng Prisma + schema đầy đủ + RLS + bộ test e2e

**Files:**
- Delete: `be/database/` (cả thư mục), `be/src/bookings/`, `be/src/catalog/`, `be/src/orders/`, `be/src/common/admin-key.guard.ts`, `be/src/auth/` (viết lại ở Task 4), `be/test/app.e2e-spec.ts`
- Create: `be/prisma.config.ts`, `be/prisma/schema.prisma`, `be/prisma/migrations/migration_lock.toml`, `be/prisma/migrations/20261223000000_init/migration.sql`, `be/prisma/migrations/20261223000100_enable_rls/migration.sql`, `be/src/prisma/prisma.service.ts`, `be/src/prisma/prisma.module.ts`, `be/src/app.setup.ts`, `be/.env.test`, `be/test/load-env.ts`, `be/test/global-setup.ts`, `be/test/helpers.ts`, `be/test/health.e2e-spec.ts`
- Modify: `be/package.json`, `be/tsconfig.build.json`, `be/test/jest-e2e.json`, `be/src/app.module.ts`, `be/src/app.controller.ts`, `be/src/main.ts`, `be/.env.example`, `.gitignore`

**Interfaces:**
- Produces:
  - `PrismaService` (extends `PrismaClient`), toàn cục qua `PrismaModule` (`@Global()`).
  - `createPrismaClient(): PrismaClient` trong `src/prisma/prisma.service.ts`, đọc `DATABASE_URL` và `DATABASE_SCHEMA`.
  - `configureApp(app: INestApplication): void` trong `src/app.setup.ts`: đặt `setGlobalPrefix('api')`, gắn `cookieParser()`, và bật CORS chỉ khi có `FE_ORIGIN` (kèm `credentials: true`).
  - Test helpers trong `be/test/helpers.ts`:
    - `createTestApp(opts?: { controllers?: Type[] }): Promise<{ app: INestApplication; prisma: PrismaService }>`. Task 5 mở rộng hàm này để trả thêm `mail: FakeMail`.
    - `resetData(prisma): Promise<void>`: TRUNCATE mọi bảng trong `current_schema()` trừ `_prisma_migrations`, với `RESTART IDENTITY CASCADE`.
  - Model và enum Prisma đúng như schema bên dưới, các phase sau dùng nguyên.

- [ ] **Step 1: Gỡ TypeORM/MySQL và cài Prisma**

```bash
cd be
npm uninstall typeorm @nestjs/typeorm mysql2
npm i @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1 dotenv cookie-parser nodemailer
npm i -D prisma@7.10.1 tsx @types/cookie-parser @types/nodemailer
```
Xóa các file và thư mục ở mục Delete.

Thêm vào `be/package.json` scripts:
- `"postinstall": "prisma generate"`
- `"db:local": "prisma dev -n anhtho-spa --detach --db-port 51214 --shadow-db-port 51215"`
- `"db:migrate": "prisma migrate deploy"`
- `"db:seed": "prisma db seed"`
- `"db:seed:samples": "prisma db seed -- --samples"`
- `"test:e2e": "jest --config ./test/jest-e2e.json --runInBand"`

Thêm `be/src/generated/` vào `.gitignore` gốc. Thêm `"prisma"` và `"prisma.config.ts"` vào `exclude` của `be/tsconfig.build.json` để `dist/main.js` giữ nguyên vị trí.

- [ ] **Step 2: Viết `be/prisma.config.ts`**

```ts
import 'dotenv/config'
import { defineConfig } from 'prisma/config'
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  datasource: { url: process.env.DIRECT_URL ?? process.env.DATABASE_URL },
})
```

- [ ] **Step 3: Viết `be/prisma/schema.prisma`**

Phần đầu file:
```prisma
generator client {
  provider     = "prisma-client"
  output       = "../src/generated/prisma"
  moduleFormat = "cjs"
}
datasource db {
  provider = "postgresql"
}
```

Các enum (mỗi giá trị nằm trên một dòng riêng):

| Enum | Giá trị |
|---|---|
| Role | customer, staff, admin |
| AccountStatus | active, locked |
| CategoryType | product, service |
| ProductBadge | new, best, sale |
| ProductStatus | active, discontinued |
| ServiceStatus | active, paused |
| BookingStatus | pending, confirmed, arrived, cancelled |
| OrderStatus | pending, shipping, delivered, cancelled |
| OrderPayment | cod, bank, VietQR, MoMo, ZaloPay, VNPay |
| DiscountSource | none, vip, coupon, manual |
| StorePayment | cash, transfer, card, ewallet |
| StoreStatus | completed, awaiting_payment, cancelled |
| PromotionTarget | order, product, service |
| DiscountMode | percent, amount |
| GiftKind | product, service, other |
| GiftGrantStatus | available, used |
| ReviewStatus | published, hidden |
| MovementType | stock_in, stock_out, adjust, sale, restock |
| LeaveStatus | pending, approved, rejected, cancelled |
| HalfDay | morning, afternoon |
| PayslipStatus | draft, finalized |
| AdjustmentType | bonus, penalty |

Các model dưới đây là hợp đồng dữ liệu cho mọi đợt sau. Quy ước chung:
- Mọi cột nhiều chữ có `@map` sang tên `snake_case`.
- Mọi model có `@@map` sang tên bảng số nhiều đặt trong ngoặc.
- `createdAt DateTime @default(now()) @map("created_at")` ở mọi model có ghi "created".
- Các cột "ai đã làm" (`...ById`) là `Int` thuần, không có relation, vì người dùng không bao giờ bị xóa, chỉ bị khóa.
- Mã hiển thị (`LS00012`, `DH00012`, `GD00012`) **không lưu trong DB**. Mã được suy ra từ `id` (`prefix + id` đệm cho đủ 5 chữ số, xem `displayCode` ở các đợt sau).

```prisma
model User {             // users
  id Int @id @default(autoincrement())
  fullName String; email String? @unique; phone String? @unique; passwordHash String
  role Role @default(customer); status AccountStatus @default(active)
  tierId Int?; tier MemberTier? @relation(fields: [tierId], references: [id], onDelete: SetNull)
  mustChangePassword Boolean @default(false); failedLogins Int @default(0); lockedUntil DateTime?
  createdAt; updatedAt DateTime @updatedAt
  staffProfile StaffProfile?; sessions Session[]; passwordResets PasswordReset[]
  bookings Booking[] @relation("BookingCustomer"); assignedBookings Booking[] @relation("BookingStaff")
  orders Order[]; storePurchases StoreTransaction[] @relation("StoreCustomer"); storeSales StoreTransaction[] @relation("StoreStaff")
  giftGrants GiftGrant[]; reviews Review[]; leaveRequests LeaveRequest[]; payslips Payslip[]; payAdjustments PayAdjustment[]; notifications Notification[]
}
model StaffProfile {     // staff_profiles
  userId Int @id; user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  specialtyVi String @default(""); specialtyEn String?; bookable Boolean @default(false); baseSalary Int @default(0)
}
model Session {          // sessions
  id Int @id @default(autoincrement()); userId Int; user User @relation(..., onDelete: Cascade)
  tokenHash String @unique; expiresAt DateTime; createdAt; @@index([userId])
}
model PasswordReset {    // password_resets
  id; userId; user (Cascade); tokenHash String @unique; expiresAt DateTime; usedAt DateTime?; createdAt
}
model MemberTier {       // member_tiers
  id Int @id @default(autoincrement()); name String @unique; color String
  serviceDiscountPercent Int; productDiscountPercent Int; sortOrder Int @default(0); active Boolean @default(true); users User[]
}
model Category {         // categories
  id String @id; type CategoryType; nameVi String; nameEn String?; description String?; active Boolean @default(true); createdAt
  products Product[]; services Service[]
}
model Product {          // products
  id String @id; categoryId String; category Category @relation(..., onDelete: Restrict); sku String? @unique
  nameVi String; nameEn String?; descriptionVi String @default(""); descriptionEn String?
  price Int; oldPrice Int?; image String; badge ProductBadge?; stock Int @default(0); lowStockThreshold Int @default(5)
  status ProductStatus @default(active); sortOrder Int @default(0); deletedAt DateTime?; createdAt
  orderItems OrderItem[]; storeItems StoreTransactionItem[]; promotions Promotion[]; gifts Gift[]; reviews Review[]; movements InventoryMovement[]
}
model Service {          // services
  id String @id; categoryId String; category Category @relation(..., onDelete: Restrict)
  nameVi String; nameEn String?; shortVi String @default(""); shortEn String?; subtitleVi String @default(""); subtitleEn String?
  descriptionVi String @default(""); descriptionEn String?; price Int; durationMinutes Int; image String
  gallery String[] @default([]); keywords String @default(""); featured Boolean @default(false)
  status ServiceStatus @default(active); sortOrder Int @default(0); deletedAt DateTime?; createdAt
  bookings Booking[]; storeItems StoreTransactionItem[]; promotions Promotion[]; gifts Gift[]; reviews Review[]
}
model Booking {          // bookings
  id; customerId Int?; customer User? @relation("BookingCustomer", ..., onDelete: SetNull); name String; phone String
  serviceId String; service Service @relation(..., onDelete: Restrict); serviceName String
  staffId Int?; staff User? @relation("BookingStaff", ..., onDelete: SetNull); appointmentAt DateTime
  quotedPrice Int; couponCode String?; status BookingStatus @default(pending); note String?; createdAt; reviews Review[]
  @@index([appointmentAt]); @@index([staffId, appointmentAt])
}
model Order {            // orders
  id; customerId Int?; customer User? (SetNull); customerName String; phone String; address String; note String?
  giftWrap Boolean @default(false); paymentMethod OrderPayment; couponCode String?
  subtotal Int; discount Int @default(0); discountSource DiscountSource @default(none); shippingFee Int @default(0); total Int
  status OrderStatus @default(pending); createdAt; items OrderItem[]; giftGrants GiftGrant[]; reviews Review[]; @@index([createdAt])
}
model OrderItem {        // order_items
  id; orderId; order Order (Cascade); productId String; product Product (Restrict); name String; unitPrice Int; quantity Int; isGift Boolean @default(false)
}
model StoreTransaction { // store_transactions
  id; customerId Int?; customer User? @relation("StoreCustomer", SetNull); customerLabel String
  staffId Int?; staff User? @relation("StoreStaff", SetNull); createdById Int; date DateTime @db.Date
  subtotal Int; discount Int @default(0); discountSource DiscountSource @default(none); couponCode String?; total Int
  payment StorePayment; status StoreStatus; note String?; createdAt; items StoreTransactionItem[]; giftGrants GiftGrant[]
}
model StoreTransactionItem { // store_transaction_items
  id; transactionId; transaction StoreTransaction (Cascade); productId String?; product Product? (Restrict)
  serviceId String?; service Service? (Restrict); name String; unitPrice Int; quantity Int
}
model Promotion {        // promotions
  id; code String @unique; name String; targetType PromotionTarget; productId String?; product Product? (Cascade)
  serviceId String?; service Service? (Cascade); discountMode DiscountMode; discountValue Int
  startsOn DateTime @db.Date; endsOn DateTime @db.Date; vipOnly Boolean @default(false); active Boolean @default(true); uses Int @default(0); createdAt
}
model Gift {             // gifts
  id; name String; description String?; kind GiftKind; productId String?; product Product? (Restrict)
  serviceId String?; service Service? (Restrict); expiresOn DateTime @db.Date; createdById Int; createdAt; grants GiftGrant[]
}
model GiftGrant {        // gift_grants
  id; giftId; gift Gift (Cascade); userId; user User (Cascade); status GiftGrantStatus @default(available)
  usedAt DateTime?; usedOrderId Int?; usedOrder Order? (SetNull); usedTransactionId Int?; usedTransaction StoreTransaction? (SetNull)
  usedById Int?; grantedById Int; createdAt; @@index([userId, status])
}
model Review {           // reviews
  id; productId String?; product Product? (Cascade); serviceId String?; service Service? (Cascade)
  userId Int; user User (Cascade); orderId Int?; order Order? (SetNull); bookingId Int?; booking Booking? (SetNull)
  reviewerName String; stars Int; content String; reply String?; repliedById Int?; status ReviewStatus @default(published); createdAt
  @@unique([userId, productId, orderId]); @@unique([userId, serviceId, bookingId])
}
model InventoryMovement { // inventory_movements
  id; productId String; product Product (Restrict); type MovementType; quantity Int; note String?; ref String?; createdById Int?; createdAt
  @@index([productId, createdAt])
}
model LeaveRequest {     // leave_requests
  id; staffId Int; staff User (Cascade); startDate DateTime @db.Date; endDate DateTime @db.Date; halfDay HalfDay?
  reason String; status LeaveStatus @default(pending); recordedByAdmin Boolean @default(false)
  decidedById Int?; decidedAt DateTime?; rejectReason String?; createdAt; @@index([staffId, startDate])
}
model Payslip {          // payslips
  id; staffId Int; staff User (Cascade); month String   // "YYYY-MM"
  baseSalary Int; standardDays Int; leaveHalfDays Int    // số nửa ngày: 3 = 1,5 ngày
  leaveDeduction Int; bonusTotal Int; penaltyTotal Int; net Int
  status PayslipStatus @default(draft); finalizedAt DateTime?; emailedAt DateTime?; revision Int @default(0)
  @@unique([staffId, month])
}
model PayAdjustment {    // pay_adjustments
  id; staffId Int; staff User (Cascade); month String; type AdjustmentType; amount Int; reason String; createdById Int; createdAt
  @@index([staffId, month])
}
model Notification {     // notifications
  id; userId Int; user User (Cascade); type String; title String; body String; link String?; readAt DateTime?; createdAt
  @@index([userId, readAt])
}
model Settings {         // settings — một dòng duy nhất, id = 1
  id Int @id @default(1); shopName String; phone String; email String; address String; openTime String; closeTime String
  zaloUrl String; freeShippingThreshold Int; shippingFee Int; bookingSlots String[]; standardWorkDays Int
  notifyNewBooking Boolean @default(true); notifyLowStock Boolean @default(true)
}
```

Đoạn trên là dạng viết tắt. Implementer viết thành cú pháp Prisma đầy đủ: mỗi field một dòng, `(Cascade)` nghĩa là `@relation(fields: [...], references: [id], onDelete: Cascade)`, `id;` nghĩa là `id Int @id @default(autoincrement())`.

- [ ] **Step 4: Kiểm tra schema hợp lệ và sinh client**

Run: `cd be && npx prisma validate && npx prisma generate`
Expected: `The schema at prisma/schema.prisma is valid`, và có thư mục `be/src/generated/prisma/` chứa `client.ts`.

- [ ] **Step 5: Tạo migration mà không cần database**

```bash
mkdir -p prisma/migrations/20261223000000_init prisma/migrations/20261223000100_enable_rls
printf 'provider = "postgresql"\n' > prisma/migrations/migration_lock.toml
npx prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script -o prisma/migrations/20261223000000_init/migration.sql
```

Viết `20261223000100_enable_rls/migration.sql`. Khối SQL này cũng là khối chuẩn mà mọi migration sau phải chép vào cuối:
```sql
DO $$ DECLARE t record; BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = current_schema() LOOP
    EXECUTE format('ALTER TABLE %I.%I ENABLE ROW LEVEL SECURITY', current_schema(), t.tablename);
  END LOOP;
END $$;
```

- [ ] **Step 6: Viết `PrismaService`, `PrismaModule`, `configureApp` và sửa app module**

- `createPrismaClient()`:
  - Tạo client bằng `new PrismaClient({ adapter: new PrismaPg({ connectionString }, schema ? { schema } : undefined) })`.
  - `connectionString` lấy từ `process.env.DATABASE_URL`. Nếu thiếu thì ném `Error('Thiếu DATABASE_URL trong be/.env')`.
  - `schema` lấy từ `process.env.DATABASE_SCHEMA`; để trống thì dùng mặc định `public`.
- `PrismaService` có `onModuleDestroy()` gọi `$disconnect()`.
- `AppModule` import `ConfigModule.forRoot({ isGlobal: true })` và `PrismaModule`, bỏ TypeORM.
- `AppController` giữ `GET /api` trả `Hello World!`. Viết lại `GET /api/health/db`:
  - Chạy `SELECT 1` và trả `{ status: 'ok' }`.
  - Nếu lỗi thì ném `ServiceUnavailableException('Không kết nối được database. Kiểm tra DATABASE_URL trong be/.env.')`.
  - Không còn chữ MySQL.
- `main.ts` gọi `configureApp(app)` rồi `listen(process.env.PORT ?? 3000)`.

- [ ] **Step 7: Viết file env và bộ test e2e**

`be/.env.test`:
```
DATABASE_URL=postgres://postgres:postgres@localhost:51214/template1?sslmode=disable
DIRECT_URL=postgres://postgres:postgres@localhost:51214/template1?sslmode=disable&schema=test
DATABASE_SCHEMA=test
APP_URL=http://localhost:5173
SEED_ADMIN_EMAIL=admin@test.local
SEED_ADMIN_PASSWORD=Admin@12345
```

`be/.env.example`:
- Bỏ hết các biến `DB_*` và `ADMIN_API_KEY`.
- Có các biến `DATABASE_URL`, `DIRECT_URL`, `DATABASE_SCHEMA`, `APP_URL`, `PORT`, `NODE_ENV`, `FE_ORIGIN`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, mỗi biến có chú thích tiếng Việt. Cụ thể:
  - `DATABASE_URL` là chuỗi "Transaction pooler" cổng 6543 của Supabase.
  - `DIRECT_URL` là chuỗi "Session pooler" cổng 5432. Kết nối trực tiếp `db.xxx.supabase.co` chỉ có IPv6.
  - Có một khối ví dụ đã comment cho Postgres local qua `npm run db:local`.

`be/test/jest-e2e.json`: thêm `"setupFiles": ["<rootDir>/load-env.ts"]` và `"globalSetup": "<rootDir>/global-setup.ts"`.

`be/test/load-env.ts` gọi `dotenv.config({ path: join(__dirname, '..', '.env.test'), override: true })`.

`be/test/global-setup.ts`:
- Nạp `.env.test` giống trên.
- Chạy `execSync('npx prisma migrate reset --force', { cwd: join(__dirname, '..'), env: process.env, stdio: 'inherit' })`.
- Nếu lỗi kết nối thì ném lỗi `Chưa chạy Postgres local. Chạy: npm run db:local`.

`be/test/helpers.ts` theo phần Interfaces. `createTestApp` dựng `Test.createTestingModule({ imports: [AppModule], controllers: opts?.controllers ?? [] })`, gọi `configureApp`, rồi `init()`.

- [ ] **Step 8: Viết test thất bại `be/test/health.e2e-spec.ts`**

```ts
it('GET /api/health/db trả ok', async () => {
  await request(app.getHttpServer()).get('/api/health/db').expect(200, { status: 'ok' })
})
it('mọi bảng trong schema đều bật RLS', async () => {
  const rows = await prisma.$queryRaw<{ relname: string; relrowsecurity: boolean }[]>`
    SELECT c.relname, c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = current_schema() AND c.relkind = 'r'`
  expect(rows.length).toBeGreaterThanOrEqual(23)
  expect(rows.filter(r => !r.relrowsecurity).map(r => r.relname)).toEqual([])
})
```

- [ ] **Step 9: Chạy test**

Run: `cd be && npm run db:local && npm run test:e2e -- health`
Expected: 2 test PASS.

Nếu chưa xong Step 5 hoặc Step 6, test fail với lỗi thiếu bảng hoặc thiếu module.

- [ ] **Step 10: Kiểm tra build, unit test và không còn MySQL**

Run:
```bash
cd be && npm run build && ls dist/main.js && npm test
cd .. && grep -rniE "mysql|typeorm|DB_HOST" --exclude-dir=node_modules --exclude-dir=docs --exclude=package-lock.json be
```
Expected:
- Build xong và có `dist/main.js`.
- `npm test` PASS (`app.controller.spec.ts`).
- Lệnh `grep` không in ra dòng nào.

- [ ] **Step 11: Commit**

```bash
git add -A be .gitignore && git commit -m "feat(be): replace MySQL/TypeORM with Prisma 7 + Postgres schema with RLS"
```

---

### Task 2: Tiện ích xác thực thuần

**Files:**
- Create: `be/src/auth/password.ts`, `be/src/auth/tokens.ts`, `be/src/auth/cookie.ts`, `be/src/common/validate.ts`
- Test: `be/src/auth/password.spec.ts`, `be/src/auth/tokens.spec.ts`, `be/src/auth/cookie.spec.ts`, `be/src/common/validate.spec.ts`

**Interfaces — Produces:**
- `hashPassword(plain: string): Promise<string>`, `verifyPassword(plain: string, stored: string): Promise<boolean>`. Dùng `timingSafeEqual`. Chuỗi `stored` sai định dạng thì trả `false`.
- `generateTempPassword(): string`: 10 ký tự lấy từ bảng `ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789`, chọn bằng `crypto.randomInt`.
- `issueToken(): { token: string; hash: string }` (32 byte base64url, hash là sha256 hex), `hashToken(token: string): string`.
- `SESSION_COOKIE = 'anhtho_session'`, `SESSION_TTL_MS = { remember: 30 * 864e5, normal: 12 * 36e5 }`, `sessionCookieOptions(expiresAt: Date, nodeEnv = process.env.NODE_ENV): CookieOptions`.
- `normalizeEmail(raw: unknown): string | null` (trim, chữ thường, khớp `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`; chuỗi rỗng hoặc không hợp lệ thì trả `null`).
- `normalizePhone(raw: unknown): string | null`:
  - Bỏ khoảng trắng và các ký tự `.`, `-`, `(`, `)`.
  - Tiền tố `+84` hoặc `84` (khi chuỗi có 11 chữ số) được đổi thành `0`.
  - Hợp lệ khi khớp `/^0\d{9,10}$/` hoặc `/^\+\d{8,15}$/`. Không hợp lệ thì trả `null`.
- `parseIdentity(raw: unknown): { email: string } | { phone: string } | null` (có `@` thì coi là email).
- `requiredText(raw: unknown, message: string, min: number, max: number): string`: trim, sai thì ném `BadRequestException(message)`.

- [ ] **Step 1: Viết test thất bại**

```ts
// validate.spec.ts
it.each([['0987 654 321','0987654321'],['0987.654.321','0987654321'],['+84 987 654 321','0987654321'],['84987654321','0987654321'],['+1 415 555 0100','+14155550100']])('normalizePhone(%s)', (a, b) => expect(normalizePhone(a)).toBe(b))
it.each(['12345','abc','',null])('normalizePhone(%s) = null', a => expect(normalizePhone(a)).toBeNull())
it('normalizeEmail', () => { expect(normalizeEmail(' Lan@Gmail.COM ')).toBe('lan@gmail.com'); expect(normalizeEmail('lan@')).toBeNull() })
it('parseIdentity', () => { expect(parseIdentity('Lan@x.vn')).toEqual({ email: 'lan@x.vn' }); expect(parseIdentity('0987 654 321')).toEqual({ phone: '0987654321' }); expect(parseIdentity('??')).toBeNull() })
// password.spec.ts
it('hash rồi verify', async () => { const h = await hashPassword('matkhau123'); expect(h).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/); expect(await verifyPassword('matkhau123', h)).toBe(true); expect(await verifyPassword('sai', h)).toBe(false); expect(await verifyPassword('x', 'rác')).toBe(false) })
it('mật khẩu tạm', () => { const p = generateTempPassword(); expect(p).toMatch(/^[A-HJ-NP-Za-km-z2-9]{10}$/) })
// tokens.spec.ts
it('token và hash', () => { const { token, hash } = issueToken(); expect(token.length).toBeGreaterThanOrEqual(43); expect(hashToken(token)).toBe(hash); expect(hash).toMatch(/^[0-9a-f]{64}$/) })
// cookie.spec.ts
it('Secure chỉ khi production', () => { const d = new Date(); expect(sessionCookieOptions(d, 'production')).toMatchObject({ httpOnly: true, sameSite: 'lax', secure: true, path: '/', expires: d }); expect(sessionCookieOptions(d, 'development').secure).toBe(false) })
```

- [ ] **Step 2: Chạy test.** Run: `cd be && npm test -- auth common`. Expected: FAIL vì chưa có module.
- [ ] **Step 3: Viết 4 file theo đúng signature ở trên.**
- [ ] **Step 4: Chạy lại.** Run: `npm test -- auth common`. Expected: PASS.
- [ ] **Step 5: Commit.** `git add be/src/auth be/src/common && git commit -m "feat(be): password, token, cookie and identity helpers"`

---

### Task 3: Seed dữ liệu ban đầu từ frontend

**Files:**
- Create: `be/prisma/seed-data.ts`, `be/prisma/seed.ts`, `be/test/seed.e2e-spec.ts`

**Interfaces:**
- Consumes: `createPrismaClient()` (Task 1); `hashPassword()`, `generateTempPassword()`, `normalizePhone()` (Task 2).
- Produces: `runSeed(prisma: PrismaClient, opts: { samples: boolean; adminEmail: string; adminPassword: string }): Promise<void>`, idempotent (upsert theo khóa tự nhiên: slug, email, tên hạng, `id = 1` của settings).
  - `seed.ts` đọc `SEED_ADMIN_EMAIL` và `SEED_ADMIN_PASSWORD`. Thiếu biến nào thì báo lỗi bằng tiếng Việt và `exit(1)`.
  - Có cờ `--samples` thì chạy cả phần mẫu.

**Dữ liệu phần chung** (chép nguyên văn từ các file frontend được nêu):
- **Settings id 1:**
  - shopName `Anh Thơ Beauty & Spa`, phone `08686868686`, email `hello@anhthobeauty.vn`, address `Số 8386 - Nam Đàn, Nghệ An`.
  - openTime `08:00`, closeTime `18:00`, zaloUrl `https://zalo.me/8486868686`.
  - freeShippingThreshold `500000`, shippingFee `30000`, standardWorkDays `26`.
  - bookingSlots `['08:00','09:00','10:00','11:00','13:00','14:00','15:00','16:00','17:00']`.
- **Hạng thành viên:**
  - Bạc `#9CA3AF`, giảm 5/3, sort 1.
  - Vàng `#D4A017`, giảm 10/5, sort 2.
  - Kim cương `#5B8DEF`, giảm 15/10, sort 3.
- **Danh mục sản phẩm** `face, body, hair, wellness, gift`:
  - `nameVi` và `nameEn` lấy theo `categoryName` trong `fe/src/catalog.ts`.
  - `description` lấy theo `initialCategories` trong `fe/src/pages/admin/AdminExtra.tsx`.
- **Danh mục dịch vụ** `skin-service` (Chăm sóc da / Skin care), `relax-service` (Thư giãn / Relaxation), `technology-service` (Công nghệ cao / Advanced technology). Mô tả lấy từ `AdminExtra.tsx`.
- **8 sản phẩm** lấy từ `products` trong `fe/src/catalog.ts`, đúng thứ tự:
  - `sortOrder` theo thứ tự đó. `sku` từ `SP001` đến `SP008` theo thứ tự.
  - `stock` lần lượt là `[18, 12, 25, 15, 10, 8, 20, 5]` (lấy từ `AdminProducts.tsx`), `lowStockThreshold` là 5.
  - Bỏ `rating` và `reviews`.
- **5 dịch vụ** `body, facial, acupressure, acne, headspa`, theo thứ tự trong `catalog.ts`:
  - `nameVi/nameEn`, `descriptionVi/En`, `keywords` lấy từ `catalog.ts`.
  - `image` lấy giá trị tương ứng trong `fe/src/spaImages.ts`.
  - **`price` và `durationMinutes` lấy từ mảng `services` trong `fe/src/pages/user/Booking.tsx`.**
  - `shortVi/En`, `subtitleVi/En`, `gallery` (từ `secondary`) lấy từ `allTreatments` trong `fe/src/pages/user/Services.tsx` theo id trùng. Riêng `acupressure` lấy từ mục `massage`.
  - `featured` là `true` cho body, facial, acne, headspa và `false` cho acupressure.
  - `categoryId`: facial và acne thuộc `skin-service`, còn lại thuộc `relax-service`.
- **Admin:**
  - `fullName` là `Quản trị viên`, email lấy từ env, `role` admin.
  - `mustChangePassword` là `true`. Khi chạy lại seed **không** ghi đè mật khẩu.
- **2 nhân viên** lấy từ `fe/src/team.ts`:
  - Nguyễn Văn Tuấn: `tuannguyen@spa.com`, `0909888777`, chuyên môn `Massage và thư giãn cơ thể` / `Massage and body care`.
  - Trần Thị Bích: `bichtran@spa.com`, `0936555444`, chuyên môn `Chăm sóc da và gội đầu` / `Skin care and head spa`.
  - Cả hai có `bookable` là `true`, `baseSalary` là `0`, mật khẩu ngẫu nhiên lấy từ `generateTempPassword()` (không in ra), `mustChangePassword` là `true`.

**Phần mẫu (`--samples`):**
- 6 khách lấy từ `initialUsers` trong `AdminUsers.tsx` (các dòng role "Khách hàng"), mật khẩu `AnhTho@2026`. Số điện thoại chuẩn hóa bằng `normalizePhone`.
- Lê Thị Dung (`dung.le@spa.com`, `0977222333`), role staff, `status` là `locked`.

- [ ] **Step 1: Viết test thất bại `be/test/seed.e2e-spec.ts`**

```ts
beforeEach(() => resetData(prisma))
it('seed phần chung đúng số lượng và chạy lại không nhân đôi', async () => {
  const opts = { samples: false, adminEmail: 'admin@test.local', adminPassword: 'Admin@12345' }
  await runSeed(prisma, opts); await runSeed(prisma, opts)
  expect(await prisma.product.count()).toBe(8)
  expect(await prisma.service.count()).toBe(5)
  expect(await prisma.category.count()).toBe(8)
  expect(await prisma.memberTier.count()).toBe(3)
  expect(await prisma.user.count({ where: { role: 'admin' } })).toBe(1)
  expect(await prisma.staffProfile.count({ where: { bookable: true } })).toBe(2)
})
it('giá trị lấy đúng từ frontend', async () => {
  await runSeed(prisma, { samples: false, adminEmail: 'admin@test.local', adminPassword: 'Admin@12345' })
  expect(await prisma.product.findUnique({ where: { id: 'serum' } })).toMatchObject({ price: 680000, oldPrice: 890000, badge: 'best', stock: 18, sku: 'SP001', categoryId: 'face' })
  expect(await prisma.service.findUnique({ where: { id: 'facial' } })).toMatchObject({ price: 680000, durationMinutes: 60, featured: true, categoryId: 'skin-service' })
  expect(await prisma.service.findUnique({ where: { id: 'acupressure' } })).toMatchObject({ featured: false, shortVi: 'Thả lỏng · cân bằng · phục hồi' })
  expect((await prisma.settings.findUnique({ where: { id: 1 } }))?.bookingSlots).toHaveLength(9)
  expect(await prisma.user.findUnique({ where: { email: 'admin@test.local' } })).toMatchObject({ role: 'admin', mustChangePassword: true })
})
it('--samples thêm khách mẫu và nhân viên bị khóa', async () => {
  await runSeed(prisma, { samples: true, adminEmail: 'admin@test.local', adminPassword: 'Admin@12345' })
  expect(await prisma.user.findUnique({ where: { email: 'lannguyen@gmail.com' } })).toMatchObject({ role: 'customer', phone: '0987654321' })
  expect(await prisma.user.findUnique({ where: { email: 'dung.le@spa.com' } })).toMatchObject({ role: 'staff', status: 'locked' })
})
```

- [ ] **Step 2: Chạy test để xác nhận fail.** Run: `npm run test:e2e -- seed`. Expected: FAIL vì không tìm thấy `runSeed`.
- [ ] **Step 3: Viết `seed-data.ts` (chỉ có dữ liệu) và `seed.ts` (gồm `runSeed` và phần chạy từ CLI).**
- [ ] **Step 4: Chạy lại.** Run: `npm run test:e2e -- seed`, rồi `DATABASE_URL=$(grep ^DATABASE_URL .env.test|cut -d= -f2-) npx prisma db seed`. Expected: PASS, và lệnh seed in `Seed xong`.
- [ ] **Step 5: Commit.** `git add be/prisma/seed*.ts be/test/seed.e2e-spec.ts && git commit -m "feat(be): seed catalog, tiers, settings and accounts from frontend data"`

---

### Task 4: Phiên đăng nhập, đăng ký, guard quyền và CSRF

**Files:**
- Create: `be/src/auth/auth.module.ts`, `be/src/auth/auth.controller.ts`, `be/src/auth/auth.service.ts`, `be/src/auth/session.service.ts`, `be/src/auth/auth.guard.ts`, `be/src/auth/csrf.guard.ts`, `be/src/auth/decorators.ts`, `be/src/auth/dto.ts`, `be/test/fixtures/guard-test.controller.ts`, `be/test/auth.e2e-spec.ts`
- Modify: `be/src/app.module.ts` (import `AuthModule`), `be/test/helpers.ts` (thêm `createUser`, `loginCookie`)

**Interfaces:**
- Consumes: Task 2, `PrismaService`.
- Produces:
  - Decorator:
    - `@Public()`: không bắt buộc đăng nhập, nhưng vẫn gắn `req.user` nếu có.
    - `@Roles(...roles: Role[])`: admin luôn qua được `@Roles('staff')`.
    - `@AllowPasswordChange()`: cho phép người đang phải đổi mật khẩu gọi route này.
    - `@SkipCsrf()`.
    - `@CurrentUser(): AuthUser`.
  - `AuthUser = { id: number; role: Role; sessionId: number; mustChangePassword: boolean }`.
  - `SessionUserDto = { id; fullName; email: string|null; phone: string|null; role: Role; tier: { id; name; color; serviceDiscountPercent; productDiscountPercent } | null; mustChangePassword: boolean }`, có `toSessionUser(user & { tier })`.
  - `SessionService`:
    - `issue(userId: number, remember: boolean): Promise<{ token: string; expiresAt: Date }>`.
    - `resolve(token: string): Promise<AuthUser | null>`: trả `null` nếu phiên không tồn tại, đã hết hạn hoặc user có `status = locked`.
    - `revokeAll(userId: number, exceptSessionId?: number): Promise<void>`.
  - Hai guard toàn cục đăng ký bằng `APP_GUARD` trong `AuthModule`, theo thứ tự `CsrfGuard` rồi `AuthGuard`.
  - Test helpers:
    - `createUser(prisma, p: { role: Role; email?: string; phone?: string; password?: string; status?: AccountStatus; mustChangePassword?: boolean; fullName?: string }): Promise<User>` (mật khẩu mặc định `matkhau123`).
    - `loginCookie(app, identity: string, password = 'matkhau123'): Promise<string>` (trả về header `Cookie`).

**Routes (`/api/auth`):**
- `POST /register` (`@Public`):
  - Body `{ name, phone, email, password }`, giữ nguyên dữ liệu frontend `Register.tsx` đang gửi.
  - Kiểm tra: tên 2–120 ký tự, email hợp lệ và bắt buộc, phone hợp lệ và bắt buộc, mật khẩu ít nhất 8 ký tự. Sai thì báo `Vui lòng kiểm tra họ tên, email, số điện thoại và mật khẩu (ít nhất 8 ký tự).`
  - Trùng email hoặc phone thì trả 409 `Email hoặc số điện thoại đã được đăng ký.`
  - Thành công thì trả 201 `{ message: 'Tạo tài khoản thành công.', user }` và đặt cookie (`remember` là false).
- `POST /login` (`@Public`, `@HttpCode(200)`):
  - Body `{ identity, password, remember?: boolean }`.
  - Sai thông tin hoặc không tìm thấy người dùng thì trả 401 `Sai thông tin đăng nhập hoặc mật khẩu.`
  - Tài khoản đang trong thời gian khóa (`lockedUntil > now`) thì trả 403 `Tài khoản tạm khóa do đăng nhập sai nhiều lần. Vui lòng thử lại sau 15 phút.`
  - `status = locked` thì trả 403 `Tài khoản đã bị khóa. Vui lòng liên hệ spa.`
  - Sai lần thứ 5 liên tiếp thì đặt `lockedUntil = now + 15 phút` và đặt lại `failedLogins = 0`. Đăng nhập đúng thì đặt lại `failedLogins = 0`.
  - Thành công thì trả `{ user }` và đặt cookie.
- `POST /logout` (`@AllowPasswordChange`): xóa phiên, gọi `clearCookie(SESSION_COOKIE, { path: '/' })`, trả `{ ok: true }`.
- `GET /me` (`@Public`, `@AllowPasswordChange`): trả `{ user: SessionUserDto | null }`.

**Thông báo lỗi của guard:**

| Trường hợp | Mã | Thông báo |
|---|---|---|
| Chưa đăng nhập | 401 | `Vui lòng đăng nhập.` |
| Sai quyền | 403 | `Bạn không có quyền thực hiện thao tác này.` |
| Đang phải đổi mật khẩu mà gọi route không có `@AllowPasswordChange` | 403 | `Bạn cần đổi mật khẩu trước khi tiếp tục.` |
| CSRF: method khác GET/HEAD/OPTIONS mà `Content-Type` không bắt đầu bằng `application/json`, hoặc là `multipart/form-data` nhưng thiếu header `X-Requested-With`; trừ route có `@SkipCsrf` | 403 | `Yêu cầu không hợp lệ.` |

`be/test/fixtures/guard-test.controller.ts` gồm các route:
- `GET /api/test/any` (cần đăng nhập)
- `GET /api/test/staff` (`@Roles('staff')`)
- `GET /api/test/admin` (`@Roles('admin')`)
- `POST /api/test/echo` (cần đăng nhập)

Mỗi route trả `{ ok: true }`.

- [ ] **Step 1: Viết test thất bại `be/test/auth.e2e-spec.ts`** (dùng `createTestApp({ controllers: [GuardTestController] })`, `beforeEach(resetData)`)

```ts
it('đăng ký: tạo customer, đặt cookie, /me trả user', async () => {
  const res = await request(server).post('/api/auth/register').send({ name: 'Nguyễn Thị Lan', phone: '0987 654 321', email: 'Lan@Gmail.com', password: 'matkhau123' }).expect(201)
  const cookie = res.headers['set-cookie'][0]
  expect(cookie).toMatch(/^anhtho_session=/); expect(cookie).toMatch(/HttpOnly/); expect(cookie).toMatch(/SameSite=Lax/)
  const me = await request(server).get('/api/auth/me').set('Cookie', cookie).expect(200)
  expect(me.body.user).toMatchObject({ fullName: 'Nguyễn Thị Lan', email: 'lan@gmail.com', phone: '0987654321', role: 'customer', tier: null, mustChangePassword: false })
})
it('đăng ký trùng số điện thoại khác cách viết → 409', async () => {
  await createUser(prisma, { role: 'customer', phone: '0987654321' })
  const r = await request(server).post('/api/auth/register').send({ name: 'Lan', phone: '+84 987 654 321', email: 'b@x.vn', password: 'matkhau123' }).expect(409)
  expect(r.body.message).toBe('Email hoặc số điện thoại đã được đăng ký.')
})
it('đăng nhập bằng SĐT viết khác kiểu và email viết hoa', async () => {
  await createUser(prisma, { role: 'customer', phone: '0987654321', email: 'lan@gmail.com' })
  await request(server).post('/api/auth/login').send({ identity: '+84 987.654.321', password: 'matkhau123' }).expect(200)
  await request(server).post('/api/auth/login').send({ identity: ' LAN@gmail.com ', password: 'matkhau123' }).expect(200)
})
it('sai mật khẩu và không tồn tại cùng một thông báo', async () => {
  await createUser(prisma, { role: 'customer', email: 'lan@gmail.com' })
  for (const identity of ['lan@gmail.com', 'khong@co.vn']) {
    const r = await request(server).post('/api/auth/login').send({ identity, password: 'sai12345' }).expect(401)
    expect(r.body.message).toBe('Sai thông tin đăng nhập hoặc mật khẩu.')
  }
})
it('sai 5 lần bị khóa 15 phút, hết hạn thì vào lại được', async () => {
  const u = await createUser(prisma, { role: 'customer', email: 'lan@gmail.com' })
  for (let i = 0; i < 5; i++) await request(server).post('/api/auth/login').send({ identity: 'lan@gmail.com', password: 'sai12345' })
  const r = await request(server).post('/api/auth/login').send({ identity: 'lan@gmail.com', password: 'matkhau123' }).expect(403)
  expect(r.body.message).toBe('Tài khoản tạm khóa do đăng nhập sai nhiều lần. Vui lòng thử lại sau 15 phút.')
  await prisma.user.update({ where: { id: u.id }, data: { lockedUntil: new Date(Date.now() - 1000) } })
  await request(server).post('/api/auth/login').send({ identity: 'lan@gmail.com', password: 'matkhau123' }).expect(200)
})
it('tài khoản bị khóa không đăng nhập được', async () => {
  await createUser(prisma, { role: 'staff', email: 's@x.vn', status: 'locked' })
  const r = await request(server).post('/api/auth/login').send({ identity: 's@x.vn', password: 'matkhau123' }).expect(403)
  expect(r.body.message).toBe('Tài khoản đã bị khóa. Vui lòng liên hệ spa.')
})
it('ghi nhớ 30 ngày, không ghi nhớ 12 giờ', async () => {
  const u = await createUser(prisma, { role: 'customer', email: 'lan@gmail.com' })
  await request(server).post('/api/auth/login').send({ identity: 'lan@gmail.com', password: 'matkhau123', remember: true })
  await request(server).post('/api/auth/login').send({ identity: 'lan@gmail.com', password: 'matkhau123' })
  const [a, b] = await prisma.session.findMany({ where: { userId: u.id }, orderBy: { id: 'asc' } })
  expect(Math.round((+a.expiresAt - Date.now()) / 864e5)).toBe(30)
  expect(Math.round((+b.expiresAt - Date.now()) / 36e5)).toBe(12)
})
it('đăng xuất xóa phiên', async () => {
  await createUser(prisma, { role: 'customer', email: 'lan@gmail.com' }); const c = await loginCookie(app, 'lan@gmail.com')
  await request(server).post('/api/auth/logout').set('Cookie', c).set('Content-Type', 'application/json').send({}).expect(201)
  expect((await request(server).get('/api/auth/me').set('Cookie', c)).body.user).toBeNull()
  expect(await prisma.session.count()).toBe(0)
})
it('guard theo role', async () => {
  for (const [role, email] of [['customer','c@x.vn'],['staff','s@x.vn'],['admin','a@x.vn']] as const) await createUser(prisma, { role, email })
  expect((await request(server).get('/api/test/any').expect(401)).body.message).toBe('Vui lòng đăng nhập.')
  const [c, s, a] = await Promise.all(['c@x.vn','s@x.vn','a@x.vn'].map(e => loginCookie(app, e)))
  expect((await request(server).get('/api/test/staff').set('Cookie', c).expect(403)).body.message).toBe('Bạn không có quyền thực hiện thao tác này.')
  await request(server).get('/api/test/staff').set('Cookie', s).expect(200)
  await request(server).get('/api/test/staff').set('Cookie', a).expect(200)
  await request(server).get('/api/test/admin').set('Cookie', s).expect(403)
})
it('bị khóa giữa chừng hoặc phiên hết hạn → 401 ngay', async () => {
  const u = await createUser(prisma, { role: 'staff', email: 's@x.vn' }); const c = await loginCookie(app, 's@x.vn')
  await prisma.user.update({ where: { id: u.id }, data: { status: 'locked' } })
  await request(server).get('/api/test/any').set('Cookie', c).expect(401)
  await prisma.user.update({ where: { id: u.id }, data: { status: 'active' } })
  await prisma.session.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } })
  await request(server).get('/api/test/any').set('Cookie', c).expect(401)
})
it('phải đổi mật khẩu: chặn route thường, /me vẫn được', async () => {
  await createUser(prisma, { role: 'admin', email: 'a@x.vn', mustChangePassword: true }); const c = await loginCookie(app, 'a@x.vn')
  expect((await request(server).get('/api/test/any').set('Cookie', c).expect(403)).body.message).toBe('Bạn cần đổi mật khẩu trước khi tiếp tục.')
  await request(server).get('/api/auth/me').set('Cookie', c).expect(200)
})
it('CSRF: POST không phải JSON bị chặn', async () => {
  await createUser(prisma, { role: 'customer', email: 'c@x.vn' }); const c = await loginCookie(app, 'c@x.vn')
  expect((await request(server).post('/api/test/echo').set('Cookie', c).set('Content-Type', 'text/plain').send('x').expect(403)).body.message).toBe('Yêu cầu không hợp lệ.')
  await request(server).post('/api/test/echo').set('Cookie', c).send({}).expect(201)
})
```
- [ ] **Step 2: Chạy test.** Run: `npm run test:e2e -- auth`. Expected: FAIL (404 hoặc thiếu module).
- [ ] **Step 3: Viết các file theo phần Interfaces và Routes.** `AuthGuard` đọc cookie, gọi `SessionService.resolve`, gắn `req.user`, rồi xử lý `@Public`, `@Roles` và trường hợp phải đổi mật khẩu theo đúng bảng trên.
- [ ] **Step 4: Chạy lại.** Run: `npm run test:e2e -- auth && npm test`. Expected: PASS.
- [ ] **Step 5: Commit.** `git add be/src/auth be/src/app.module.ts be/test && git commit -m "feat(be): cookie sessions, register/login/logout/me, role and CSRF guards"`

---

### Task 5: Quên mật khẩu, đặt lại, đổi mật khẩu và gửi email

**Files:**
- Create: `be/src/mail/mail.service.ts`, `be/src/mail/mail.module.ts` (`@Global`), `be/test/password.e2e-spec.ts`
- Modify: `be/src/auth/auth.controller.ts`, `be/src/auth/auth.service.ts`, `be/test/helpers.ts`. Thêm `class FakeMail { sent: MailMessage[] = []; async send(m: MailMessage) { this.sent.push(m) } }`. `createTestApp` dùng `.overrideProvider(MailService).useValue(fake)` và trả thêm `mail: fake`.

**Interfaces — Produces:**
- `MailMessage = { to: string; subject: string; text: string; html?: string }`.
- `MailService.send(m: MailMessage): Promise<void>`:
  - Có đủ `GMAIL_USER` và `GMAIL_APP_PASSWORD` thì gửi bằng `nodemailer.createTransport({ service: 'gmail', auth: { user, pass } })`, `from` là `"Anh Thơ Beauty & Spa" <GMAIL_USER>`.
  - Thiếu một trong hai thì chỉ `Logger.log` nội dung (dùng khi dev).

**Routes:**
- `POST /api/auth/forgot` (`@Public`):
  - Body `{ email }`. Luôn trả `{ message: 'Nếu email có trong hệ thống, bạn sẽ nhận được link đặt lại mật khẩu trong vài phút.' }`.
  - Chỉ gửi email khi email thuộc một tài khoản đang hoạt động và chưa có PasswordReset nào tạo trong 60 giây gần nhất.
  - Email có tiêu đề `Đặt lại mật khẩu Anh Thơ Beauty & Spa`. Nội dung chứa `${APP_URL}/reset-password?token=<token>` và câu `Link có hiệu lực trong 30 phút. Nếu bạn không yêu cầu, hãy bỏ qua email này.`
- `POST /api/auth/reset` (`@Public`):
  - Body `{ token, password }`.
  - Mật khẩu ngắn hơn 8 ký tự thì trả 400 `Mật khẩu phải có ít nhất 8 ký tự.`
  - Token sai, đã hết hạn hoặc đã dùng thì trả 400 `Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.`
  - Thành công: đặt mật khẩu mới, `mustChangePassword = false`, `usedAt = now`, `revokeAll(userId)`, rồi trả `{ message: 'Đã đặt lại mật khẩu. Vui lòng đăng nhập.' }`.
- `POST /api/auth/change-password` (cần đăng nhập, có `@AllowPasswordChange`):
  - Body `{ currentPassword, newPassword }`.
  - Mật khẩu hiện tại sai thì trả 400 `Mật khẩu hiện tại không đúng.`
  - Mật khẩu mới ngắn hơn 8 ký tự thì trả 400 `Mật khẩu phải có ít nhất 8 ký tự.`
  - Mật khẩu mới trùng mật khẩu cũ thì trả 400 `Mật khẩu mới phải khác mật khẩu hiện tại.`
  - Thành công: đặt `mustChangePassword = false`, `revokeAll(userId, currentSessionId)`, rồi trả `{ user }`.

- [ ] **Step 1: Viết test thất bại `be/test/password.e2e-spec.ts`**

```ts
const GENERIC = 'Nếu email có trong hệ thống, bạn sẽ nhận được link đặt lại mật khẩu trong vài phút.'
it('quên mật khẩu: gửi đúng 1 email, phản hồi như nhau', async () => {
  await createUser(prisma, { role: 'customer', email: 'lan@gmail.com' })
  expect((await request(server).post('/api/auth/forgot').send({ email: 'lan@gmail.com' }).expect(201)).body.message).toBe(GENERIC)
  expect((await request(server).post('/api/auth/forgot').send({ email: 'khong@co.vn' }).expect(201)).body.message).toBe(GENERIC)
  await request(server).post('/api/auth/forgot').send({ email: 'lan@gmail.com' })
  expect(mail.sent).toHaveLength(1)
  expect(mail.sent[0]).toMatchObject({ to: 'lan@gmail.com', subject: 'Đặt lại mật khẩu Anh Thơ Beauty & Spa' })
  expect(mail.sent[0].text).toMatch(/http:\/\/localhost:5173\/reset-password\?token=[\w-]{43,}/)
})
it('đặt lại: đổi được mật khẩu, xóa phiên cũ, token dùng 1 lần', async () => {
  await createUser(prisma, { role: 'customer', email: 'lan@gmail.com' }); const old = await loginCookie(app, 'lan@gmail.com')
  await request(server).post('/api/auth/forgot').send({ email: 'lan@gmail.com' })
  const token = /token=([\w-]+)/.exec(mail.sent[0].text)![1]
  expect((await request(server).post('/api/auth/reset').send({ token, password: 'ngan' }).expect(400)).body.message).toBe('Mật khẩu phải có ít nhất 8 ký tự.')
  await request(server).post('/api/auth/reset').send({ token, password: 'matkhaumoi1' }).expect(201)
  expect((await request(server).get('/api/auth/me').set('Cookie', old)).body.user).toBeNull()
  await loginCookie(app, 'lan@gmail.com', 'matkhaumoi1')
  expect((await request(server).post('/api/auth/reset').send({ token, password: 'matkhaumoi2' }).expect(400)).body.message).toBe('Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.')
})
it('token hết hạn bị từ chối', async () => {
  await createUser(prisma, { role: 'customer', email: 'lan@gmail.com' })
  await request(server).post('/api/auth/forgot').send({ email: 'lan@gmail.com' })
  await prisma.passwordReset.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } })
  const token = /token=([\w-]+)/.exec(mail.sent[0].text)![1]
  await request(server).post('/api/auth/reset').send({ token, password: 'matkhaumoi1' }).expect(400)
})
it('đổi mật khẩu: kiểm tra mật khẩu cũ, bỏ cờ bắt đổi, giữ phiên hiện tại, xóa phiên khác', async () => {
  await createUser(prisma, { role: 'admin', email: 'a@x.vn', mustChangePassword: true })
  const other = await loginCookie(app, 'a@x.vn'); const c = await loginCookie(app, 'a@x.vn')
  expect((await request(server).post('/api/auth/change-password').set('Cookie', c).send({ currentPassword: 'sai', newPassword: 'matkhaumoi1' }).expect(400)).body.message).toBe('Mật khẩu hiện tại không đúng.')
  expect((await request(server).post('/api/auth/change-password').set('Cookie', c).send({ currentPassword: 'matkhau123', newPassword: 'matkhau123' }).expect(400)).body.message).toBe('Mật khẩu mới phải khác mật khẩu hiện tại.')
  const ok = await request(server).post('/api/auth/change-password').set('Cookie', c).send({ currentPassword: 'matkhau123', newPassword: 'matkhaumoi1' }).expect(201)
  expect(ok.body.user.mustChangePassword).toBe(false)
  await request(server).get('/api/test/any').set('Cookie', c).expect(200)
  expect((await request(server).get('/api/auth/me').set('Cookie', other)).body.user).toBeNull()
})
```
(Test cuối dùng `GuardTestController`, nên file này cũng gọi `createTestApp({ controllers: [GuardTestController] })`.)

- [ ] **Step 2: Chạy test.** Run: `npm run test:e2e -- password`. Expected: FAIL.
- [ ] **Step 3: Viết `MailService` và các route theo phần Interfaces.**
- [ ] **Step 4: Chạy lại.** Run: `npm run test:e2e`. Expected: toàn bộ test e2e PASS.
- [ ] **Step 5: Commit.** `git add be/src be/test && git commit -m "feat(be): forgot/reset/change password with Gmail mailer"`

---

### Task 6: API Tài khoản & phân quyền

**Files:**
- Create: `be/src/users/users.module.ts`, `be/src/users/users.controller.ts`, `be/src/users/users.service.ts`, `be/src/users/dto.ts`, `be/test/admin-users.e2e-spec.ts`
- Modify: `be/src/app.module.ts`

**Interfaces — Produces** (mọi route có `@Roles('admin')`):
- `AdminUserRow = { id; fullName; email: string|null; phone: string|null; role: Role; status: AccountStatus; tier: { id; name; color } | null; staff: { specialtyVi; specialtyEn: string|null; bookable: boolean; baseSalary: number } | null; totalSpend: number; createdAt: string; lockedUntil: string | null }`.
- `totalSpend` = tổng `Order.total` có `status = delivered` cộng tổng `StoreTransaction.total` có `status = completed`, tính theo `customerId`.
- `GET /api/admin/users` trả `AdminUserRow[]` (mới tạo trước).
- `GET /api/admin/tiers` trả `{ id; name; color; serviceDiscountPercent; productDiscountPercent }[]`, sắp theo `sortOrder`.
- `POST /api/admin/users`:
  - Body `{ fullName, email?, phone?, role, tierId?, staff?: { specialtyVi?, specialtyEn?, bookable?, baseSalary? } }`, trả `{ user: AdminUserRow; tempPassword: string }`.
  - Mật khẩu là `generateTempPassword()`, `mustChangePassword` là `true`.
  - `bookable` mặc định là `role === 'staff'`.
- `PATCH /api/admin/users/:id`: body là một phần của body tạo, trả `AdminUserRow`.
  - Đổi role khác `customer` thì `tierId = null`.
  - Đổi role sang `staff` hoặc `admin` thì upsert `StaffProfile`.
- `POST /api/admin/users/:id/status`: body `{ status }`, trả `AdminUserRow`. Khóa thì gọi `revokeAll` (xóa mọi phiên của người đó).
- `POST /api/admin/users/:id/reset-password`: trả `{ tempPassword }`. Đặt `mustChangePassword = true` và gọi `revokeAll`.
- `POST /api/admin/users/bulk-status`: body `{ ids: number[]; status }`, trả `{ updated: number }`.

**Quy tắc** (đều trả 400 trừ khi ghi khác):
- Thiếu cả email lẫn phone: `Cần ít nhất email hoặc số điện thoại.`
- Email hoặc phone không hợp lệ: `Email không hợp lệ.` / `Số điện thoại không hợp lệ.`
- Tên dài 2–120 ký tự: `Vui lòng nhập họ tên từ 2 đến 120 ký tự.`
- Trùng email hoặc phone (sau khi chuẩn hóa): 409 `Email hoặc số điện thoại đã được dùng cho tài khoản khác.`
- `tierId` không tồn tại, hoặc gán hạng cho người không phải customer: `Hạng thành viên không hợp lệ.`
- Tự đổi role của mình, tự khóa mình, hoặc `ids` có chứa chính mình: `Bạn không thể tự đổi quyền hoặc khóa chính mình.`
- **Còn ít nhất 1 admin:**
  - Mọi thay đổi role hoặc status đều chạy trong `prisma.$transaction`.
  - Trong transaction, trước tiên chạy `SELECT id FROM users WHERE role = 'admin' AND status = 'active' FOR UPDATE`.
  - Nếu sau thay đổi số admin đang hoạt động bằng 0 thì trả `Phải còn ít nhất một quản trị viên đang hoạt động.`
- `:id` không tồn tại: 404 `Không tìm thấy tài khoản.`

- [ ] **Step 1: Viết test thất bại `be/test/admin-users.e2e-spec.ts`** (`beforeEach`: `resetData`, `runSeed(prisma, { samples: false, ... })`, tạo admin `a@x.vn` không bắt đổi mật khẩu, lấy cookie `A`)

```ts
it('nhân viên bị chặn, admin xem được danh sách', async () => {
  await createUser(prisma, { role: 'staff', email: 's@x.vn' }); const S = await loginCookie(app, 's@x.vn')
  await request(server).get('/api/admin/users').set('Cookie', S).expect(403)
  const r = await request(server).get('/api/admin/users').set('Cookie', A).expect(200)
  expect(r.body.find((u: any) => u.email === 'tuannguyen@spa.com')).toMatchObject({ role: 'staff', staff: { bookable: true, specialtyVi: 'Massage và thư giãn cơ thể' }, totalSpend: 0 })
})
it('tạo nhân viên → mật khẩu tạm đăng nhập được và bị bắt đổi', async () => {
  const r = await request(server).post('/api/admin/users').set('Cookie', A).send({ fullName: 'Lê Thị Dung', phone: '0977 222 333', role: 'staff', staff: { specialtyVi: 'Gội đầu', baseSalary: 7000000 } }).expect(201)
  expect(r.body.tempPassword).toMatch(/^[A-HJ-NP-Za-km-z2-9]{10}$/)
  expect(r.body.user).toMatchObject({ phone: '0977222333', role: 'staff', staff: { bookable: true, baseSalary: 7000000 } })
  const login = await request(server).post('/api/auth/login').send({ identity: '0977222333', password: r.body.tempPassword }).expect(200)
  expect(login.body.user.mustChangePassword).toBe(true)
})
it('trùng SĐT khác cách viết → 409; thiếu email và SĐT → 400', async () => {
  expect((await request(server).post('/api/admin/users').set('Cookie', A).send({ fullName: 'X Y', phone: '+84 909 888 777', role: 'customer' }).expect(409)).body.message).toBe('Email hoặc số điện thoại đã được dùng cho tài khoản khác.')
  expect((await request(server).post('/api/admin/users').set('Cookie', A).send({ fullName: 'X Y', role: 'customer' }).expect(400)).body.message).toBe('Cần ít nhất email hoặc số điện thoại.')
})
it('gán hạng cho khách; đổi sang nhân viên thì mất hạng', async () => {
  const c = await createUser(prisma, { role: 'customer', email: 'c@x.vn' })
  const vang = await prisma.memberTier.findUniqueOrThrow({ where: { name: 'Vàng' } })
  expect((await request(server).patch(`/api/admin/users/${c.id}`).set('Cookie', A).send({ tierId: vang.id }).expect(200)).body.tier).toMatchObject({ name: 'Vàng' })
  expect((await request(server).patch(`/api/admin/users/${c.id}`).set('Cookie', A).send({ role: 'staff' }).expect(200)).body).toMatchObject({ tier: null, role: 'staff' })
})
it('không tự đổi quyền hoặc tự khóa mình', async () => {
  const me = await prisma.user.findUniqueOrThrow({ where: { email: 'a@x.vn' } })
  const msg = 'Bạn không thể tự đổi quyền hoặc khóa chính mình.'
  expect((await request(server).patch(`/api/admin/users/${me.id}`).set('Cookie', A).send({ role: 'staff' }).expect(400)).body.message).toBe(msg)
  expect((await request(server).post(`/api/admin/users/${me.id}/status`).set('Cookie', A).send({ status: 'locked' }).expect(400)).body.message).toBe(msg)
  expect((await request(server).post('/api/admin/users/bulk-status').set('Cookie', A).send({ ids: [me.id], status: 'locked' }).expect(400)).body.message).toBe(msg)
})
it('khóa tài khoản → phiên của họ mất hiệu lực ngay', async () => {
  const s = await createUser(prisma, { role: 'staff', email: 's@x.vn' }); const S = await loginCookie(app, 's@x.vn')
  await request(server).post(`/api/admin/users/${s.id}/status`).set('Cookie', A).send({ status: 'locked' }).expect(201)
  expect((await request(server).get('/api/auth/me').set('Cookie', S)).body.user).toBeNull()
})
it('đặt lại mật khẩu → mật khẩu tạm mới, bắt đổi, xóa phiên', async () => {
  const s = await createUser(prisma, { role: 'staff', email: 's@x.vn' }); const S = await loginCookie(app, 's@x.vn')
  const r = await request(server).post(`/api/admin/users/${s.id}/reset-password`).set('Cookie', A).send({}).expect(201)
  expect((await request(server).get('/api/auth/me').set('Cookie', S)).body.user).toBeNull()
  expect((await request(server).post('/api/auth/login').send({ identity: 's@x.vn', password: r.body.tempPassword }).expect(200)).body.user.mustChangePassword).toBe(true)
})
it('hai admin khóa nhau cùng lúc → vẫn còn ít nhất 1 admin hoạt động', async () => {
  const b = await createUser(prisma, { role: 'admin', email: 'b@x.vn' }); const B = await loginCookie(app, 'b@x.vn')
  const me = await prisma.user.findUniqueOrThrow({ where: { email: 'a@x.vn' } })
  const seedAdmin = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@test.local' } })
  await prisma.user.update({ where: { id: seedAdmin.id }, data: { status: 'locked' } })
  await Promise.all([
    request(server).post(`/api/admin/users/${b.id}/status`).set('Cookie', A).send({ status: 'locked' }),
    request(server).post(`/api/admin/users/${me.id}/status`).set('Cookie', B).send({ status: 'locked' }),
  ])
  expect(await prisma.user.count({ where: { role: 'admin', status: 'active' } })).toBeGreaterThanOrEqual(1)
})
it('tổng chi tiêu chỉ tính đơn đã giao và hóa đơn hoàn thành', async () => {
  const c = await createUser(prisma, { role: 'customer', email: 'c@x.vn' }); const me = await prisma.user.findUniqueOrThrow({ where: { email: 'a@x.vn' } })
  const base = { customerId: c.id, customerName: 'C', phone: '0911111111', address: 'Vinh', paymentMethod: 'cod' as const, subtotal: 0 }
  await prisma.order.create({ data: { ...base, total: 500000, status: 'delivered' } })
  await prisma.order.create({ data: { ...base, total: 300000, status: 'cancelled' } })
  await prisma.storeTransaction.create({ data: { customerId: c.id, customerLabel: 'C', createdById: me.id, date: new Date(), subtotal: 200000, total: 200000, payment: 'cash', status: 'completed' } })
  const row = (await request(server).get('/api/admin/users').set('Cookie', A)).body.find((u: any) => u.id === c.id)
  expect(row.totalSpend).toBe(700000)
})
it('danh sách hạng', async () => {
  expect((await request(server).get('/api/admin/tiers').set('Cookie', A).expect(200)).body.map((t: any) => t.name)).toEqual(['Bạc', 'Vàng', 'Kim cương'])
})
```

- [ ] **Step 2: Chạy test.** Run: `npm run test:e2e -- admin-users`. Expected: FAIL (404).
- [ ] **Step 3: Viết `UsersModule` theo phần Interfaces và Quy tắc.**
- [ ] **Step 4: Chạy lại.** Run: `npm run test:e2e && npm test && npm run build`. Expected: tất cả PASS.
- [ ] **Step 5: Commit.** `git add be/src/users be/src/app.module.ts be/test && git commit -m "feat(be): admin accounts & roles API"`

---

### Task 7: Nền frontend: API client, phiên đăng nhập, quy tắc chặn trang

**Files:**
- Create: `fe/src/api.ts`, `fe/src/session.ts`, `fe/src/access.ts`, `fe/src/api.test.ts`, `fe/src/session.test.ts`, `fe/src/access.test.ts`
- Modify: `fe/package.json` (thêm `vitest@5.1.2` vào devDependencies, script `"test": "vitest run"`), `fe/vite.config.ts` (thêm `server.proxy: { '/api': 'http://localhost:3000' }`), `fe/src/main.tsx`, `fe/.env.example` (để `VITE_API_URL=` trống, kèm chú thích "để trống để gọi /api cùng tên miền")

**Interfaces — Produces:**
- `api.ts`:
  - `class ApiError extends Error { status: number }`.
  - `apiUrl(path: string): string`: trả `(VITE_API_URL || '').replace(/\/$/, '') + '/api' + path`.
  - `api<T>(path: string, opts?: { method?: 'GET'|'POST'|'PATCH'|'PUT'|'DELETE'; body?: unknown; signal?: AbortSignal }): Promise<T>`:
    - Luôn gửi `credentials: 'include'`.
    - Method khác GET thì luôn gửi `Content-Type: application/json` và `JSON.stringify(body ?? {})`.
    - Response không ok thì ném `ApiError(status, message)`; `message` là mảng thì nối bằng khoảng trắng.
    - Lỗi mạng hoặc response không phải JSON thì ném `ApiError(0, 'Đã xảy ra lỗi kết nối. Vui lòng thử lại.')`.
- `session.ts`:
  - Các kiểu `Role`, `MemberTier`, `SessionUser`, khớp `SessionUserDto` ở Task 4.
  - `getSession()`, `setSession(u)`, `useSession()` (dùng `useSyncExternalStore`).
  - `loadSession(): Promise<SessionUser|null>`: gọi `GET /auth/me`, mọi lỗi đều trả `null`.
  - `login(identity, password, remember): Promise<SessionUser>`.
  - `logout(): Promise<void>`.
  - `homeFor(u: SessionUser): '/admin'|'/staff'|'/'`.
- `access.ts`:
  - `type Access = { kind: 'allow' } | { kind: 'redirect'; to: string }`.
  - `safeNext(next: string|null|undefined): string|null`: chỉ nhận chuỗi bắt đầu bằng `/`, không bắt đầu bằng `//` hoặc `/\`, và không chứa `://`.
  - `accessFor(pathname: string, search: string, user: SessionUser|null): Access`.

- [ ] **Step 1: Viết test thất bại**

```ts
// access.test.ts — u(role, mustChange=false) tạo SessionUser giả
const R = (to: string) => ({ kind: 'redirect', to }); const OK = { kind: 'allow' }
it.each([
  ['/', '', null, OK],
  ['/admin', '', null, R('/admin/login?next=%2Fadmin')],
  ['/admin/users', '?x=1', null, R('/admin/login?next=%2Fadmin%2Fusers%3Fx%3D1')],
  ['/admin', '', u('customer'), R('/admin/login?denied=1')],
  ['/admin/users', '', u('staff'), R('/staff')],
  ['/admin', '', u('admin'), OK],
  ['/staff', '', null, R('/admin/login?next=%2Fstaff')],
  ['/staff', '', u('customer'), R('/admin/login?denied=1')],
  ['/staff', '', u('staff'), OK], ['/staff', '', u('admin'), OK],
  ['/admin/login', '', null, OK], ['/admin/login', '', u('customer'), OK],
  ['/admin/login', '', u('admin'), R('/admin')], ['/admin/login', '', u('staff'), R('/staff')],
  ['/admin/login', '?next=%2Fadmin%2Fusers', u('admin'), R('/admin/users')],
  ['/admin/login', '?next=%2Fadmin%2Fusers', u('staff'), R('/staff')],
  ['/admin/login', '?next=%2F%2Fevil.com', u('admin'), R('/admin')],
  ['/admin', '', u('admin', true), R('/admin/login?change=1')],
  ['/admin/login', '?change=1', u('admin', true), OK],
  ['/', '', u('customer', true), R('/login?change=1')],
  ['/login', '?change=1', u('customer', true), OK],
  ['/reset-password', '?token=x', u('admin', true), OK],
])('accessFor(%s%s)', (p, s, user, want) => expect(accessFor(p, s, user)).toEqual(want))
it.each(['//evil.com', 'https://evil.com', '/\\evil.com', 'evil', '', null])('safeNext(%s) = null', n => expect(safeNext(n)).toBeNull())
it('safeNext giữ đường dẫn nội bộ', () => expect(safeNext('/admin/users?x=1')).toBe('/admin/users?x=1'))
// api.test.ts — vi.stubGlobal('fetch', vi.fn())
it('POST gửi JSON và credentials', async () => { /* fetch trả 200 {ok:true} */ await api('/x', { method: 'POST', body: { a: 1 } }); expect(fetch).toHaveBeenCalledWith('/api/x', expect.objectContaining({ method: 'POST', credentials: 'include', body: '{"a":1}', headers: expect.objectContaining({ 'Content-Type': 'application/json' }) })) })
it('lỗi có message', async () => { /* fetch trả 409 {message:'Trùng'} */ await expect(api('/x')).rejects.toMatchObject({ status: 409, message: 'Trùng' }) })
it('lỗi mạng', async () => { /* fetch reject */ await expect(api('/x')).rejects.toMatchObject({ status: 0, message: 'Đã xảy ra lỗi kết nối. Vui lòng thử lại.' }) })
// session.test.ts
it('homeFor', () => { expect(homeFor(u('admin'))).toBe('/admin'); expect(homeFor(u('staff'))).toBe('/staff'); expect(homeFor(u('customer'))).toBe('/') })
it('loadSession trả null khi lỗi', async () => { /* fetch reject */ expect(await loadSession()).toBeNull(); expect(getSession()).toBeNull() })
```

- [ ] **Step 2: Chạy test.** Run: `cd fe && npm i -D vitest@5.1.2 && npm test`. Expected: FAIL vì chưa có module.
- [ ] **Step 3: Viết 3 module.** Thứ tự xét quy tắc trong `accessFor`:
  1. `/reset-password` luôn được vào.
  2. Người dùng có `mustChangePassword`: nếu là staff hoặc admin thì chỉ được ở `/admin/login`, đi trang khác thì chuyển về `/admin/login?change=1`. Nếu là customer thì chỉ được ở `/login`, đi trang khác thì chuyển về `/login?change=1`.
  3. `/admin/login`: staff hoặc admin đã đăng nhập thì chuyển tới `safeNext(next)` nếu trang đó cho phép role của họ, không thì tới `homeFor(user)`.
  4. `/admin*`: xét theo bảng test ở trên.
  5. `/staff*`: xét theo bảng test ở trên.
  6. Còn lại thì cho vào.
- [ ] **Step 4: Sửa `main.tsx`.** Dùng top-level await:
  - Gọi `await loadSession()`.
  - Tính `accessFor(location.pathname, location.search, getSession())`.
  - Kết quả là redirect thì gọi `location.replace(to)` và không render. Kết quả là allow thì render như hiện tại.
- [ ] **Step 5: Chạy lại.** Run: `npm test && npm run build && npm run lint`. Expected: PASS, build và lint không lỗi.
- [ ] **Step 6: Commit.** `git add fe && git commit -m "feat(fe): api client, session store and role-based access rules"`

---

### Task 8: Các trang đăng nhập

**Files:**
- Create: `fe/src/pages/admin/AdminLogin.tsx`, `fe/src/css/AdminLogin.css`, `fe/src/pages/user/ResetPassword.tsx`, `fe/src/components/ChangePasswordForm.tsx`
- Modify: `fe/src/App.tsx` (thêm route `/admin/login` với tiêu đề "Đăng nhập quản trị" và `/reset-password` với tiêu đề "Đặt lại mật khẩu"), `fe/src/pages/user/Login.tsx`, `fe/src/pages/user/Register.tsx`

**Interfaces:**
- Consumes: `api`, `ApiError`, `login`, `logout`, `setSession`, `useSession`, `homeFor`, `safeNext` (Task 7).
- Produces: `ChangePasswordForm(props: { en?: boolean; intro?: string; onDone: (u: SessionUser) => void })`.
  - Có 3 ô: mật khẩu hiện tại, mật khẩu mới, nhập lại mật khẩu mới.
  - Hai ô mật khẩu mới không khớp thì báo `Mật khẩu xác nhận chưa khớp.`
  - Gọi `POST /auth/change-password`, rồi `setSession(user)` và `onDone(user)`.

**Hành vi:**
- **`/admin/login`:**
  - Card ở giữa trang, có `Lotus`, tiêu đề "Đăng nhập quản trị", ô "Email hoặc số điện thoại", ô mật khẩu (có nút ẩn/hiện), "Ghi nhớ đăng nhập", nút "Đăng nhập". Dùng biến màu và nút của CSS admin.
  - URL có `?denied=1`: hiện `Tài khoản này không có quyền vào trang quản trị.` kèm link "Về trang chủ".
  - Đăng nhập xong mà role là customer: hiện đúng câu trên và không chuyển trang.
  - Đăng nhập xong mà phải đổi mật khẩu, hoặc URL có `?change=1` khi đang có phiên phải đổi: hiện `ChangePasswordForm` với `intro` là `Bạn cần đổi mật khẩu tạm trước khi tiếp tục.`. Đổi xong thì chuyển tới `safeNext(next) ?? homeFor(user)`.
  - Các trường hợp còn lại: `location.assign(safeNext(next) ?? homeFor(user))`.
  - Lỗi: hiện `ApiError.message`.
- **`/login`** (`Login.tsx`):
  - `handleSubmit` ở mode `login` gọi `login(identity, password, remember)`. Sau đó xử lý giống trên: phải đổi mật khẩu thì chuyển sang mode `change` (form đổi mật khẩu), không thì `location.assign(safeNext(next) ?? homeFor(user))`.
  - Mode `forgot`:
    - Ô identity phải chứa `@`, không thì báo `Vui lòng nhập email để nhận link đặt lại mật khẩu.`
    - Gọi `POST /auth/forgot` và hiện `message` server trả về.
  - Bỏ câu "Tính năng tài khoản chưa được kết nối…". Nút Google và Facebook giữ nguyên.
- **`/reset-password`:**
  - Dùng layout của `Login.css`.
  - Không có `token` thì báo `Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.`
  - Có 2 ô mật khẩu (ít nhất 8 ký tự, phải khớp nhau). Gọi `POST /auth/reset`, thành công thì hiện message kèm link "Đăng nhập".
- **`Register.tsx`:** đổi `fetch` sang `api('/auth/register', ...)`. Thành công thì `setSession(user)`, hiện "Tạo tài khoản thành công." rồi `location.assign('/')` sau 1,2 giây.

- [ ] **Step 1: Viết 4 file mới và sửa 3 file theo phần Hành vi.**
- [ ] **Step 2: Kiểm tra tĩnh.** Run: `cd fe && npm run build && npm run lint && npm test`. Expected: không lỗi.
- [ ] **Step 3: Chạy thử đầu cuối bằng curl qua proxy.** Chạy `cd be && npm run db:local && npm run db:migrate && npm run db:seed:samples && npm run start:dev` (với `be/.env` trỏ tới Postgres local), và `cd fe && npm run dev`.

```bash
curl -s localhost:5173/api/auth/me                       # {"user":null}
curl -s -c /tmp/c -H 'Content-Type: application/json' -d '{"identity":"lannguyen@gmail.com","password":"AnhTho@2026"}' localhost:5173/api/auth/login | head -c 120   # {"user":{"id":...
curl -s -b /tmp/c localhost:5173/api/auth/me | head -c 80  # {"user":{"id":...,"fullName":"Nguyễn Thị Lan"
curl -s -o /dev/null -w '%{http_code}\n' localhost:5173/admin/login   # 200
```
Expected: đúng như phần chú thích. Dừng server sau khi xong.

- [ ] **Step 4: Commit.** `git add fe && git commit -m "feat(fe): admin login, customer login, reset and change password pages"`

---

### Task 9: AdminShell theo role, trang Tài khoản & phân quyền, khu nhân viên tạm

**Files:**
- Create: `fe/src/pages/staff/StaffHome.tsx`
- Modify: `fe/src/components/AdminShell.tsx`, `fe/src/pages/admin/AdminUsers.tsx`, `fe/src/App.tsx` (thêm route `/staff` với tiêu đề "Khu nhân viên")

**Interfaces:**
- Consumes: `useSession`, `logout`, `api`, `ChangePasswordForm`, `Modal`, `BulkActions` đang có.
- Produces: `AdminShell` nhận thêm prop `area?: 'admin' | 'staff'` (mặc định `'admin'`).

**Hành vi `AdminShell`:**
- **Menu:**
  - `area = 'admin'`: dùng `navigation` hiện có, đổi nhãn `Người dùng` thành `Tài khoản & phân quyền`.
  - `area = 'staff'`: chỉ có `[['⌂','Tổng quan ca','/staff']]`. Đợt 3 sẽ bổ sung.
- **Nút hồ sơ:**
  - Avatar là chữ cái đầu của chữ cuối trong `fullName`. Tên lấy từ phiên. Nhãn role là `Quản trị viên` hoặc `Nhân viên`.
  - Popover gồm:
    - "Đổi mật khẩu": mở `Modal` chứa `ChangePasswordForm`, đổi xong thì đóng và hiện `Đã đổi mật khẩu.`
    - "Về website người dùng ↗".
    - "Đăng xuất": gọi `logout()` rồi `location.assign('/admin/login')`.
  - Bỏ link "Đăng xuất" cũ đang trỏ tới `/login`.

**Hành vi trang `AdminUsers.tsx`** (giữ class CSS, bố cục và component đang có):
- **Tiêu đề:**
  - h1 là `Tài khoản & phân quyền`.
  - Mô tả là `Tạo tài khoản, phân quyền nhân viên, quản trị viên và gán hạng thành viên cho khách hàng.`
- **Dữ liệu:**
  - Tải `GET /admin/users` và `GET /admin/tiers`.
  - Đang tải thì hiện `Đang tải…`. Lỗi thì hiện `ApiError.message` trong `.admin-user-notice`.
- **Thống kê:**
  - 4 thẻ đếm thật: tổng số tài khoản, khách hàng, nhân viên và quản trị (role staff + admin), tài khoản bị khóa.
  - Bỏ các con số xu hướng giả.
- **Bảng:**
  - Các cột: chọn, STT, Tên, SĐT, Email, Vai trò, Hạng, Trạng thái, Tổng chi tiêu, Ngày tạo, Thao tác.
  - Cột Hạng là chấm màu kèm tên. Customer không có hạng thì ghi "Thường". Staff và admin ghi "—".
  - Cột Tổng chi tiêu chỉ hiện cho customer, định dạng `vi-VN` kèm "đ".
  - Nhãn: role là `Khách hàng` / `Nhân viên` / `Quản trị viên`; status là `Hoạt động` / `Đã khóa`.
  - Bộ lọc vai trò, trạng thái và ô tìm kiếm giữ nguyên, lọc phía client.
- **Thao tác mỗi dòng:** Sửa, Khóa/Mở khóa, Đặt lại mật khẩu (có `confirm`). Ở dòng của chính mình, nút khóa và ô đổi role bị vô hiệu.
- **Thao tác hàng loạt:** `BulkActions` với 2 lựa chọn `Hoạt động` / `Đã khóa`, gọi `bulk-status`. **Bỏ chức năng xóa.**
- **Form thêm/sửa** (dùng `Modal` hiện có):
  - Các ô: họ tên, SĐT, email (không bắt buộc riêng ô nào, nhưng phải có ít nhất một trong hai), vai trò.
  - Role customer: hiện ô Hạng (`Thường` + danh sách hạng).
  - Role staff hoặc admin: hiện Chuyên môn (VI), Chuyên môn (EN), "Nhận khách đặt lịch" (checkbox), Lương cơ bản (số).
- **Mật khẩu tạm:** sau khi tạo tài khoản hoặc đặt lại mật khẩu, mở `Modal` "Mật khẩu tạm" hiện mật khẩu bằng font monospace, có nút "Sao chép" (`navigator.clipboard.writeText`) và dòng `Mật khẩu chỉ hiện một lần. Gửi cho người dùng và nhắc họ đổi mật khẩu khi đăng nhập.`
- **Sau mỗi thao tác thành công:** tải lại danh sách và hiện thông báo ngắn.

**`StaffHome.tsx`:** dùng `AdminShell area="staff"`. Có panel với tiêu đề `Xin chào, {fullName}` và dòng `Các trang của khu nhân viên sẽ có ở bản cập nhật tiếp theo.`

- [ ] **Step 1: Sửa `AdminShell`, viết lại `AdminUsers` và tạo `StaffHome` theo phần Hành vi.**
- [ ] **Step 2: Kiểm tra tĩnh.** Run: `cd fe && npm run build && npm run lint && npm test`. Expected: không lỗi.
- [ ] **Step 3: Chạy thử API qua proxy** (môi trường giống Task 8 Step 3, đăng nhập bằng admin của seed sau khi đổi mật khẩu qua `curl /api/auth/change-password`).

Expected:
- `GET localhost:5173/api/admin/users` với cookie admin trả mảng có `"role":"staff"`.
- Cùng request đó với cookie của `lannguyen@gmail.com` trả `403`.

- [ ] **Step 4: Commit.** `git add fe && git commit -m "feat(fe): role-aware admin shell, accounts & roles page, staff area stub"`

---

### Task 10: Tài liệu, CI và áp lên Supabase (cần chủ spa)

**Files:**
- Modify: `README.md`, `be/README.md` (thay phần MySQL), `.github/workflows/ci.yml`
- Create: `be/scripts/check-rls.ts` (script `"db:check": "tsx scripts/check-rls.ts"`: liệt kê các bảng chưa bật RLS, có bảng nào thì `exit(1)`)

- [ ] **Step 1: Viết lại README.**
  - Bỏ mọi chữ MySQL.
  - Hướng dẫn tạo project Supabase:
    - Vào Project Settings → Database → Connection string.
    - "Transaction pooler" điền vào `DATABASE_URL`, "Session pooler" điền vào `DIRECT_URL`.
  - Hướng dẫn chạy local: `npm run db:local`.
  - Danh sách lệnh: `db:migrate`, `db:seed`, `db:seed:samples`, `db:check`, `test`, `test:e2e`.
  - Giải thích các biến env theo `be/.env.example`.
  - Mục "Tài khoản admin đầu tiên": tài khoản lấy từ `SEED_ADMIN_*`, lần đầu đăng nhập ở `/admin/login` sẽ phải đổi mật khẩu.
  - Ghi rõ là form đặt lịch sẽ được nối lại ở đợt 2.
- [ ] **Step 2: Sửa CI.** Job backend chạy `npm ci`, `npm run build`, rồi `npm test`. Job frontend chạy `npm ci`, `npm test`, rồi `npm run build`. Chưa chạy e2e trên CI.
- [ ] **Step 3: Kiểm tra cuối trên máy.**

```bash
cd be && npm run test:e2e && npm test && npm run build
cd ../fe && npm test && npm run build && npm run lint
cd .. && grep -rniE "mysql|typeorm|DB_HOST" --exclude-dir=node_modules --exclude-dir=docs --exclude=package-lock.json .
```
Expected: tất cả PASS. Lệnh `grep` không in ra dòng nào.

- [ ] **Step 4: Commit.** `git add -A README.md be .github && git commit -m "docs: Supabase setup, local DB and CI tests"`

- [ ] **Step 5: Áp lên Supabase.**
  - Nếu `be/.env` chưa có `DATABASE_URL` trỏ tới `*.supabase.com`: **dừng lại và nhờ chủ spa** làm theo README (tạo project, dán 2 chuỗi kết nối và `SEED_ADMIN_*`). Không yêu cầu gửi khóa qua chat.
  - Khi đã có:

```bash
cd be && npm run db:migrate && npm run db:seed && npm run db:check && npm run start:dev
curl -s localhost:3000/api/health/db   # {"status":"ok"}
```
  - Nếu lỗi SSL hoặc kết nối: thêm `sslmode=no-verify` vào cả hai chuỗi, rồi ghi cách xử lý này vào README.
- [ ] **Step 6: Báo cho chủ spa danh sách những gì tự kiểm tra trên trình duyệt:**
  1. Vào `/admin` thì bị chuyển sang `/admin/login`.
  2. Đăng nhập bằng admin của seed thì bị bắt đổi mật khẩu, đổi xong vào được `/admin`.
  3. Ở "Tài khoản & phân quyền", tạo một nhân viên, chép mật khẩu tạm, rồi đăng xuất.
  4. Đăng nhập bằng nhân viên đó thì bị bắt đổi mật khẩu, đổi xong vào `/staff`. Gõ thẳng `/admin/users` thì bị đưa về `/staff`.
  5. Đăng ký tài khoản khách ở `/register`. Vào `/admin` thì thấy câu "Tài khoản này không có quyền vào trang quản trị."
  6. Ở `/login` chọn quên mật khẩu, nhập email thì nhận được email (nếu đã điền Gmail), đặt lại mật khẩu và đăng nhập được.
