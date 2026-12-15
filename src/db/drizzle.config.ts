import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '../..');

const databaseUrl = process.env['DATABASE_URL'];
const sqlHost = process.env['SQL_HOST'];
const sqlDbName = process.env['SQL_DB_NAME'];
// Migrations can run as the runtime user; SQL_ADMIN_* is only needed when the
// migration account is different from the request pool account.
const user = process.env['SQL_ADMIN_USER'] ?? process.env['SQL_USER'];
const password = process.env['SQL_ADMIN_PASSWORD'] ?? process.env['SQL_PASSWORD'];
const port = Number(process.env['SQL_PORT'] ?? 5432);

if (!databaseUrl) {
  const missing = [
    !sqlHost && 'SQL_HOST',
    !sqlDbName && 'SQL_DB_NAME',
    !user && 'SQL_USER (or SQL_ADMIN_USER)',
    !password && 'SQL_PASSWORD (or SQL_ADMIN_PASSWORD)',
  ].filter(Boolean);

  if (missing.length > 0) {
    throw new Error(`Missing database configuration for drizzle-kit: ${missing.join(', ')}.`);
  }
}

export default defineConfig({
  // Absolute paths so the config works from any working directory.
  schema: path.join(projectRoot, 'src/db/schema.ts'),
  out: path.join(projectRoot, 'drizzle'),
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: databaseUrl
    ? { url: databaseUrl }
    : {
        host: sqlHost as string,
        port: Number.isFinite(port) ? port : 5432,
        user: user as string,
        password: password as string,
        database: sqlDbName as string,
        ssl: process.env['SQL_SSL'] === 'true' ? { rejectUnauthorized: false } : false,
      },
  verbose: true,
  strict: true,
});
