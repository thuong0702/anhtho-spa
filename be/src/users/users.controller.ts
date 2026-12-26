import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/decorators';
import type { AuthUser } from '../auth/decorators';
import { parseUserId } from './dto';
import { UsersService } from './users.service';

/** Trang "Tài khoản & phân quyền": chỉ admin. */
@Controller('admin')
@Roles('admin')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('users')
  list() {
    return this.users.list();
  }

  @Get('tiers')
  tiers() {
    return this.users.tiers();
  }

  @Post('users')
  create(@Body() body: unknown) {
    return this.users.create(body);
  }

  @Post('users/bulk-status')
  bulkStatus(@CurrentUser() actor: AuthUser, @Body() body: unknown) {
    return this.users.bulkStatus(actor.id, body);
  }

  @Patch('users/:id')
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.users.update(actor.id, parseUserId(id), body);
  }

  @Post('users/:id/status')
  setStatus(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.users.setStatus(actor.id, parseUserId(id), body);
  }

  @Post('users/:id/reset-password')
  resetPassword(@Param('id') id: string) {
    return this.users.resetPassword(parseUserId(id));
  }
}
