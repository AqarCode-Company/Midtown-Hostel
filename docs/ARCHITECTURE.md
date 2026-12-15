# Architecture

This document describes the current implementation, not a target-state design.

## Request path

```mermaid
flowchart LR
  Browser[React guest or staff UI] -->|same-origin /api/v1| Express[Express server]
  Browser -->|development assets| Vite[Vite middleware]
  Express --> Routes[API router]
  Routes --> Validation[Zod contracts]
  Routes --> Domain[Booking calculations]
  Routes --> Drizzle[Drizzle ORM]
  Drizzle --> PostgreSQL[(PostgreSQL)]
  Browser --> Firebase[Firebase client authentication]
  Routes --> Admin[Firebase Admin token verification]
```

In development, `server.ts` mounts Vite in middleware mode beside the API. In production, it serves the prebuilt `dist/` directory from Express and keeps the API at `/api/v1`.

## Application surfaces

`src/App.tsx` selects the view based on the current path:

- Public pages: `/`, `/rooms`, `/book`, `/arrival`, `/facilities`, `/gallery`, `/location`, `/reviews`, `/tours`, `/faq`, `/contact`, `/policies`, `/help`, and `/design`.
- Guest companion: `/app` and nested paths.
- Staff dashboard: `/dashboard` and nested paths.
- Locale prefixes `/en` and `/ar` are normalized by `AppContext`; locale and theme preferences are kept in browser storage.

The public-facing content is largely sourced from `src/content/canonical.ts` and `src/content/i18n.ts`. The app currently has a custom client-side router built around History API navigation; it is not a Next.js or React Router application.

## Backend and persistence

- `server.ts` creates the Express server, installs Helmet and JSON parsing, mounts the API, and selects Vite middleware or static production assets.
- `src/server/routes.ts` implements public booking, guest, contact, health, and staff operations endpoints.
- `src/contracts/booking.ts` defines Zod validation for request payloads.
- `src/domain/booking.ts` contains stay-night, quote, and cancellation-fee calculations.
- `src/db/schema.ts` defines the PostgreSQL data model through Drizzle.
- `src/db/index.ts` creates a PostgreSQL pool from `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, and `SQL_DB_NAME`.
- `src/db/seed.ts` lazily inserts canonical room, settings, demo stay, and operations data when the corresponding tables are empty.

The schema module is not itself a migration. No migration files or database setup command are currently checked in. Provision the schema separately before using database-backed API routes.

## Authentication and roles

Staff sign-in uses Firebase Authentication in the browser. `authFetch()` adds the signed-in user’s Firebase ID token as a bearer token. The Express middleware verifies the token through Firebase Admin and maps the Firebase UID to a staff row.

The role names are `OWNER`, `MANAGER`, `RECEPTION`, `HOUSEKEEPING`, and `CONTENT`. Dashboard read access requires a valid token. Mutations apply route-specific role checks; the exact endpoint/role matrix is in the [API reference](API.md).

Current role bootstrap behavior is implemented in `src/middleware/auth.ts`: a new user receives `OWNER` when the account matches the configured initial-owner email or when no staff users exist; otherwise the new user receives `RECEPTION`. Existing users keep their stored role.

## PWA and external services

Vite PWA integration generates the manifest and service worker. The runtime cache includes selected read endpoints (`rooms`, `content`, and guest stay data) as declared in `vite.config.ts`; dynamic API routes still depend on the server and database when online.

Google Maps uses the browser variable `VITE_GOOGLE_MAPS_API_KEY`. Firebase browser configuration is read from `firebase-applet-config.json`; server-side token verification uses Firebase Admin / Application Default Credentials.

## Important current limitations

- Reservation confirmation records a local sandbox payment event. No live payment provider authorization is performed by that flow.
- The payment webhook endpoint currently trusts request-supplied values and does not validate a provider signature. Do not expose it as a production payment integration until signature, amount, currency, and reservation-state verification are implemented.
- Guest lookup is based on a booking code and surname and is rate limited; it is not a durable authenticated guest session.
- Database schema provisioning and automated tests are not part of the current repository scripts.
