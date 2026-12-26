import { generateTempPassword, hashPassword, verifyPassword } from './password';

describe('password', () => {
  it('hashes in scrypt$salt$key format and verifies', async () => {
    const hash = await hashPassword('matkhau123');
    expect(hash).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    expect(await verifyPassword('matkhau123', hash)).toBe(true);
    expect(await verifyPassword('sai', hash)).toBe(false);
  });

  it('returns false for a malformed stored hash', async () => {
    expect(await verifyPassword('x', 'rác')).toBe(false);
    expect(await verifyPassword('x', 'scrypt$zz$zz')).toBe(false);
  });

  it('generates a 10-char temp password without ambiguous characters', () => {
    const values = new Set(Array.from({ length: 50 }, generateTempPassword));
    for (const p of values) expect(p).toMatch(/^[A-HJ-NP-Za-km-z2-9]{10}$/);
    expect(values.size).toBeGreaterThan(45);
  });
});
