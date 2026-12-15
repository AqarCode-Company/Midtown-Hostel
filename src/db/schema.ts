import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull().default('Staff Member'),
  role: text('role').notNull().default('RECEPTION'), // OWNER | MANAGER | RECEPTION | HOUSEKEEPING | CONTENT
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const roomTypes = pgTable('room_types', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameAr: text('name_ar').notNull(),
  sizeM2: integer('size_m2').notNull(),
  sleeps: integer('sleeps').notNull(),
  bedSetupEn: text('bed_setup_en').notNull(),
  bedSetupAr: text('bed_setup_ar').notNull(),
  aliases: jsonb('aliases').$type<string[]>().notNull().default([]),
  features: jsonb('features').$type<string[]>().notNull().default([]),
  notesEn: text('notes_en').notNull().default(''),
  notesAr: text('notes_ar').notNull().default(''),
  // Appendix E: null for all rooms except Budget Single Room (17 USD from public OTA listings)
  priceFromUsd: integer('price_from_usd'),
  // Minor units (piastres, EGP) set by owner in Dashboard Rates; null until configured
  nightlyRatePiastres: integer('nightly_rate_piastres'),
  allotment: integer('allotment').notNull().default(1),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const rooms = pgTable('rooms', {
  id: serial('id').primaryKey(),
  number: text('number').notNull().unique(),
  floor: integer('floor').notNull().default(4),
  roomTypeId: integer('room_type_id')
    .references(() => roomTypes.id, { onDelete: 'cascade' })
    .notNull(),
  status: text('status').notNull().default('CLEAN'), // CLEAN | DIRTY | INSPECT | OOO
});

export const inventoryDays = pgTable(
  'inventory_days',
  {
    id: serial('id').primaryKey(),
    roomTypeId: integer('room_type_id')
      .references(() => roomTypes.id, { onDelete: 'cascade' })
      .notNull(),
    date: text('date').notNull(), // YYYY-MM-DD (property Africa/Cairo calendar day)
    nightlyRatePiastres: integer('nightly_rate_piastres'),
    allotment: integer('allotment'),
    closed: boolean('closed').notNull().default(false),
    minStay: integer('min_stay').notNull().default(1),
  },
  (table) => [
    uniqueIndex('inventory_days_room_date_idx').on(table.roomTypeId, table.date),
  ],
);

export const reservations = pgTable(
  'reservations',
  {
    id: serial('id').primaryKey(),
    code: text('code').notNull().unique(),
    status: text('status').notNull().default('HELD'), // HELD | CONFIRMED | CHECKED_IN | CHECKED_OUT | CANCELLED | NO_SHOW
    roomTypeId: integer('room_type_id')
      .references(() => roomTypes.id)
      .notNull(),
    assignedRoomId: integer('assigned_room_id').references(() => rooms.id),
    checkIn: text('check_in').notNull(), // YYYY-MM-DD
    checkOut: text('check_out').notNull(), // YYYY-MM-DD
    nights: integer('nights').notNull(),
    adults: integer('adults').notNull().default(1),
    children: integer('children').notNull().default(0),
    guestName: text('guest_name').notNull(),
    guestLastName: text('guest_last_name').notNull(),
    guestPhone: text('guest_phone').notNull(),
    guestEmail: text('guest_email'),
    guestCountry: text('guest_country').notNull().default(''),
    guestLocale: text('guest_locale').notNull().default('en'),
    nightlyRatePiastres: integer('nightly_rate_piastres').notNull().default(0),
    extrasTotalPiastres: integer('extras_total_piastres').notNull().default(0),
    taxPiastres: integer('tax_piastres').notNull().default(0),
    totalMinor: integer('total_minor').notNull().default(0),
    depositMinor: integer('deposit_minor').notNull().default(0),
    currency: text('currency').notNull().default('EGP'),
    paymentMethod: text('payment_method').notNull().default('CASH_ON_ARRIVAL'), // PAYMOB | CASH_ON_ARRIVAL | CARD_AT_PROPERTY
    paymentStatus: text('payment_status').notNull().default('UNPAID'), // UNPAID | DEPOSIT_PAID | PAID | REFUNDED
    source: text('source').notNull().default('DIRECT'), // DIRECT | BOOKING | HOSTELWORLD | WALK_IN
    extras: jsonb('extras').$type<Array<{ id: string; label: string; priceMinor: number }>>().notNull().default([]),
    notes: text('notes').notNull().default(''),
    idempotencyKey: text('idempotency_key'),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    cancellationFeeMinor: integer('cancellation_fee_minor').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('reservations_dates_idx').on(table.checkIn, table.checkOut),
    index('reservations_room_status_idx').on(table.roomTypeId, table.status),
    // One hold per client retry: prevents duplicate holds from concurrent retries.
    uniqueIndex('reservations_idempotency_key_idx')
      .on(table.idempotencyKey)
      .where(sql`${table.idempotencyKey} is not null`),
  ],
);

export const paymentEvents = pgTable(
  'payment_events',
  {
    id: serial('id').primaryKey(),
    idempotencyKey: text('idempotency_key').notNull().unique(),
    reservationCode: text('reservation_code').notNull(),
    provider: text('provider').notNull(),
    status: text('status').notNull(),
    amountMinor: integer('amount_minor').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull().default({}),
    receivedAt: timestamp('received_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('payment_events_reservation_idx').on(table.reservationCode)],
);

export const guestRequests = pgTable('guest_requests', {
  id: serial('id').primaryKey(),
  reservationId: integer('reservation_id').references(() => reservations.id, {
    onDelete: 'set null',
  }),
  reservationCode: text('reservation_code').notNull(),
  guestName: text('guest_name').notNull(),
  roomNumber: text('room_number').notNull().default('Unassigned'),
  type: text('type').notNull(), // BREAKFAST | TOWELS | LATE_CHECKOUT | TRANSFER | MAINTENANCE | GENERAL
  status: text('status').notNull().default('NEW'), // NEW | IN_PROGRESS | DONE
  details: text('details').notNull(),
  slaMinutes: integer('sla_minutes').notNull().default(15),
  assignedTo: text('assigned_to').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const maintenanceTickets = pgTable('maintenance_tickets', {
  id: serial('id').primaryKey(),
  roomNumber: text('room_number').notNull(),
  category: text('category').notNull(), // WIFI | PLUMBING | AC | LIFT | ELECTRICAL | OTHER
  severity: text('severity').notNull().default('MEDIUM'), // LOW | MEDIUM | HIGH
  title: text('title').notNull(),
  status: text('status').notNull().default('OPEN'), // OPEN | IN_PROGRESS | RESOLVED
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  topic: text('topic').notNull().default('GENERAL'),
  message: text('message').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').$type<unknown>().notNull(),
  provisional: boolean('provisional').notNull().default(true),
  conflictId: text('conflict_id'),
  source: text('source').notNull().default('APPENDIX A'),
  updatedBy: text('updated_by').notNull().default('system'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorEmail: text('actor_email').notNull(),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id').notNull(),
  reason: text('reason').notNull().default(''),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
