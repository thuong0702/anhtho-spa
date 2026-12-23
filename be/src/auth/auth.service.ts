import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { isRecordNotFound, isUniqueViolation } from '../common/prisma-errors';
import { parseIdentity } from '../common/validate';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from './decorators';
import {
  MIN_PASSWORD_LENGTH,
  parseChangePassword,
  parseForgot,
  parseLogin,
  parseRegister,
  parseReset,
  SessionUserDto,
  toSessionUser,
} from './dto';
import { hashPassword, verifyPassword } from './password';
import { SessionService } from './session.service';
import { hashToken, issueToken } from './tokens';

export const MAX_FAILED_LOGINS = 5;
export const LOCK_MS = 15 * 60 * 1000;
export const RESET_TTL_MS = 30 * 60 * 1000;
export const RESET_COOLDOWN_MS = 60 * 1000;

const INVALID_LOGIN = 'Sai thông tin đăng nhập hoặc mật khẩu.';
const TEMP_LOCKED =
  'Tài khoản tạm khóa do đăng nhập sai nhiều lần. Vui lòng thử lại sau 15 phút.';
const ACCOUNT_LOCKED = 'Tài khoản đã bị khóa. Vui lòng liên hệ spa.';
const FORGOT_MESSAGE =
  'Nếu email có trong hệ thống, bạn sẽ nhận được link đặt lại mật khẩu trong vài phút.';
const INVALID_RESET = 'Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.';
const PASSWORD_TOO_SHORT = 'Mật khẩu phải có ít nhất 8 ký tự.';

function appUrl(): string {
  return (process.env.APP_URL ?? 'http://localhost:5173').replace(/\/+$/, '');
}

let dummyHash: Promise<string> | undefined;
/** Hash giả để người không tồn tại cũng tốn đúng một lần scrypt: thời gian trả lời không tiết lộ email/SĐT nào đã đăng ký. */
function getDummyHash(): Promise<string> {
  dummyHash ??= hashPassword('anhtho-dummy-password');
  return dummyHash;
}

