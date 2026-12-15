/**
 * Integration tests against a running deployment.
 *
 *   QA_BASE=https://midtown-hostel-three.vercel.app node scripts/integration-test.mjs
 *   (npm run test:integration)
 *
 * Hits the public API the way the site does: pages, availability edge cases, the
 * hold -> confirm path, guest lookup, contact validation, auth gates, and the
 * obvious injection and leak probes. It writes rows (a hold, a contact message,
 * a guest request), so point it at staging when you have one.
 */
const BASE = process.env.QA_BASE || 'https://midtown-hostel-three.vercel.app';
const out = [];
const rec = (id, name, pass, detail) => out.push({ id, name, pass, detail: String(detail).slice(0, 220) });

async function req(method, path, { body, headers = {}, raw } = {}) {
  const h = { ...headers };
  let payload;
  if (raw !== undefined) payload = raw;
  else if (body !== undefined) { payload = JSON.stringify(body); h['content-type'] = 'application/json'; }
  const t0 = Date.now();
  let res, text = '';
  try {
    res = await fetch(BASE + path, { method, headers: h, body: payload, redirect: 'manual' });
    text = await res.text();
  } catch (e) {
    return { status: 0, text: String(e), ms: Date.now() - t0, headers: new Headers() };
  }
  return { status: res.status, text, ms: Date.now() - t0, headers: res.headers };
}

// A. public pages
for (const p of ['/', '/rooms', '/book', '/location', '/reviews', '/arrival', '/faq', '/help', '/policies', '/tours', '/app', '/dashboard', '/en', '/ar']) {
  const r = await req('GET', p);
  const isHtml = /<!doctype html/i.test(r.text);
  rec('A', `GET ${p}`, r.status === 200 && isHtml, `${r.status} html=${isHtml} ${r.ms}ms`);
}

// B. availability
const cases = [
  ['valid', '?from=2026-12-20&to=2026-12-22&adults=1&children=0', 200],
  ['checkout before checkin', '?from=2026-12-22&to=2026-12-20&adults=1&children=0', 400],
  ['same day 0 nights', '?from=2026-12-20&to=2026-12-20&adults=1&children=0', 400],
  ['past dates', '?from=2020-01-01&to=2020-01-03&adults=1&children=0', 400],
  ['32 nights', '?from=2026-12-20&to=2027-01-21&adults=1&children=0', 400],
  ['adults 9', '?from=2026-12-20&to=2026-12-22&adults=9&children=0', 400],
  ['malformed date', '?from=2026-13-40&to=2026-12-22&adults=1&children=0', 400],
];
for (const [label, q, want] of cases) {
  const r = await req('GET', '/api/v1/availability' + q);
  rec('B', `availability ${label}`, r.status === want, `${r.status} want ${want} ${r.text.slice(0, 90)}`);
}
const av = await req('GET', '/api/v1/availability?from=2026-12-20&to=2026-12-22&adults=1&children=0');
let avJson = {};
try { avJson = JSON.parse(av.text); } catch {}
const priced = (avJson.results || []).filter((x) => x.rateConfigured && x.totalMinor > 0).length;
rec('B', 'availability returns priced types', priced >= 8, `priced=${priced}`);

