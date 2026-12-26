import { hashToken, issueToken } from './tokens';

describe('tokens', () => {
  it('issues a random token whose sha256 hash matches', () => {
    const { token, hash } = issueToken();
    expect(token.length).toBeGreaterThanOrEqual(43);
    expect(token).toMatch(/^[\w-]+$/);
    expect(hashToken(token)).toBe(hash);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(issueToken().token).not.toBe(token);
  });
});
