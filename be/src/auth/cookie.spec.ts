import { SESSION_COOKIE, SESSION_TTL_MS, sessionCookieOptions } from './cookie';

describe('session cookie', () => {
  it('is Secure only in production', () => {
    const expires = new Date();
    expect(sessionCookieOptions(expires, 'production')).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      path: '/',
      expires,
    });
    expect(sessionCookieOptions(expires, 'development').secure).toBe(false);
  });

  it('has the agreed name and lifetimes', () => {
    expect(SESSION_COOKIE).toBe('anhtho_session');
    expect(SESSION_TTL_MS.remember).toBe(30 * 24 * 60 * 60 * 1000);
    expect(SESSION_TTL_MS.normal).toBe(12 * 60 * 60 * 1000);
  });
});
