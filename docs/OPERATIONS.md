# Operations and deployment

## Local setup

1. Install Bun and Node.js 22 or newer.
2. Install dependencies with `bun install`.
3. Copy `.env.example` to `.env` and set database values.
4. Provision the PostgreSQL schema before starting database-backed features. There is no checked-in migration command today.
5. Configure Firebase client settings in `firebase-applet-config.json` for the intended Firebase project. Configure server-side Firebase Admin access with Application Default Credentials or the hosting platform’s workload identity. Do not commit service-account keys.
6. Start the combined API and Vite development server with `bun run dev`.

The server defaults to port `3000`; set `PORT` to override it. API calls are same-origin at `/api/v1`.

## Environment reference

### Application runtime

| Variable | Consumer | Required / behavior |
| --- | --- | --- |
| `SQL_HOST` | PostgreSQL pool and Drizzle config | Required for the API |
| `SQL_USER` | PostgreSQL pool | Required for the API |
| `SQL_PASSWORD` | PostgreSQL pool | Required for the API |
| `SQL_DB_NAME` | PostgreSQL pool and Drizzle config | Required for the API |
| `VITE_GOOGLE_MAPS_API_KEY` | Browser map component | Needed for Google Maps features; restrict this key by API and website origin |
| `PORT` | Express server | Optional; defaults to `3000` |
| `SQL_ADMIN_USER` | Drizzle config | Used only by Drizzle Kit configuration, not the request pool |
| `SQL_ADMIN_PASSWORD` | Drizzle config | Used only by Drizzle Kit configuration, not the request pool |

Firebase browser values are kept in `firebase-applet-config.json`. The Firebase Admin SDK verifies ID tokens using the server environment’s Application Default Credentials; configure identity with the cloud provider, not a committed credential file.

`.env.example` also contains placeholders for Gemini, payment, messaging, mail, and `APP_URL`. These variables are not currently consumed by the application code. Do not infer a working external integration from their presence.

## Build and serve

```bash
bun run build
NODE_ENV=production bun run start
```

The build creates the static client in `dist/`. With `NODE_ENV=production`, `server.ts` serves those files through Express while continuing to mount the API. `bun run preview` runs Vite’s static preview server only; it is not a substitute for the Express production server when API functionality is required.

`bun run lint` runs `tsc --noEmit`. A dedicated automated test script is not currently configured.

## Database bootstrap and seed data

The API lazily calls `ensureSeeded()` on several first requests. It can insert canonical room types, physical room records, initial settings, and demo operations data when related tables are empty. This function assumes the tables already exist; it is not a schema migration and does not delete existing records.

Before production:

- Provision and review the database schema using a controlled migration process.
- Inspect and replace the demo reservation and other seed records as appropriate for the target database.
- Back up the database before schema or seed changes.
- Use a least-privilege runtime DB account separate from the schema administrator.

## Before public launch

- Set the correct Firebase project and verify that trusted staff can sign in. Review the current first-user `OWNER` bootstrap rule before enabling staff access on a production database.
- Restrict the Google Maps browser key to the production domain and only the APIs in use.
- Confirm all room rates, policies, property facts, locale copy, media, and contact details with the owner; canonical defaults in `src/content/canonical.ts` are not a substitute for sign-off.
- Do not treat reservation confirmation as a live payment. The current confirmation path uses a sandbox adapter.
- Do not expose `/api/v1/payments/webhook/:provider` for real payment fulfillment: the current route does not validate provider signatures or independently verify amount/currency/state.
- Configure HTTPS, database backups, monitoring, and appropriate access to environment variables in the hosting platform.
- Run `bun run lint` and `bun run build` before deployment.

For route access and the exact current role matrix, see [API reference](API.md). For the software layers and data flow, see [Architecture](ARCHITECTURE.md).
