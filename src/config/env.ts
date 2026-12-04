import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

/**
 * Loads settings in this order (first wins):
 *   1. real environment variables (CI secrets, shell)
 *   2. .env (git-ignored, local secrets)
 *   3. config/<TEST_ENV>.env (committed, non-secret per-environment settings)
 */
const root = path.resolve(__dirname, '..', '..');
dotenv.config({ path: path.join(root, '.env'), quiet: true });

export const TEST_ENV = process.env.TEST_ENV ?? 'local';
const envFile = path.join(root, 'config', `${TEST_ENV}.env`);
if (!fs.existsSync(envFile)) {
  throw new Error(`Unknown TEST_ENV "${TEST_ENV}": ${envFile} not found`);
}
dotenv.config({ path: envFile, quiet: true });

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required setting ${name} (TEST_ENV=${TEST_ENV})`);
  return value;
}

export const env = {
  name: TEST_ENV,
  uiBaseUrl: required('UI_BASE_URL'),
  apiBaseUrl: required('API_BASE_URL'),
  db: process.env.DB_HOST
    ? {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT ?? 3306),
        database: required('DB_NAME'),
        user: required('DB_USER'),
        password: process.env.DB_PASSWORD ?? '',
      }
    : undefined,
  customer: {
    email: required('CUSTOMER_EMAIL'),
    password: required('CUSTOMER_PASSWORD'),
  },
  admin: {
    email: required('ADMIN_EMAIL'),
    password: required('ADMIN_PASSWORD'),
  },
  logLevel: process.env.LOG_LEVEL ?? 'info',
} as const;

export type Env = typeof env;
