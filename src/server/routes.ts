import express from 'express';
import crypto from 'node:crypto';
import { and, desc, eq, gt, gte, lt, lte, ne, or, sql } from 'drizzle-orm';
import { rateLimit } from 'express-rate-limit';
import { db, missingDatabaseEnv } from '../db/index.ts';
import { ensureSeeded } from '../db/seed.ts';
import {
  auditLogs,
  contactMessages,
  guestRequests,
  inventoryDays,
  maintenanceTickets,
  paymentEvents,
  reservations,
  rooms,
  roomTypes,
  settings,
} from '../db/schema.ts';
import {
  ConfirmPaymentSchema,
  ContactFormSchema,
  CreateHoldSchema,
  CreateMaintenanceSchema,
  GuestLookupSchema,
  GuestRequestSchema,
  ReservationActionSchema,
  XpayCheckoutSchema,
  UpdateRateSchema,
  UpdateRequestStatusSchema,
  UpdateSettingSchema,
} from '../contracts/booking.ts';
import {
  computeCancellationFeeMinor,
  isPastDate,
  computeStayQuote,
  enumerateStayNights,
  MAX_STAY_NIGHTS,
} from '../domain/booking.ts';
import {
  createXpayCheckoutSession,
  parseXpayEvent,
  retrieveXpayCheckoutSession,
  verifyXpayWebhook,
} from '../domain/xpay.ts';
import { CANONICAL_PROPERTY, CANONICAL_TOURS } from '../content/canonical.ts';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.ts';

export const apiRouter = express.Router();

const bookingLookupLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many requests. Please wait a minute.' } },
});

/** Tighter limiter for endpoints that accept a booking code and a surname. */
const guestLookupLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts. Please wait a few minutes.' } },
});

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isDateString(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  return !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

function parsePositiveInt(value: unknown, fallback: number): number | null {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
}

/** Route params that must be a positive integer id. */
function parseRouteId(value: string | string[] | undefined): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function constantTimeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/** Postgres unique_violation. */
function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    ((error as { code?: string }).code === '23505' ||
      (error as { cause?: { code?: string } }).cause?.code === '23505')
  );
}

/**
 * Reservation codes are shown to guests and typed into the guest app, so they use
 * six digits (900k values) rather than four, and are checked against existing rows.
 */
async function allocateReservationCode(executor: {
  select: typeof db.select;
}): Promise<string> {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const candidate = `NM${crypto.randomInt(100_000, 1_000_000)}`;
    const clash = await executor
      .select({ id: reservations.id })
      .from(reservations)
      .where(eq(reservations.code, candidate))
      .limit(1);
    if (clash.length === 0) return candidate;
  }
  throw new Error('Could not allocate a unique reservation code.');
}

const EXTRAS_CATALOG: Record<string, { label: string; priceMinor: number }> = {
  airport_transfer: { label: 'Airport transfer (quoted via WhatsApp)', priceMinor: 0 },
  late_checkout: { label: 'Late check-out request', priceMinor: 0 },
  breakfast_early: { label: 'Early breakfast-to-go box (included)', priceMinor: 0 },
};

async function getSettingValue<T>(
  key: string,
  fallback: T,
  executor: { select: typeof db.select } = db,
): Promise<T> {
  const row = await executor.select().from(settings).where(eq(settings.key, key)).limit(1);
  if (row[0] && row[0].value !== undefined && row[0].value !== null) {
    return row[0].value as T;
  }
  return fallback;
}

async function computeRoomAvailability(params: {
  roomTypeId: number;
  baseAllotment: number;
  baseRatePiastres: number | null;
  nights: string[];
  extrasTotalPiastres?: number;
}) {
  const { roomTypeId, baseAllotment, baseRatePiastres, nights, extrasTotalPiastres = 0 } = params;
  if (nights.length === 0) {
    return computeStayQuote({ nights: [], extrasTotalPiastres, taxPercent: 0, depositPercent: 30 });
  }

  const firstNight = nights[0]!;
  const lastNightPlusOne = new Date(Date.parse(`${nights[nights.length - 1]!}T00:00:00Z`) + 86_400_000)
    .toISOString()
    .slice(0, 10);

  const overrides = await db
    .select()
    .from(inventoryDays)
    .where(
      and(
        eq(inventoryDays.roomTypeId, roomTypeId),
        gte(inventoryDays.date, firstNight),
        lte(inventoryDays.date, nights[nights.length - 1]!),
      ),
    );

  const overrideMap = new Map(overrides.map((o) => [o.date, o]));

  const now = new Date();
  const activeReservations = await db
    .select({
      checkIn: reservations.checkIn,
      checkOut: reservations.checkOut,
      status: reservations.status,
      expiresAt: reservations.expiresAt,
    })
    .from(reservations)
    .where(
      and(
        eq(reservations.roomTypeId, roomTypeId),
        lt(reservations.checkIn, lastNightPlusOne),
        gt(reservations.checkOut, firstNight),
        ne(reservations.status, 'CANCELLED'),
        ne(reservations.status, 'NO_SHOW'),
        or(ne(reservations.status, 'HELD'), gt(reservations.expiresAt, now)),
      ),
    );

  const taxPercent = Number(await getSettingValue('rates.taxPercent', 0)) || 0;
  const depositPercent = Number(await getSettingValue('rates.depositPercent', 30)) || 30;

  const nightInputs = nights.map((date) => {
    const ov = overrideMap.get(date);
    const occupiedCount = activeReservations.filter(
      (r) => r.checkIn <= date && r.checkOut > date,
    ).length;

    return {
      date,
      baseRatePiastres,
      overrideRatePiastres: ov?.nightlyRatePiastres ?? null,
      allotment: ov?.allotment ?? baseAllotment,
      occupiedCount,
      closed: ov?.closed ?? false,
    };
  });

  return computeStayQuote({
    nights: nightInputs,
    extrasTotalPiastres,
    taxPercent,
    depositPercent,
  });
}

