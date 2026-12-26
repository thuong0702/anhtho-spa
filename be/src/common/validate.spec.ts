import { BadRequestException } from '@nestjs/common';
import {
  normalizeEmail,
  normalizePhone,
  parseIdentity,
  requiredText,
} from './validate';

describe('normalizePhone', () => {
  it.each([
    ['0987 654 321', '0987654321'],
    ['0987.654.321', '0987654321'],
    ['(0987) 654-321', '0987654321'],
    ['+84 987 654 321', '0987654321'],
    ['84987654321', '0987654321'],
    ['+1 415 555 0100', '+14155550100'],
    ['+84 (0) 987 654 321', '0987654321'],
    ['+84 0987 654 321', '0987654321'],
    ['+840987654321', '0987654321'],
  ])('normalizePhone(%s) = %s', (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it.each(['12345', 'abc', '', null, undefined, 987654321, '00987654321'])(
    'normalizePhone(%s) = null',
    (input) => {
      expect(normalizePhone(input)).toBeNull();
    },
  );
});

describe('normalizeEmail', () => {
  it('trims and lowercases', () => {
    expect(normalizeEmail(' Lan@Gmail.COM ')).toBe('lan@gmail.com');
  });
  it.each(['lan@', '@x.vn', 'lan x@y.vn', '', null])('rejects %s', (input) => {
    expect(normalizeEmail(input)).toBeNull();
  });
});

describe('parseIdentity', () => {
  it('reads email when it contains @', () => {
    expect(parseIdentity('Lan@x.vn')).toEqual({ email: 'lan@x.vn' });
  });
  it('reads phone otherwise', () => {
    expect(parseIdentity('0987 654 321')).toEqual({ phone: '0987654321' });
  });
  it('returns null for garbage', () => {
    expect(parseIdentity('??')).toBeNull();
    expect(parseIdentity('lan@')).toBeNull();
  });
});

describe('requiredText', () => {
  it('trims valid text', () => {
    expect(requiredText('  Lan  ', 'Sai', 2, 10)).toBe('Lan');
  });
  it.each<[unknown, number, number]>([
    [' a ', 2, 10],
    ['x'.repeat(11), 2, 10],
    [42, 1, 10],
    [null, 1, 10],
  ])('throws for %s', (input, min, max) => {
    expect(() => requiredText(input, 'Sai tên', min, max)).toThrow(
      new BadRequestException('Sai tên'),
    );
  });
});
