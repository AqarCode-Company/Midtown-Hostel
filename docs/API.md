# API reference

All routes are mounted under `/api/v1`. JSON endpoints use JSON request and response bodies unless noted. Request payloads are validated with Zod. Common errors use `{ "error": { "code": "…", "message": "…" } }`; malformed JSON also returns JSON (`INVALID_JSON`), never an HTML error page.

## Public endpoints

| Method | Path | Purpose | Access / notes |
| --- | --- | --- | --- |
| `GET` | `/health` | Check API and database readiness | Public. Returns `503 DB_NOT_CONFIGURED` naming the missing variables when the database is not configured |
| `GET` | `/settings/public` | Read guest-visible policy and rate settings | Public |
| `GET` | `/rooms` | List room types | Public |
| `GET` | `/availability?from=YYYY-MM-DD&to=YYYY-MM-DD&adults=2&children=0` | Quote availability for a date range and party size | Public. Rejects malformed dates, non-numeric party sizes, and stays longer than 31 nights |
| `GET` | `/tours` | List canonical tour packages | Public |
| `POST` | `/reservations` | Create a 15-minute reservation hold | Public; optional `Idempotency-Key` header (unique per hold). Refuses rooms whose rate is not configured (`409 RATE_NOT_CONFIGURED`) |
| `POST` | `/reservations/:code/confirm` | Confirm a hold | Public. Card confirmation requires a verified provider payment for that booking (see below) |
| `POST` | `/payments/xpay/checkout` | Create an XPay hosted checkout session for a held booking | Public; `503 PAYMENTS_NOT_CONFIGURED` when `XPAY_SECRET_KEY` is absent. Only a `HELD`, unexpired booking can start a payment |
| `POST` | `/payments/webhook/xpay` | XPay webhook (checkout session events) | Public route, signature-verified over the raw body. Fails closed (see below) |
| `POST` | `/contact` | Submit a contact message | Public; rate limited |
| `POST` | `/guest-app/session` | Look up a stay using booking code and surname | Public; rate limited; does not issue a session token |
| `POST` | `/guest-app/requests` | Submit a guest request after code/surname verification | Public; rate limited |
| `GET` | `/reservations/:code/ics?lastName=…` | Download a calendar event | Public; **both** code and surname are required |

Rate limits: general booking endpoints allow 30 requests/minute per IP. Booking-code lookups (`/guest-app/*`, `/reservations/:code/ics`) are limited to 20 requests per 10 minutes per IP.

### Booking codes

Reservation codes are `NM` followed by six digits. Lookups compare the surname in constant time, and the calendar download requires it, so codes cannot be enumerated.

### Payment verification

`POST /reservations/:code/confirm` accepts `{ idempotencyKey, provider }`:

- `CASH_ON_ARRIVAL` / `CARD_AT_PROPERTY` — confirms the booking and leaves `paymentStatus` as `UNPAID`. Nothing is charged, so nothing is marked paid.
- `XPAY` — only confirms when a **signature-verified** payment event for that booking exists and covers at least the deposit. Otherwise it returns `409 PAYMENT_NOT_VERIFIED` and the hold stays `HELD`.

Card payment is a hosted checkout redirect: the client creates a hold, calls `POST /payments/xpay/checkout`, and sends the guest to the returned XPay `url`. The booking is confirmed by the webhook, never by the browser.

`POST /payments/webhook/xpay` verifies `XPay-Signature: t=<unix>,v1=<hex>`, where `v1` is HMAC-SHA256 of `${t}.${rawBody}` with the endpoint's signing secret, inside a five-minute replay window, compared in constant time. The raw bytes are captured before JSON parsing, so re-serialisation cannot break the HMAC.

| Situation | Response | Booking effect |
| --- | --- | --- |
| `XPAY_WEBHOOK_SECRET` not set | `503 PAYMENTS_NOT_CONFIGURED` | none |
| Missing, malformed, stale or wrong signature | `401 INVALID_SIGNATURE` | none |
| Event without a checkout session | `400 INVALID_WEBHOOK` | none |
| Live-mode event on a test deployment | `409 LIVE_EVENT_REFUSED` | none |
| Session without `metadata.reservationCode` | `400 MISSING_RESERVATION` | none |
| Unknown reservation code | `404 UNKNOWN_ORDER` | none |
| Not paid (`paymentStatus` other than `paid`) | `200` | `payment_events` row with status `FAILED` |
| Amount != deposit (or total when no deposit) | `409 AMOUNT_MISMATCH` | event stored as `AMOUNT_MISMATCH`; booking untouched |
| Correct signature and amount | `200` | booking `CONFIRMED`, `DEPOSIT_PAID` (or `PAID` when the full total is paid) |
| Replay of the same event id | `200 idempotentReplay: true` | none |

The checkout session is created with `metadata.reservationCode` set to the reservation code, and the webhook is matched on that field. XPay event ids (`evt_...`) are the idempotency key (`xpay:<event id>`).

## Staff endpoints

Staff routes require `Authorization: Bearer <Firebase-ID-token>`. Tokens are verified by Firebase Admin, then resolved to a staff account. An account is admitted only when it already exists in `users`, is the bootstrap owner (`INITIAL_OWNER_EMAIL`, while no staff exist), or is listed in `STAFF_ALLOWED_EMAILS`. Any other valid Firebase account receives `403 NOT_STAFF`.

| Method | Path | Allowed roles |
| --- | --- | --- |
| `GET` | `/dashboard/overview` | Any authenticated staff member |
| `POST` | `/dashboard/reservations/:code/action` | `OWNER`, `MANAGER`, `RECEPTION` |
| `PUT` | `/dashboard/rates` | `OWNER`, `MANAGER` |
| `PATCH` | `/dashboard/rooms/:id/status` | `OWNER`, `MANAGER`, `RECEPTION`, `HOUSEKEEPING` |
| `PATCH` | `/dashboard/requests/:id` | `OWNER`, `MANAGER`, `RECEPTION`, `HOUSEKEEPING` |
| `POST` | `/dashboard/maintenance` | `OWNER`, `MANAGER`, `RECEPTION`, `HOUSEKEEPING` |
| `PATCH` | `/dashboard/maintenance/:id` | `OWNER`, `MANAGER`, `RECEPTION`, `HOUSEKEEPING` |
| `PUT` | `/dashboard/settings` | `OWNER`, `MANAGER` |

Route ids must be positive integers (`400` otherwise) and unknown ids return `404`. `PUT /dashboard/settings` returns `404` for a key that does not exist; settings are created by the seed routine, not on demand.

The overview response includes the staff profile, KPI counts, 14-day occupancy data, room types, rooms, reservations, guest requests, maintenance tickets, settings, recent audit records, and recent contact messages.

## Reservation action values

`POST /dashboard/reservations/:code/action` accepts an action validated by `ReservationActionSchema`: confirmation, check-in, check-out, marking paid, room assignment, and cancellation. Cancellation fees are calculated from the configured free-cancellation window and the reservation's first-night rate, using the Africa/Cairo offset for that date (including Egypt's daylight saving period).

Room status values are `CLEAN`, `DIRTY`, `INSPECT`, and `OOO`. Guest request status values are `NEW`, `IN_PROGRESS`, and `DONE`. Maintenance status values are `OPEN`, `IN_PROGRESS`, and `RESOLVED`.

For exact payload field constraints, use the schemas in `src/contracts/booking.ts`; they are the source of truth and may change independently of this overview.