// Health endpoint (lazy DB check only when hit, never on module load)
apiRouter.get('/health', async (_req, res) => {
  const missing = missingDatabaseEnv();
  if (missing.length > 0) {
    res.status(503).json({
      status: 'error',
      service: 'new-midtown-api',
      error: {
        code: 'DB_NOT_CONFIGURED',
        message: `Missing database configuration: ${missing.join(', ')}.`,
      },
      timestamp: new Date().toISOString(),
    });
    return;
  }
  try {
    await ensureSeeded();
    res.json({ status: 'ok', service: 'new-midtown-api', timestamp: new Date().toISOString() });
  } catch (error) {
    console.error('Health check error:', error);
    res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable.' } });
  }
});

apiRouter.get('/settings/public', async (_req, res) => {
  try {
    await ensureSeeded();
    const showThinChannels = Boolean(await getSettingValue('reviews.showThinChannels', false));
    const taxPercent = Number(await getSettingValue('rates.taxPercent', 0)) || 0;
    const depositPercent = Number(await getSettingValue('rates.depositPercent', 30)) || 30;
    const usdToEgp = Number(await getSettingValue('rates.usdToEgp', 50)) || 50;
    const checkInTime = String(await getSettingValue('policy.checkIn', '15:00'));
    const checkOutTime = String(await getSettingValue('policy.checkOut', '11:00'));
    const freeCancelHours = Number(await getSettingValue('policy.freeCancelHours', 24)) || 24;

    res.json({
      showThinChannels,
      taxPercent,
      depositPercent,
      usdToEgp,
      checkInTime,
      checkOutTime,
      freeCancelHours,
    });
  } catch (error) {
    console.error('Failed to fetch public settings:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to load settings.' } });
  }
});

apiRouter.get('/rooms', async (_req, res) => {
  try {
    await ensureSeeded();
    const rows = await db.select().from(roomTypes).orderBy(roomTypes.sortOrder);
    res.json({ rooms: rows });
  } catch (error) {
    console.error('Failed to list rooms:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to load rooms.' } });
  }
});

apiRouter.get('/availability', async (req, res) => {
  try {
    await ensureSeeded();
    const from = typeof req.query.from === 'string' ? req.query.from : '';
    const to = typeof req.query.to === 'string' ? req.query.to : '';
    const adults = parsePositiveInt(req.query.adults, 1);
    const children = parsePositiveInt(req.query.children, 0);

    if (!isDateString(from) || !isDateString(to) || adults === null || children === null) {
      res.status(400).json({
        error: {
          code: 'INVALID_PARAMETERS',
          message: 'Provide from and to as YYYY-MM-DD dates, and adults/children as whole numbers.',
        },
      });
      return;
    }
    if (adults < 1 || adults > 8 || children > 8) {
      res.status(400).json({
        error: { code: 'INVALID_PARAMETERS', message: 'Party size must be between 1 and 8 guests.' },
      });
      return;
    }

    const totalGuests = adults + children;

    if (isPastDate(from)) {
      res.status(400).json({
        error: { code: 'DATE_IN_PAST', message: 'Check-in cannot be in the past.' },
      });
      return;
    }

    const nights = enumerateStayNights(from, to);
    if (nights.length === 0) {
      res.status(400).json({
        error: {
          code: 'INVALID_DATES',
          message: `Check-out must be after check-in, and stays are limited to ${MAX_STAY_NIGHTS} nights.`,
        },
      });
      return;
    }

    const types = await db.select().from(roomTypes).orderBy(roomTypes.sortOrder);
    const results = await Promise.all(
      types.map(async (rt) => {
        const quote = await computeRoomAvailability({
          roomTypeId: rt.id,
          baseAllotment: rt.allotment,
          baseRatePiastres: rt.nightlyRatePiastres,
          nights,
        });
        return {
          roomType: rt,
          fitsGuests: rt.sleeps >= totalGuests,
          ...quote,
        };
      }),
    );

    res.json({ from, to, nights: nights.length, results });
  } catch (error) {
    console.error('Availability check failed:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Availability check failed.' } });
  }
});

apiRouter.get('/tours', (_req, res) => {
  res.json({ tours: CANONICAL_TOURS });
});

