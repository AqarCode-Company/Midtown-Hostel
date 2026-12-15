# API reference

All routes are mounted under `/api/v1`. JSON endpoints use JSON request and response bodies unless noted. Request payloads are validated with Zod where a schema is defined. Common errors use `{ "error": { "code": "…", "message": "…" } }`.

## Public endpoints

| Method | Path | Purpose | Access / notes |
| --- | --- | --- | --- |
| `GET` | `/health` | Check API and database seed readiness | Public; touches PostgreSQL and may seed starter records |
| `GET` | `/settings/public` | Read guest-visible policy and rate settings | Public |
| `GET` | `/rooms` | List room types | Public |
| `GET` | `/availability?from=YYYY-MM-DD&to=YYYY-MM-DD&adults=2&children=0` | Quote availability for a date range and party size | Public; checkout must follow check-in |
| `GET` | `/tours` | List canonical tour packages | Public |
| `POST` | `/reservations` | Create a short-lived reservation hold | Public; shared booking lookup limiter; accepts an optional `Idempotency-Key` header |
| `POST` | `/reservations/:code/confirm` | Mark a reservation confirmed through the current adapter | Public; shared booking lookup limiter; current adapter is not live payment verification |
| `POST` | `/payments/webhook/:provider` | Record a payment event and confirm the reservation | Public route; **not safe for production payment use** (see warning below) |
| `POST` | `/contact` | Submit a contact message | Public; shared booking lookup limiter |
| `POST` | `/guest-app/session` | Look up a stay using booking code and surname | Public; shared booking lookup limiter; this does not issue a session token |
| `POST` | `/guest-app/requests` | Submit a guest request after booking-code/surname verification | Public; shared booking lookup limiter |
| `GET` | `/reservations/:code/ics?lastName=…` | Download a calendar event | Public; shared booking lookup limiter; surname query is optional in current implementation |

The shared limiter allows up to 30 requests per minute per IP across routes that attach `bookingLookupLimiter`.

### Booking and payment safety

`POST /reservations/:code/confirm` currently records a local `sandbox_adapter` event; it does not contact or verify Paymob. `POST /payments/webhook/:provider` currently accepts the event identity and amount from the request body and does not verify a provider signature or reconcile the amount against a previously authorized operation. Do not enable or publish that webhook for real payments until proper provider authentication and fulfillment verification are implemented.

## Staff endpoints

Staff routes require `Authorization: Bearer <Firebase-ID-token>`. Tokens are verified by Firebase Admin. Mutations additionally enforce these roles:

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

The overview response includes the staff profile, KPI counts, 14-day occupancy data, room types, rooms, reservations, guest requests, maintenance tickets, settings, recent audit records, and recent contact messages.

## Reservation action values

`POST /dashboard/reservations/:code/action` accepts an action validated by `ReservationActionSchema`. Current operations include confirmation, check-in, check-out, marking paid, room assignment, and cancellation. Cancellation fees are calculated from the configured free-cancellation window and the reservation’s first-night rate.

Room status values are `CLEAN`, `DIRTY`, `INSPECT`, and `OOO`. Guest request status values are `NEW`, `IN_PROGRESS`, and `DONE`. Maintenance status values are `OPEN`, `IN_PROGRESS`, and `RESOLVED`.

For exact payload field constraints, use the schemas in `src/contracts/booking.ts`; they are the source of truth and may change independently of this overview.
