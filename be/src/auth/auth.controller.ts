import { Body, Controller, Get, HttpCode, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { AuthService, IssuedSession } from './auth.service';
import { SESSION_COOKIE, sessionCookieOptions } from './cookie';
import { AllowPasswordChange, CurrentUser, Public } from './decorators';
import type { AuthUser } from './decorators';
import { SessionService } from './session.service';

function setSessionCookie(res: Response, session: IssuedSession) {
  res.cookie(
    SESSION_COOKIE,
    session.token,
    sessionCookieOptions(session.expiresAt),
  );
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
  ) {}

  @Public()
  @Post('register')
  async register(
    @Body() body: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { user, session } = await this.auth.register(body);
    setSessionCookie(res, session);
    return { message: 'Tạo tài khoản thành công.', user };
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(
    @Body() body: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { user, session } = await this.auth.login(body);
    setSessionCookie(res, session);
    return { user };
  }

  @AllowPasswordChange()
  @Post('logout')
  async logout(
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.sessions.revoke(user.sessionId);
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    return { ok: true };
  }

  @Public()
  @Post('forgot')
  forgot(@Body() body: unknown) {
    return this.auth.forgotPassword(body);
  }

  @Public()
  @Post('reset')
  reset(@Body() body: unknown) {
    return this.auth.resetPassword(body);
  }

  @AllowPasswordChange()
  @Post('change-password')
  changePassword(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.auth.changePassword(user, body);
  }

  @Public()
  @AllowPasswordChange()
  @Get('me')
  async me(@CurrentUser() user: AuthUser | undefined) {
    return { user: user ? await this.auth.sessionUser(user.id) : null };
  }
}