apiRouter.post('/reservations', bookingLookupLimiter, async (req, res) => {
  let idempotencyKeyForRequest: string | null = null;
  try {
    await ensureSeeded();
    const parsed = CreateHoldSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Invalid reservation details.', details: parsed.error.flatten() },
      });
      return;
    }

    const input = parsed.data;

    if (isPastDate(input.checkIn)) {
      res.status(400).json({
        error: { code: 'DATE_IN_PAST', message: 'Check-in cannot be in the past.' },
      });
      return;
    }

    const nights = enumerateStayNights(input.checkIn, input.checkOut);
    if (nights.length === 0) {
      res.status(400).json({
        error: {
          code: 'INVALID_DATES',
          message: `Check-out must be after check-in, and stays are limited to ${MAX_STAY_NIGHTS} nights.`,
        },
      });
      return;
    }

    const idempotencyHeader = req.header('Idempotency-Key')?.trim() || null;
    idempotencyKeyForRequest = idempotencyHeader;
    if (idempotencyHeader) {
      const existingByIdem = await db
        .select()
        .from(reservations)
        .where(eq(reservations.idempotencyKey, idempotencyHeader))
        .limit(1);
      if (existingByIdem[0]) {
        res.status(200).json({ reservation: existingByIdem[0], idempotentReplay: true });
        return;
      }
    }

    const rtRows = await db
      .select()
      .from(roomTypes)
      .where(eq(roomTypes.slug, input.roomTypeSlug))
      .limit(1);
    const rt = rtRows[0];
    if (!rt) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Room type not found.' } });
      return;
    }
    if (rt.sleeps < input.adults + input.children) {
      res.status(400).json({
        error: { code: 'CAPACITY_EXCEEDED', message: `This room sleeps up to ${rt.sleeps} guests.` },
      });
      return;
    }

    const extrasList = input.extras.map((id) => ({
      id,
      label: EXTRAS_CATALOG[id]?.label ?? id,
      priceMinor: EXTRAS_CATALOG[id]?.priceMinor ?? 0,
    }));
    const extrasTotalPiastres = extrasList.reduce((acc, item) => acc + item.priceMinor, 0);

    // Concurrency-safe serializable transaction with per-room-type advisory lock
    const created = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(${rt.id})`);

      const now = new Date();
      const firstNight = nights[0]!;
      const lastNightPlusOne = new Date(Date.parse(`${nights[nights.length - 1]!}T00:00:00Z`) + 86_400_000)
        .toISOString()
        .slice(0, 10);

      const overlapping = await tx
        .select({
          checkIn: reservations.checkIn,
          checkOut: reservations.checkOut,
        })
        .from(reservations)
        .where(
          and(
            eq(reservations.roomTypeId, rt.id),
            lt(reservations.checkIn, lastNightPlusOne),
            gt(reservations.checkOut, firstNight),
            ne(reservations.status, 'CANCELLED'),
            ne(reservations.status, 'NO_SHOW'),
            or(ne(reservations.status, 'HELD'), gt(reservations.expiresAt, now)),
          ),
        );

      const overrides = await tx
        .select()
        .from(inventoryDays)
        .where(
          and(
            eq(inventoryDays.roomTypeId, rt.id),
            gte(inventoryDays.date, firstNight),
            lte(inventoryDays.date, nights[nights.length - 1]!),
          ),
        );
      const overrideMap = new Map(overrides.map((o) => [o.date, o]));

      const taxPercent = Number(await getSettingValue('rates.taxPercent', 0, tx)) || 0;
      const depositPercent = Number(await getSettingValue('rates.depositPercent', 30, tx)) || 30;

      const quote = computeStayQuote({
        nights: nights.map((date) => {
          const ov = overrideMap.get(date);
          const occupiedCount = overlapping.filter((r) => r.checkIn <= date && r.checkOut > date).length;
          return {
            date,
            baseRatePiastres: rt.nightlyRatePiastres,
            overrideRatePiastres: ov?.nightlyRatePiastres ?? null,
            allotment: ov?.allotment ?? rt.allotment,
            occupiedCount,
            closed: ov?.closed ?? false,
          };
        }),
        extrasTotalPiastres,
        taxPercent,
        depositPercent,
      });

      if (!quote.available) {
        return { error: 'NO_AVAILABILITY' as const };
      }
      if (!quote.rateConfigured) {
        // Refuse to hold a stay we cannot price: a null rate would quote 0 EGP.
        return { error: 'RATE_NOT_CONFIGURED' as const };
      }

      const code = await allocateReservationCode(tx);
      const expiresAt = new Date(now.getTime() + 15 * 60 * 1000);
      const avgNightly = quote.nights > 0 ? Math.round(quote.nightlySubtotalPiastres / quote.nights) : 0;

      const inserted = await tx
        .insert(reservations)
        .values({
          code,
          status: 'HELD',
          roomTypeId: rt.id,
          checkIn: input.checkIn,
          checkOut: input.checkOut,
          nights: quote.nights,
          adults: input.adults,
          children: input.children,
          guestName: input.guestName,
          guestLastName: input.guestLastName,
          guestPhone: input.guestPhone,
          guestEmail: input.guestEmail || null,
          guestCountry: input.guestCountry,
          guestLocale: input.guestLocale,
          nightlyRatePiastres: avgNightly,
          extrasTotalPiastres: quote.extrasTotalPiastres,
          taxPiastres: quote.taxPiastres,
          totalMinor: quote.totalMinor,
          depositMinor: quote.depositMinor,
          currency: 'EGP',
          paymentMethod: input.paymentMethod,
          paymentStatus: 'UNPAID',
          source: 'DIRECT',
          extras: extrasList,
          notes: input.notes,
          idempotencyKey: idempotencyHeader,
          expiresAt,
        })
        .returning();

      return { reservation: inserted[0]! };
    });

    if ('error' in created) {
      if (created.error === 'RATE_NOT_CONFIGURED') {
        res.status(409).json({
          error: {
            code: 'RATE_NOT_CONFIGURED',
            message: 'Online booking is not open yet for this room. Please contact the property.',
          },
        });
        return;
      }
      res.status(409).json({
        error: { code: 'NO_AVAILABILITY', message: 'Selected dates are no longer available for this room.' },
      });
      return;
    }

    res.status(201).json({ reservation: created.reservation });
  } catch (error) {
    // Two concurrent retries with the same Idempotency-Key: the unique index rejects
    // the loser, which should receive the winner's reservation rather than a 500.
    if (idempotencyKeyForRequest && isUniqueViolation(error)) {
      const existing = await db
        .select()
        .from(reservations)
        .where(eq(reservations.idempotencyKey, idempotencyKeyForRequest))
        .limit(1);
      if (existing[0]) {
        res.status(200).json({ reservation: existing[0], idempotentReplay: true });
        return;
      }
    }
    console.error('Create hold failed:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Could not hold reservation.' } });
  }
});

apiRouter.post('/reservations/:code/confirm', bookingLookupLimiter, async (req, res) => {
  try {
    await ensureSeeded();
    const code = String(req.params.code ?? '').toUpperCase();
    const parsed = ConfirmPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid confirmation payload.' } });
      return;
    }

    const { idempotencyKey, provider } = parsed.data;

    // Idempotent check
    const existingEvent = await db
      .select()
      .from(paymentEvents)
      .where(eq(paymentEvents.idempotencyKey, idempotencyKey))
      .limit(1);

    if (existingEvent[0]) {
      const existingRes = await db
        .select()
        .from(reservations)
        .where(eq(reservations.code, code))
        .limit(1);
      res.json({ reservation: existingRes[0], idempotentReplay: true });
      return;
    }

    const rows = await db.select().from(reservations).where(eq(reservations.code, code)).limit(1);
    const reservation = rows[0];
    if (!reservation) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Reservation not found.' } });
      return;
    }

    if (reservation.status === 'CANCELLED') {
      res.status(409).json({ error: { code: 'ALREADY_CANCELLED', message: 'Reservation was cancelled.' } });
      return;
    }

    if (reservation.status !== 'HELD') {
      res.json({ reservation, idempotentReplay: true });
      return;
    }

    const expectedAmount = reservation.depositMinor > 0 ? reservation.depositMinor : reservation.totalMinor;

    let paymentStatus: 'UNPAID' | 'DEPOSIT_PAID' | 'PAID';
    let amountPaid = 0;
    let payload: Record<string, unknown>;

    if (provider === 'XPAY') {
      // Card payments are only honoured once the signed provider callback has
      // recorded a paid event for this reservation. This endpoint never invents one.
      const paidEvents = await db
        .select()
        .from(paymentEvents)
        .where(
          and(
            eq(paymentEvents.reservationCode, code),
            eq(paymentEvents.provider, provider),
            eq(paymentEvents.status, 'PAID'),
          ),
        );
      const verified = paidEvents.find((event) => event.amountMinor >= expectedAmount);

      if (!verified) {
        res.status(409).json({
          error: {
            code: 'PAYMENT_NOT_VERIFIED',
            message:
              'Card payment has not been received for this booking. Pay at the property, or contact us to complete the payment.',
          },
        });
        return;
      }

      amountPaid = verified.amountMinor;
      paymentStatus = verified.amountMinor >= reservation.totalMinor ? 'PAID' : 'DEPOSIT_PAID';
      payload = { mode: 'verified_provider_callback', providerEventId: verified.id };
    } else {
      // Pay at the property: nothing was charged, so nothing is marked as paid.
      paymentStatus = 'UNPAID';
      payload = { mode: 'offline_payment_selected' };
    }

    const updated = await db.transaction(async (tx) => {
      await tx.insert(paymentEvents).values({
        idempotencyKey,
        reservationCode: code,
        provider,
        status: paymentStatus,
        amountMinor: amountPaid,
        payload,
      });

      const resRows = await tx
        .update(reservations)
        .set({
          status: 'CONFIRMED',
          paymentMethod: provider,
          paymentStatus,
          expiresAt: null,
        })
        .where(eq(reservations.id, reservation.id))
        .returning();

      return resRows[0]!;
    });

    res.json({ reservation: updated, idempotentReplay: false });
  } catch (error) {
    console.error('Confirm reservation failed:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Confirmation failed.' } });
  }
});

/**
 * XPay hosted checkout.
 *
 * Creates a checkout session for a held reservation and returns the hosted page
 * URL. Fail-closed: with no XPAY_SECRET_KEY configured the route answers 503 and
 * no session is created, so a deployment can never start a payment it cannot
 * verify. The reservation code travels in the session metadata and comes back on
 * the webhook as data.object.metadata.reservationCode.
 */
apiRouter.post('/payments/xpay/checkout', bookingLookupLimiter, async (req, res) => {
  try {
    await ensureSeeded();

    const secretKey = process.env['XPAY_SECRET_KEY']?.trim();
    if (!secretKey) {
      console.error(
        '[payments] XPay checkout refused because XPAY_SECRET_KEY is not configured. ' +
          'Set the test secret key from the XPay dashboard before enabling online payments.',
      );
      res.status(503).json({
        error: {
          code: 'PAYMENTS_NOT_CONFIGURED',
          message: 'Online payments are not configured on this deployment.',
        },
      });
      return;
    }

    const parsed = XpayCheckoutSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid checkout request.' } });
      return;
    }
    const code = parsed.data.reservationCode.trim().toUpperCase();

    const rows = await db.select().from(reservations).where(eq(reservations.code, code)).limit(1);
    const reservation = rows[0];
    if (!reservation) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Reservation not found.' } });
      return;
    }
    if (reservation.status !== 'HELD') {
      res.status(409).json({
        error: { code: 'NOT_HELD', message: 'Only a held reservation can start a payment.' },
      });
      return;
    }
    if (reservation.expiresAt && reservation.expiresAt.getTime() < Date.now()) {
      res.status(409).json({ error: { code: 'HOLD_EXPIRED', message: 'This hold has expired.' } });
      return;
    }

    const expectedAmount =
      reservation.depositMinor > 0 ? reservation.depositMinor : reservation.totalMinor;
    if (expectedAmount <= 0) {
      res.status(409).json({
        error: { code: 'NOTHING_TO_CHARGE', message: 'This booking has no amount to charge.' },
      });
      return;
    }

    const siteUrl =
      process.env['PUBLIC_SITE_URL']?.trim().replace(/\/+$/, '') ||
      `${req.protocol}://${req.get('host')}`;

    const session = await createXpayCheckoutSession(
      {
        reservationCode: code,
        amountMinor: expectedAmount,
        currency: reservation.currency || 'EGP',
        productName: `New Midtown booking ${code}`,
        successUrl: `${siteUrl}/book?code=${encodeURIComponent(code)}&paid=1&session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${siteUrl}/book?code=${encodeURIComponent(code)}&cancelled=1`,
        customerEmail: reservation.guestEmail ?? undefined,
      },
      secretKey,
      process.env['XPAY_API_BASE']?.trim() || 'https://api.xpay.app',
    );

    res.status(201).json({
      sessionId: session.sessionId,
      url: session.url,
      amountMinor: session.amountMinor,
      currency: session.currency,
    });
  } catch (error) {
    console.error('XPay checkout failed:', error);
    res.status(502).json({
      error: { code: 'PAYMENT_PROVIDER_ERROR', message: 'Could not start the card payment.' },
    });
  }
});

