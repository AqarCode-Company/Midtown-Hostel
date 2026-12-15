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
  buildPaymobHmacPayload,
  computePaymobHmac,
  parsePaymobCallback,
  verifyPaymobHmac,
} from '../src/domain/paymob.ts';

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

console.log('domain/paymob');

const secret = 'test-hmac-secret';
const transaction = {
  amount_cents: 33000,
  created_at: '2026-12-15T10:00:00.000000',
  currency: 'EGP',
  error_occured: false,
  has_parent_transaction: false,
  id: 987654,
  integration_id: 4242,
  is_3d_secure: true,
  is_auth: false,
  is_capture: false,
  is_refunded: false,
  is_standalone_payment: true,
  is_voided: false,
  order: { id: 555, merchant_order_id: 'NM123456' },
  owner: 1234,
  pending: false,
  source_data: { pan: '2346', sub_type: 'MasterCard', type: 'card' },
  success: true,
};

check('HMAC payload follows the documented field order', () => {
  assert.equal(
    buildPaymobHmacPayload(transaction),
    '33000' +
      '2026-12-15T10:00:00.000000' +
      'EGP' +
      'false' +
      'false' +
      '987654' +
      '4242' +
      'true' +
      'false' +
      'false' +
      'false' +
      'true' +
      'false' +
      '555' +
      '1234' +
      'false' +
      '2346' +
      'MasterCard' +
      'card' +
      'true',
  );
});

check('a correct signature verifies', () => {
  const signature = computePaymobHmac(transaction, secret);
  assert.equal(verifyPaymobHmac(transaction, signature, secret), true);
  // Upper-case hex from the provider still verifies.
  assert.equal(verifyPaymobHmac(transaction, signature.toUpperCase(), secret), true);
});

check('a tampered amount fails verification', () => {
  const signature = computePaymobHmac(transaction, secret);
  const tampered = { ...transaction, amount_cents: 1 };
  assert.equal(verifyPaymobHmac(tampered, signature, secret), false);
});

check('a different secret fails verification', () => {
  const signature = crypto.createHmac('sha512', 'other-secret').update(buildPaymobHmacPayload(transaction)).digest('hex');
  assert.equal(verifyPaymobHmac(transaction, signature, secret), false);
});

check('parses the obj envelope and reads the reservation code from the order', () => {
  const parsed = parsePaymobCallback({ type: 'TRANSACTION', obj: transaction });
  assert.ok(parsed);
  assert.equal(parsed?.reservationCode, 'NM123456');
  assert.equal(parsed?.amountCents, 33000);
  assert.equal(parsed?.transactionId, '987654');
  assert.equal(parsed?.success, true);
});

check('rejects payloads without an order reference', () => {
  assert.equal(parsePaymobCallback({ obj: { id: 1, amount_cents: 10, success: true } }), null);
  assert.equal(parsePaymobCallback(null), null);
});

console.log(`\n${passed} checks passed.`);
