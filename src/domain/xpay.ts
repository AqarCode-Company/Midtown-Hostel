/**
 * XPay hosted-checkout integration: signature verification and checkout-session
 * creation. Docs read on 15 Dec 2026:
 *   https://docs.xpay.app/en/integrate/integration-patterns/hosted-checkout
 *   https://docs.xpay.app/en/integrate/webhooks/verifying-signatures
 *   https://docs.xpay.app/en/integrate/webhooks/event-reference
 *
 * The verification half of this module is pure (no I/O, no env access) so it can
 * be unit-tested; callers pass the webhook secret in.
 */
import crypto from 'node:crypto';

/** XPay's documented replay window for the signature timestamp. */
export const XPAY_TOLERANCE_SECONDS = 300;

type Json = Record<string, unknown>;

function asRecord(value: unknown): Json | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Json) : null;
}

/**
 * Parses `XPay-Signature: t=1730000000,v1=a1b2...`.
 * Returns null when either field is missing or unparseable, which the caller
 * must treat as a rejection rather than an empty signature.
 */
export function parseXpaySignatureHeader(header: string | undefined | null): {
  timestamp: number;
  signature: string;
} | null {
  if (!header) return null;
  const parts: Record<string, string> = {};
  for (const chunk of header.split(',')) {
    const index = chunk.indexOf('=');
    if (index <= 0) continue;
    parts[chunk.slice(0, index).trim()] = chunk.slice(index + 1).trim();
  }
  const timestamp = Number.parseInt(parts['t'] ?? '', 10);
  const signature = (parts['v1'] ?? '').toLowerCase();
  if (!Number.isFinite(timestamp) || !/^[0-9a-f]+$/.test(signature)) return null;
  return { timestamp, signature };
}

export function computeXpaySignature(rawBody: string, timestamp: number, secret: string): string {
  return crypto.createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');
}

export type XpayVerification =
  | { valid: true; event: Json }
  | { valid: false; reason: 'missing-header' | 'malformed-header' | 'stale-timestamp' | 'bad-signature' | 'invalid-json' };

/**
 * Verifies a webhook delivery and returns the parsed event only after the
 * signature passes. `rawBody` must be the exact bytes XPay sent: re-serialising
 * parsed JSON changes whitespace and key order and breaks the HMAC.
 */
export function verifyXpayWebhook(
  rawBody: string,
  header: string | undefined | null,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): XpayVerification {
  if (!header) return { valid: false, reason: 'missing-header' };
  const parsedHeader = parseXpaySignatureHeader(header);
  if (!parsedHeader) return { valid: false, reason: 'malformed-header' };
  if (Math.abs(nowSeconds - parsedHeader.timestamp) > XPAY_TOLERANCE_SECONDS) {
    return { valid: false, reason: 'stale-timestamp' };
  }

  const expected = computeXpaySignature(rawBody, parsedHeader.timestamp, secret);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(parsedHeader.signature, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: 'bad-signature' };
  }

  let event: unknown;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return { valid: false, reason: 'invalid-json' };
  }
  const record = asRecord(event);
  if (!record) return { valid: false, reason: 'invalid-json' };
  return { valid: true, event: record };
}

export interface XpayEvent {
  /** `evt_test_...` / `evt_live_...`: stable across retries, used as the idempotency key. */
  eventId: string;
  type: string;
  livemode: boolean;
  /** The checkout session carried in `data.object`. */
  session: Json;
  /** `cs_test_...` / `cs_live_...`. */
  sessionId: string;
  /** `paid` for cards and ValU; `unpaid` for Fawry and for capture-later. */
  paymentStatus: string;
  amountMinor: number;
  currency: string;
  /** Reservation code carried in the session's metadata. */
  reservationCode: string;
}

