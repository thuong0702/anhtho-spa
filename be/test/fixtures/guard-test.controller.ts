import { Controller, Get, Post } from '@nestjs/common';
import { Roles } from '../../src/auth/decorators';

/** Chỉ dùng trong e2e test để kiểm tra guard toàn cục. */
@Controller('test')
export class GuardTestController {
  @Get('any')
  any() {
    return { ok: true };
  }

  @Get('staff')
  @Roles('staff')
  staff() {
    return { ok: true };
  }

  @Get('admin')
  @Roles('admin')
  admin() {
    return { ok: true };
  }

  @Post('echo')
  echo() {
    return { ok: true };
  }
}
