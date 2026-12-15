import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool, type PoolConfig } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

/** Environment variables the API needs before it can talk to PostgreSQL. */
const REQUIRED_DB_ENV = ['SQL_HOST', 'SQL_USER', 'SQL_PASSWORD', 'SQL_DB_NAME'] as const;

/**
 * Reports which database settings are missing. `DATABASE_URL` satisfies all of
 * them at once (managed hosts usually inject it instead of the SQL_* set).
 */
export function missingDatabaseEnv(): string[] {
  if (process.env['DATABASE_URL']) return [];
  return REQUIRED_DB_ENV.filter((key) => !process.env[key]);
}

function sslConfig(): PoolConfig['ssl'] {
  if (process.env['SQL_SSL'] !== 'true') return undefined;
  return { rejectUnauthorized: process.env['SQL_SSL_REJECT_UNAUTHORIZED'] !== 'false' };
}

function buildPoolConfig(): PoolConfig {
  const connectionString = process.env['DATABASE_URL'];
  const ssl = sslConfig();

  if (connectionString) {
    return { connectionString, ssl, max: 10, connectionTimeoutMillis: 15000 };
  }

  const port = Number(process.env['SQL_PORT'] ?? 5432);

  return {
    host: process.env['SQL_HOST'],
    port: Number.isFinite(port) ? port : 5432,
    user: process.env['SQL_USER'],
    password: process.env['SQL_PASSWORD'],
    database: process.env['SQL_DB_NAME'],
    ssl,
    max: 10,
    connectionTimeoutMillis: 15000,
  };
}

export const createPool = () => {
  if (!global._postgresPool) {
    const missing = missingDatabaseEnv();
    if (missing.length > 0) {
      // Do not throw at import time: the server should still boot (and answer
      // /health with 503) so a misconfigured deployment is diagnosable.
      console.error(
        `[db] Missing database configuration: ${missing.join(', ')}. ` +
          'Set them in .env (see .env.example) or provide DATABASE_URL. Database calls will fail until then.',
      );
    }

    global._postgresPool = new Pool(buildPoolConfig());

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
export { pool };
