import { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { hashPassword } from '../src/auth/password';
import type { AccountStatus, Role, User } from '../src/generated/prisma/client';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { dbSchema, PrismaService } from '../src/prisma/prisma.service';
import { MailMessage, MailService } from '../src/mail/mail.service';
import { assertLocalTestDatabase } from './global-setup';

/** Thay MailService trong test: giữ lại email thay vì gửi. */
export class FakeMail {
  sent: MailMessage[] = [];
  send(m: MailMessage): Promise<void> {
    this.sent.push(m);
    return Promise.resolve();
  }
}

export async function createTestApp(opts: { controllers?: Type[] } = {}) {
  const mail = new FakeMail();
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
    controllers: opts.controllers ?? [],
  })
    .overrideProvider(MailService)
    .useValue(mail)
    .compile();
  const app: INestApplication = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return { app, prisma: app.get(PrismaService), mail };
}

const hashCache = new Map<string, Promise<string>>();

export async function createUser(
  prisma: PrismaService,
  p: {
    role: Role;
    email?: string;
    phone?: string;
    password?: string;
    status?: AccountStatus;
    mustChangePassword?: boolean;
    fullName?: string;
  },
): Promise<User> {
  const password = p.password ?? 'matkhau123';
  if (!hashCache.has(password)) hashCache.set(password, hashPassword(password));
  return prisma.user.create({
    data: {
      fullName: p.fullName ?? 'Người dùng test',
      email: p.email ?? null,
      phone: p.phone ?? null,
      passwordHash: await hashCache.get(password)!,
      role: p.role,
      status: p.status ?? 'active',
      mustChangePassword: p.mustChangePassword ?? false,
    },
  });
}

/** Đăng nhập qua route thật, trả về giá trị cho header `Cookie`. */
export async function loginCookie(
  app: INestApplication,
  identity: string,
  password = 'matkhau123',
): Promise<string> {
  const res = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ identity, password })
    .expect(200);
  const setCookie = res.headers['set-cookie'] as unknown as string[];
  return setCookie[0].split(';')[0];
}

/** Xóa sạch dữ liệu trong schema `test` (chỉ trên Postgres local). Ghi rõ schema, không dựa vào search_path. */
export async function resetData(prisma: PrismaService) {
  assertLocalTestDatabase();
  const schema = dbSchema();
  if (schema !== 'test')
    throw new Error('resetData chỉ chạy trên schema test.');
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = ${schema} AND tablename <> '_prisma_migrations'`;
  if (!tables.length) return;
  const list = tables.map((t) => `"${schema}"."${t.tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`,
  );
}