/**
 * XPay webhook (checkout.session.completed and related events).
 *
 * Verification is fail-closed:
 *   - no XPAY_WEBHOOK_SECRET configured -> 503, nothing is recorded
 *   - missing, malformed, stale or wrong signature -> 401, nothing is recorded
 *   - unknown reservation -> 404, nothing is recorded
 *   - amount does not match the booking -> 409, event stored for review
 *   - a second delivery of the same event id -> idempotent replay, nothing new
 * Only a verified, amount-matched, paid event confirms the reservation.
 */
apiRouter.post('/payments/webhook/xpay', async (req, res) => {
  try {
    await ensureSeeded();

    // XPay issues one signing secret per webhook endpoint. The primary variable is
    // the endpoint in use; the ALT variable lets a second endpoint be rotated in
    // without a window where every delivery fails. Both are checked, primary first.
    const secrets = [process.env['XPAY_WEBHOOK_SECRET'], process.env['XPAY_WEBHOOK_SECRET_ALT']]
      .map((value) => value?.trim())
      .filter((value): value is string => Boolean(value));
    const secret = secrets[0];
    if (secrets.length === 0) {
      console.error(
        '[payments] Rejected an XPay webhook because XPAY_WEBHOOK_SECRET is not configured. ' +
          'Set it from the XPay dashboard (Developers -> Webhooks) before enabling online payments.',
      );
      res.status(503).json({
        error: {
          code: 'PAYMENTS_NOT_CONFIGURED',
          message: 'Online payments are not configured on this deployment.',
        },
      });
      return;
    }

    const rawBody = (req as unknown as { rawBody?: Buffer }).rawBody?.toString('utf8');
    if (!rawBody) {
      res.status(400).json({
        error: { code: 'INVALID_WEBHOOK', message: 'The raw request body was not captured.' },
      });
      return;
    }

    const signatureHeader = req.header('xpay-signature');
    let verification = verifyXpayWebhook(rawBody, signatureHeader, secret);
    for (const candidate of secrets.slice(1)) {
      if (verification.valid) break;
      if (verification.reason === 'missing-header' || verification.reason === 'malformed-header') break;
      verification = verifyXpayWebhook(rawBody, signatureHeader, candidate);
    }
    if (!verification.valid) {
      console.warn(`[payments] XPay webhook rejected: ${verification.reason}.`);
      res.status(401).json({
        error: { code: 'INVALID_SIGNATURE', message: 'Payment callback signature did not verify.' },
      });
      return;
    }

    const event = parseXpayEvent(verification.event);
    if (!event) {
      res.status(400).json({
        error: { code: 'INVALID_WEBHOOK', message: 'Unrecognised payment event payload.' },
      });
      return;
    }

    const idempotencyKey = `xpay:${event.eventId}`;
    const existing = await db
      .select()
      .from(paymentEvents)
      .where(eq(paymentEvents.idempotencyKey, idempotencyKey))
      .limit(1);
    if (existing[0]) {
      res.json({ received: true, idempotentReplay: true });
      return;
    }

    if (event.livemode) {
      // Test and live keys are separate. A live event here means the wrong secret
      // is configured, so refuse it and record nothing.
      console.error('[payments] Refused a live-mode XPay event on this deployment.');
      res.status(409).json({
        error: { code: 'LIVE_EVENT_REFUSED', message: 'Live payment events are not accepted here.' },
      });
      return;
    }

    if (!event.reservationCode) {
      res.status(400).json({
        error: { code: 'MISSING_RESERVATION', message: 'The session carries no reservation code.' },
      });
      return;
    }

    const rows = await db
      .select()
      .from(reservations)
      .where(eq(reservations.code, event.reservationCode))
      .limit(1);
    const reservation = rows[0];
    if (!reservation) {
      console.warn(
        `[payments] XPay event for unknown order ${event.reservationCode} (session ${event.sessionId}).`,
      );
      res.status(404).json({ error: { code: 'UNKNOWN_ORDER', message: 'Unknown reservation code.' } });
      return;
    }

    const storedPayload = {
      provider: 'XPAY',
      eventId: event.eventId,
      eventType: event.type,
      sessionId: event.sessionId,
      paymentStatus: event.paymentStatus,
      currency: event.currency,
      amountMinor: event.amountMinor,
      livemode: event.livemode,
      verifiedSignature: true,
    };

    const paid =
      event.paymentStatus === 'paid' &&
      (event.type === 'checkout.session.completed' ||
        event.type === 'checkout.session.async_payment_succeeded');

    if (!paid) {
      await db.insert(paymentEvents).values({
        idempotencyKey,
        reservationCode: event.reservationCode,
        provider: 'XPAY',
        status: event.paymentStatus === 'paid' ? 'PAID' : 'FAILED',
        amountMinor: event.amountMinor,
        payload: storedPayload,
      });
      res.json({ received: true, status: event.paymentStatus });
      return;
    }

    const expectedAmount =
      reservation.depositMinor > 0 ? reservation.depositMinor : reservation.totalMinor;

    if (event.amountMinor !== expectedAmount) {
      console.warn(
        `[payments] XPay amount mismatch for ${event.reservationCode}: paid ${event.amountMinor}, expected ${expectedAmount}.`,
      );
      await db.insert(paymentEvents).values({
        idempotencyKey,
        reservationCode: event.reservationCode,
        provider: 'XPAY',
        status: 'AMOUNT_MISMATCH',
        amountMinor: event.amountMinor,
        payload: { ...storedPayload, expectedAmountMinor: expectedAmount },
      });
      res.status(409).json({
        error: { code: 'AMOUNT_MISMATCH', message: 'Paid amount does not match the booking.' },
      });
      return;
    }

    const paymentStatus = event.amountMinor >= reservation.totalMinor ? 'PAID' : 'DEPOSIT_PAID';

    await db.transaction(async (tx) => {
      await tx.insert(paymentEvents).values({
        idempotencyKey,
        reservationCode: event.reservationCode,
        provider: 'XPAY',
        status: 'PAID',
        amountMinor: event.amountMinor,
        payload: storedPayload,
      });

      await tx
        .update(reservations)
        .set({
          status: 'CONFIRMED',
          paymentMethod: 'XPAY',
          paymentStatus,
          expiresAt: null,
        })
        .where(eq(reservations.id, reservation.id));
    });

    res.json({ received: true, idempotentReplay: false, status: paymentStatus });
  } catch (error) {
    console.error('XPay webhook failed:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Webhook error.' } });
  }
});

