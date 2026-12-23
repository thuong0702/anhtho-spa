import { runSeed } from '../prisma/seed';
import { createPrismaClient } from '../src/prisma/prisma.service';
import { verifyPassword } from '../src/auth/password';
import { resetData } from './helpers';

describe('Seed dữ liệu ban đầu', () => {
  const prisma = createPrismaClient();
  const base = {
    samples: false,
    adminEmail: 'admin@test.local',
    adminPassword: 'Admin@12345',
  };

  beforeEach(() => resetData(prisma as never));
  afterAll(() => prisma.$disconnect());

  it('seed phần chung đúng số lượng và chạy lại không nhân đôi', async () => {
    await runSeed(prisma, base);
    await runSeed(prisma, base);
    expect(await prisma.product.count()).toBe(8);
    expect(await prisma.service.count()).toBe(5);
    expect(await prisma.category.count()).toBe(8);
    expect(await prisma.memberTier.count()).toBe(3);
    expect(await prisma.user.count({ where: { role: 'admin' } })).toBe(1);
    expect(await prisma.staffProfile.count({ where: { bookable: true } })).toBe(
      2,
    );
    expect(await prisma.settings.count()).toBe(1);
  });

  it('giá trị lấy đúng từ frontend', async () => {
    await runSeed(prisma, base);
    expect(
      await prisma.product.findUnique({ where: { id: 'serum' } }),
    ).toMatchObject({
      price: 680000,
      oldPrice: 890000,
      badge: 'best',
      stock: 18,
      sku: 'SP001',
      categoryId: 'face',
      sortOrder: 1,
    });
    expect(
      await prisma.product.findUnique({ where: { id: 'body-cream' } }),
    ).toMatchObject({ sku: 'SP008', stock: 5, sortOrder: 8, oldPrice: 520000 });
    expect(
      await prisma.service.findUnique({ where: { id: 'facial' } }),
    ).toMatchObject({
      price: 680000,
      durationMinutes: 60,
      featured: true,
      categoryId: 'skin-service',
    });
    expect(
      await prisma.service.findUnique({ where: { id: 'acupressure' } }),
    ).toMatchObject({
      featured: false,
      shortVi: 'Thả lỏng · cân bằng · phục hồi',
      categoryId: 'relax-service',
      price: 590000,
      image: '/home/service-acupressure.webp',
      gallery: [
        '/home/service-body.webp',
        '/home/service-headspa.webp',
        '/home/service-acupressure.webp',
      ],
    });
    const facial = await prisma.service.findUniqueOrThrow({
      where: { id: 'facial' },
    });
    expect(facial.descriptionVi).toMatch(
      /^Liệu trình chăm sóc da mặt được điều chỉnh theo tình trạng da/,
    );
    expect(facial.nameVi).toBe('Massage mặt');
    const settings = await prisma.settings.findUnique({ where: { id: 1 } });
    expect(settings).toMatchObject({
      shopName: 'Anh Thơ Beauty & Spa',
      freeShippingThreshold: 500000,
      shippingFee: 30000,
    });
    expect(settings?.bookingSlots).toHaveLength(9);
    expect(
      await prisma.memberTier.findMany({
        orderBy: { sortOrder: 'asc' },
        select: { name: true },
      }),
    ).toEqual([{ name: 'Bạc' }, { name: 'Vàng' }, { name: 'Kim cương' }]);
    expect(
      await prisma.user.findUnique({ where: { email: 'admin@test.local' } }),
    ).toMatchObject({
      role: 'admin',
      mustChangePassword: true,
      fullName: 'Quản trị viên',
    });
    expect(
      await prisma.user.findUnique({ where: { email: 'tuannguyen@spa.com' } }),
    ).toMatchObject({
      role: 'staff',
      phone: '0909888777',
      mustChangePassword: true,
    });
  });

  it('chạy lại seed không ghi đè mật khẩu admin đã đổi', async () => {
    await runSeed(prisma, base);
    await prisma.user.update({
      where: { email: 'admin@test.local' },
      data: { passwordHash: 'scrypt$changed', mustChangePassword: false },
    });
    await runSeed(prisma, { ...base, adminPassword: 'KhacHoanToan1' });
    expect(
      await prisma.user.findUnique({ where: { email: 'admin@test.local' } }),
    ).toMatchObject({
      passwordHash: 'scrypt$changed',
      mustChangePassword: false,
    });
  });

  it('mật khẩu admin mới seed đăng nhập được', async () => {
    await runSeed(prisma, base);
    const admin = await prisma.user.findUniqueOrThrow({
      where: { email: 'admin@test.local' },
    });
    expect(await verifyPassword('Admin@12345', admin.passwordHash)).toBe(true);
  });

  it('--samples thêm khách mẫu và nhân viên bị khóa', async () => {
    await runSeed(prisma, { ...base, samples: true });
    await runSeed(prisma, { ...base, samples: true });
    expect(
      await prisma.user.findUnique({ where: { email: 'lannguyen@gmail.com' } }),
    ).toMatchObject({
      role: 'customer',
      phone: '0987654321',
    });
    expect(
      await prisma.user.findUnique({ where: { email: 'dung.le@spa.com' } }),
    ).toMatchObject({
      role: 'staff',
      status: 'locked',
    });
    expect(await prisma.user.count({ where: { role: 'customer' } })).toBe(6);
  });
});
