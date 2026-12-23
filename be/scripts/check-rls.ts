import { config } from 'dotenv';
import type { PrismaClient } from '../src/generated/prisma/client';
import { createPrismaClient, dbSchema } from '../src/prisma/prisma.service';

/** Các bảng trong `schema` chưa bật Row Level Security, xếp theo tên. */
export async function tablesWithoutRls(
  prisma: PrismaClient,
  schema: string,
): Promise<string[]> {
  const rows = await prisma.$queryRaw<{ relname: string }[]>`
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = ${schema}
      AND c.relkind IN ('r', 'p')
      AND NOT c.relrowsecurity
    ORDER BY c.relname`;
  return rows.map((r) => r.relname);
}

async function main() {
  config({ quiet: true });
  const schema = dbSchema();
  const prisma = createPrismaClient();
  try {
    const missing = await tablesWithoutRls(prisma, schema);
    if (missing.length) {
      console.error(
        `Các bảng chưa bật RLS trong schema "${schema}": ${missing.join(', ')}`,
      );
      process.exit(1);
    }
    console.log(`Mọi bảng trong schema "${schema}" đã bật RLS.`);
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