export type IssuedSession = { token: string; expiresAt: Date };

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionService,
    private readonly mail: MailService,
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
    if (!user) {
      // Vẫn chạy scrypt để thời gian trả lời không lộ tài khoản nào tồn tại.
      await verifyPassword(password, await getDummyHash());
      throw new UnauthorizedException(INVALID_LOGIN);
    }

    // Giữ chỗ lần thử trước khi kiểm tra mật khẩu, nên request song song không vượt quá giới hạn.
    const attempt = await this.reserveAttempt(user.id);
    if (attempt === null) throw new ForbiddenException(TEMP_LOCKED);
    if (attempt > MAX_FAILED_LOGINS) {
      await this.lockTemporarily(user.id);
      throw new ForbiddenException(TEMP_LOCKED);
    }
    if (!(await verifyPassword(password, user.passwordHash))) {
      if (attempt < MAX_FAILED_LOGINS)
        throw new UnauthorizedException(INVALID_LOGIN);
      await this.lockTemporarily(user.id);
      throw new ForbiddenException(TEMP_LOCKED);
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLogins: 0, lockedUntil: null },
    });
    if (user.status === 'locked') throw new ForbiddenException(ACCOUNT_LOCKED);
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

  /** Luôn trả cùng một câu, dù email có tồn tại hay không. */
  async forgotPassword(body: unknown): Promise<{ message: string }> {
    const { email } = parseForgot(body);
    if (email) await this.sendResetLink(email);
    return { message: FORGOT_MESSAGE };
  }

  async resetPassword(body: unknown): Promise<{ message: string }> {
    const { token, password } = parseReset(body);
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new BadRequestException(PASSWORD_TOO_SHORT);
    }
    if (!token) throw new BadRequestException(INVALID_RESET);
    const reset = await this.prisma.passwordReset.findUnique({
      where: { tokenHash: hashToken(token) },
    });
    if (!reset || reset.usedAt || reset.expiresAt <= new Date()) {
      throw new BadRequestException(INVALID_RESET);
    }
    const passwordHash = await hashPassword(password);
    await this.prisma.$transaction(async (tx) => {
      const now = new Date();
      // Đánh dấu đã dùng bằng một câu UPDATE có điều kiện: hai request cùng token thì chỉ một cái thắng.
      const claimed = await tx.passwordReset.updateMany({
        where: { id: reset.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (claimed.count !== 1) throw new BadRequestException(INVALID_RESET);
      await tx.user.update({
        where: { id: reset.userId },
        data: {
          passwordHash,
          mustChangePassword: false,
          failedLogins: 0,
          lockedUntil: null,
        },
      });
      await tx.passwordReset.updateMany({
        where: { userId: reset.userId, usedAt: null },
        data: { usedAt: now },
      });
    });
    await this.sessions.revokeAll(reset.userId);
    return { message: 'Đã đặt lại mật khẩu. Vui lòng đăng nhập.' };
  }

  async changePassword(
    current: AuthUser,
    body: unknown,
  ): Promise<{ user: SessionUserDto }> {
    const { currentPassword, newPassword } = parseChangePassword(body);
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      throw new BadRequestException(PASSWORD_TOO_SHORT);
    }
    const row = await this.prisma.user.findUniqueOrThrow({
      where: { id: current.id },
    });
    if (!(await verifyPassword(currentPassword, row.passwordHash))) {
      throw new BadRequestException('Mật khẩu hiện tại không đúng.');
    }
    if (currentPassword === newPassword) {
      throw new BadRequestException(
        'Mật khẩu mới phải khác mật khẩu hiện tại.',
      );
    }
    const user = await this.prisma.user.update({
      where: { id: current.id },
      data: {
        passwordHash: await hashPassword(newPassword),
        mustChangePassword: false,
      },
      include: { tier: true },
    });
    await this.sessions.revokeAll(current.id, current.sessionId);
    return { user: toSessionUser(user) };
  }

  private async sendResetLink(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, fullName: true, status: true },
    });
    if (!user || user.status !== 'active') return;
    const recent = await this.prisma.passwordReset.count({
      where: {
        userId: user.id,
        createdAt: { gt: new Date(Date.now() - RESET_COOLDOWN_MS) },
      },
    });
    if (recent > 0) return;

    const { token, hash } = issueToken();
    await this.prisma.passwordReset.create({
      data: {
        userId: user.id,
        tokenHash: hash,
        expiresAt: new Date(Date.now() + RESET_TTL_MS),
      },
    });
    const link = `${appUrl()}/reset-password?token=${token}`;
    try {
      await this.mail.send({
        to: email,
        subject: 'Đặt lại mật khẩu Anh Thơ Beauty & Spa',
        text: [
          `Xin chào ${user.fullName},`,
          '',
          'Bạn vừa yêu cầu đặt lại mật khẩu tài khoản tại Anh Thơ Beauty & Spa. Mở link sau để đặt mật khẩu mới:',
          link,
          '',
          'Link có hiệu lực trong 30 phút. Nếu bạn không yêu cầu, hãy bỏ qua email này.',
        ].join('\n'),
      });
    } catch (error) {
      // Không báo lỗi ra ngoài: câu trả lời phải giống hệt trường hợp email không tồn tại.
      this.logger.error(
        'Không gửi được email đặt lại mật khẩu.',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  /**
   * Tăng bộ đếm trong một câu UPDATE có điều kiện "chưa bị khóa tạm" và trả số thứ tự của lần thử này;
   * `null` nếu tài khoản đang bị khóa tạm. Postgres khóa dòng khi UPDATE, nên mỗi request nhận một số riêng.
   */
  private async reserveAttempt(userId: number): Promise<number | null> {
    try {
      const { failedLogins } = await this.prisma.user.update({
        where: {
          id: userId,
          OR: [{ lockedUntil: null }, { lockedUntil: { lte: new Date() } }],
        },
        data: { failedLogins: { increment: 1 } },
        select: { failedLogins: true },
      });
      return failedLogins;
    } catch (error) {
      if (isRecordNotFound(error)) return null;
      throw error;
    }
  }

  private async lockTemporarily(userId: number): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MS) },
    });
  }
}
