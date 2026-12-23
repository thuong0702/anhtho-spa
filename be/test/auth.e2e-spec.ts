import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { hashToken } from '../src/auth/tokens';
import { PrismaService } from '../src/prisma/prisma.service';
import { GuardTestController } from './fixtures/guard-test.controller';
import { createTestApp, createUser, loginCookie, resetData } from './helpers';

describe('Đăng nhập, phiên và guard', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let server: App;

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp({
      controllers: [GuardTestController],
    }));
    server = app.getHttpServer();
  });
  beforeEach(() => resetData(prisma));
  afterAll(() => app.close());

  const login = (body: object) =>
    request(server).post('/api/auth/login').send(body);

  it('đăng ký: tạo customer, đặt cookie, /me trả user', async () => {
    const res = await request(server)
      .post('/api/auth/register')
      .send({
        name: 'Nguyễn Thị Lan',
        phone: '0987 654 321',
        email: 'Lan@Gmail.com',
        password: 'matkhau123',
      })
      .expect(201);
    expect(res.body.message).toBe('Tạo tài khoản thành công.');
    const cookie = (res.headers['set-cookie'] as unknown as string[])[0];
    expect(cookie).toMatch(/^anhtho_session=/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(cookie).not.toMatch(/Secure/);
    const me = await request(server)
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(me.body.user).toMatchObject({
      fullName: 'Nguyễn Thị Lan',
      email: 'lan@gmail.com',
      phone: '0987654321',
      role: 'customer',
      tier: null,
      mustChangePassword: false,
    });
    expect(me.body.user).not.toHaveProperty('passwordHash');
  });

  it('đăng ký thiếu hoặc sai dữ liệu → 400', async () => {
    for (const body of [
      {
        name: 'L',
        phone: '0987654321',
        email: 'a@x.vn',
        password: 'matkhau123',
      },
      { name: 'Lan', phone: '123', email: 'a@x.vn', password: 'matkhau123' },
      { name: 'Lan', phone: '0987654321', email: 'a@', password: 'matkhau123' },
      { name: 'Lan', phone: '0987654321', email: 'a@x.vn', password: 'ngan' },
      { name: 'Lan', phone: '0987654321', password: 'matkhau123' },
    ]) {
      const r = await request(server)
        .post('/api/auth/register')
        .send(body)
        .expect(400);
      expect(r.body.message).toBe(
        'Vui lòng kiểm tra họ tên, email, số điện thoại và mật khẩu (ít nhất 8 ký tự).',
      );
    }
    expect(await prisma.user.count()).toBe(0);
  });

  it('đăng ký trùng số điện thoại khác cách viết → 409', async () => {
    await createUser(prisma, { role: 'customer', phone: '0987654321' });
    const r = await request(server)
      .post('/api/auth/register')
      .send({
        name: 'Lan',
        phone: '+84 987 654 321',
        email: 'b@x.vn',
        password: 'matkhau123',
      })
      .expect(409);
    expect(r.body.message).toBe('Email hoặc số điện thoại đã được đăng ký.');
  });

  it('đăng ký trùng email viết hoa → 409', async () => {
    await createUser(prisma, { role: 'customer', email: 'lan@gmail.com' });
    await request(server)
      .post('/api/auth/register')
      .send({
        name: 'Lan',
        phone: '0911222333',
        email: 'LAN@gmail.com',
        password: 'matkhau123',
      })
      .expect(409);
  });

  it('đăng nhập bằng SĐT viết khác kiểu và email viết hoa', async () => {
    await createUser(prisma, {
      role: 'customer',
      phone: '0987654321',
      email: 'lan@gmail.com',
    });
    const r = await login({
      identity: '+84 987.654.321',
      password: 'matkhau123',
    }).expect(200);
    expect(r.body.user).toMatchObject({
      email: 'lan@gmail.com',
      role: 'customer',
    });
    await login({ identity: ' LAN@gmail.com ', password: 'matkhau123' }).expect(
      200,
    );
  });

  it('sai mật khẩu và không tồn tại cùng một thông báo', async () => {
    await createUser(prisma, { role: 'customer', email: 'lan@gmail.com' });
    for (const identity of ['lan@gmail.com', 'khong@co.vn', '??']) {
      const r = await login({ identity, password: 'sai12345' }).expect(401);
      expect(r.body.message).toBe('Sai thông tin đăng nhập hoặc mật khẩu.');
    }
  });

  it('body đăng nhập sai kiểu → 401, không phải 500', async () => {
    await login({ identity: 123, password: null }).expect(401);
    await login({}).expect(401);
  });

  it('sai 5 lần bị khóa 15 phút, hết hạn thì vào lại được', async () => {
    const u = await createUser(prisma, {
      role: 'customer',
      email: 'lan@gmail.com',
    });
    for (let i = 0; i < 5; i++)
      await login({ identity: 'lan@gmail.com', password: 'sai12345' });
    const r = await login({
      identity: 'lan@gmail.com',
      password: 'matkhau123',
    }).expect(403);
    expect(r.body.message).toBe(
      'Tài khoản tạm khóa do đăng nhập sai nhiều lần. Vui lòng thử lại sau 15 phút.',
    );
    const locked = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    expect(Math.round((+locked.lockedUntil! - Date.now()) / 6e4)).toBe(15);
    expect(locked.failedLogins).toBe(0);
    await prisma.user.update({
      where: { id: u.id },
      data: { lockedUntil: new Date(Date.now() - 1000) },
    });
    await login({ identity: 'lan@gmail.com', password: 'matkhau123' }).expect(
      200,
    );
  });

  it('đăng nhập đúng đặt lại bộ đếm sai', async () => {
    await createUser(prisma, { role: 'customer', email: 'lan@gmail.com' });
    for (let i = 0; i < 4; i++)
      await login({ identity: 'lan@gmail.com', password: 'sai12345' }).expect(
        401,
      );
    await login({ identity: 'lan@gmail.com', password: 'matkhau123' }).expect(
      200,
    );
    for (let i = 0; i < 4; i++)
      await login({ identity: 'lan@gmail.com', password: 'sai12345' }).expect(
        401,
      );
    await login({ identity: 'lan@gmail.com', password: 'matkhau123' }).expect(
      200,
    );
  });

  it('đoán song song cũng chỉ được 5 lần trước khi khóa', async () => {
    const u = await createUser(prisma, {
      role: 'customer',
      email: 'lan@gmail.com',
    });
    const results = await Promise.all(
      Array.from({ length: 12 }, (_, i) =>
        login({ identity: 'lan@gmail.com', password: `sai-${i}-abc` }),
      ),
    );
    const statuses = results.map((r) => r.status);
    expect(statuses.filter((s) => s === 401)).toHaveLength(4);
    expect(statuses.filter((s) => s === 403)).toHaveLength(8);
    await login({ identity: 'lan@gmail.com', password: 'matkhau123' }).expect(
      403,
    );
    const after = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    expect(after.lockedUntil! > new Date()).toBe(true);
  });

  it('tài khoản bị khóa không đăng nhập được', async () => {
    await createUser(prisma, {
      role: 'staff',
      email: 's@x.vn',
      status: 'locked',
    });
    const r = await login({
      identity: 's@x.vn',
      password: 'matkhau123',
    }).expect(403);
    expect(r.body.message).toBe('Tài khoản đã bị khóa. Vui lòng liên hệ spa.');
  });

  it('ghi nhớ 30 ngày, không ghi nhớ 12 giờ; DB chỉ lưu hash của token', async () => {
    const u = await createUser(prisma, {
      role: 'customer',
      email: 'lan@gmail.com',
    });
    const r = await login({
      identity: 'lan@gmail.com',
      password: 'matkhau123',
      remember: true,
    });
    await login({ identity: 'lan@gmail.com', password: 'matkhau123' });
    const [a, b] = await prisma.session.findMany({
      where: { userId: u.id },
      orderBy: { id: 'asc' },
    });
    expect(Math.round((+a.expiresAt - Date.now()) / 864e5)).toBe(30);
    expect(Math.round((+b.expiresAt - Date.now()) / 36e5)).toBe(12);
    const token = (r.headers['set-cookie'] as unknown as string[])[0]
      .split(';')[0]
      .split('=')[1];
    expect(a.tokenHash).toBe(hashToken(decodeURIComponent(token)));
    expect(a.tokenHash).not.toBe(token);
  });

  it('đăng xuất xóa phiên', async () => {
    await createUser(prisma, { role: 'customer', email: 'lan@gmail.com' });
    const c = await loginCookie(app, 'lan@gmail.com');
    const r = await request(server)
      .post('/api/auth/logout')
      .set('Cookie', c)
      .set('Content-Type', 'application/json')
      .send({})
      .expect(201);
    expect(r.body).toEqual({ ok: true });
    expect((r.headers['set-cookie'] as unknown as string[])[0]).toMatch(
      /^anhtho_session=;/,
    );
    expect(
      (await request(server).get('/api/auth/me').set('Cookie', c)).body.user,
    ).toBeNull();
    expect(await prisma.session.count()).toBe(0);
  });

  it('/me không có cookie hoặc cookie rác → user null', async () => {
    expect(
      (await request(server).get('/api/auth/me').expect(200)).body,
    ).toEqual({ user: null });
    expect(
      (
        await request(server)
          .get('/api/auth/me')
          .set('Cookie', 'anhtho_session=rac')
          .expect(200)
      ).body,
    ).toEqual({ user: null });
  });

  it('guard theo role', async () => {
    for (const [role, email] of [
      ['customer', 'c@x.vn'],
      ['staff', 's@x.vn'],
      ['admin', 'a@x.vn'],
    ] as const) {
      await createUser(prisma, { role, email });
    }
    expect(
      (await request(server).get('/api/test/any').expect(401)).body.message,
    ).toBe('Vui lòng đăng nhập.');
    const [c, s, a] = await Promise.all(
      ['c@x.vn', 's@x.vn', 'a@x.vn'].map((e) => loginCookie(app, e)),
    );
    await request(server).get('/api/test/any').set('Cookie', c).expect(200);
    expect(
      (
        await request(server)
          .get('/api/test/staff')
          .set('Cookie', c)
          .expect(403)
      ).body.message,
    ).toBe('Bạn không có quyền thực hiện thao tác này.');
    await request(server).get('/api/test/staff').set('Cookie', s).expect(200);
    await request(server).get('/api/test/staff').set('Cookie', a).expect(200);
    await request(server).get('/api/test/admin').set('Cookie', s).expect(403);
    await request(server).get('/api/test/admin').set('Cookie', a).expect(200);
  });

  it('bị hạ quyền khi đang đăng nhập → request kế tiếp bị chặn', async () => {
    const u = await createUser(prisma, { role: 'admin', email: 'a@x.vn' });
    const c = await loginCookie(app, 'a@x.vn');
    await request(server).get('/api/test/admin').set('Cookie', c).expect(200);
    await prisma.user.update({ where: { id: u.id }, data: { role: 'staff' } });
    await request(server).get('/api/test/admin').set('Cookie', c).expect(403);
  });

  it('bị khóa giữa chừng hoặc phiên hết hạn → 401 ngay', async () => {
    const u = await createUser(prisma, { role: 'staff', email: 's@x.vn' });
    const c = await loginCookie(app, 's@x.vn');
    await prisma.user.update({
      where: { id: u.id },
      data: { status: 'locked' },
    });
    await request(server).get('/api/test/any').set('Cookie', c).expect(401);
    expect(
      (await request(server).get('/api/auth/me').set('Cookie', c)).body.user,
    ).toBeNull();
    await prisma.user.update({
      where: { id: u.id },
      data: { status: 'active' },
    });
    await prisma.session.updateMany({
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await request(server).get('/api/test/any').set('Cookie', c).expect(401);
  });

  it('phải đổi mật khẩu: chặn route thường, /me và đăng xuất vẫn được', async () => {
    await createUser(prisma, {
      role: 'admin',
      email: 'a@x.vn',
      mustChangePassword: true,
    });
    const c = await loginCookie(app, 'a@x.vn');
    expect(
      (await request(server).get('/api/test/any').set('Cookie', c).expect(403))
        .body.message,
    ).toBe('Bạn cần đổi mật khẩu trước khi tiếp tục.');
    const me = await request(server)
      .get('/api/auth/me')
      .set('Cookie', c)
      .expect(200);
    expect(me.body.user.mustChangePassword).toBe(true);
    await request(server)
      .post('/api/auth/logout')
      .set('Cookie', c)
      .send({})
      .expect(201);
  });

  it('CSRF: POST không phải JSON bị chặn', async () => {
    await createUser(prisma, { role: 'customer', email: 'c@x.vn' });
    const c = await loginCookie(app, 'c@x.vn');
    for (const type of ['text/plain', 'application/x-www-form-urlencoded']) {
      const r = await request(server)
        .post('/api/test/echo')
        .set('Cookie', c)
        .set('Content-Type', type)
        .send('x=1')
        .expect(403);
      expect(r.body.message).toBe('Yêu cầu không hợp lệ.');
    }
    await request(server).post('/api/test/echo').set('Cookie', c).expect(403);
    await request(server)
      .post('/api/test/echo')
      .set('Cookie', c)
      .set('Content-Type', 'multipart/form-data; boundary=x')
      .send('')
      .expect(403);
    await request(server)
      .post('/api/test/echo')
      .set('Cookie', c)
      .send({})
      .expect(201);
  });

  it('health vẫn công khai', async () => {
    await request(server).get('/api/health/db').expect(200);
  });
});
