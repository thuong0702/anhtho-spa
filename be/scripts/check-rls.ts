import { config } from 'dotenv';
import type { PrismaClient } from '../src/generated/prisma/client';
import { createPrismaClient, dbSchema } from '../src/prisma/prisma.service';

/**
 * Kiểm tra schema đúng như thiết kế: có bảng, mọi bảng bật Row Level Security, và không có policy nào
 * (một policy sẽ mở bảng đó cho anon key của Supabase). Trả danh sách lỗi; rỗng là ổn.
 */
export async function checkRls(
  prisma: PrismaClient,
  schema: string,
): Promise<string[]> {
  const tables = await prisma.$queryRaw<
    { relname: string; relrowsecurity: boolean }[]
  >`
    SELECT c.relname, c.relrowsecurity
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = ${schema} AND c.relkind IN ('r', 'p')
    ORDER BY c.relname`;
  if (tables.length === 0) {
    return [
      `Không thấy bảng nào trong schema "${schema}". Hãy chạy npm run db:migrate hoặc kiểm tra DATABASE_SCHEMA.`,
    ];
  }
  const policies = await prisma.$queryRaw<
    { tablename: string; policyname: string }[]
  >`
    SELECT tablename, policyname FROM pg_policies
    WHERE schemaname = ${schema}
    ORDER BY tablename, policyname`;
  return [
    ...tables
      .filter((t) => !t.relrowsecurity)
      .map((t) => `Bảng chưa bật RLS: ${t.relname}`),
    ...policies.map(
      (p) => `Bảng có policy (không được có): ${p.tablename}.${p.policyname}`,
    ),
  ];
}

async function main() {
  config({ quiet: true });
  const schema = dbSchema();
  const prisma = createPrismaClient();
  try {
    const problems = await checkRls(prisma, schema);
    if (problems.length) {
      problems.forEach((problem) => console.error(problem));
      process.exit(1);
    }
    console.log(
      `Schema "${schema}": mọi bảng đã bật RLS và không có policy nào.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
