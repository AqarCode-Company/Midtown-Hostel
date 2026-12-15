import { eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  auditLogs,
  guestRequests,
  maintenanceTickets,
  reservations,
  rooms,
  roomTypes,
  settings,
} from './schema.ts';
import { CANONICAL_ROOM_TYPES, INITIAL_SETTINGS } from '../content/canonical.ts';

let seedPromise: Promise<void> | null = null;

function addDaysIso(baseDate: Date, days: number): string {
  const d = new Date(baseDate.getTime() + days * 86_400_000);
  return d.toISOString().slice(0, 10);
}

/**
 * Ensures canonical room types, 8 physical rooms (401-408), Appendix B settings,
 * and a single demo reservation (NM2026 / Hassan) exist in Cloud SQL PostgreSQL.
 * Runs lazily on the first API request and is safe against concurrent calls.
 */
export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const existingTypes = await db.select({ id: roomTypes.id, slug: roomTypes.slug }).from(roomTypes);
  const typeMap = new Map<string, number>(existingTypes.map((r) => [r.slug, r.id]));

  if (existingTypes.length === 0) {
    for (const rt of CANONICAL_ROOM_TYPES) {
      const inserted = await db
        .insert(roomTypes)
        .values({
          slug: rt.slug,
          nameEn: rt.nameEn,
          nameAr: rt.nameAr,
          sizeM2: rt.sizeM2,
          sleeps: rt.sleeps,
          bedSetupEn: rt.bedSetupEn,
          bedSetupAr: rt.bedSetupAr,
          aliases: rt.aliases,
          features: rt.featuresEn,
          notesEn: rt.notesEn,
          notesAr: rt.notesAr,
          // APPENDIX E: only Budget Single Room has documented priceFromUsd ($17); nightly EGP rate starts null until owner sets it
          priceFromUsd: rt.priceFromUsd,
          nightlyRatePiastres: null,
          allotment: 1,
          sortOrder: rt.sortOrder,
        })
        .onConflictDoNothing()
        .returning();

      if (inserted[0]) {
        typeMap.set(rt.slug, inserted[0].id);
        await db
          .insert(rooms)
          .values({
            number: rt.roomNumber,
            floor: 4,
            roomTypeId: inserted[0].id,
            status: 'CLEAN',
          })
          .onConflictDoNothing();
      }
    }
  }

  // Ensure Appendix B settings exist
  const existingSettingsCount = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(settings);
  if ((existingSettingsCount[0]?.count ?? 0) === 0) {
    for (const item of INITIAL_SETTINGS) {
      await db
        .insert(settings)
        .values({
          key: item.key,
          value: item.value,
          provisional: item.provisional,
          conflictId: item.conflictId,
          source: item.source,
          updatedBy: 'seed',
        })
        .onConflictDoNothing();
    }
  }

  // Seed demo rows (NM2026 / Hassan + NM1048 / Weber, one guest request, one ticket)
  // so the Guest App and Dashboard are testable immediately. Never in production
  // unless SEED_DEMO_DATA=true is set explicitly: fake guests must not appear in a
  // live property's database.
  const seedDemoData = process.env['SEED_DEMO_DATA']
    ? process.env['SEED_DEMO_DATA'] === 'true'
    : process.env['NODE_ENV'] !== 'production';

  const existingRes = await db
    .select({ id: reservations.id })
    .from(reservations)
    .limit(1);

  if (existingRes.length === 0 && seedDemoData) {
    const doubleId = typeMap.get('deluxe-double-room-with-balcony');
    const singleId = typeMap.get('budget-single-room');
    if (doubleId) {
      const roomRow = await db
        .select()
        .from(rooms)
        .where(eq(rooms.roomTypeId, doubleId))
        .limit(1);

      const now = new Date();
      const checkIn = addDaysIso(now, 1);
      const checkOut = addDaysIso(now, 4);

      const insertedRes = await db
        .insert(reservations)
        .values({
          code: 'NM2026',
          status: 'CONFIRMED',
          roomTypeId: doubleId,
          assignedRoomId: roomRow[0]?.id ?? null,
          checkIn,
          checkOut,
          nights: 3,
          adults: 2,
          children: 0,
          guestName: 'Karim',
          guestLastName: 'Hassan',
          guestPhone: '+201001234567',
          guestEmail: null,
          guestCountry: 'Egypt',
          guestLocale: 'en',
          nightlyRatePiastres: 0,
          extrasTotalPiastres: 0,
          taxPiastres: 0,
          totalMinor: 0,
          depositMinor: 0,
          currency: 'EGP',
          paymentMethod: 'CASH_ON_ARRIVAL',
          paymentStatus: 'UNPAID',
          source: 'DIRECT',
          notes: 'Demo reservation for testing Guest Companion PWA & Operations Console.',
        })
        .onConflictDoNothing()
        .returning();

      if (insertedRes[0]) {
        await db.insert(guestRequests).values({
          reservationId: insertedRes[0].id,
          reservationCode: 'NM2026',
          guestName: 'Karim Hassan',
          roomNumber: roomRow[0]?.number ?? '402',
          type: 'BREAKFAST',
          status: 'NEW',
          details: 'Full English breakfast at 08:30 (balcony table if possible).',
          slaMinutes: 15,
        });
      }

      if (singleId) {
        const singleRoom = await db
          .select()
          .from(rooms)
          .where(eq(rooms.roomTypeId, singleId))
          .limit(1);
        await db
          .insert(reservations)
          .values({
            code: 'NM1048',
            status: 'CHECKED_IN',
            roomTypeId: singleId,
            assignedRoomId: singleRoom[0]?.id ?? null,
            checkIn: addDaysIso(now, -1),
            checkOut,
            nights: 5,
            adults: 1,
            children: 0,
            guestName: 'Clara',
            guestLastName: 'Weber',
            guestPhone: '+491701234567',
            guestCountry: 'Germany',
            guestLocale: 'en',
            nightlyRatePiastres: 85000,
            totalMinor: 425000,
            depositMinor: 127500,
            currency: 'EGP',
            paymentMethod: 'PAYMOB',
            paymentStatus: 'DEPOSIT_PAID',
            source: 'BOOKING',
            notes: 'Arrived late; luggage help provided at entrance.',
          })
          .onConflictDoNothing();
      }

      await db.insert(maintenanceTickets).values({
        roomNumber: '405',
        category: 'WIFI',
        severity: 'MEDIUM',
        title: 'Check repeater signal strength near far corner (addresses Booking 7.5 WiFi feedback)',
        status: 'OPEN',
      });

      await db.insert(auditLogs).values({
        actorEmail: 'system',
        action: 'SEED_CANONICAL_DATA',
        targetType: 'property',
        targetId: 'new-midtown',
        reason: 'Initial Appendix A/B canonical seed',
        payload: { rooms: 8, conflicts: INITIAL_SETTINGS.length },
      });
    }
  }
}