apiRouter.post('/contact', bookingLookupLimiter, async (req, res) => {
  try {
    await ensureSeeded();
    const parsed = ContactFormSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Please complete all required fields.' } });
      return;
    }
    const inserted = await db.insert(contactMessages).values(parsed.data).returning();
    res.status(201).json({ message: inserted[0] });
  } catch (error) {
    console.error('Contact submission failed:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Could not send message.' } });
  }
});

// Guest App (code + surname verification, no enumeration)
apiRouter.post('/guest-app/session', guestLookupLimiter, async (req, res) => {
  try {
    await ensureSeeded();
    const parsed = GuestLookupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Enter booking code and surname.' } });
      return;
    }
    const code = parsed.data.code.toUpperCase();
    const surname = parsed.data.lastName.toLowerCase();

    const rows = await db
      .select()
      .from(reservations)
      .where(eq(reservations.code, code))
      .limit(1);

    const reservation = rows[0];
    if (!reservation || !constantTimeEquals(reservation.guestLastName.toLowerCase(), surname)) {
      res.status(404).json({
        error: { code: 'STAY_NOT_FOUND', message: 'No matching stay found for that code and surname.' },
      });
      return;
    }

    const rtRows = await db
      .select()
      .from(roomTypes)
      .where(eq(roomTypes.id, reservation.roomTypeId))
      .limit(1);

    let assignedRoomNumber: string | null = null;
    if (reservation.assignedRoomId) {
      const rRows = await db.select().from(rooms).where(eq(rooms.id, reservation.assignedRoomId)).limit(1);
      assignedRoomNumber = rRows[0]?.number ?? null;
    }

    const requests = await db
      .select()
      .from(guestRequests)
      .where(eq(guestRequests.reservationCode, code))
      .orderBy(desc(guestRequests.createdAt));

    res.json({
      stay: reservation,
      roomType: rtRows[0] ?? null,
      assignedRoomNumber,
      requests,
    });
  } catch (error) {
    console.error('Guest session lookup failed:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lookup failed.' } });
  }
});