/** Normalises a verified event; returns null when the shape is not one we act on. */
export function parseXpayEvent(event: Json): XpayEvent | null {
  const eventId = String(event['id'] ?? '').trim();
  const type = String(event['type'] ?? '').trim();
  const data = asRecord(event['data']);
  const session = data ? asRecord(data['object']) : null;
  if (!eventId || !type || !session) return null;

  const sessionId = String(session['id'] ?? '').trim();
  const amountMinor = Number(session['amountTotal']);
  const currency = String(session['currency'] ?? '').trim().toUpperCase();
  const metadata = asRecord(session['metadata']);
  const reservationCode = String(metadata?.['reservationCode'] ?? '').trim().toUpperCase();

  if (!sessionId || !Number.isFinite(amountMinor) || !currency) return null;

  return {
    eventId,
    type,
    livemode: event['livemode'] === true,
    session,
    sessionId,
    paymentStatus: String(session['paymentStatus'] ?? '').trim().toLowerCase(),
    amountMinor,
    currency,
    reservationCode,
  };
}

export interface XpayCheckoutInput {
  reservationCode: string;
  /** Deposit or total, in minor units, exactly as stored on the reservation. */
  amountMinor: number;
  currency: string;
  productName: string;
  successUrl: string;
  cancelUrl: string;
  customerEmail?: string;
}

export interface XpayCheckoutResult {
  sessionId: string;
  url: string;
  amountMinor: number;
  currency: string;
}

/**
 * Creates a hosted checkout session. The secret key is passed in by the caller
 * (never read from the environment here) so this stays testable and the caller
 * can fail closed when the key is absent.
 */
export async function createXpayCheckoutSession(
  input: XpayCheckoutInput,
  secretKey: string,
  apiBase = 'https://api.xpay.app',
): Promise<XpayCheckoutResult> {
  const body = {
    mode: 'payment',
    afterCompletion: {
      type: 'redirect',
      redirect: { url: input.successUrl },
    },
    cancelUrl: input.cancelUrl,
    lineItems: [
      {
        quantity: 1,
        priceData: {
          currency: input.currency,
          unitAmount: input.amountMinor,
          productData: { name: input.productName },
        },
      },
    ],
    metadata: { reservationCode: input.reservationCode },
    ...(input.customerEmail ? { customerEmail: input.customerEmail } : {}),
  };

  const response = await fetch(`${apiBase}/checkout/sessions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`XPay checkout session failed: ${response.status} ${text.slice(0, 300)}`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('XPay checkout session returned a non-JSON body.');
  }
  const session = asRecord(parsed);
  const sessionId = String(session?.['id'] ?? '').trim();
  const url = String(session?.['url'] ?? '').trim();
  if (!sessionId || !url) {
    throw new Error('XPay checkout session response is missing id or url.');
  }

  return {
    sessionId,
    url,
    amountMinor: Number(session?.['amountTotal'] ?? input.amountMinor),
    currency: String(session?.['currency'] ?? input.currency).toUpperCase(),
  };
}

/**
 * Retrieves a checkout session from XPay. Used by the payment-return endpoint to
 * prove that the session id in the guest's URL really belongs to the booking it
 * claims, before any status is returned. The session id is unguessable and was
 * only ever handed to the browser that paid.
 */
export async function retrieveXpayCheckoutSession(
  sessionId: string,
  secretKey: string,
  apiBase = 'https://api.xpay.app',
): Promise<{ sessionId: string; reservationCode: string; amountMinor: number; currency: string; paymentStatus: string } | null> {
  const response = await fetch(`${apiBase}/checkout/sessions/${encodeURIComponent(sessionId)}`, {
    headers: { Authorization: `Bearer ${secretKey}` },
  });
  if (!response.ok) return null;
  const parsed: unknown = await response.json().catch(() => null);
  const session = asRecord(parsed);
  if (!session) return null;
  const metadata = asRecord(session['metadata']);
  return {
    sessionId: String(session['id'] ?? '').trim(),
    reservationCode: String(metadata?.['reservationCode'] ?? '').trim().toUpperCase(),
    amountMinor: Number(session['amountTotal'] ?? 0),
    currency: String(session['currency'] ?? '').trim().toUpperCase(),
    paymentStatus: String(session['paymentStatus'] ?? '').trim().toLowerCase(),
  };
}
