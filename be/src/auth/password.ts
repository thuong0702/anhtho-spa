import { randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';

function scryptAsync(
  password: string,
  salt: Buffer,
  keylen: number,
): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, keylen, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );
}

const KEY_LENGTH = 64;
const STORED_RE = /^scrypt\$([0-9a-f]{32})\$([0-9a-f]{128})$/;
const TEMP_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';

export async function hashPassword(plain: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(plain, salt, KEY_LENGTH);
  return ['scrypt', salt.toString('hex'), key.toString('hex')].join('$');
}

export async function verifyPassword(
  plain: string,
  stored: string,
): Promise<boolean> {
  const match = STORED_RE.exec(typeof stored === 'string' ? stored : '');
  if (!match) return false;
  const expected = Buffer.from(match[2], 'hex');
  const actual = await scryptAsync(
    plain,
    Buffer.from(match[1], 'hex'),
    KEY_LENGTH,
  );
  return timingSafeEqual(actual, expected);
}

export function generateTempPassword(): string {
  let out = '';
  for (let i = 0; i < 10; i++)
    out += TEMP_ALPHABET[randomInt(TEMP_ALPHABET.length)];
  return out;
}
