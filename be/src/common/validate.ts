import { BadRequestException } from '@nestjs/common';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VN_PHONE_RE = /^0\d{9,10}$/;
const INTL_PHONE_RE = /^\+\d{8,15}$/;

export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  return EMAIL_RE.test(email) ? email : null;
}

/** Đưa mọi kiểu gõ số điện thoại về một dạng, để cùng một số luôn là cùng một tài khoản. */
export function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let phone = raw.replace(/[\s.\-()]/g, '');
  if (phone.startsWith('+84')) phone = `0${phone.slice(3)}`;
  else if (/^84\d{9}$/.test(phone)) phone = `0${phone.slice(2)}`;
  return VN_PHONE_RE.test(phone) || INTL_PHONE_RE.test(phone) ? phone : null;
}

export function parseIdentity(
  raw: unknown,
): { email: string } | { phone: string } | null {
  if (typeof raw !== 'string') return null;
  if (raw.includes('@')) {
    const email = normalizeEmail(raw);
    return email ? { email } : null;
  }
  const phone = normalizePhone(raw);
  return phone ? { phone } : null;
}

export function requiredText(
  raw: unknown,
  message: string,
  min: number,
  max: number,
): string {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (text.length < min || text.length > max)
    throw new BadRequestException(message);
  return text;
}
