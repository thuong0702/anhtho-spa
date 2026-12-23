import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '../generated/prisma/client';
import { SESSION_COOKIE } from './cookie';
import {
  ALLOW_PASSWORD_CHANGE,
  AuthRequest,
  IS_PUBLIC,
  ROLES,
} from './decorators';
import { SessionService } from './session.service';

function hasRole(userRole: Role, allowed: Role[]): boolean {
  return allowed.some(
    (role) => role === userRole || (role === 'staff' && userRole === 'admin'),
  );
}

/** Guard toàn cục: mặc định mọi route cần đăng nhập. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') return true;
    const req = context.switchToHttp().getRequest<AuthRequest>();
    const token: unknown = req.cookies?.[SESSION_COOKIE];
    const user =
      typeof token === 'string' && token
        ? await this.sessions.resolve(token)
        : null;
    if (user) req.user = user;

    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets))
      return true;
    if (!user) throw new UnauthorizedException('Vui lòng đăng nhập.');
    if (
      user.mustChangePassword &&
      !this.reflector.getAllAndOverride<boolean>(ALLOW_PASSWORD_CHANGE, targets)
    ) {
      throw new ForbiddenException('Bạn cần đổi mật khẩu trước khi tiếp tục.');
    }
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(
      ROLES,
      targets,
    );
    if (roles?.length && !hasRole(user.role, roles)) {
      throw new ForbiddenException(
        'Bạn không có quyền thực hiện thao tác này.',
      );
    }
    return true;
  }
}
