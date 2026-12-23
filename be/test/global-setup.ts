import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { config } from 'dotenv';

// Applies pending migrations to the local `test` schema. Non-destructive:
// each test file clears rows itself with resetData(), which refuses to run
// anywhere but schema `test` on localhost.
export default function globalSetup() {
  config({
    path: join(__dirname, '..', '.env.test'),
    override: true,
    quiet: true,
  });
  assertLocalTestDatabase();
  try {
    execSync('npx prisma migrate deploy', {
      cwd: join(__dirname, '..'),
      env: process.env,
      stdio: 'pipe',
    });
  } catch (error) {
    const output =
      String((error as { stderr?: Buffer; stdout?: Buffer }).stdout ?? '') +
      String((error as { stderr?: Buffer }).stderr ?? error);
    if (/P1001|ECONNREFUSED|Can't reach database/i.test(output)) {
      throw new Error('Chưa chạy Postgres local. Chạy: npm run db:local');
    }
    throw new Error(output);
  }
}

export function assertLocalTestDatabase() {
  const url = new URL(process.env.DATABASE_URL ?? '');
  if (
    !['localhost', '127.0.0.1'].includes(url.hostname) ||
    process.env.DATABASE_SCHEMA !== 'test'
  ) {
    throw new Error(
      'Test chỉ được chạy trên Postgres local (localhost) với DATABASE_SCHEMA=test.',
    );
  }
}
