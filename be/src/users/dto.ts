import { BadRequestException, NotFoundException } from '@nestjs/common';
import type {
  AccountStatus,
  MemberTier,
  Role,
  StaffProfile,
  User,
} from '../generated/prisma/client';
import {
  normalizeEmail,
  normalizePhone,
  requiredText,
} from '../common/validate';

export type AdminUserRow = {
  id: number;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: Role;
  status: AccountStatus;
  tier: { id: number; name: string; color: string } | null;
  staff: {
    specialtyVi: string;
    specialtyEn: string | null;
    bookable: boolean;
    baseSalary: number;
  } | null;
  totalSpend: number;
  createdAt: string;
  lockedUntil: string | null;
};

export type UserWithRelations = User & {
  tier: MemberTier | null;
  staffProfile: StaffProfile | null;
};

export function toAdminUserRow(
  user: UserWithRelations,
  totalSpend: number,
): AdminUserRow {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    tier: user.tier
      ? { id: user.tier.id, name: user.tier.name, color: user.tier.color }
      : null,
    staff: user.staffProfile
      ? {
          specialtyVi: user.staffProfile.specialtyVi,
          specialtyEn: user.staffProfile.specialtyEn,
          bookable: user.staffProfile.bookable,
          baseSalary: user.staffProfile.baseSalary,
        }
      : null,
    totalSpend,
    createdAt: user.createdAt.toISOString(),
    lockedUntil: user.lockedUntil ? user.lockedUntil.toISOString() : null,
  };
}

export const MSG = {
  needContact: 'Cần ít nhất email hoặc số điện thoại.',
  badEmail: 'Email không hợp lệ.',
  badPhone: 'Số điện thoại không hợp lệ.',
  badName: 'Vui lòng nhập họ tên từ 2 đến 120 ký tự.',
  duplicate: 'Email hoặc số điện thoại đã được dùng cho tài khoản khác.',
  badTier: 'Hạng thành viên không hợp lệ.',
  badRole: 'Quyền không hợp lệ.',
  badStatus: 'Trạng thái không hợp lệ.',
  badIds: 'Danh sách tài khoản không hợp lệ.',
  badStaff: 'Thông tin nhân viên không hợp lệ.',
  self: 'Bạn không thể tự đổi quyền hoặc khóa chính mình.',
  lastAdmin: 'Phải còn ít nhất một quản trị viên đang hoạt động.',
  notFound: 'Không tìm thấy tài khoản.',
} as const;

const ROLES: Role[] = ['customer', 'staff', 'admin'];
const STATUSES: AccountStatus[] = ['active', 'locked'];
const MAX_INT = 2_147_483_647;

export type StaffInput = {
  specialtyVi?: string;
  specialtyEn?: string | null;
  bookable?: boolean;
  baseSalary?: number;
};

export type UserPatch = {
  fullName?: string;
  email?: string | null;
  phone?: string | null;
  role?: Role;
  tierId?: number | null;
  staff?: StaffInput;
};

export type UserCreate = UserPatch & {
  fullName: string;
  email: string | null;
  phone: string | null;
  role: Role;
  tierId: number | null;
};

function asRecord(body: unknown): Record<string, unknown> {
  return body && typeof body === 'object' && !Array.isArray(body)
    ? (body as Record<string, unknown>)
    : {};
}

function parseEmail(raw: unknown): string | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const email = normalizeEmail(raw);
  if (!email) throw new BadRequestException(MSG.badEmail);
  return email;
}

function parsePhone(raw: unknown): string | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const phone = normalizePhone(raw);
  if (!phone) throw new BadRequestException(MSG.badPhone);
  return phone;
}

function parseRole(raw: unknown): Role {
  if (!ROLES.includes(raw as Role)) throw new BadRequestException(MSG.badRole);
  return raw as Role;
}

function parseTierId(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  if (
    !Number.isInteger(raw) ||
    (raw as number) < 1 ||
    (raw as number) > MAX_INT
  ) {
    throw new BadRequestException(MSG.badTier);
  }
  return raw as number;
}

function parseStaff(raw: unknown): StaffInput | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new BadRequestException(MSG.badStaff);
  }
  const s = raw as Record<string, unknown>;
  const out: StaffInput = {};
  if (s.specialtyVi !== undefined) {
    if (
      typeof s.specialtyVi !== 'string' ||
      s.specialtyVi.trim().length > 120
    ) {
      throw new BadRequestException(MSG.badStaff);
    }
    out.specialtyVi = s.specialtyVi.trim();
  }
  if (s.specialtyEn !== undefined) {
    if (
      s.specialtyEn !== null &&
      (typeof s.specialtyEn !== 'string' || s.specialtyEn.trim().length > 120)
    ) {
      throw new BadRequestException(MSG.badStaff);
    }
    out.specialtyEn =
      typeof s.specialtyEn === 'string' ? s.specialtyEn.trim() || null : null;
  }
  if (s.bookable !== undefined) {
    if (typeof s.bookable !== 'boolean')
      throw new BadRequestException(MSG.badStaff);
    out.bookable = s.bookable;
  }
  if (s.baseSalary !== undefined) {
    if (
      !Number.isInteger(s.baseSalary) ||
      (s.baseSalary as number) < 0 ||
      (s.baseSalary as number) > MAX_INT
    ) {
      throw new BadRequestException(MSG.badStaff);
    }
    out.baseSalary = s.baseSalary as number;
  }
  return out;
}

export function parseCreate(body: unknown): UserCreate {
  const b = asRecord(body);
  const fullName = requiredText(b.fullName, MSG.badName, 2, 120);
  const email = parseEmail(b.email);
  const phone = parsePhone(b.phone);
  if (!email && !phone) throw new BadRequestException(MSG.needContact);
  return {
    fullName,
    email,
    phone,
    role: parseRole(b.role),
    tierId: parseTierId(b.tierId),
    staff: parseStaff(b.staff),
  };
}

/** Chỉ những trường có mặt trong body mới được đổi. */
export function parsePatch(body: unknown): UserPatch {
  const b = asRecord(body);
  const patch: UserPatch = {};
  if ('fullName' in b)
    patch.fullName = requiredText(b.fullName, MSG.badName, 2, 120);
  if ('email' in b) patch.email = parseEmail(b.email);
  if ('phone' in b) patch.phone = parsePhone(b.phone);
  if ('role' in b) patch.role = parseRole(b.role);
  if ('tierId' in b) patch.tierId = parseTierId(b.tierId);
  if ('staff' in b) patch.staff = parseStaff(b.staff);
  return patch;
}

export function parseStatus(body: unknown): AccountStatus {
  const status = asRecord(body).status;
  if (!STATUSES.includes(status as AccountStatus)) {
    throw new BadRequestException(MSG.badStatus);
  }
  return status as AccountStatus;
}

export function parseBulkStatus(body: unknown): {
  ids: number[];
  status: AccountStatus;
} {
  const ids = asRecord(body).ids;
  if (
    !Array.isArray(ids) ||
    ids.length === 0 ||
    ids.length > 500 ||
    !ids.every((id) => Number.isInteger(id) && id >= 1 && id <= MAX_INT)
  ) {
    throw new BadRequestException(MSG.badIds);
  }
  return { ids: [...new Set(ids as number[])], status: parseStatus(body) };
}

/** `:id` trên URL; id rác hoặc vượt int4 coi như không tồn tại. */
export function parseUserId(raw: string): number {
  const id = /^\d{1,10}$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isInteger(id) || id < 1 || id > MAX_INT) {
    throw new NotFoundException(MSG.notFound);
  }
  return id;
}
