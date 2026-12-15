/**
 * Pure domain services for New Midtown booking engine.
 * Contract: No I/O, no Prisma/Drizzle/Express imports, no `new Date()` calls inside rules.
 */

export interface NightRateInput {
  date: string;
  baseRatePiastres: number | null;
  overrideRatePiastres: number | null;
  allotment: number;
  occupiedCount: number;
  closed: boolean;
}

export interface QuoteBreakdown {
  nights: number;
  available: boolean;
  rateConfigured: boolean;
  nightlySubtotalPiastres: number;
  extrasTotalPiastres: number;
  taxPiastres: number;
  totalMinor: number;
  depositMinor: number;
  currency: 'EGP';
}

/** Longest stay the booking engine accepts. Longer requests are rejected, never truncated. */
export const MAX_STAY_NIGHTS = 31;

/**
 * Enumerates each calendar night [checkIn, checkOut) in YYYY-MM-DD format.
 * Returns an empty array for malformed or non-positive ranges, and for stays
 * longer than MAX_STAY_NIGHTS so callers can reject them explicitly instead of
 * silently quoting a shorter stay than the guest asked for.
 */
export function enumerateStayNights(checkIn: string, checkOut: string): string[] {
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return [];
  }
  const nights: string[] = [];
  const dayMs = 86_400_000;
  for (let ts = start; ts < end; ts += dayMs) {
    if (nights.length >= MAX_STAY_NIGHTS) return [];
    nights.push(new Date(ts).toISOString().slice(0, 10));
  }
  return nights;
}

/**
 * Resolves a wall-clock date/time in Africa/Cairo to a UTC epoch value.
 * Egypt reintroduced daylight saving in 2023 (UTC+3 late April to late October),
 * so the offset cannot be hardcoded to +02:00.
 */
/**
 * Today's calendar date in Africa/Cairo, as YYYY-MM-DD.
 *
 * The property sells nights in Cairo, so "today" has to be Cairo's today even
 * when the server runs in UTC: at 23:30 UTC it is already tomorrow in Cairo, and
 * a booking for that date must not be rejected as being in the past.
 */
export function todayInCairo(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** True when the date is before today in Cairo. ISO dates compare lexically. */
export function isPastDate(date: string, now: Date = new Date()): boolean {
  return date < todayInCairo(now);
}

export function cairoWallClockToUtcMs(date: string, time: string): number {
  const [hours, minutes] = time.split(':').map((part) => Number(part));
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return Number.NaN;
  const naiveUtc = Date.parse(`${date}T${time}:00Z`);
  if (Number.isNaN(naiveUtc)) return Number.NaN;

  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  const wallClock = (utcMs: number) => {
    const parts = formatter.formatToParts(new Date(utcMs));
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    const hour = get('hour') === '24' ? '00' : get('hour');
    return `${get('year')}-${get('month')}-${get('day')}T${hour}:${get('minute')}`;
  };

  const target = `${date}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  // Candidates cover standard time (+02:00) and daylight saving (+03:00).
  for (const offsetHours of [2, 3]) {
    const candidate = naiveUtc - offsetHours * 3_600_000;
    if (wallClock(candidate) === target) return candidate;
  }
  return naiveUtc - 2 * 3_600_000;
}

/**
 * Evaluates stay availability and computes integer minor-unit (piastres) pricing.
 */
export function computeStayQuote(params: {
  nights: NightRateInput[];
  extrasTotalPiastres: number;
  taxPercent: number;
  depositPercent: number;
}): QuoteBreakdown {
  const { nights, extrasTotalPiastres, taxPercent, depositPercent } = params;
  if (nights.length === 0) {
    return {
      nights: 0,
      available: false,
      rateConfigured: false,
      nightlySubtotalPiastres: 0,
      extrasTotalPiastres: 0,
      taxPiastres: 0,
      totalMinor: 0,
      depositMinor: 0,
      currency: 'EGP',
    };
  }

  let available = true;
  let rateConfigured = true;
  let nightlySubtotalPiastres = 0;

  for (const n of nights) {
    if (n.closed || n.occupiedCount >= n.allotment) {
      available = false;
    }
    const rate = n.overrideRatePiastres ?? n.baseRatePiastres;
    if (rate === null || rate === undefined) {
      rateConfigured = false;
    } else {
      nightlySubtotalPiastres += rate;
    }
  }

  const preTax = nightlySubtotalPiastres + extrasTotalPiastres;
  const taxPiastres = Math.round((preTax * taxPercent) / 100);
  const totalMinor = preTax + taxPiastres;
  const depositMinor = Math.round((totalMinor * depositPercent) / 100);

  return {
    nights: nights.length,
    available,
    rateConfigured,
    nightlySubtotalPiastres,
    extrasTotalPiastres,
    taxPiastres,
    totalMinor,
    depositMinor,
    currency: 'EGP',
  };
}

/**
 * Policy-driven cancellation fee calculator (APPENDIX B-11: free up to 24h before 15:00 check-in;
 * late cancellation charges the first night).
 */
export function computeCancellationFeeMinor(params: {
  checkIn: string;
  checkInTime: string; // e.g. '15:00'
  nowUtcIso: string;
  freeCancelHours: number;
  firstNightPiastres: number;
}): { freeCancellation: boolean; feeMinor: number } {
  const checkInUtcMs = cairoWallClockToUtcMs(params.checkIn, params.checkInTime);
  const nowMs = Date.parse(params.nowUtcIso);
  if (Number.isNaN(checkInUtcMs) || Number.isNaN(nowMs)) {
    // Unknown check-in moment: charge the conservative fee rather than promising a free cancellation.
    return { freeCancellation: false, feeMinor: params.firstNightPiastres };
  }
  const hoursRemaining = (checkInUtcMs - nowMs) / 3_600_000;
  if (hoursRemaining >= params.freeCancelHours) {
    return { freeCancellation: true, feeMinor: 0 };
  }
  return { freeCancellation: false, feeMinor: params.firstNightPiastres };
}

/**
 * Formats integer piastres as readable EGP string with Latin digits in both locales.
 */
export function formatEgp(piastres: number): string {
  const egp = Math.round(piastres / 100);
  return `${egp.toLocaleString('en-US')} EGP`;
}
