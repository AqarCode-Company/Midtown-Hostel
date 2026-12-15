# Operations and deployment

## Local setup

1. Install Node.js 22 or newer (Bun also works).
2. Install dependencies with `bun install` (or `npm install`).
3. Copy `.env.example` to `.env` and set the database values.
4. Create the schema with `bun run db:migrate` (applies `drizzle/*.sql`).
5. Configure the Firebase project in `firebase-client-config.json` (client) and give the server an Admin credential (see below). Do not commit service-account keys.
6. Start the combined API and Vite development server with `bun run dev`.

The server defaults to port `3000`; set `PORT` to override it. API calls are same-origin at `/api/v1`.

## Environment reference

### Application runtime

| Variable | Consumer | Required / behavior |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL pool and migrations | Alternative to the discrete `SQL_*` variables |
| `SQL_HOST` / `SQL_USER` / `SQL_PASSWORD` / `SQL_DB_NAME` | PostgreSQL pool and migrations | Required when `DATABASE_URL` is not set |
| `SQL_PORT` | PostgreSQL pool and migrations | Optional; defaults to `5432` |
| `SQL_SSL` / `SQL_SSL_REJECT_UNAUTHORIZED` | PostgreSQL pool | TLS for managed PostgreSQL |
| `SQL_ADMIN_USER` / `SQL_ADMIN_PASSWORD` | Migrations | Optional separate migration account; falls back to `SQL_USER` / `SQL_PASSWORD` |
| `VITE_GOOGLE_MAPS_API_KEY` | Browser map component | Public browser key; restrict it by HTTP referrer and to the Maps JavaScript + Places APIs |
| `PORT` | Express server | Optional; defaults to `3000` |
| `NODE_ENV` | Server | `production` serves the built `dist/` instead of Vite middleware |
| `INITIAL_OWNER_EMAIL` | Staff bootstrap | Defaults to `aqarcodecompany@gmail.com` |
| `STAFF_ALLOWED_EMAILS` | Staff allowlist | Comma-separated additional staff addresses |
| `XPAY_SECRET_KEY` | Card checkout | Without it `POST /payments/xpay/checkout` answers 503 |
| `XPAY_WEBHOOK_SECRET` | Payment webhook | Without it the webhook refuses every request |
| `PUBLIC_SITE_URL` | Checkout return links | Absolute site URL used for the post-payment redirect |
| `SEED_DEMO_DATA` | Seed routine | Demo rows seed outside production by default |

`FIREBASE_SERVICE_ACCOUNT_JSON` or `GOOGLE_APPLICATION_CREDENTIALS` provides the Firebase Admin credential. On Cloud Run, App Engine, and GCE, Application Default Credentials work with no variable at all.

`FIREBASE_PROJECT_ID` overrides the project id in `firebase-client-config.json` for the Admin SDK.

`.env.example` also lists WhatsApp and SMTP placeholders. No code reads them yet; do not infer a working integration from their presence.

## Build and serve

```bash
bun run build
bun run start:prod          # NODE_ENV=production tsx server.ts
```

The build creates the static client in `dist/`. With `NODE_ENV=production`, `server.ts` serves those files through Express (hashed assets are cached immutably, `index.html` and `sw.js` are revalidated) while continuing to mount the API. `bun run preview` runs Vite's static preview server only; it is not a substitute for the Express production server when API functionality is required.

`start:prod` runs the TypeScript entry point through `tsx`, which is a runtime dependency for that reason; a production install that skips dev dependencies still starts. `bun run lint` runs `tsc --noEmit`. `bun run test` runs the dependency-free self-test (`scripts/selftest.ts`) covering stay nights, quoting, Cairo time handling, cancellation fees, and XPay signature verification.

## Database

`src/db/schema.ts` is the source of truth for 11 tables: `users`, `room_types`, `rooms`, `inventory_days`, `reservations`, `payment_events`, `guest_requests`, `maintenance_tickets`, `contact_messages`, `settings`, `audit_logs`.

```bash
bun run db:generate   # after changing the schema: writes drizzle/NNNN_*.sql
bun run db:migrate    # applies pending migrations to the configured database
```

`scripts/migrate.ts` applies migrations through `drizzle-orm`'s migrator over a normal `pg` connection, so it needs nothing beyond the app's own database credentials. `drizzle-kit migrate` is available too, but its schema introspection is sensitive to server version; prefer `db:migrate`.

The API also lazily calls `ensureSeeded()` on several first requests. It inserts canonical room types, the eight physical rooms, and the Appendix B settings when those tables are empty. Demo reservations, a guest request, and a sample maintenance ticket are seeded only outside production, or when `SEED_DEMO_DATA=true` is set explicitly.

Before production:

- Run `bun run db:migrate` as part of the deploy, before the new server starts.
- Set `SEED_DEMO_DATA=false` so fake guests never appear in the live database.
- Back up the database before schema changes.
- Use a least-privilege runtime DB account separate from the schema administrator.

## Google Maps

The site works without a key: the location card falls back to an address panel with an "Open in Google Maps" link, and `gm_authFailure` is handled with a visible quota notice. To enable the interactive map, create a browser key in Google Cloud, enable **Maps JavaScript API** and **Places API**, and restrict the key to the production domains. Maps JavaScript requires billing to be enabled on the Google Cloud project.

## Firebase

- Client: `firebase-client-config.json` (project id, API key, auth domain). Public by design.
- Server: `firebase-admin` verifies ID tokens. Provide a service account through `FIREBASE_SERVICE_ACCOUNT_JSON`, `GOOGLE_APPLICATION_CREDENTIALS`, or ADC.
- Auth providers: the staff console signs in with Google (`signInWithPopup`), so the Google provider must be enabled in Firebase Authentication and the deployment host must be an authorized domain.
- Firestore and Storage are not used by any code path.

## Before public launch

- Set the correct Firebase project and verify trusted staff can sign in. New staff are admitted only from `users`, `INITIAL_OWNER_EMAIL` (bootstrap), or `STAFF_ALLOWED_EMAILS` — check that list before going live.
- Set room rates for every room type in the dashboard. Rooms without a rate refuse online holds (`RATE_NOT_CONFIGURED`) rather than quoting zero.
- Restrict the Google Maps browser key to the production domain and only the APIs in use.
- Confirm all room rates, policies, property facts, locale copy, media, and contact details with the owner; canonical defaults in `src/content/canonical.ts` are not a substitute for sign-off.
- Online card payment stays disabled until `XPAY_SECRET_KEY` and `XPAY_WEBHOOK_SECRET` are set and the XPay webhook endpoint is registered against `/api/v1/payments/webhook/xpay`. Until then guests book with "pay at the property".
- Configure HTTPS, database backups, monitoring, and appropriate access to environment variables in the hosting platform.
- Run `bun run lint`, `bun run test`, and `bun run build` before deployment.

For route access and the exact role matrix, see [API reference](API.md). For the software layers and data flow, see [Architecture](ARCHITECTURE.md).