apiRouter.post('/guest-app/requests', guestLookupLimiter, async (req, res) => {
  try {
    await ensureSeeded();
    const parsed = GuestRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid request.' } });
      return;
    }
    const code = parsed.data.code.toUpperCase();
    const rows = await db.select().from(reservations).where(eq(reservations.code, code)).limit(1);
    const reservation = rows[0];
    if (!reservation || !constantTimeEquals(reservation.guestLastName.toLowerCase(), parsed.data.lastName.toLowerCase())) {
      res.status(404).json({ error: { code: 'STAY_NOT_FOUND', message: 'Reservation verification failed.' } });
      return;
    }

    let roomNumber = 'Unassigned';
    if (reservation.assignedRoomId) {
      const r = await db.select().from(rooms).where(eq(rooms.id, reservation.assignedRoomId)).limit(1);
      if (r[0]) roomNumber = r[0].number;
    }

    const slaByType: Record<string, number> = {
      BREAKFAST: 15,
      TOWELS: 20,
      LATE_CHECKOUT: 30,
      TRANSFER: 30,
      MAINTENANCE: 45,
      GENERAL: 20,
    };

    const inserted = await db
      .insert(guestRequests)
      .values({
        reservationId: reservation.id,
        reservationCode: code,
        guestName: `${reservation.guestName} ${reservation.guestLastName}`,
        roomNumber,
        type: parsed.data.type,
        status: 'NEW',
        details: parsed.data.details,
        slaMinutes: slaByType[parsed.data.type] ?? 20,
      })
      .returning();

    res.status(201).json({ request: inserted[0] });
  } catch (error) {
    console.error('Guest request creation failed:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Could not submit request.' } });
  }
});

// .ics calendar download for confirmed reservations
/**
 * Payment return status.
 *
 * The hosted checkout sends the guest back with the booking code and the checkout
 * session id. The session id is what proves this browser is the one that paid, so
 * it is required and is checked against XPay before anything is returned: a bare
 * six-digit booking code must not confirm to a stranger that a booking exists or
 * whether it is paid. Only the booking status and payment status come back, never
 * guest details, and a mismatch answers 404 exactly like an unknown booking.
 */
apiRouter.get('/reservations/:code/payment-status', guestLookupLimiter, async (req, res) => {
  try {
    await ensureSeeded();
    const code = String(req.params.code ?? '').toUpperCase();
    const sessionId = typeof req.query.session_id === 'string' ? req.query.session_id.trim() : '';
    if (!sessionId || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) {
      res.status(400).json({
        error: { code: 'SESSION_REQUIRED', message: 'A checkout session id is required.' },
      });
      return;
    }

    const secretKey = process.env['XPAY_SECRET_KEY']?.trim();
    if (!secretKey) {
      res.status(503).json({
        error: {
          code: 'PAYMENTS_NOT_CONFIGURED',
          message: 'Online payments are not configured on this deployment.',
        },
      });
      return;
    }

    const session = await retrieveXpayCheckoutSession(
      sessionId,
      secretKey,
      process.env['XPAY_API_BASE']?.trim() || 'https://api.xpay.app',
    );
    if (!session || session.reservationCode !== code) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Reservation not found.' } });
      return;
    }

    const rows = await db
      .select({
        status: reservations.status,
        paymentStatus: reservations.paymentStatus,
      })
      .from(reservations)
      .where(eq(reservations.code, code))
      .limit(1);
    const row = rows[0];
    if (!row) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Reservation not found.' } });
      return;
    }
    res.json({ code, status: row.status, paymentStatus: row.paymentStatus });
  } catch (error) {
    console.error('Payment status lookup failed:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lookup failed.' } });
  }
});

