# Progress log

Running notes for whoever picks this up next. Facts only, newest first.

## 2026-12-15

### Deployed to Vercel

- Project `midtown-hostel` on Vercel (Hobby plan), production domain
  <https://midtown-hostel-three.vercel.app>. No paid features, no card.
  The project's auto domain changed from `midtown-hostel-tau` to `-three` and
  its environment variables were wiped at one point on 2026-12-15; both were
  restored. If sign-in starts failing with auth/unauthorized-domain, check the
  Firebase authorized domains against the domain Vercel currently lists.
- The API runs as one serverless function (`api/index.ts`) built from
  `src/server/app.ts`; Vercel's CDN serves the built client in `dist/`.
  `server.ts` still owns the long-lived process, so Render or a VPS works
  unchanged (`npm run start:prod`).
- Environment variables in the Vercel project (Production and Preview):
  `DATABASE_URL`, `VITE_GOOGLE_MAPS_API_KEY` (build-time), `NODE_ENV=production`,
  `SEED_DEMO_DATA=false`.

### Two Vercel behaviours worth remembering

1. **The production branch is the PR branch.** It is set to
   `fix/production-readiness`, so every push there deploys to production. When
   the pull request is merged, change the production branch to `main` in
   Project Settings → Environments → Production.
2. **The function needs the environment at runtime and JSON imports with an
   attribute.** Two separate crashes came from this: a bare
   `import config from '...json'` throws `ERR_IMPORT_ATTRIBUTE_MISSING` under the
   Node runtime (imports now use `with { type: 'json' }`), and importing the
   Firebase Admin SDK at module load throws `ERR_REQUIRE_ESM` through
   `jwks-rsa`/`jose`, so `getAdminAuth()` imports it lazily on first use.
   `DATABASE_URL` must be a runtime variable, not build-only.

### Room rates seeded

Starting rates, stored in `room_types.nightly_rate_piastres` (piastres):

| Room type | Piastres | EGP per night |
| --- | --- | --- |
| budget-single-room | 85 000 | 850 |
| deluxe-single-room | 115 000 | 1 150 |
| twin-room-with-city-view | 150 000 | 1 500 |
| twin-room-with-balcony | 165 000 | 1 650 |
| deluxe-double-room-with-balcony | 185 000 | 1 850 |
| triple-room-with-city-view | 200 000 | 2 000 |
| triple-room-with-balcony | 215 000 | 2 150 |
| luxury-quadruple-room | 255 000 | 2 550 |

They sit inside the researched band of USD 17–51 per night at the app's
`usdToEgp` of 50 (850–2 550 EGP). They are a starting point, not owner-approved
prices: change them in the dashboard's Rates panel, which writes the same column
plus per-date overrides in `inventory_days`.

### AI Studio clean-up

- `firebase-applet-config.json` renamed to `firebase-client-config.json`.
- Removed the Maps internal-usage attribution id, the AI Studio quota link, the
  two comments describing the app as an AI Studio preview, and the unused Gemini
  variables in `.env.example`.
- `rg -i "aistudio|ai studio|applet|gemini"` over the tree returns nothing.

## Deliberately left open

- **Firebase Admin credential.** `FIREBASE_SERVICE_ACCOUNT_JSON` is not set, so
  the staff dashboard answers 401/403 and nothing that needs a staff token works:
  cancelling a reservation, setting rates from the UI, room status, audit.
  Generate the key in Firebase → Project settings → Service accounts, then add it
  to the Vercel environment.
- **Google Maps key is borrowed** from another Cloud project. The clean end state
  is billing on `midtown-hostel` and a key minted there, restricted to the
  deployment origins. Not done: it needs the owner's card.
- **Rates are a starting point**, as above.
- **Duplication pass found nothing to merge.** `src/domain/booking.ts` (pure
  pricing), `src/contracts/booking.ts` (Zod request validation) and
  `src/content/canonical.ts` (property facts) are three layers, not three copies;
  `src/components/ui` is a barrel over distinct primitives; the CSS variables that
  appear twice are the light and dark theme blocks.

## Verified today

- `npx tsc --noEmit` clean, `npx tsx scripts/selftest.ts` 15/15, `vite build` ok.
- Live: `/api/v1/health` 200, `/api/v1/rooms` 200, `/api/v1/settings/public` 200,
  `/api/v1/availability` priced for all eight types, a hold returns 201 with a
  code, a `CASH_ON_ARRIVAL` confirm returns `CONFIRMED` with `UNPAID`.
- `/api/health` is not a route; the health endpoint is `/api/v1/health`. Unknown
  `/api/*` paths answer 404 JSON instead of falling through to the SPA.
