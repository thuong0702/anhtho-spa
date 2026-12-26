import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '../generated/prisma/client';

/** Schema Postgres đang dùng: `DATABASE_SCHEMA` (test dùng `test`), mặc định `public`. */
export function dbSchema(): string {
  return process.env.DATABASE_SCHEMA || 'public';
}

/**
 * Tên bảng có kèm schema cho raw SQL, ví dụ `"public"."users"`.
 * Adapter chỉ gắn schema vào câu lệnh Prisma tự sinh; raw SQL phải tự ghi rõ, không dựa vào search_path.
 */
export function sqlTable(table: string): Prisma.Sql {
  const quote = (name: string) => `"${name.replace(/"/g, '""')}"`;
  return Prisma.raw(`${quote(dbSchema())}.${quote(table)}`);
}

function adapterOptions() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('Thiếu DATABASE_URL trong be/.env');
  const schema = process.env.DATABASE_SCHEMA || undefined;
  return new PrismaPg({ connectionString }, schema ? { schema } : undefined);
}

export function createPrismaClient() {
  return new PrismaClient({ adapter: adapterOptions() });
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    super({ adapter: adapterOptions() });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
