import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SESSION_TTL_MS } from './cookie';
import type { AuthUser } from './decorators';
import { hashToken, issueToken } from './tokens';

@Injectable()
export class SessionService {
  constructor(private readonly prisma: PrismaService) {}

  async issue(
    userId: number,
    remember: boolean,
  ): Promise<{ token: string; expiresAt: Date }> {
    const { token, hash } = issueToken();
    const expiresAt = new Date(
      Date.now() + (remember ? SESSION_TTL_MS.remember : SESSION_TTL_MS.normal),
    );
    await this.prisma.session.create({
      data: { userId, tokenHash: hash, expiresAt },
    });
    return { token, expiresAt };
  }

  /** Trả `null` khi phiên không có, đã hết hạn, hoặc tài khoản đã bị khóa. Role đọc từ DB nên đổi quyền có hiệu lực ngay. */
  async resolve(token: string): Promise<AuthUser | null> {
    if (!token) return null;
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: {
        user: {
          select: {
            id: true,
            role: true,
            status: true,
            mustChangePassword: true,
          },
        },
      },
    });
    if (!session) return null;
    if (session.expiresAt <= new Date()) {
      await this.prisma.session.deleteMany({ where: { id: session.id } });
      return null;
    }
    if (session.user.status !== 'active') return null;
    return {
      id: session.user.id,
      role: session.user.role,
      sessionId: session.id,
      mustChangePassword: session.user.mustChangePassword,
    };
  }

  async revoke(sessionId: number): Promise<void> {
    await this.prisma.session.deleteMany({ where: { id: sessionId } });
  }

  async revokeAll(userId: number, exceptSessionId?: number): Promise<void> {
    await this.prisma.session.deleteMany({
      where: {
        userId,
        ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
      },
    });
  }
}
