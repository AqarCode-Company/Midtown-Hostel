/**
 * Paymob "Transaction processed" callback verification.
 *
 * Paymob signs the callback by concatenating a fixed list of transaction fields
 * and computing HMAC-SHA512 with the account's HMAC secret. The digest arrives as
 * the `hmac` query parameter (or `hmac` in the body for some integrations).
 *
 * Docs: https://docs.paymob.com/docs/transaction-callbacks (HMAC calculation)
 *
 * This module is pure: no I/O, no env access. Callers pass the secret in.
 */
import crypto from 'node:crypto';

/**
 * The exact, order-sensitive field list Paymob concatenates before hashing.
 * Dotted paths are read from the nested transaction object.
 */
export const PAYMOB_HMAC_FIELDS = [
  'amount_cents',
  'created_at',
  'currency',
  'error_occured',
  'has_parent_transaction',
  'id',
  'integration_id',
  'is_3d_secure',
  'is_auth',
  'is_capture',
  'is_refunded',
  'is_standalone_payment',
  'is_voided',
  'order.id',
  'owner',
  'pending',
  'source_data.pan',
  'source_data.sub_type',
  'source_data.type',
  'success',
] as const;

type Json = Record<string, unknown>;

function readPath(source: unknown, dotted: string): unknown {
  let cursor: unknown = source;
  for (const part of dotted.split('.')) {
    if (cursor === null || typeof cursor !== 'object') return undefined;
    cursor = (cursor as Json)[part];
  }
  return cursor;
}

/** Paymob stringifies each field; missing values contribute an empty string. */
function stringifyField(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'object') return '';
  return String(value);
}

export function buildPaymobHmacPayload(transaction: Json): string {
  return PAYMOB_HMAC_FIELDS.map((field) => stringifyField(readPath(transaction, field))).join('');
}

export function computePaymobHmac(transaction: Json, secret: string): string {
  return crypto
    .createHmac('sha512', secret)
    .update(buildPaymobHmacPayload(transaction))
    .digest('hex');
}

/** Constant-time comparison so a wrong signature cannot be brute-forced by timing. */
export function verifyPaymobHmac(
  transaction: Json,
  providedSignature: string,
  secret: string,
): boolean {
  const expected = computePaymobHmac(transaction, secret);
  const provided = providedSignature.trim().toLowerCase();
  if (provided.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(provided, 'utf8'));
}

export interface PaymobCallback {
  /** The transaction object Paymob sends under `obj`. */
  transaction: Json;
  /** True when the callback reports a successful charge. */
  success: boolean;
  /** Reservation code carried in `order.merchant_order_id`. */
  reservationCode: string;
  /** Amount actually charged, in the smallest currency unit. */
  amountCents: number;
  /** Paymob transaction id, used as the idempotency key. */
  transactionId: string;
  currency: string;
}

/**
 * Normalises a Paymob callback body. Paymob wraps the transaction in `obj`;
 * a few integrations post the transaction fields at the top level, so both
 * shapes are accepted.
 */
export function parsePaymobCallback(body: unknown): PaymobCallback | null {
  if (!body || typeof body !== 'object') return null;
  const envelope = body as Json;
  const transaction =
    envelope.obj && typeof envelope.obj === 'object' ? (envelope.obj as Json) : envelope;

  const order = readPath(transaction, 'order');
  const merchantOrderId =
    (order && typeof order === 'object' ? (order as Json).merchant_order_id : undefined) ??
    readPath(transaction, 'merchant_order_id');

  const reservationCode = String(merchantOrderId ?? '').trim().toUpperCase();
  const amountCents = Number(readPath(transaction, 'amount_cents'));
  const transactionId = String(readPath(transaction, 'id') ?? '').trim();
  const currency = String(readPath(transaction, 'currency') ?? '').trim().toUpperCase();

  if (!reservationCode || !transactionId || !Number.isFinite(amountCents)) return null;

  return {
    transaction,
    success: readPath(transaction, 'success') === true,
    reservationCode,
    amountCents,
    transactionId,
    currency,
  };
}
