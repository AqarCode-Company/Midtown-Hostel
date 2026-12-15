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

- [Bun](https://bun.sh/) and Node.js 22 or newer
- PostgreSQL, with the application schema provisioned
- Firebase project configuration for staff sign-in and server-side token verification

### Run locally

```bash
bun install
cp .env.example .env
```

Fill in the required values in `.env` (see [Configuration](#configuration)), then start the combined Express and Vite development server:

```bash
bun run dev
```

Open `http://localhost:3000`. The app serves its API from the same origin under `/api/v1`.

> **Database note:** The application does not currently include a checked-in migration command. `ensureSeeded()` adds canonical starter records to an already-provisioned schema; it does not create tables. Prepare the PostgreSQL schema before calling the API.

## Configuration

Copy `.env.example` to `.env` and configure the values your environment needs.

| Variable | Required for | Notes |
| --- | --- | --- |
| `SQL_HOST` | API and database access | PostgreSQL host |
| `SQL_USER` | API and database access | Runtime database user |
| `SQL_PASSWORD` | API and database access | Runtime database password |
| `SQL_DB_NAME` | API and database access | PostgreSQL database name |
| `VITE_GOOGLE_MAPS_API_KEY` | Google Maps UI | Browser key; restrict it to the deployed origins and required Maps APIs |
| `SQL_ADMIN_USER` | Drizzle Kit configuration | Administrative/migration account; not used by the app’s request pool |
| `SQL_ADMIN_PASSWORD` | Drizzle Kit configuration | Administrative/migration password |
| `PORT` | Custom server port | Defaults to `3000` |
| Firebase Application Default Credentials | Staff API authentication | Provide through the hosting platform’s identity mechanism; do not commit service-account credentials |

`firebase-applet-config.json` contains the Firebase **client** configuration used by the browser. Verify that it points at the correct Firebase project. Do not treat client configuration as a substitute for server-side Firebase Admin credentials.

The sample also includes Gemini, payment, SMTP, WhatsApp, and app URL placeholders. They are not currently wired to a live provider flow in this repository. In particular, the booking confirmation code is a sandbox adapter, not a production payment integration. Review [Operations and deployment](docs/OPERATIONS.md) before exposing this app to real guests.

## Common commands

| Command | Purpose |
| --- | --- |
| `bun run dev` | Start Express with Vite middleware for local development |
| `bun run build` | Build the browser app into `dist/` |
| `NODE_ENV=production bun run start` | Serve the built app and API from Express |
| `bun run lint` | Run the TypeScript compiler without emitting files |
| `bun run preview` | Preview the static Vite build only; it does not run the Express API |

There is no automated test script configured yet.

## Documentation

- [Architecture](docs/ARCHITECTURE.md) — application layers, routes, persistence, authentication, and seed behavior
- [API reference](docs/API.md) — endpoint inventory, access rules, and current payment limitations
- [Operations and deployment](docs/OPERATIONS.md) — environment setup, build/start behavior, database preparation, and launch checklist

## Project structure

```text
src/
├── components/       Shared brand, map, PWA, motion, and UI components
├── content/          Canonical property data and English/Arabic copy
├── context/          Locale, theme, and client-side navigation state
├── contracts/        Zod request validation schemas
├── db/               Drizzle schema, PostgreSQL pool, and seed routine
├── domain/           Booking and quote calculations
├── features/
│   ├── public/       Guest-facing website and booking flow
│   ├── guest-app/    Guest companion
│   └── dashboard/    Staff operations interface
├── lib/              Firebase clients and shared utilities
├── middleware/       Firebase token verification and staff roles
└── server/           Express API routes
```

## Project facts

Property facts, room types, tours, review references, media slots, and seed defaults are maintained in `src/content/canonical.ts`. Keep externally visible facts aligned with verified owner-approved information; do not add unverified rates, contact details, or review claims.