apiRouter.get('/reservations/:code/ics', guestLookupLimiter, async (req, res) => {
  try {
    await ensureSeeded();
    const code = String(req.params.code ?? '').toUpperCase();
    const lastName = typeof req.query.lastName === 'string' ? req.query.lastName.trim().toLowerCase() : '';

    if (!lastName) {
      // Without the surname this endpoint would let anyone enumerate booking codes
      // and read stay dates, so it refuses the request instead of answering 404/200.
      res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Booking code and surname are both required.' },
      });
      return;
    }

    const rows = await db.select().from(reservations).where(eq(reservations.code, code)).limit(1);
    const reservation = rows[0];
    if (!reservation || !constantTimeEquals(reservation.guestLastName.toLowerCase(), lastName)) {
      res.status(404).send('Not found');
      return;
    }

    const dtStart = reservation.checkIn.replaceAll('-', '') + 'T150000';
    const dtEnd = reservation.checkOut.replaceAll('-', '') + 'T110000';
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//New Midtown Cairo//Booking//EN',
      'BEGIN:VEVENT',
      `UID:${reservation.code}@newmidtown`,
      `DTSTART;TZID=Africa/Cairo:${dtStart}`,
      `DTEND;TZID=Africa/Cairo:${dtEnd}`,
      `SUMMARY:New Midtown Cairo Stay (${reservation.code})`,
      `LOCATION:${CANONICAL_PROPERTY.addressEn.replace(/,/g, '\\,')}`,
      `DESCRIPTION:Booking code ${reservation.code}. Message WhatsApp ${CANONICAL_PROPERTY.whatsapp} 10 mins before arrival for luggage help.`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="new-midtown-${reservation.code}.ics"`);
    res.send(ics);
  } catch (error) {
    console.error('ICS generation failed:', error);
    res.status(500).send('Error generating calendar file');
  }
});

// ========================
// STAFF OPERATIONS DASHBOARD (Firebase Auth + RBAC)
// ========================
apiRouter.get('/dashboard/overview', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const [
      allRoomTypes,
      allRooms,
      allReservations,
      allRequests,
      allMaintenance,
      allSettings,
      allAudit,
      allContacts,
    ] = await Promise.all([
      db.select().from(roomTypes).orderBy(roomTypes.sortOrder),
      db.select().from(rooms).orderBy(rooms.number),
      db.select().from(reservations).orderBy(desc(reservations.createdAt)),
      db.select().from(guestRequests).orderBy(desc(guestRequests.createdAt)),
      db.select().from(maintenanceTickets).orderBy(desc(maintenanceTickets.createdAt)),
      db.select().from(settings).orderBy(settings.key),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(50),
      db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(30),
    ]);

    const today = new Date().toISOString().slice(0, 10);
    const activeNonCancelled = allReservations.filter(
      (r) => r.status !== 'CANCELLED' && r.status !== 'NO_SHOW',
    );

    const arrivalsToday = activeNonCancelled.filter((r) => r.checkIn === today);
    const departuresToday = activeNonCancelled.filter((r) => r.checkOut === today);
    const inHouse = activeNonCancelled.filter((r) => r.status === 'CHECKED_IN');
    const unassigned = activeNonCancelled.filter((r) => !r.assignedRoomId && r.status === 'CONFIRMED');
    const openRequests = allRequests.filter((q) => q.status !== 'DONE');
    const openMaintenance = allMaintenance.filter((m) => m.status !== 'RESOLVED');

    // 14-day occupancy strip
    const totalPhysicalRooms = Math.max(1, allRooms.length);
    const occupancy14 = Array.from({ length: 14 }, (_, idx) => {
      const date = new Date(Date.now() + idx * 86_400_000).toISOString().slice(0, 10);
      const occupied = activeNonCancelled.filter(
        (r) => r.checkIn <= date && r.checkOut > date,
      ).length;
      return {
        date,
        occupied,
        capacity: totalPhysicalRooms,
        pct: Math.round((occupied / totalPhysicalRooms) * 100),
      };
    });

    res.json({
      staffUser: req.staffUser,
      today,
      kpis: {
        arrivalsToday: arrivalsToday.length,
        departuresToday: departuresToday.length,
        inHouse: inHouse.length,
        unassigned: unassigned.length,
        openRequests: openRequests.length,
        openMaintenance: openMaintenance.length,
      },
      occupancy14,
      roomTypes: allRoomTypes,
      rooms: allRooms,
      reservations: allReservations,
      requests: allRequests,
      maintenance: allMaintenance,
      settings: allSettings,
      auditLogs: allAudit,
      contacts: allContacts,
    });
  } catch (error) {
    console.error('Dashboard overview failed:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to load dashboard.' } });
  }
});

apiRouter.post(
  '/dashboard/reservations/:code/action',
  requireAuth,
  requireRole(['OWNER', 'MANAGER', 'RECEPTION']),
  async (req: AuthRequest, res) => {
    try {
      const code = String(req.params.code ?? '').toUpperCase();
      const parsed = ReservationActionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid action.' } });
        return;
      }

      const existing = await db.select().from(reservations).where(eq(reservations.code, code)).limit(1);
      const reservation = existing[0];
      if (!reservation) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Reservation not found.' } });
        return;
      }

      const { action, assignedRoomId, reason } = parsed.data;
      const patch: Record<string, unknown> = {};

      if (action === 'CONFIRM') patch.status = 'CONFIRMED';
      if (action === 'CHECK_IN') patch.status = 'CHECKED_IN';
      if (action === 'CHECK_OUT') patch.status = 'CHECKED_OUT';
      if (action === 'MARK_PAID') patch.paymentStatus = 'PAID';
      if (action === 'ASSIGN_ROOM' && assignedRoomId) patch.assignedRoomId = assignedRoomId;
      if (action === 'CANCEL') {
        const freeHours = Number(await getSettingValue('policy.freeCancelHours', 24)) || 24;
        const checkInTime = String(await getSettingValue('policy.checkIn', '15:00'));
        const calc = computeCancellationFeeMinor({
          checkIn: reservation.checkIn,
          checkInTime,
          nowUtcIso: new Date().toISOString(),
          freeCancelHours: freeHours,
          firstNightPiastres: reservation.nightlyRatePiastres,
        });
        patch.status = 'CANCELLED';
        patch.cancelledAt = new Date();
        patch.cancellationFeeMinor = calc.feeMinor;
      }

      const updated = await db
        .update(reservations)
        .set(patch)
        .where(eq(reservations.id, reservation.id))
        .returning();

      await db.insert(auditLogs).values({
        actorEmail: req.staffUser?.email ?? 'staff',
        action: `RESERVATION_${action}`,
        targetType: 'reservation',
        targetId: code,
        reason: reason ?? '',
        payload: patch,
      });

      res.json({ reservation: updated[0] });
    } catch (error) {
      console.error('Reservation action failed:', error);
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Action failed.' } });
    }
  },
);

apiRouter.put(
  '/dashboard/rates',
  requireAuth,
  requireRole(['OWNER', 'MANAGER']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = UpdateRateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid rate update.' } });
        return;
      }
      const { roomTypeId, date, nightlyRatePiastres, allotment, closed } = parsed.data;

      if (date) {
        await db
          .insert(inventoryDays)
          .values({
            roomTypeId,
            date,
            nightlyRatePiastres,
            allotment: allotment ?? null,
            closed: closed ?? false,
          })
          .onConflictDoUpdate({
            target: [inventoryDays.roomTypeId, inventoryDays.date],
            set: {
              nightlyRatePiastres,
              allotment: allotment ?? null,
              closed: closed ?? false,
            },
          });
      } else {
        const updateSet: Record<string, unknown> = { nightlyRatePiastres };
        if (allotment !== undefined) updateSet.allotment = allotment;
        await db.update(roomTypes).set(updateSet).where(eq(roomTypes.id, roomTypeId));
      }

      await db.insert(auditLogs).values({
        actorEmail: req.staffUser?.email ?? 'staff',
        action: 'UPDATE_RATE',
        targetType: 'roomType',
        targetId: String(roomTypeId),
        reason: date ? `Override for ${date}` : 'Base rate update',
        payload: parsed.data,
      });

      res.json({ ok: true });
    } catch (error) {
      console.error('Rate update failed:', error);
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to update rate.' } });
    }
  },
);

apiRouter.patch(
  '/dashboard/rooms/:id/status',
  requireAuth,
  requireRole(['OWNER', 'MANAGER', 'RECEPTION', 'HOUSEKEEPING']),
  async (req: AuthRequest, res) => {
    try {
      const id = parseRouteId(req.params.id);
      if (id === null) {
        res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid room id.' } });
        return;
      }
      const status = String(req.body?.status ?? '');
      if (!['CLEAN', 'DIRTY', 'INSPECT', 'OOO'].includes(status)) {
        res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid room status.' } });
        return;
      }
      const updated = await db.update(rooms).set({ status }).where(eq(rooms.id, id)).returning();
      if (!updated[0]) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Room not found.' } });
        return;
      }
      res.json({ room: updated[0] });
    } catch (error) {
      console.error('Room status update failed:', error);
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to update room status.' } });
    }
  },
);

apiRouter.patch(
  '/dashboard/requests/:id',
  requireAuth,
  requireRole(['OWNER', 'MANAGER', 'RECEPTION', 'HOUSEKEEPING']),
  async (req: AuthRequest, res) => {
    try {
      const id = parseRouteId(req.params.id);
      if (id === null) {
        res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid request id.' } });
        return;
      }
      const parsed = UpdateRequestStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid status.' } });
        return;
      }
      const updated = await db
        .update(guestRequests)
        .set({
          status: parsed.data.status,
          assignedTo: parsed.data.assignedTo ?? req.staffUser?.name ?? '',
        })
        .where(eq(guestRequests.id, id))
        .returning();
      if (!updated[0]) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Request not found.' } });
        return;
      }
      res.json({ request: updated[0] });
    } catch (error) {
      console.error('Request status update failed:', error);
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Update failed.' } });
    }
  },
);

apiRouter.post(
  '/dashboard/maintenance',
  requireAuth,
  requireRole(['OWNER', 'MANAGER', 'RECEPTION', 'HOUSEKEEPING']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = CreateMaintenanceSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid ticket.' } });
        return;
      }
      const inserted = await db.insert(maintenanceTickets).values(parsed.data).returning();
      res.status(201).json({ ticket: inserted[0] });
    } catch (error) {
      console.error('Maintenance create failed:', error);
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Create failed.' } });
    }
  },
);

apiRouter.patch(
  '/dashboard/maintenance/:id',
  requireAuth,
  requireRole(['OWNER', 'MANAGER', 'RECEPTION', 'HOUSEKEEPING']),
  async (req: AuthRequest, res) => {
    try {
      const id = parseRouteId(req.params.id);
      if (id === null) {
        res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid ticket id.' } });
        return;
      }
      const status = String(req.body?.status ?? '');
      if (!['OPEN', 'IN_PROGRESS', 'RESOLVED'].includes(status)) {
        res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid status.' } });
        return;
      }
      const updated = await db
        .update(maintenanceTickets)
        .set({ status })
        .where(eq(maintenanceTickets.id, id))
        .returning();
      if (!updated[0]) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Ticket not found.' } });
        return;
      }
      res.json({ ticket: updated[0] });
    } catch (error) {
      console.error('Maintenance update failed:', error);
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Update failed.' } });
    }
  },
);

apiRouter.put(
  '/dashboard/settings',
  requireAuth,
  requireRole(['OWNER', 'MANAGER']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = UpdateSettingSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid setting payload.' } });
        return;
      }
      const { key, value, provisional, reason } = parsed.data;
      const updated = await db
        .update(settings)
        .set({
          value,
          provisional: provisional ?? false,
          updatedBy: req.staffUser?.email ?? 'owner',
          updatedAt: new Date(),
        })
        .where(eq(settings.key, key))
        .returning();

      if (!updated[0]) {
        res.status(404).json({
          error: { code: 'NOT_FOUND', message: `No setting named ${key}. Settings are created by the seed routine.` },
        });
        return;
      }

      await db.insert(auditLogs).values({
        actorEmail: req.staffUser?.email ?? 'owner',
        action: 'UPDATE_SETTING',
        targetType: 'setting',
        targetId: key,
        reason: reason ?? 'Confirmed property setting',
        payload: { value, provisional: provisional ?? false },
      });

      res.json({ setting: updated[0] });
    } catch (error) {
      console.error('Setting update failed:', error);
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Setting update failed.' } });
    }
  },
);