// B. holds
// A random far-future window, so repeat runs never collide with a hold left by the
// previous run (which would answer 409 ROOM_UNAVAILABLE and look like a failure).
const windowStart = 40 + Math.floor(Math.random() * 300);
const day = (n) => new Date(Date.UTC(2027, 0, 1) + n * 86400000).toISOString().slice(0, 10);
const holdBody = (over = {}) => ({ roomTypeSlug: 'twin-room-with-balcony', checkIn: day(windowStart), checkOut: day(windowStart + 2), adults: 2, children: 0, guestName: 'QA', guestLastName: 'Probe', guestPhone: '+201000000001', guestEmail: '', paymentMethod: 'CASH_ON_ARRIVAL', ...over });
const idem = 'qa-' + Date.now();
const h1 = await req('POST', '/api/v1/reservations', { body: holdBody(), headers: { 'Idempotency-Key': idem } });
let code = null;
try { code = JSON.parse(h1.text).reservation.code; } catch {}
rec('B', 'hold created', h1.status === 201 && !!code, `${h1.status} code=${code}`);
const h2 = await req('POST', '/api/v1/reservations', { body: holdBody(), headers: { 'Idempotency-Key': idem } });
rec('B', 'idempotent replay', h2.status === 200 && /idempotentReplay/.test(h2.text), `${h2.status}`);
const h3 = await req('POST', '/api/v1/reservations', { body: holdBody({ guestName: '' }) });
rec('B', 'hold validation (empty name)', h3.status === 400, `${h3.status}`);
const h4 = await req('POST', '/api/v1/reservations', { body: holdBody({ roomTypeSlug: 'nope' }) });
rec('B', 'hold unknown room type', h4.status === 404 || h4.status === 400, `${h4.status} ${h4.text.slice(0,80)}`);
const h5 = await req('POST', '/api/v1/reservations', { body: holdBody({ checkIn: '2026-12-30', checkOut: '2026-12-30' }) });
rec('B', 'hold zero nights', h5.status === 400, `${h5.status}`);

if (code) {
  const pay = await req('POST', `/api/v1/reservations/${code}/confirm`, { body: { idempotencyKey: 'qa-pay-' + Date.now(), provider: 'XPAY' } });
  rec('B', 'XPAY confirm without a verified payment is refused', pay.status === 409, `${pay.status} ${pay.text.slice(0, 80)}`);
  const cash = await req('POST', `/api/v1/reservations/${code}/confirm`, { body: { idempotencyKey: 'qa-cash-' + Date.now(), provider: 'CASH_ON_ARRIVAL' } });
  const cashOk = cash.status === 200 && /CONFIRMED/.test(cash.text) && /UNPAID/.test(cash.text);
  rec('B', 'CASH_ON_ARRIVAL confirm -> CONFIRMED/UNPAID', cashOk, `${cash.status}`);
}

// XPay webhook: unsigned, malformed and forged deliveries must never be trusted.
const forgedBody = { id: 'evt_test_forged', type: 'checkout.session.completed', livemode: false, data: { object: { id: 'cs_test_forged', amountTotal: 100, currency: 'EGP', paymentStatus: 'paid', metadata: { reservationCode: code || 'NM000000' } } } };
const whUnsigned = await req('POST', '/api/v1/payments/webhook/xpay', { body: forgedBody });
rec('B', 'XPay webhook without a signature is refused', whUnsigned.status === 401 || whUnsigned.status === 503, `${whUnsigned.status} ${whUnsigned.text.slice(0, 80)}`);
const whForged = await req('POST', '/api/v1/payments/webhook/xpay', { body: forgedBody, headers: { 'XPay-Signature': `t=${Math.floor(Date.now() / 1000)},v1=${'0'.repeat(64)}` } });
rec('B', 'XPay webhook with a wrong signature is refused', whForged.status === 401 || whForged.status === 503, `${whForged.status} ${whForged.text.slice(0, 80)}`);
const whStale = await req('POST', '/api/v1/payments/webhook/xpay', { body: forgedBody, headers: { 'XPay-Signature': `t=${Math.floor(Date.now() / 1000) - 3600},v1=${'0'.repeat(64)}` } });
rec('B', 'XPay webhook outside the replay window is refused', whStale.status === 401 || whStale.status === 503, `${whStale.status} ${whStale.text.slice(0, 80)}`);
const xpayCheckout = await req('POST', '/api/v1/payments/xpay/checkout', { body: { reservationCode: 'NM000000' } });
rec('B', 'XPay checkout for an unknown booking is refused', xpayCheckout.status === 404 || xpayCheckout.status === 503, `${xpayCheckout.status} ${xpayCheckout.text.slice(0, 80)}`);

