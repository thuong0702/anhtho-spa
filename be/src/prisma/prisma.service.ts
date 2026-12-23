import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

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
