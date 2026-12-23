import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from '../src/prisma/prisma.service';
import { GuardTestController } from './fixtures/guard-test.controller';
import {
  createTestApp,
  createUser,
  FakeMail,
  loginCookie,
  resetData,
} from './helpers';

const GENERIC =
  'Nếu email có trong hệ thống, bạn sẽ nhận được link đặt lại mật khẩu trong vài phút.';
const INVALID_LINK = 'Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.';

describe('Quên, đặt lại và đổi mật khẩu', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let mail: FakeMail;
  let server: App;

  beforeAll(async () => {
    ({ app, prisma, mail } = await createTestApp({
      controllers: [GuardTestController],
    }));
    server = app.getHttpServer();
  });
  beforeEach(async () => {
    await resetData(prisma);
    mail.sent = [];
  });
  afterAll(() => app.close());

  const forgot = (body: object) =>
    request(server).post('/api/auth/forgot').send(body);
  const tokenFrom = (i = 0) => /token=([\w-]+)/.exec(mail.sent[i].text)![1];

  it('quên mật khẩu: gửi đúng 1 email, phản hồi như nhau', async () => {
    await createUser(prisma, { role: 'customer', email: 'lan@gmail.com' });
    expect(
      (await forgot({ email: 'lan@gmail.com' }).expect(201)).body.message,
    ).toBe(GENERIC);
    expect(
      (await forgot({ email: 'khong@co.vn' }).expect(201)).body.message,
    ).toBe(GENERIC);
    await forgot({ email: 'lan@gmail.com' });
    expect(mail.sent).toHaveLength(1);
    expect(mail.sent[0]).toMatchObject({
      to: 'lan@gmail.com',
      subject: 'Đặt lại mật khẩu Anh Thơ Beauty & Spa',
    });
    expect(mail.sent[0].text).toMatch(
      /http:\/\/localhost:5173\/reset-password\?token=[\w-]{43,}/,
    );
    expect(mail.sent[0].text).toContain(
      'Link có hiệu lực trong 30 phút. Nếu bạn không yêu cầu, hãy bỏ qua email này.',
    );
  });

  it('quên mật khẩu: email viết hoa vẫn nhận ra, body rác vẫn trả câu chung', async () => {
    await createUser(prisma, { role: 'customer', email: 'lan@gmail.com' });
    await forgot({ email: ' LAN@Gmail.com ' }).expect(201);
    expect(mail.sent).toHaveLength(1);
    for (const body of [{}, { email: 42 }, { email: 'khong-phai-email' }]) {
      expect((await forgot(body).expect(201)).body.message).toBe(GENERIC);
    }
    expect(mail.sent).toHaveLength(1);
  });

  it('quên mật khẩu: sau 60 giây được gửi lại, tài khoản bị khóa thì không gửi', async () => {
    await createUser(prisma, { role: 'customer', email: 'lan@gmail.com' });
    await createUser(prisma, {
      role: 'staff',
      email: 's@x.vn',
      status: 'locked',
    });
    await forgot({ email: 'lan@gmail.com' });
    await prisma.passwordReset.updateMany({
      data: { createdAt: new Date(Date.now() - 61_000) },
    });
    await forgot({ email: 'lan@gmail.com' });
    await forgot({ email: 's@x.vn' });
    expect(mail.sent.map((m) => m.to)).toEqual([
      'lan@gmail.com',
      'lan@gmail.com',
    ]);
  });

  it('đặt lại: đổi được mật khẩu, xóa phiên cũ, token dùng 1 lần', async () => {
    await createUser(prisma, { role: 'customer', email: 'lan@gmail.com' });
    const old = await loginCookie(app, 'lan@gmail.com');
    await forgot({ email: 'lan@gmail.com' });
    const token = tokenFrom();
    expect(
      (
        await request(server)
          .post('/api/auth/reset')
          .send({ token, password: 'ngan' })
          .expect(400)
      ).body.message,
    ).toBe('Mật khẩu phải có ít nhất 8 ký tự.');
    const ok = await request(server)
      .post('/api/auth/reset')
      .send({ token, password: 'matkhaumoi1' })
      .expect(201);
    expect(ok.body.message).toBe('Đã đặt lại mật khẩu. Vui lòng đăng nhập.');
    expect(
      (await request(server).get('/api/auth/me').set('Cookie', old)).body.user,
    ).toBeNull();
    await loginCookie(app, 'lan@gmail.com', 'matkhaumoi1');
    expect(
      (
        await request(server)
          .post('/api/auth/reset')
          .send({ token, password: 'matkhaumoi2' })
          .expect(400)
      ).body.message,
    ).toBe(INVALID_LINK);
  });

  it('đặt lại: token rác bị từ chối', async () => {
    for (const token of ['rac', '', 42, undefined]) {
      expect(
        (
          await request(server)
            .post('/api/auth/reset')
            .send({ token, password: 'matkhaumoi1' })
            .expect(400)
        ).body.message,
      ).toBe(INVALID_LINK);
    }
  });

  it('đặt lại: bỏ cờ bắt đổi mật khẩu và gỡ khóa tạm do đăng nhập sai', async () => {
    const u = await createUser(prisma, {
      role: 'staff',
      email: 's@x.vn',
      mustChangePassword: true,
    });
    await forgot({ email: 's@x.vn' });
    await prisma.user.update({
      where: { id: u.id },
      data: { lockedUntil: new Date(Date.now() + 600_000), failedLogins: 3 },
    });
    await request(server)
      .post('/api/auth/reset')
      .send({ token: tokenFrom(), password: 'matkhaumoi1' })
      .expect(201);
    expect(
      await prisma.user.findUniqueOrThrow({ where: { id: u.id } }),
    ).toMatchObject({
      mustChangePassword: false,
      lockedUntil: null,
      failedLogins: 0,
    });
    await loginCookie(app, 's@x.vn', 'matkhaumoi1');
  });

  it('token hết hạn bị từ chối', async () => {
    await createUser(prisma, { role: 'customer', email: 'lan@gmail.com' });
    await forgot({ email: 'lan@gmail.com' });
    await prisma.passwordReset.updateMany({
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await request(server)
      .post('/api/auth/reset')
      .send({ token: tokenFrom(), password: 'matkhaumoi1' })
      .expect(400);
  });

  it('token sống 30 phút', async () => {
    await createUser(prisma, { role: 'customer', email: 'lan@gmail.com' });
    await forgot({ email: 'lan@gmail.com' });
    const [reset] = await prisma.passwordReset.findMany();
    expect(Math.round((+reset.expiresAt - Date.now()) / 6e4)).toBe(30);
    expect(reset.tokenHash).not.toBe(tokenFrom());
  });

  it('đổi mật khẩu: kiểm tra mật khẩu cũ, bỏ cờ bắt đổi, giữ phiên hiện tại, xóa phiên khác', async () => {
    await createUser(prisma, {
      role: 'admin',
      email: 'a@x.vn',
      mustChangePassword: true,
    });
    const other = await loginCookie(app, 'a@x.vn');
    const c = await loginCookie(app, 'a@x.vn');
    const change = (body: object) =>
      request(server)
        .post('/api/auth/change-password')
        .set('Cookie', c)
        .send(body);
    expect(
      (
        await change({
          currentPassword: 'sai',
          newPassword: 'matkhaumoi1',
        }).expect(400)
      ).body.message,
    ).toBe('Mật khẩu hiện tại không đúng.');
    expect(
      (
        await change({
          currentPassword: 'matkhau123',
          newPassword: 'matkhau123',
        }).expect(400)
      ).body.message,
    ).toBe('Mật khẩu mới phải khác mật khẩu hiện tại.');
    expect(
      (
        await change({
          currentPassword: 'matkhau123',
          newPassword: 'ngan',
        }).expect(400)
      ).body.message,
    ).toBe('Mật khẩu phải có ít nhất 8 ký tự.');
    expect(
      (await request(server).get('/api/auth/me').set('Cookie', other)).body
        .user,
    ).not.toBeNull();
    const ok = await change({
      currentPassword: 'matkhau123',
      newPassword: 'matkhaumoi1',
    }).expect(201);
    expect(ok.body.user.mustChangePassword).toBe(false);
    await request(server).get('/api/test/any').set('Cookie', c).expect(200);
    expect(
      (await request(server).get('/api/auth/me').set('Cookie', other)).body
        .user,
    ).toBeNull();
    await loginCookie(app, 'a@x.vn', 'matkhaumoi1');
  });

  it('đổi mật khẩu cần đăng nhập', async () => {
    await request(server)
      .post('/api/auth/change-password')
      .send({ currentPassword: 'matkhau123', newPassword: 'matkhaumoi1' })
      .expect(401);
  });
});
