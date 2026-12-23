import type { CookieOptions } from 'express';

export const SESSION_COOKIE = 'anhtho_session';

export const SESSION_TTL_MS = {
  remember: 30 * 864e5,
  normal: 12 * 36e5,
} as const;

export function sessionCookieOptions(
  expiresAt: Date,
  nodeEnv = process.env.NODE_ENV,
): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: nodeEnv === 'production',
    path: '/',
    expires: expiresAt,
  };
}
