/**
 * Dependency-free self-test for the pure domain rules and payment verification.
 * Run with: bun run test   (or: npx tsx scripts/selftest.ts)
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  MAX_STAY_NIGHTS,
  cairoWallClockToUtcMs,
  computeCancellationFeeMinor,
  computeStayQuote,
  enumerateStayNights,
  isPastDate,
  todayInCairo,
} from '../src/domain/booking.ts';
import {
  computeXpaySignature,
  parseXpayEvent,
  verifyXpayWebhook,
} from '../src/domain/xpay.ts';

let passed = 0;
function check(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`  ok  ${name}`);
  } catch (error) {
    console.error(`FAIL  ${name}`);
    throw error;
  }
}

console.log('domain/booking');

check('enumerates nights for a two-night stay', () => {
  assert.deepEqual(enumerateStayNights('2026-12-20', '2026-12-22'), ['2026-12-20', '2026-12-21']);
});

check('rejects inverted and malformed ranges', () => {
  assert.deepEqual(enumerateStayNights('2026-12-22', '2026-12-20'), []);
  assert.deepEqual(enumerateStayNights('abc', '2026-12-20'), []);
});

check('rejects stays longer than the maximum instead of truncating them', () => {
  assert.deepEqual(enumerateStayNights('2026-01-01', '2026-03-01'), []);
  // 2026-01-01 + 31 nights = 2026-02-01, which is the longest accepted stay.
  assert.equal(enumerateStayNights('2026-01-01', '2026-02-01').length, MAX_STAY_NIGHTS);
  assert.deepEqual(enumerateStayNights('2026-01-01', '2026-02-02'), []);
});

check('quotes unavailable when occupied count reaches allotment', () => {
  const quote = computeStayQuote({
    nights: [
      {
        date: '2026-12-20',
        baseRatePiastres: 100000,
        overrideRatePiastres: null,
        allotment: 1,
        occupiedCount: 1,
        closed: false,
      },
    ],
    extrasTotalPiastres: 0,
    taxPercent: 0,
    depositPercent: 30,
  });
  assert.equal(quote.available, false);
});

check('flags unconfigured rates rather than quoting zero', () => {
  const quote = computeStayQuote({
    nights: [
      {
        date: '2026-12-20',
        baseRatePiastres: null,
        overrideRatePiastres: null,
        allotment: 1,
        occupiedCount: 0,
        closed: false,
      },
    ],
    extrasTotalPiastres: 0,
    taxPercent: 14,
    depositPercent: 30,
  });
  assert.equal(quote.rateConfigured, false);
  assert.equal(quote.totalMinor, 0);
});

check('applies tax and deposit on the priced subtotal', () => {
  const quote = computeStayQuote({
    nights: [
      {
        date: '2026-12-20',
        baseRatePiastres: 100000,
        overrideRatePiastres: null,
        allotment: 1,
        occupiedCount: 0,
        closed: false,
      },
    ],
    extrasTotalPiastres: 0,
    taxPercent: 10,
    depositPercent: 30,
  });
  assert.equal(quote.nightlySubtotalPiastres, 100000);
  assert.equal(quote.taxPiastres, 10000);
  assert.equal(quote.totalMinor, 110000);
  assert.equal(quote.depositMinor, 33000);
});

check('Cairo offset follows daylight saving (UTC+2 winter, UTC+3 summer)', () => {
  const winter = cairoWallClockToUtcMs('2026-01-15', '15:00');
  const summer = cairoWallClockToUtcMs('2026-07-15', '15:00');
  assert.equal(new Date(winter).toISOString(), '2026-01-15T13:00:00.000Z');
  assert.equal(new Date(summer).toISOString(), '2026-07-15T12:00:00.000Z');
});

check('free cancellation applies more than 24h before check-in', () => {
  const result = computeCancellationFeeMinor({
    checkIn: '2026-12-20',
    checkInTime: '15:00',
    nowUtcIso: '2026-12-18T09:00:00.000Z',
    freeCancelHours: 24,
    firstNightPiastres: 100000,
  });
  assert.equal(result.freeCancellation, true);
  assert.equal(result.feeMinor, 0);
});

check('late cancellation charges the first night', () => {
  const result = computeCancellationFeeMinor({
    checkIn: '2026-12-20',
    checkInTime: '15:00',
    nowUtcIso: '2026-12-20T10:00:00.000Z',
    freeCancelHours: 24,
    firstNightPiastres: 100000,
  });
  assert.equal(result.freeCancellation, false);
  assert.equal(result.feeMinor, 100000);
});

console.log('domain/dates');
check('today in Cairo is a YYYY-MM-DD string', () => {
  const today = todayInCairo(new Date('2026-12-15T22:30:00Z'));
  assert.match(today, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(today, '2026-12-16'); // 22:30 UTC is already the next day in Cairo
});
check('yesterday in Cairo counts as past', () => {
  const now = new Date('2026-12-15T10:00:00Z');
  assert.equal(isPastDate('2026-12-14', now), true);
  assert.equal(isPastDate('2026-12-15', now), false);
  assert.equal(isPastDate('2026-12-16', now), false);
});

console.log('domain/xpay');

const webhookSecret = 'whsec_test_secret';
const eventBody = JSON.stringify({
  id: 'evt_test_1',
  object: 'event',
  type: 'checkout.session.completed',
  livemode: false,
  data: {
    object: {
      id: 'cs_test_1',
      object: 'checkout.session',
      status: 'complete',
      paymentStatus: 'paid',
      amountTotal: 33000,
      currency: 'EGP',
      metadata: { reservationCode: 'NM123456' },
    },
  },
});
const eventTimestamp = 1_767_000_000;
const eventSignature = computeXpaySignature(eventBody, eventTimestamp, webhookSecret);
const signatureHeader = `t=${eventTimestamp},v1=${eventSignature}`;

check('a correctly signed event verifies and parses', () => {
  const result = verifyXpayWebhook(eventBody, signatureHeader, webhookSecret, eventTimestamp + 10);
  assert.equal(result.valid, true);
  if (!result.valid) return;
  const event = parseXpayEvent(result.event);
  assert.ok(event);
  assert.equal(event?.eventId, 'evt_test_1');
  assert.equal(event?.sessionId, 'cs_test_1');
  assert.equal(event?.reservationCode, 'NM123456');
  assert.equal(event?.amountMinor, 33000);
  assert.equal(event?.currency, 'EGP');
  assert.equal(event?.paymentStatus, 'paid');
  assert.equal(event?.livemode, false);
});

check('a tampered body fails verification', () => {
  const tampered = eventBody.replace('33000', '100');
  const result = verifyXpayWebhook(tampered, signatureHeader, webhookSecret, eventTimestamp + 10);
  assert.equal(result.valid, false);
});

check('a different secret fails verification', () => {
  const result = verifyXpayWebhook(eventBody, signatureHeader, 'whsec_other', eventTimestamp + 10);
  assert.equal(result.valid, false);
});

check('a timestamp outside the five-minute window is rejected', () => {
  const result = verifyXpayWebhook(eventBody, signatureHeader, webhookSecret, eventTimestamp + 301);
  assert.equal(result.valid, false);
  assert.equal(result.valid === false && result.reason, 'stale-timestamp');
});

check('missing and malformed signature headers are rejected', () => {
  const missing = verifyXpayWebhook(eventBody, undefined, webhookSecret, eventTimestamp);
  assert.equal(missing.valid, false);
  const malformed = verifyXpayWebhook(eventBody, 'v1=abc', webhookSecret, eventTimestamp);
  assert.equal(malformed.valid, false);
  assert.equal(malformed.valid === false && malformed.reason, 'malformed-header');
});

check('events without a checkout session are not parsed as payments', () => {
  assert.equal(parseXpayEvent({ id: 'evt_test_2', type: 'customer.created', data: {} }), null);
  assert.equal(parseXpayEvent({}), null);
});

console.log(`\n${passed} checks passed.`);
