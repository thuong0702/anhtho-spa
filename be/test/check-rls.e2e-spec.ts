import { tablesWithoutRls } from '../scripts/check-rls';
import {
  createPrismaClient,
  dbSchema,
  sqlTable,
} from '../src/prisma/prisma.service';

describe('Kiểm tra RLS (npm run db:check)', () => {
  const prisma = createPrismaClient();
  const dropProbe = () =>
    prisma.$executeRaw`DROP TABLE IF EXISTS ${sqlTable('rls_probe')}`;

  beforeAll(dropProbe);
  afterAll(async () => {
    await dropProbe();
    await prisma.$disconnect();
  });

  it('mọi bảng sau migration đều đã bật RLS', async () => {
    expect(await tablesWithoutRls(prisma, dbSchema())).toEqual([]);
  });

  it('báo tên bảng mới chưa bật RLS', async () => {
    await prisma.$executeRaw`CREATE TABLE ${sqlTable('rls_probe')} (id int)`;
    expect(await tablesWithoutRls(prisma, dbSchema())).toEqual(['rls_probe']);
  });
});
