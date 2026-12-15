/**
 * Applies every SQL file in ./drizzle to the configured PostgreSQL database.
 *
 * Uses drizzle-orm's own migrator (a normal `pg` connection) instead of
 * `drizzle-kit migrate`, so it runs anywhere the app itself can connect — no
 * separate introspection step, no extra tooling on the server.
 *
 *   bun run db:migrate      (or: npx tsx scripts/migrate.ts)
 */
import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { missingDatabaseEnv, pool } from '../src/db/index.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationsFolder = path.resolve(here, '../drizzle');

async function main() {
  const missing = missingDatabaseEnv();
  if (missing.length > 0) {
    throw new Error(
      `Missing database configuration: ${missing.join(', ')}. ` +
        'Set them in .env (see .env.example) or provide DATABASE_URL.',
    );
  }

  console.log(`Applying migrations from ${migrationsFolder}`);
  const db = drizzle(pool);
  await migrate(db, { migrationsFolder });
  console.log('Migrations applied.');
}

main()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error('Migration failed:', error);
    await pool.end().catch(() => undefined);
    process.exit(1);
  });
