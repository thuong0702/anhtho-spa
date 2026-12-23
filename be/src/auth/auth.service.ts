import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { isUniqueViolation } from '../common/prisma-errors';
import { parseIdentity } from '../common/validate';
import { PrismaService } from '../prisma/prisma.service';
import {
  parseLogin,
  parseRegister,
  SessionUserDto,
  toSessionUser,
} from './dto';
import { hashPassword, verifyPassword } from './password';
import { SessionService } from './session.service';

export const MAX_FAILED_LOGINS = 5;
export const LOCK_MS = 15 * 60 * 1000;

const INVALID_LOGIN = 'Sai thông tin đăng nhập hoặc mật khẩu.';
const TEMP_LOCKED =
  'Tài khoản tạm khóa do đăng nhập sai nhiều lần. Vui lòng thử lại sau 15 phút.';
const ACCOUNT_LOCKED = 'Tài khoản đã bị khóa. Vui lòng liên hệ spa.';

let dummyHash: Promise<string> | undefined;
/** Hash giả để người không tồn tại cũng tốn đúng một lần scrypt: thời gian trả lời không tiết lộ email/SĐT nào đã đăng ký. */
function getDummyHash(): Promise<string> {
  dummyHash ??= hashPassword('anhtho-dummy-password');
  return dummyHash;
}

export type IssuedSession = { token: string; expiresAt: Date };

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionService,
  ) {}

  async register(
    body: unknown,
  ): Promise<{ user: SessionUserDto; session: IssuedSession }> {
    const input = parseRegister(body);
    const passwordHash = await hashPassword(input.password);
    const user = await this.prisma.user
      .create({
        data: {
          fullName: input.fullName,
          email: input.email,
          phone: input.phone,
          passwordHash,
          role: 'customer',
        },
        include: { tier: true },
      })
      .catch((error: unknown) => {
        if (isUniqueViolation(error)) {
          throw new ConflictException(
            'Email hoặc số điện thoại đã được đăng ký.',
          );
        }
        throw error;
      });
    const session = await this.sessions.issue(user.id, false);
    return { user: toSessionUser(user), session };
  }

  async login(
    body: unknown,
  ): Promise<{ user: SessionUserDto; session: IssuedSession }> {
    const { identity, password, remember } = parseLogin(body);
    const where = parseIdentity(identity);
    const user = where
      ? await this.prisma.user.findUnique({ where, include: { tier: true } })
      : null;
    const passwordOk = await verifyPassword(
      password,
      user?.passwordHash ?? (await getDummyHash()),
    );

    if (!user) throw new UnauthorizedException(INVALID_LOGIN);
    if (user.lockedUntil && user.lockedUntil > new Date())
      throw new ForbiddenException(TEMP_LOCKED);
    if (!passwordOk) {
      const nowLocked = await this.recordFailure(user.id);
      if (nowLocked) throw new ForbiddenException(TEMP_LOCKED);
      throw new UnauthorizedException(INVALID_LOGIN);
    }
    if (user.status === 'locked') throw new ForbiddenException(ACCOUNT_LOCKED);

    if (user.failedLogins > 0 || user.lockedUntil) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { failedLogins: 0, lockedUntil: null },
      });
    }
    const session = await this.sessions.issue(user.id, remember);
    return { user: toSessionUser(user), session };
  }

  async sessionUser(userId: number): Promise<SessionUserDto | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { tier: true },
    });
    return user ? toSessionUser(user) : null;
  }

  /** Tăng bộ đếm bằng một câu UPDATE (an toàn khi nhiều request sai cùng lúc). Trả `true` nếu lần này khóa tài khoản. */
  private async recordFailure(userId: number): Promise<boolean> {
    const { failedLogins } = await this.prisma.user.update({
      where: { id: userId },
      data: { failedLogins: { increment: 1 } },
      select: { failedLogins: true },
    });
    if (failedLogins < MAX_FAILED_LOGINS) return false;
    await this.prisma.user.update({
      where: { id: userId },
      data: { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MS) },
    });
    return true;
  }
}
