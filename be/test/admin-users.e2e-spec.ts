import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { runSeed } from '../prisma/seed';
import { PrismaService } from '../src/prisma/prisma.service';
import { UsersService } from '../src/users/users.service';
import { createTestApp, createUser, loginCookie, resetData } from './helpers';

type Row = { id: number; email: string | null; [key: string]: unknown };

describe('API Tài khoản & phân quyền', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let server: App;
  let A: string;

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
    server = app.getHttpServer();
  });
  beforeEach(async () => {
    await resetData(prisma);
    await runSeed(prisma, {
      samples: false,
      adminEmail: 'admin@test.local',
      adminPassword: 'Admin@12345',
    });
    await createUser(prisma, { role: 'admin', email: 'a@x.vn' });
    A = await loginCookie(app, 'a@x.vn');
  });
  afterAll(() => app.close());

  const asAdmin = {
    get: (url: string) => request(server).get(url).set('Cookie', A),
    post: (url: string, body: object = {}) =>
      request(server).post(url).set('Cookie', A).send(body),
    patch: (url: string, body: object) =>
      request(server).patch(url).set('Cookie', A).send(body),
  };
  const me = () =>
    prisma.user.findUniqueOrThrow({ where: { email: 'a@x.vn' } });

  it('nhân viên bị chặn, admin xem được danh sách', async () => {
    await createUser(prisma, { role: 'staff', email: 's@x.vn' });
    const S = await loginCookie(app, 's@x.vn');
    await request(server).get('/api/admin/users').set('Cookie', S).expect(403);
    await request(server).get('/api/admin/users').expect(401);
    const r = await asAdmin.get('/api/admin/users').expect(200);
    expect(
      (r.body as Row[]).find((u) => u.email === 'tuannguyen@spa.com'),
    ).toMatchObject({
      role: 'staff',
      status: 'active',
      staff: { bookable: true, specialtyVi: 'Massage và thư giãn cơ thể' },
      totalSpend: 0,
      tier: null,
    });
    expect((r.body as Row[])[0].email).toBe('s@x.vn');
    expect(JSON.stringify(r.body)).not.toContain('passwordHash');
  });

  it('tạo nhân viên → mật khẩu tạm đăng nhập được và bị bắt đổi', async () => {
    const r = await asAdmin
      .post('/api/admin/users', {
        fullName: 'Lê Thị Dung',
        phone: '0977 222 333',
        role: 'staff',
        staff: { specialtyVi: 'Gội đầu', baseSalary: 7000000 },
      })
      .expect(201);
    expect(r.body.tempPassword).toMatch(/^[A-HJ-NP-Za-km-z2-9]{10}$/);
    expect(r.body.user).toMatchObject({
      phone: '0977222333',
      email: null,
      role: 'staff',
      staff: { bookable: true, baseSalary: 7000000, specialtyVi: 'Gội đầu' },
    });
    const login = await request(server)
      .post('/api/auth/login')
      .send({ identity: '0977222333', password: r.body.tempPassword })
      .expect(200);
    expect(login.body.user.mustChangePassword).toBe(true);
  });

  it('tạo admin và khách VIP có hạng', async () => {
    const vang = await prisma.memberTier.findUniqueOrThrow({
      where: { name: 'Vàng' },
    });
    const admin = await asAdmin
      .post('/api/admin/users', {
        fullName: 'Quản lý 2',
        email: 'QL2@x.vn',
        role: 'admin',
      })
      .expect(201);
    expect(admin.body.user).toMatchObject({
      email: 'ql2@x.vn',
      role: 'admin',
      staff: { bookable: false },
    });
    const vip = await asAdmin
      .post('/api/admin/users', {
        fullName: 'Khách VIP',
        email: 'vip@x.vn',
        role: 'customer',
        tierId: vang.id,
      })
      .expect(201);
    expect(vip.body.user).toMatchObject({
      tier: { name: 'Vàng', color: '#D4A017' },
      staff: null,
    });
  });

  it('trùng SĐT khác cách viết → 409; thiếu email và SĐT → 400', async () => {
    expect(
      (
        await asAdmin
          .post('/api/admin/users', {
            fullName: 'X Y',
            phone: '+84 909 888 777',
            role: 'customer',
          })
          .expect(409)
      ).body.message,
    ).toBe('Email hoặc số điện thoại đã được dùng cho tài khoản khác.');
    expect(
      (
        await asAdmin
          .post('/api/admin/users', { fullName: 'X Y', role: 'customer' })
          .expect(400)
      ).body.message,
    ).toBe('Cần ít nhất email hoặc số điện thoại.');
  });

  it('dữ liệu sai → đúng thông báo', async () => {
    const cases: [object, string][] = [
      [
        { fullName: 'X', email: 'x@x.vn', role: 'customer' },
        'Vui lòng nhập họ tên từ 2 đến 120 ký tự.',
      ],
      [
        { fullName: 'X Y', email: 'x@', role: 'customer' },
        'Email không hợp lệ.',
      ],
      [
        { fullName: 'X Y', phone: '123', role: 'customer' },
        'Số điện thoại không hợp lệ.',
      ],
      [
        { fullName: 'X Y', email: 'x@x.vn', role: 'customer', tierId: 9999 },
        'Hạng thành viên không hợp lệ.',
      ],
      [
        { fullName: 'X Y', email: 'x@x.vn', role: 'staff', tierId: 1 },
        'Hạng thành viên không hợp lệ.',
      ],
    ];
    for (const [body, message] of cases) {
      expect(
        (await asAdmin.post('/api/admin/users', body).expect(400)).body.message,
      ).toBe(message);
    }
    await asAdmin
      .post('/api/admin/users', {
        fullName: 'X Y',
        email: 'x@x.vn',
        role: 'boss',
      })
      .expect(400);
  });

  it('gán hạng cho khách; đổi sang nhân viên thì mất hạng', async () => {
    const c = await createUser(prisma, { role: 'customer', email: 'c@x.vn' });
    const vang = await prisma.memberTier.findUniqueOrThrow({
      where: { name: 'Vàng' },
    });
    expect(
      (
        await asAdmin
          .patch(`/api/admin/users/${c.id}`, { tierId: vang.id })
          .expect(200)
      ).body.tier,
    ).toMatchObject({ name: 'Vàng' });
    expect(
      (
        await asAdmin
          .patch(`/api/admin/users/${c.id}`, { role: 'staff' })
          .expect(200)
      ).body,
    ).toMatchObject({ tier: null, role: 'staff', staff: { bookable: true } });
  });

  it('nhân viên bị đổi về khách thì không còn nhận lịch; gán hạng cho nhân viên bị từ chối', async () => {
    const tuan = await prisma.user.findUniqueOrThrow({
      where: { email: 'tuannguyen@spa.com' },
    });
    await asAdmin
      .patch(`/api/admin/users/${tuan.id}`, { tierId: 1 })
      .expect(400);
    const r = await asAdmin
      .patch(`/api/admin/users/${tuan.id}`, { role: 'customer' })
      .expect(200);
    expect(r.body).toMatchObject({
      role: 'customer',
      staff: { bookable: false },
    });
  });

  it('sửa tên, SĐT và thông tin nhân viên', async () => {
    const tuan = await prisma.user.findUniqueOrThrow({
      where: { email: 'tuannguyen@spa.com' },
    });
    const r = await asAdmin
      .patch(`/api/admin/users/${tuan.id}`, {
        fullName: 'Nguyễn Văn Tuấn Anh',
        phone: '0909 111 222',
        staff: { baseSalary: 8000000, bookable: false },
      })
      .expect(200);
    expect(r.body).toMatchObject({
      fullName: 'Nguyễn Văn Tuấn Anh',
      phone: '0909111222',
      staff: {
        baseSalary: 8000000,
        bookable: false,
        specialtyVi: 'Massage và thư giãn cơ thể',
      },
    });
    expect(
      (
        await asAdmin
          .patch(`/api/admin/users/${tuan.id}`, { email: null, phone: null })
          .expect(400)
      ).body.message,
    ).toBe('Cần ít nhất email hoặc số điện thoại.');
  });

  it('không tự đổi quyền hoặc tự khóa mình', async () => {
    const self = await me();
    const msg = 'Bạn không thể tự đổi quyền hoặc khóa chính mình.';
    expect(
      (
        await asAdmin
          .patch(`/api/admin/users/${self.id}`, { role: 'staff' })
          .expect(400)
      ).body.message,
    ).toBe(msg);
    expect(
      (
        await asAdmin
          .post(`/api/admin/users/${self.id}/status`, { status: 'locked' })
          .expect(400)
      ).body.message,
    ).toBe(msg);
    expect(
      (
        await asAdmin
          .post('/api/admin/users/bulk-status', {
            ids: [self.id],
            status: 'locked',
          })
          .expect(400)
      ).body.message,
    ).toBe(msg);
    await asAdmin
      .patch(`/api/admin/users/${self.id}`, { fullName: 'Tôi Đổi Tên' })
      .expect(200);
  });

  it('khóa tài khoản → phiên của họ mất hiệu lực ngay; mở khóa thì gỡ khóa tạm', async () => {
    const s = await createUser(prisma, { role: 'staff', email: 's@x.vn' });
    const S = await loginCookie(app, 's@x.vn');
    const r = await asAdmin
      .post(`/api/admin/users/${s.id}/status`, { status: 'locked' })
      .expect(201);
    expect(r.body.status).toBe('locked');
    expect(
      (await request(server).get('/api/auth/me').set('Cookie', S)).body.user,
    ).toBeNull();
    await prisma.user.update({
      where: { id: s.id },
      data: { lockedUntil: new Date(Date.now() + 600_000), failedLogins: 2 },
    });
    expect(
      (
        await asAdmin
          .post(`/api/admin/users/${s.id}/status`, { status: 'active' })
          .expect(201)
      ).body,
    ).toMatchObject({ status: 'active', lockedUntil: null });
    await loginCookie(app, 's@x.vn');
  });

  it('bị hạ quyền admin → mất quyền vào API admin ngay', async () => {
    const b = await createUser(prisma, { role: 'admin', email: 'b@x.vn' });
    const B = await loginCookie(app, 'b@x.vn');
    await request(server).get('/api/admin/users').set('Cookie', B).expect(200);
    await asAdmin
      .patch(`/api/admin/users/${b.id}`, { role: 'staff' })
      .expect(200);
    await request(server).get('/api/admin/users').set('Cookie', B).expect(403);
  });

  it('khóa hàng loạt', async () => {
    const c1 = await createUser(prisma, { role: 'customer', email: 'c1@x.vn' });
    const c2 = await createUser(prisma, { role: 'customer', email: 'c2@x.vn' });
    const C1 = await loginCookie(app, 'c1@x.vn');
    const r = await asAdmin
      .post('/api/admin/users/bulk-status', {
        ids: [c1.id, c2.id],
        status: 'locked',
      })
      .expect(201);
    expect(r.body).toEqual({ updated: 2 });
    expect(
      await prisma.user.count({
        where: { id: { in: [c1.id, c2.id] }, status: 'locked' },
      }),
    ).toBe(2);
    expect(
      (await request(server).get('/api/auth/me').set('Cookie', C1)).body.user,
    ).toBeNull();
    for (const ids of [[], 'x', [0], ['a']]) {
      await asAdmin
        .post('/api/admin/users/bulk-status', { ids, status: 'locked' })
        .expect(400);
    }
    await asAdmin
      .post('/api/admin/users/bulk-status', { ids: [c1.id], status: 'gone' })
      .expect(400);
  });

  it('đặt lại mật khẩu → mật khẩu tạm mới, bắt đổi, xóa phiên', async () => {
    const s = await createUser(prisma, { role: 'staff', email: 's@x.vn' });
    const S = await loginCookie(app, 's@x.vn');
    const r = await asAdmin
      .post(`/api/admin/users/${s.id}/reset-password`)
      .expect(201);
    expect(r.body.tempPassword).toMatch(/^[A-HJ-NP-Za-km-z2-9]{10}$/);
    expect(
      (await request(server).get('/api/auth/me').set('Cookie', S)).body.user,
    ).toBeNull();
    expect(
      (
        await request(server)
          .post('/api/auth/login')
          .send({ identity: 's@x.vn', password: r.body.tempPassword })
          .expect(200)
      ).body.user.mustChangePassword,
    ).toBe(true);
  });

  it('id không tồn tại → 404', async () => {
    for (const id of ['99999', 'abc', '0', '99999999999']) {
      const r = await asAdmin
        .patch(`/api/admin/users/${id}`, { fullName: 'Ai Đó' })
        .expect(404);
      expect(r.body.message).toBe('Không tìm thấy tài khoản.');
    }
    await asAdmin
      .post('/api/admin/users/99999/status', { status: 'locked' })
      .expect(404);
    await asAdmin.post('/api/admin/users/99999/reset-password').expect(404);
  });

  it('hai admin khóa nhau cùng lúc → vẫn còn ít nhất 1 admin hoạt động', async () => {
    const b = await createUser(prisma, { role: 'admin', email: 'b@x.vn' });
    const B = await loginCookie(app, 'b@x.vn');
    const self = await me();
    const seedAdmin = await prisma.user.findUniqueOrThrow({
      where: { email: 'admin@test.local' },
    });
    await prisma.user.update({
      where: { id: seedAdmin.id },
      data: { status: 'locked' },
    });
    const results = await Promise.all([
      request(server)
        .post(`/api/admin/users/${b.id}/status`)
        .set('Cookie', A)
        .send({ status: 'locked' }),
      request(server)
        .post(`/api/admin/users/${self.id}/status`)
        .set('Cookie', B)
        .send({ status: 'locked' }),
    ]);
    expect(
      await prisma.user.count({ where: { role: 'admin', status: 'active' } }),
    ).toBeGreaterThanOrEqual(1);
    const refused = results.filter((r) => r.status === 400);
    for (const r of refused) {
      expect(['Phải còn ít nhất một quản trị viên đang hoạt động.']).toContain(
        r.body.message,
      );
    }
  });

  it('không khóa hoặc hạ quyền admin hoạt động cuối cùng', async () => {
    const users = app.get(UsersService);
    const self = await me();
    const seedAdmin = await prisma.user.findUniqueOrThrow({
      where: { email: 'admin@test.local' },
    });
    await prisma.user.update({
      where: { id: seedAdmin.id },
      data: { status: 'locked' },
    });
    const msg = 'Phải còn ít nhất một quản trị viên đang hoạt động.';
    // Người thao tác giả định (id 999999) để vượt qua luật "không tự khóa mình".
    await expect(
      users.setStatus(999999, self.id, { status: 'locked' }),
    ).rejects.toThrow(msg);
    await expect(
      users.update(999999, self.id, { role: 'staff' }),
    ).rejects.toThrow(msg);
    await expect(
      users.bulkStatus(999999, { ids: [self.id], status: 'locked' }),
    ).rejects.toThrow(msg);
    expect(await me()).toMatchObject({ role: 'admin', status: 'active' });
    await users.setStatus(999999, seedAdmin.id, { status: 'active' });
    await users.setStatus(999999, self.id, { status: 'locked' });
  });

  it('kiểm tra admin cuối không phụ thuộc search_path của kết nối', async () => {
    const users = app.get(UsersService);
    const self = await me();
    await prisma.user.updateMany({
      where: { email: 'admin@test.local' },
      data: { status: 'locked' },
    });
    // prisma dev dùng chung một phiên: đổi search_path ở đây ảnh hưởng mọi kết nối.
    await prisma.$executeRawUnsafe('SET search_path TO public');
    try {
      await expect(
        users.setStatus(999999, self.id, { status: 'locked' }),
      ).rejects.toThrow('Phải còn ít nhất một quản trị viên đang hoạt động.');
    } finally {
      await prisma.$executeRawUnsafe('SET search_path TO test');
    }
  });

  it('tổng chi tiêu chỉ tính đơn đã giao và hóa đơn hoàn thành', async () => {
    const c = await createUser(prisma, { role: 'customer', email: 'c@x.vn' });
    const self = await me();
    const base = {
      customerId: c.id,
      customerName: 'C',
      phone: '0911111111',
      address: 'Vinh',
      paymentMethod: 'cod' as const,
      subtotal: 0,
    };
    await prisma.order.create({
      data: { ...base, total: 500000, status: 'delivered' },
    });
    await prisma.order.create({
      data: { ...base, total: 300000, status: 'cancelled' },
    });
    await prisma.storeTransaction.create({
      data: {
        customerId: c.id,
        customerLabel: 'C',
        createdById: self.id,
        date: new Date(),
        subtotal: 200000,
        total: 200000,
        payment: 'cash',
        status: 'completed',
      },
    });
    await prisma.storeTransaction.create({
      data: {
        customerId: c.id,
        customerLabel: 'C',
        createdById: self.id,
        date: new Date(),
        subtotal: 90000,
        total: 90000,
        payment: 'cash',
        status: 'awaiting_payment',
      },
    });
    const row = ((await asAdmin.get('/api/admin/users')).body as Row[]).find(
      (u) => u.id === c.id,
    );
    expect(row?.totalSpend).toBe(700000);
  });

  it('danh sách hạng', async () => {
    expect(
      ((await asAdmin.get('/api/admin/tiers').expect(200)).body as Row[]).map(
        (t) => t.name,
      ),
    ).toEqual(['Bạc', 'Vàng', 'Kim cương']);
  });
});
