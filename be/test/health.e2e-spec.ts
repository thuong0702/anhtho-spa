import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { dbSchema, PrismaService } from '../src/prisma/prisma.service';
import { createTestApp } from './helpers';

describe('Health và RLS', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
  });
  afterAll(() => app.close());

  it('GET /api/health/db trả ok', async () => {
    await request(app.getHttpServer())
      .get('/api/health/db')
      .expect(200, { status: 'ok' });
  });

  it('mọi bảng trong schema đều bật RLS', async () => {
    const rows = await prisma.$queryRaw<
      { relname: string; relrowsecurity: boolean }[]
    >`
      SELECT c.relname, c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = ${dbSchema()} AND c.relkind = 'r'`;
    expect(rows.length).toBeGreaterThanOrEqual(23);
    expect(rows.filter((r) => !r.relrowsecurity).map((r) => r.relname)).toEqual(
      [],
    );
  });
});
