import { checkRls } from '../scripts/check-rls';
import {
  createPrismaClient,
  dbSchema,
  sqlTable,
} from '../src/prisma/prisma.service';

describe('Kiểm tra RLS (npm run db:check)', () => {
  const prisma = createPrismaClient();
  const cleanUp = async () => {
    await prisma.$executeRaw`DROP POLICY IF EXISTS rls_probe_policy ON ${sqlTable('users')}`;
    await prisma.$executeRaw`DROP TABLE IF EXISTS ${sqlTable('rls_probe')}`;
  };

  beforeAll(cleanUp);
  afterEach(cleanUp);
  afterAll(() => prisma.$disconnect());

  it('sau migration: mọi bảng đã bật RLS, không có policy', async () => {
    expect(await checkRls(prisma, dbSchema())).toEqual([]);
  });

  it('báo tên bảng chưa bật RLS', async () => {
    await prisma.$executeRaw`CREATE TABLE ${sqlTable('rls_probe')} (id int)`;
    expect(await checkRls(prisma, dbSchema())).toEqual([
      'Bảng chưa bật RLS: rls_probe',
    ]);
  });

  it('báo policy, vì policy mở bảng cho anon key của Supabase', async () => {
    await prisma.$executeRaw`CREATE POLICY rls_probe_policy ON ${sqlTable('users')} USING (true)`;
    expect(await checkRls(prisma, dbSchema())).toEqual([
      'Bảng có policy (không được có): users.rls_probe_policy',
    ]);
  });

  it('schema không có bảng nào thì không được báo là ổn', async () => {
    expect(await checkRls(prisma, 'khong_co_schema_nay')).toEqual([
      'Không thấy bảng nào trong schema "khong_co_schema_nay". Hãy chạy npm run db:migrate hoặc kiểm tra DATABASE_SCHEMA.',
    ]);
  });
});
