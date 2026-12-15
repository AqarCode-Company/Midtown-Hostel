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

/**
 * Enumerates each calendar night [checkIn, checkOut) in YYYY-MM-DD format.
 */
export function enumerateStayNights(checkIn: string, checkOut: string): string[] {
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return [];
  }
  const nights: string[] = [];
  const dayMs = 86_400_000;
  for (let ts = start; ts < end && nights.length < 31; ts += dayMs) {
    nights.push(new Date(ts).toISOString().slice(0, 10));
  }
  return nights;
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
  // Africa/Cairo is UTC+2 (standard reference for edge policy check)
  const checkInUtcMs = Date.parse(`${params.checkIn}T${params.checkInTime}:00+02:00`);
  const nowMs = Date.parse(params.nowUtcIso);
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