// C. guest app
if (code) {
  const g1 = await req('POST', '/api/v1/guest-app/session', { body: { code, lastName: 'Probe' } });
  rec('C', 'guest session right code+surname', g1.status === 200, `${g1.status}`);
  const g2 = await req('POST', '/api/v1/guest-app/session', { body: { code, lastName: 'Wrong' } });
  rec('C', 'guest session wrong surname -> 404', g2.status === 404, `${g2.status} ${g2.text.slice(0, 70)}`);
  const g3 = await req('POST', '/api/v1/guest-app/session', { body: { code: 'NM999999', lastName: 'Probe' } });
  rec('C', 'guest session unknown code -> 404', g3.status === 404, `${g3.status}`);
  const g4 = await req('POST', '/api/v1/guest-app/requests', { body: { code, lastName: 'Probe', type: 'TOWELS', details: 'QA probe request' } });
  rec('C', 'guest request created', g4.status === 201 || g4.status === 200, `${g4.status}`);
}

// D. contact + malformed
const c1 = await req('POST', '/api/v1/contact', { body: { name: 'QA', phone: '+201000000002', topic: 'GENERAL', message: 'QA probe message' } });
rec('D', 'contact valid', c1.status === 201 || c1.status === 200, `${c1.status}`);
const c2 = await req('POST', '/api/v1/contact', { body: { name: '', phone: '', message: '' } });
rec('D', 'contact invalid', c2.status === 400, `${c2.status}`);
const c3 = await req('POST', '/api/v1/contact', { raw: '{"name":', headers: { 'content-type': 'application/json' } });
rec('D', 'malformed JSON answers JSON 400', c3.status === 400 && /INVALID_JSON|VALIDATION/.test(c3.text), `${c3.status} ${c3.text.slice(0, 70)}`);
const c4 = await req('POST', '/api/v1/contact', { raw: 'x'.repeat(400 * 1024), headers: { 'content-type': 'application/json' } });
rec('D', 'oversized body rejected', c4.status === 413 || c4.status === 400, `${c4.status}`);

// E. auth
const e1 = await req('GET', '/api/v1/dashboard/overview');
rec('E', 'dashboard without token -> 401', e1.status === 401, `${e1.status}`);
const e2 = await req('GET', '/api/v1/dashboard/overview', { headers: { authorization: 'Bearer junk.token.value' } });
rec('E', 'dashboard junk token -> 401', e2.status === 401, `${e2.status}`);
const e3 = await req('GET', '/api/v1/dashboard/overview', { headers: { authorization: 'Bearer ' + 'a'.repeat(600) } });
rec('E', 'dashboard long junk token -> 401', e3.status === 401, `${e3.status}`);

// F. security
const f1 = await req('GET', "/api/v1/availability?from=2026-12-20&to=2026-12-22&adults=1' OR '1'='1&children=0");
rec('F', 'SQLi in query param handled', f1.status === 400 && !/syntax error|pg_|at Object/i.test(f1.text), `${f1.status}`);
const f2 = await req('GET', '/api/v1/rooms/../../etc/passwd');
rec('F', 'path traversal', f2.status === 404 || f2.status === 200, `${f2.status}`);
const f3 = await req('GET', '/api/v1/reservations/NaN/ics?lastName=x');
rec('F', 'NaN id', f3.status === 400 || f3.status === 404, `${f3.status}`);
const f4 = await req('GET', '/api/v1/settings/public');
const hdrs = ['x-content-type-options', 'x-frame-options', 'strict-transport-security', 'referrer-policy'];
const present = hdrs.filter((h) => f4.headers.get(h));
rec('F', 'security headers present', present.length >= 2, present.join(',') || 'none');
const f5 = await req('POST', '/api/v1/reservations', { body: holdBody({ guestName: "Robert'); DROP TABLE reservations;--" }) });
rec('F', 'SQLi in body does not 500', f5.status !== 500, `${f5.status}`);
const leak = [c1, c2, f1, f5].some((r) => /at .*\.ts:\d+|node_modules|\/var\/task/.test(r.text));
rec('F', 'no stack traces leaked', !leak, leak ? 'stack trace in a response' : 'clean');

if (process.env.QA_VERBOSE) console.log(JSON.stringify(out, null, 1));
const fails = out.filter((r) => !r.pass);
console.error(`\nTOTAL ${out.length}  PASS ${out.length - fails.length}  FAIL ${fails.length}`);
for (const f of fails) console.error(`FAIL [${f.id}] ${f.name} :: ${f.detail}`);

process.exit(fails.length === 0 ? 0 : 1);
