import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { SKIP_CSRF } from './decorators';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Chống CSRF: form HTML của trang khác không gửi được `application/json`, và không đặt được
 * header `X-Requested-With`. Cùng tên miền + cookie SameSite=Lax nên chừng đó là đủ (spec mục 6).
 */
@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') return true;
    const req = context.switchToHttp().getRequest<Request>();
    if (SAFE_METHODS.has(req.method)) return true;
    if (
      this.reflector.getAllAndOverride<boolean>(SKIP_CSRF, [
        context.getHandler(),
        context.getClass(),
      ])
    )
      return true;
    const type = (req.headers['content-type'] ?? '').toLowerCase();
    if (type.startsWith('application/json')) return true;
    if (
      type.startsWith('multipart/form-data') &&
      req.headers['x-requested-with']
    )
      return true;
    throw new ForbiddenException('Yêu cầu không hợp lệ.');
  }
}
