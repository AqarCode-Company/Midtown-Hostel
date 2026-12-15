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
- `src/db/index.ts` creates a PostgreSQL pool from `DATABASE_URL` or `SQL_HOST`/`SQL_PORT`/`SQL_USER`/`SQL_PASSWORD`/`SQL_DB_NAME`, and reports missing configuration instead of silently connecting to `localhost:5432`.
- `src/db/seed.ts` lazily inserts canonical rooms, settings, and (outside production) demo operations data when the corresponding tables are empty.
- `src/domain/paymob.ts` contains the pure Paymob HMAC payload builder and signature verifier.
- `drizzle/` holds the generated SQL migrations; `scripts/migrate.ts` applies them through Drizzle's migrator over the app's own pool.

`src/db/schema.ts` defines 11 tables. Changing it requires `bun run db:generate` (writes a new SQL file into `drizzle/`) and `bun run db:migrate` against each database.

## Authentication and roles

Staff sign-in uses Firebase Authentication in the browser. `authFetch()` adds the signed-in user’s Firebase ID token as a bearer token. The Express middleware verifies the token through Firebase Admin and maps the Firebase UID to a staff row.

The role names are `OWNER`, `MANAGER`, `RECEPTION`, `HOUSEKEEPING`, and `CONTENT`. Dashboard read access requires a valid token. Mutations apply route-specific role checks; the exact endpoint/role matrix is in the [API reference](API.md).

Staff admission is implemented in `src/middleware/auth.ts`. A verified Firebase identity is mapped to a staff row only when the UID already exists in `users`, when the address is `INITIAL_OWNER_EMAIL` and no staff exist yet (bootstrap `OWNER`), or when the address is listed in `STAFF_ALLOWED_EMAILS` (provisioned as `RECEPTION`). Any other valid Firebase account gets `403 NOT_STAFF`: holding a Google account is not staff membership. Existing staff keep their stored role.

## PWA and external services

Vite PWA integration generates the manifest and service worker. The runtime cache includes selected read endpoints (`rooms`, `content`, and guest stay data) as declared in `vite.config.ts`; dynamic API routes still depend on the server and database when online.

Google Maps uses the browser variable `VITE_GOOGLE_MAPS_API_KEY`. Firebase browser configuration is read from `firebase-applet-config.json`; server-side token verification uses Firebase Admin / Application Default Credentials.

## Payment path

Card payments are verified, not asserted. `POST /payments/webhook/paymob` recomputes Paymob's HMAC-SHA512 over the documented field order and compares it in constant time, then reconciles the paid amount against the booking before confirming it. `POST /reservations/:code/confirm` never invents a payment: a `PAYMOB` confirmation requires a verified `PAID` event for that reservation, while pay-at-property confirms the stay and leaves `paymentStatus` at `UNPAID`. With no `PAYMOB_HMAC_SECRET` configured the callback refuses every request (503) rather than trusting the body.

## Important current limitations

- Paymob order creation is not implemented: the callback is matched on `order.merchant_order_id`, so orders must be created with the reservation code there before card payment can complete end to end.
- Guest lookup is based on a booking code and surname and is rate limited; it is not a durable authenticated guest session.
- Content Security Policy is disabled in Helmet (the AI Studio preview runs in an iframe and the Maps loader needs inline script); tighten it for a production deployment.
- Images referenced from `src/content/canonical.ts` use `/src/assets/...` URLs that a build plugin copies into `dist/`; they are not hashed or optimised by Vite.
