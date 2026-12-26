import { BadRequestException } from '@nestjs/common';
import type { MemberTier, Role, User } from '../generated/prisma/client';
import { normalizeEmail, normalizePhone } from '../common/validate';

export const MIN_PASSWORD_LENGTH = 8;

export type SessionUserDto = {
  id: number;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: Role;
  tier: {
    id: number;
    name: string;
    color: string;
    serviceDiscountPercent: number;
    productDiscountPercent: number;
  } | null;
  mustChangePassword: boolean;
};

/** Chỉ đưa ra những gì frontend cần; không bao giờ trả `passwordHash`. */
export function toSessionUser(
  user: User & { tier: MemberTier | null },
): SessionUserDto {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    tier: user.tier
      ? {
          id: user.tier.id,
          name: user.tier.name,
          color: user.tier.color,
          serviceDiscountPercent: user.tier.serviceDiscountPercent,
          productDiscountPercent: user.tier.productDiscountPercent,
        }
      : null,
    mustChangePassword: user.mustChangePassword,
  };
}

const REGISTER_ERROR =
  'Vui lòng kiểm tra họ tên, email, số điện thoại và mật khẩu (ít nhất 8 ký tự).';

export type RegisterInput = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

/** Body giữ nguyên dạng `Register.tsx` đang gửi: `{ name, phone, email, password }`. */
export function parseRegister(body: unknown): RegisterInput {
  const b = (body ?? {}) as Record<string, unknown>;
  const fullName = typeof b.name === 'string' ? b.name.trim() : '';
  const email = normalizeEmail(b.email);
  const phone = normalizePhone(b.phone);
  const password = typeof b.password === 'string' ? b.password : '';
  if (
    fullName.length < 2 ||
    fullName.length > 120 ||
    !email ||
    !phone ||
    password.length < MIN_PASSWORD_LENGTH
  ) {
    throw new BadRequestException(REGISTER_ERROR);
  }
  return { fullName, email, phone, password };
}

export type LoginInput = {
  identity: unknown;
  password: string;
  remember: boolean;
};

export function parseLogin(body: unknown): LoginInput {
  const b = (body ?? {}) as Record<string, unknown>;
  return {
    identity: b.identity,
    password: typeof b.password === 'string' ? b.password : '',
    remember: b.remember === true,
  };
}

function asRecord(body: unknown): Record<string, unknown> {
  return body && typeof body === 'object'
    ? (body as Record<string, unknown>)
    : {};
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function parseForgot(body: unknown): { email: string | null } {
  return { email: normalizeEmail(asRecord(body).email) };
}

export function parseReset(body: unknown): { token: string; password: string } {
  const b = asRecord(body);
  return { token: asString(b.token), password: asString(b.password) };
}

export function parseChangePassword(body: unknown): {
  currentPassword: string;
  newPassword: string;
} {
  const b = asRecord(body);
  return {
    currentPassword: asString(b.currentPassword),
    newPassword: asString(b.newPassword),
  };
}
