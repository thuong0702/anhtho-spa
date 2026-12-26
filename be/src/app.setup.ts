import { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';

export function configureApp(app: INestApplication) {
  app.setGlobalPrefix('api');
  app.use(cookieParser());
  if (process.env.FE_ORIGIN) {
    app.enableCors({ origin: process.env.FE_ORIGIN, credentials: true });
  }
}
