import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { Request } from 'express';
import type { Role } from '../generated/prisma/client';

export const IS_PUBLIC = 'auth:public';
export const ROLES = 'auth:roles';
export const ALLOW_PASSWORD_CHANGE = 'auth:allow-password-change';
export const SKIP_CSRF = 'auth:skip-csrf';

/** Người đang đăng nhập, đọc lại từ DB ở mỗi request. */
export type AuthUser = {
  id: number;
  role: Role;
  sessionId: number;
  mustChangePassword: boolean;
};

export type AuthRequest = Request & { user?: AuthUser };

/** Không bắt buộc đăng nhập; nếu có phiên hợp lệ thì `req.user` vẫn được gắn. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Giới hạn theo role. Admin có mọi quyền của staff nên luôn qua `@Roles('staff')`. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);

/** Cho phép người đang bị bắt đổi mật khẩu gọi route này. */
export const AllowPasswordChange = () =>
  SetMetadata(ALLOW_PASSWORD_CHANGE, true);

export const SkipCsrf = () => SetMetadata(SKIP_CSRF, true);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser | undefined =>
    ctx.switchToHttp().getRequest<AuthRequest>().user,
);
