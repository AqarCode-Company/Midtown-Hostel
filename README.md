# New Midtown

**The guest website and operations toolkit for an eight-room Cairo guesthouse.**  
A bilingual direct-booking experience, guest companion, and staff dashboard backed by a PostgreSQL API.

[Product overview](#what-is-included) · [Quick start](#quick-start) · [Configuration](#configuration) · [Documentation](#documentation)

---

## What is included

| Experience | What it does | Route |
| --- | --- | --- |
| Guest website | Property, rooms, arrival, facilities, location, reviews, tours, policies, and help pages in English and Arabic | `/` |
| Direct booking | Date and guest selection, room availability, rate quotes, reservation holds, and confirmation flow | `/book` |
| Guest companion | Stay lookup, arrival information, and guest requests | `/app` |
| Operations dashboard | Reservations, room status, requests, maintenance, rates, settings, and audit activity | `/dashboard` |
| Installable web app | PWA manifest, service worker, install guidance, and offline status | Site-wide |

The application is built with React 19, TypeScript, Vite 8, Tailwind CSS 4, Express, Drizzle ORM, PostgreSQL, and Firebase Authentication. See [Architecture](docs/ARCHITECTURE.md) for how the pieces fit together.

## Quick start

### Prerequisites

- Node.js 22 or newer (Bun works too)
- PostgreSQL 14 or newer
- A Firebase project for staff sign-in and server-side token verification

### Run locally

```bash
bun install                     # or: npm install
cp .env.example .env            # then fill in the database values
bun run db:migrate              # creates all tables from src/db/schema.ts
bun run dev                     # Express + Vite on http://localhost:3000
```

`bun run db:migrate` applies the SQL in `drizzle/`. To create a new migration after changing `src/db/schema.ts`, run `bun run db:generate` and commit the generated files with the schema change.

The first request seeds canonical room types, the eight physical rooms, and the Appendix B settings. Demo reservations are seeded outside production only (`SEED_DEMO_DATA`).

Open `http://localhost:3000`. The app serves its API from the same origin under `/api/v1`.

## Configuration

Copy `.env.example` to `.env` and configure the values your environment needs. `.env.example` documents every variable the code reads.

| Variable | Required for | Notes |
| --- | --- | --- |
| `DATABASE_URL` **or** `SQL_HOST` + `SQL_USER` + `SQL_PASSWORD` + `SQL_DB_NAME` | API and migrations | Managed hosts usually inject `DATABASE_URL` |
| `SQL_PORT` | API and migrations | Optional, defaults to `5432` |
| `SQL_SSL` | API and migrations | `true` for TLS-only managed PostgreSQL |
| `VITE_GOOGLE_MAPS_API_KEY` | Google Maps UI | Browser key; restrict it to the deployed origins and the Maps JavaScript + Places APIs |
| `FIREBASE_SERVICE_ACCOUNT_JSON` or `GOOGLE_APPLICATION_CREDENTIALS` | Staff API authentication | Server-side Admin credential. Never commit it. Application Default Credentials work on Cloud Run / GCE |
| `INITIAL_OWNER_EMAIL` | Staff bootstrap | The first account with this address becomes `OWNER` while the staff table is empty |
| `STAFF_ALLOWED_EMAILS` | Staff access | Comma-separated allowlist; listed addresses are provisioned as `RECEPTION` |
| `PAYMOB_HMAC_SECRET` | Online card payments | Without it the payment callback refuses every request (503) |
| `PORT` | Custom server port | Defaults to `3000` |

`firebase-applet-config.json` contains the Firebase **client** configuration used by the browser. It is public by design; it is not a substitute for the server-side Admin credential.

Build-time vs runtime: only `VITE_GOOGLE_MAPS_API_KEY` is build-time. Vite inlines it into the browser bundle, so it must be present when `bun run build` runs and changing it requires a rebuild. Every other variable is read by the server at runtime and can be changed without rebuilding.

Gemini, WhatsApp, and SMTP variables exist in `.env.example` but no code reads them yet. Review [Operations and deployment](docs/OPERATIONS.md) before exposing this app to real guests.

## Common commands

| Command | Purpose |
| --- | --- |
| `bun run dev` | Start Express with Vite middleware for local development |
| `bun run build` | Build the browser app into `dist/` |
| `bun run start:prod` | Serve the built app and API from Express (`NODE_ENV=production` included) |
| `bun run lint` | TypeScript check (`tsc --noEmit`) |
| `bun run test` | Self-test for booking rules, Cairo time handling and Paymob signature verification |
| `bun run db:generate` | Generate a new SQL migration from `src/db/schema.ts` |
| `bun run db:migrate` | Apply pending migrations to the configured database |
| `bun run preview` | Preview the static Vite build only; it does not run the Express API |

## Deploy

The app is one long-lived Node process: Express serves the API under `/api/v1` and, with `NODE_ENV=production`, the built client in `dist/`. The database is external PostgreSQL (Neon works as-is), so the host does not need to provide one.

### Render

Render runs the process as it is, with no code changes.

| Setting | Value |
| --- | --- |
| Build command | `npm install && npm run build` |
| Start command | `npm run start:prod` |
| Health check path | `/api/v1/health` |
| Pre-deploy command | `npm run db:migrate` (runs the migrations before each deploy) |

Set the runtime variables from the table above in the service environment, plus `NODE_ENV=production`, `SEED_DEMO_DATA=false`, and the Firebase Admin credential. Free instances spin down after 15 minutes without traffic and take about a minute to wake, which is a poor first impression for a booking site; a paid instance avoids that.

### Vercel

Vercel serves `dist/` from its CDN and runs the API as a serverless function. `src/server/app.ts` exports `createApp()`, `api/index.ts` hands that app to Vercel, and `vercel.json` rewrites `/api/(.*)` to the function and everything else to `index.html`. `server.ts` keeps its behaviour: it still owns the long-lived process for Render.

| Setting | Value |
| --- | --- |
| Build command | `npm run build` (from `vercel.json`) |
| Output directory | `dist` (from `vercel.json`) |
| Install command | `npm install` |
| Health check path | `/api/v1/health` |

Set the same runtime variables in the project environment, plus `NODE_ENV=production` and `VITE_GOOGLE_MAPS_API_KEY` (build-time, so set it before the first build and redeploy after changing it).

Two things behave differently on serverless: the rate limiters use express-rate-limit's in-memory store, so each function instance counts separately instead of one global counter, and the PostgreSQL pool is per instance (`max: 10`), so point `DATABASE_URL` at the Neon `-pooler` host. Neither breaks the app; both make abuse limits and connection counts approximate rather than exact.

### First deploy checklist

1. Point `DATABASE_URL` at the production database and run the migrations once.
2. Set every runtime variable; leave `SEED_DEMO_DATA` unset or `false` so demo guests never reach the live database.
3. Confirm `/api/v1/health` answers 200 and `/location` renders the map.
4. Restrict the Google Maps browser key to the deployed origin before sharing the link.

## Documentation

- [Architecture](docs/ARCHITECTURE.md) — application layers, routes, persistence, authentication, and seed behavior
- [API reference](docs/API.md) — endpoint inventory, access rules, and payment verification
- [Operations and deployment](docs/OPERATIONS.md) — environment setup, migrations, build/start behavior, and launch checklist

## Project structure

```text
src/
├── components/       Shared brand, map, PWA, motion, and UI components
├── content/          Canonical property data and English/Arabic copy
├── context/          Locale, theme, and client-side navigation state
├── contracts/        Zod request validation schemas
├── db/               Drizzle schema, PostgreSQL pool, and seed routine
├── domain/           Booking, quote and payment-signature logic (pure functions)
├── features/
│   ├── public/       Guest-facing website and booking flow
│   ├── guest-app/    Guest companion
│   └── dashboard/    Staff operations interface
├── lib/              Firebase clients and shared utilities
├── middleware/       Firebase token verification, staff allowlist, and roles
└── server/           Express API routes
drizzle/              Generated SQL migrations (commit these)
scripts/              Migration runner and self-test
```

## Project facts

Property facts, room types, tours, review references, media slots, and seed defaults are maintained in `src/content/canonical.ts`. Keep externally visible facts aligned with verified owner-approved information; do not add unverified rates, contact details, or review claims.
