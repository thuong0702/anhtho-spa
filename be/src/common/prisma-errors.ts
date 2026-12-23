import { Prisma } from '../generated/prisma/client';

/** Lỗi trùng khóa unique (Postgres 23505 → Prisma P2002). Bắt lỗi này thay vì kiểm tra trước, để hai request cùng lúc không cùng lọt qua. */
export function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

/** `update` không tìm thấy dòng khớp điều kiện (Prisma P2025). */
export function isRecordNotFound(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2025'
  );
}
