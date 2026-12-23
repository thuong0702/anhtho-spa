import { config } from 'dotenv';
import type { PrismaClient } from '../src/generated/prisma/client';
import { createPrismaClient } from '../src/prisma/prisma.service';
import { generateTempPassword, hashPassword } from '../src/auth/password';
import { normalizeEmail, normalizePhone } from '../src/common/validate';
import * as data from './seed-data';

export type SeedOptions = {
  samples: boolean;
  adminEmail: string;
  adminPassword: string;
};

/**
 * Tạo dữ liệu ban đầu. Chạy lại bao nhiêu lần cũng được: mỗi dòng chỉ được tạo khi chưa có
 * (theo slug, email, tên hạng, id 1 của settings), và không bao giờ ghi đè dữ liệu admin đã sửa,
 * kể cả mật khẩu admin.
 */
export async function runSeed(
  prisma: PrismaClient,
  opts: SeedOptions,
): Promise<void> {
  const adminEmail = normalizeEmail(opts.adminEmail);
  if (!adminEmail) throw new Error('SEED_ADMIN_EMAIL không phải email hợp lệ.');
  if (opts.adminPassword.length < 8)
    throw new Error('SEED_ADMIN_PASSWORD phải có ít nhất 8 ký tự.');

  await prisma.settings.upsert({
    where: { id: 1 },
    create: { id: 1, ...data.settings },
    update: {},
  });

  for (const tier of data.tiers) {
    await prisma.memberTier.upsert({
      where: { name: tier.name },
      create: tier,
      update: {},
    });
  }
  for (const category of data.categories) {
    await prisma.category.upsert({
      where: { id: category.id },
      create: category,
      update: {},
    });
  }
  for (const product of data.products) {
    await prisma.product.upsert({
      where: { id: product.id },
      create: product,
      update: {},
    });
  }
  for (const service of data.services) {
    await prisma.service.upsert({
      where: { id: service.id },
      create: service,
      update: {},
    });
  }

  await prisma.user.upsert({
    where: { email: adminEmail },
    create: {
      fullName: 'Quản trị viên',
      email: adminEmail,
      passwordHash: await hashPassword(opts.adminPassword),
      role: 'admin',
      mustChangePassword: true,
    },
    update: {},
  });

  for (const member of data.staff) {
    await upsertStaff(prisma, member, { bookable: true, status: 'active' });
  }

  if (!opts.samples) return;

  const samplePasswordHash = await hashPassword(data.SAMPLE_PASSWORD);
  for (const customer of data.sampleCustomers) {
    await prisma.user.upsert({
      where: { email: customer.email },
      create: {
        fullName: customer.fullName,
        email: customer.email,
        phone: normalizePhone(customer.phone),
        passwordHash: samplePasswordHash,
        role: 'customer',
      },
      update: {},
    });
  }
  const locked = data.sampleLockedStaff;
  await upsertStaff(
    prisma,
    {
      ...locked,
      phone: normalizePhone(locked.phone) ?? locked.phone,
      specialtyVi: '',
      specialtyEn: null,
    },
    { bookable: false, status: 'locked' },
  );
}

async function upsertStaff(
  prisma: PrismaClient,
  member: {
    fullName: string;
    email: string;
    phone: string;
    specialtyVi: string;
    specialtyEn: string | null;
  },
  opts: { bookable: boolean; status: 'active' | 'locked' },
) {
  // Mật khẩu ngẫu nhiên, không in ra: admin cấp lại mật khẩu tạm ở trang Tài khoản & phân quyền.
  const user = await prisma.user.upsert({
    where: { email: member.email },
    create: {
      fullName: member.fullName,
      email: member.email,
      phone: member.phone,
      passwordHash: await hashPassword(generateTempPassword()),
      role: 'staff',
      status: opts.status,
      mustChangePassword: true,
    },
    update: {},
  });
  await prisma.staffProfile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      specialtyVi: member.specialtyVi,
      specialtyEn: member.specialtyEn,
      bookable: opts.bookable,
      baseSalary: 0,
    },
    update: {},
  });
}

async function main() {
  config({ quiet: true });
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    console.error(
      'Thiếu SEED_ADMIN_EMAIL hoặc SEED_ADMIN_PASSWORD trong be/.env.',
    );
    process.exit(1);
  }
  const prisma = createPrismaClient();
  try {
    await runSeed(prisma, {
      samples: process.argv.includes('--samples'),
      adminEmail,
      adminPassword,
    });
    console.log('Seed xong');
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
