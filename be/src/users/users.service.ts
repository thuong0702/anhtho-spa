import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { generateTempPassword, hashPassword } from '../auth/password';
import { SessionService } from '../auth/session.service';
import { isUniqueViolation } from '../common/prisma-errors';
import type { Prisma, Role } from '../generated/prisma/client';
import { PrismaService, sqlTable } from '../prisma/prisma.service';
import {
  AdminUserRow,
  MSG,
  parseBulkStatus,
  parseCreate,
  parsePatch,
  parseStatus,
  StaffInput,
  toAdminUserRow,
} from './dto';

const withRelations = { tier: true, staffProfile: true } as const;

function rethrowDuplicate(error: unknown): never {
  if (isUniqueViolation(error)) throw new ConflictException(MSG.duplicate);
  throw error;
}

function staffDefaults(role: Role, staff: StaffInput | undefined) {
  return {
    specialtyVi: staff?.specialtyVi ?? '',
    specialtyEn: staff?.specialtyEn ?? null,
    bookable: staff?.bookable ?? role === 'staff',
    baseSalary: staff?.baseSalary ?? 0,
  };
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionService,
  ) {}

  async list(): Promise<AdminUserRow[]> {
    const [users, spend] = await Promise.all([
      this.prisma.user.findMany({
        include: withRelations,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
      this.spendByCustomer(),
    ]);
    return users.map((u) => toAdminUserRow(u, spend.get(u.id) ?? 0));
  }

  tiers() {
    return this.prisma.memberTier.findMany({
      orderBy: { sortOrder: 'asc' },
      select: {
        id: true,
        name: true,
        color: true,
        serviceDiscountPercent: true,
        productDiscountPercent: true,
      },
    });
  }

  async row(id: number): Promise<AdminUserRow> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: withRelations,
    });
    if (!user) throw new NotFoundException(MSG.notFound);
    const spend = await this.spendByCustomer([id]);
    return toAdminUserRow(user, spend.get(id) ?? 0);
  }

  async create(
    body: unknown,
  ): Promise<{ user: AdminUserRow; tempPassword: string }> {
    const input = parseCreate(body);
    await this.assertTier(input.tierId, input.role);
    const tempPassword = generateTempPassword();
    const passwordHash = await hashPassword(tempPassword);
    const user = await this.prisma.user
      .create({
        data: {
          fullName: input.fullName,
          email: input.email,
          phone: input.phone,
          role: input.role,
          tierId: input.tierId,
          passwordHash,
          mustChangePassword: true,
          staffProfile:
            input.role === 'customer'
              ? undefined
              : { create: staffDefaults(input.role, input.staff) },
        },
      })
      .catch(rethrowDuplicate);
    return { user: await this.row(user.id), tempPassword };
  }

  async update(
    actorId: number,
    id: number,
    body: unknown,
  ): Promise<AdminUserRow> {
    const patch = parsePatch(body);
    const current = await this.prisma.user.findUnique({
      where: { id },
      include: { staffProfile: true },
    });
    if (!current) throw new NotFoundException(MSG.notFound);

    const role = patch.role ?? current.role;
    const roleChanges = role !== current.role;
    if (roleChanges && id === actorId) throw new BadRequestException(MSG.self);

    const email = patch.email !== undefined ? patch.email : current.email;
    const phone = patch.phone !== undefined ? patch.phone : current.phone;
    if (!email && !phone) throw new BadRequestException(MSG.needContact);

    // Hạng chỉ dành cho khách; đổi sang nhân viên/admin thì mất hạng.
    await this.assertTier(patch.tierId ?? null, role);
    const tierId =
      role !== 'customer'
        ? null
        : patch.tierId !== undefined
          ? patch.tierId
          : current.tierId;

    await this.prisma
      .$transaction(async (tx) => {
        if (roleChanges) {
          await this.assertAdminsRemain(tx, role === 'admin' ? [] : [id]);
        }
        await tx.user.update({
          where: { id },
          data: {
            fullName: patch.fullName,
            email,
            phone,
            role,
            tierId,
          },
        });
        if (role !== 'customer') {
          await tx.staffProfile.upsert({
            where: { userId: id },
            create: { userId: id, ...staffDefaults(role, patch.staff) },
            update: { ...patch.staff },
          });
        } else if (current.staffProfile) {
          // Không còn là nhân viên thì không nhận lịch nữa (hồ sơ lương vẫn giữ).
          await tx.staffProfile.update({
            where: { userId: id },
            data: { bookable: false },
          });
        }
      })
      .catch(rethrowDuplicate);
    return this.row(id);
  }

  async setStatus(
    actorId: number,
    id: number,
    body: unknown,
  ): Promise<AdminUserRow> {
    const status = parseStatus(body);
    if (id === actorId && status === 'locked') {
      throw new BadRequestException(MSG.self);
    }
    await this.assertExists(id);
    await this.prisma.$transaction(async (tx) => {
      await this.assertAdminsRemain(tx, status === 'locked' ? [id] : []);
      await tx.user.update({
        where: { id },
        data:
          status === 'active'
            ? { status, lockedUntil: null, failedLogins: 0 }
            : { status },
      });
    });
    if (status === 'locked') await this.sessions.revokeAll(id);
    return this.row(id);
  }

  async bulkStatus(
    actorId: number,
    body: unknown,
  ): Promise<{ updated: number }> {
    const { ids, status } = parseBulkStatus(body);
    if (ids.includes(actorId)) throw new BadRequestException(MSG.self);
    const updated = await this.prisma.$transaction(async (tx) => {
      await this.assertAdminsRemain(tx, status === 'locked' ? ids : []);
      const result = await tx.user.updateMany({
        where: { id: { in: ids } },
        data:
          status === 'active'
            ? { status, lockedUntil: null, failedLogins: 0 }
            : { status },
      });
      return result.count;
    });
    if (status === 'locked') {
      await this.prisma.session.deleteMany({ where: { userId: { in: ids } } });
    }
    return { updated };
  }

  async resetPassword(id: number): Promise<{ tempPassword: string }> {
    await this.assertExists(id);
    const tempPassword = generateTempPassword();
    await this.prisma.user.update({
      where: { id },
      data: {
        passwordHash: await hashPassword(tempPassword),
        mustChangePassword: true,
        failedLogins: 0,
        lockedUntil: null,
      },
    });
    await this.sessions.revokeAll(id);
    return { tempPassword };
  }

  /**
   * Khóa mọi dòng admin đang hoạt động (FOR UPDATE) rồi kiểm tra sau thay đổi còn ít nhất một.
   * Hai admin khóa nhau cùng lúc: transaction sau phải chờ transaction trước, rồi thấy trạng thái mới.
   */
  private async assertAdminsRemain(
    tx: Prisma.TransactionClient,
    removing: number[],
  ): Promise<void> {
    const active = await tx.$queryRaw<{ id: number }[]>`
      SELECT id FROM ${sqlTable('users')}
      WHERE role = 'admin' AND status = 'active' FOR UPDATE`;
    if (!active.some((row) => !removing.includes(row.id))) {
      throw new BadRequestException(MSG.lastAdmin);
    }
  }

  private async assertTier(tierId: number | null, role: Role): Promise<void> {
    if (tierId === null) return;
    if (role !== 'customer') throw new BadRequestException(MSG.badTier);
    const tier = await this.prisma.memberTier.findUnique({
      where: { id: tierId },
    });
    if (!tier) throw new BadRequestException(MSG.badTier);
  }

  private async assertExists(id: number): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!user) throw new NotFoundException(MSG.notFound);
  }

  /** Tổng chi tiêu = đơn online đã giao + hóa đơn tại quầy đã hoàn thành. */
  private async spendByCustomer(ids?: number[]): Promise<Map<number, number>> {
    const customerId = ids ? { in: ids } : { not: null };
    const [orders, store] = await Promise.all([
      this.prisma.order.groupBy({
        by: ['customerId'],
        where: { status: 'delivered', customerId },
        _sum: { total: true },
      }),
      this.prisma.storeTransaction.groupBy({
        by: ['customerId'],
        where: { status: 'completed', customerId },
        _sum: { total: true },
      }),
    ]);
    const spend = new Map<number, number>();
    for (const row of [...orders, ...store]) {
      if (row.customerId === null) continue;
      spend.set(
        row.customerId,
        (spend.get(row.customerId) ?? 0) + (row._sum.total ?? 0),
      );
    }
    return spend;
  }
}
