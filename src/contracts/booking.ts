import { z } from 'zod';

export const DateStringSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid YYYY-MM-DD date');

export const CreateHoldSchema = z.object({
  roomTypeSlug: z.string().min(1),
  checkIn: DateStringSchema,
  checkOut: DateStringSchema,
  adults: z.number().int().min(1).max(4),
  children: z.number().int().min(0).max(3).default(0),
  guestName: z.string().trim().min(1).max(80),
  guestLastName: z.string().trim().min(1).max(80),
  guestPhone: z.string().trim().min(6).max(30),
  guestEmail: z.string().trim().email().optional().or(z.literal('')),
  guestCountry: z.string().trim().max(80).default(''),
  guestLocale: z.enum(['en', 'ar']).default('en'),
  extras: z.array(z.enum(['airport_transfer', 'late_checkout', 'breakfast_early'])).default([]),
  paymentMethod: z.enum(['XPAY', 'CASH_ON_ARRIVAL', 'CARD_AT_PROPERTY']).default('CASH_ON_ARRIVAL'),
  notes: z.string().trim().max(500).default(''),
});

export type CreateHoldInput = z.infer<typeof CreateHoldSchema>;

export const ConfirmPaymentSchema = z.object({
  idempotencyKey: z.string().min(8).max(120),
  provider: z.enum(['XPAY', 'CASH_ON_ARRIVAL', 'CARD_AT_PROPERTY']),
});

export const XpayCheckoutSchema = z.object({
  reservationCode: z.string().trim().min(4).max(24),
});

export const ContactFormSchema = z.object({
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(6).max(30),
  topic: z.enum(['GENERAL', 'TRANSFER', 'TOUR', 'PARKING']).default('GENERAL'),
  message: z.string().trim().min(3).max(1000),
});

export const GuestLookupSchema = z.object({
  code: z.string().trim().min(4).max(12),
  lastName: z.string().trim().min(1).max(80),
});

export const GuestRequestSchema = z.object({
  code: z.string().trim().min(4).max(12),
  lastName: z.string().trim().min(1).max(80),
  type: z.enum(['BREAKFAST', 'TOWELS', 'LATE_CHECKOUT', 'TRANSFER', 'MAINTENANCE', 'GENERAL']),
  details: z.string().trim().min(2).max(500),
});

export const UpdateRateSchema = z.object({
  roomTypeId: z.number().int().positive(),
  date: DateStringSchema.optional(),
  nightlyRatePiastres: z.number().int().min(0).max(50000000).nullable(),
  allotment: z.number().int().min(0).max(8).optional(),
  closed: z.boolean().optional(),
});

export const UpdateSettingSchema = z.object({
  key: z.string().min(1).max(100),
  value: z.unknown(),
  provisional: z.boolean().optional(),
  reason: z.string().trim().max(300).optional(),
});

export const ReservationActionSchema = z.object({
  action: z.enum(['CONFIRM', 'CHECK_IN', 'CHECK_OUT', 'CANCEL', 'ASSIGN_ROOM', 'MARK_PAID']),
  assignedRoomId: z.number().int().positive().optional(),
  reason: z.string().trim().max(300).optional(),
});

export const UpdateRequestStatusSchema = z.object({
  status: z.enum(['NEW', 'IN_PROGRESS', 'DONE']),
  assignedTo: z.string().trim().max(80).optional(),
});

export const CreateMaintenanceSchema = z.object({
  roomNumber: z.string().trim().min(1).max(20),
  category: z.enum(['WIFI', 'PLUMBING', 'AC', 'LIFT', 'ELECTRICAL', 'OTHER']),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  title: z.string().trim().min(2).max(200),
});
