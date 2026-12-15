CREATE TABLE "audit_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"actor_email" text NOT NULL,
	"action" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" text NOT NULL,
	"reason" text DEFAULT '' NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contact_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"topic" text DEFAULT 'GENERAL' NOT NULL,
	"message" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guest_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"reservation_id" integer,
	"reservation_code" text NOT NULL,
	"guest_name" text NOT NULL,
	"room_number" text DEFAULT 'Unassigned' NOT NULL,
	"type" text NOT NULL,
	"status" text DEFAULT 'NEW' NOT NULL,
	"details" text NOT NULL,
	"sla_minutes" integer DEFAULT 15 NOT NULL,
	"assigned_to" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inventory_days" (
	"id" serial PRIMARY KEY NOT NULL,
	"room_type_id" integer NOT NULL,
	"date" text NOT NULL,
	"nightly_rate_piastres" integer,
	"allotment" integer,
	"closed" boolean DEFAULT false NOT NULL,
	"min_stay" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "maintenance_tickets" (
	"id" serial PRIMARY KEY NOT NULL,
	"room_number" text NOT NULL,
	"category" text NOT NULL,
	"severity" text DEFAULT 'MEDIUM' NOT NULL,
	"title" text NOT NULL,
	"status" text DEFAULT 'OPEN' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payment_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"idempotency_key" text NOT NULL,
	"reservation_code" text NOT NULL,
	"provider" text NOT NULL,
	"status" text NOT NULL,
	"amount_minor" integer NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_events_idempotency_key_unique" UNIQUE("idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "reservations" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"status" text DEFAULT 'HELD' NOT NULL,
	"room_type_id" integer NOT NULL,
	"assigned_room_id" integer,
	"check_in" text NOT NULL,
	"check_out" text NOT NULL,
	"nights" integer NOT NULL,
	"adults" integer DEFAULT 1 NOT NULL,
	"children" integer DEFAULT 0 NOT NULL,
	"guest_name" text NOT NULL,
	"guest_last_name" text NOT NULL,
	"guest_phone" text NOT NULL,
	"guest_email" text,
	"guest_country" text DEFAULT '' NOT NULL,
	"guest_locale" text DEFAULT 'en' NOT NULL,
	"nightly_rate_piastres" integer DEFAULT 0 NOT NULL,
	"extras_total_piastres" integer DEFAULT 0 NOT NULL,
	"tax_piastres" integer DEFAULT 0 NOT NULL,
	"total_minor" integer DEFAULT 0 NOT NULL,
	"deposit_minor" integer DEFAULT 0 NOT NULL,
	"currency" text DEFAULT 'EGP' NOT NULL,
	"payment_method" text DEFAULT 'CASH_ON_ARRIVAL' NOT NULL,
	"payment_status" text DEFAULT 'UNPAID' NOT NULL,
	"source" text DEFAULT 'DIRECT' NOT NULL,
	"extras" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"idempotency_key" text,
	"expires_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"cancellation_fee_minor" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reservations_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "room_types" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name_en" text NOT NULL,
	"name_ar" text NOT NULL,
	"size_m2" integer NOT NULL,
	"sleeps" integer NOT NULL,
	"bed_setup_en" text NOT NULL,
	"bed_setup_ar" text NOT NULL,
	"aliases" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"features" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"notes_en" text DEFAULT '' NOT NULL,
	"notes_ar" text DEFAULT '' NOT NULL,
	"price_from_usd" integer,
	"nightly_rate_piastres" integer,
	"allotment" integer DEFAULT 1 NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "room_types_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "rooms" (
	"id" serial PRIMARY KEY NOT NULL,
	"number" text NOT NULL,
	"floor" integer DEFAULT 4 NOT NULL,
	"room_type_id" integer NOT NULL,
	"status" text DEFAULT 'CLEAN' NOT NULL,
	CONSTRAINT "rooms_number_unique" UNIQUE("number")
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"provisional" boolean DEFAULT true NOT NULL,
	"conflict_id" text,
	"source" text DEFAULT 'APPENDIX A' NOT NULL,
	"updated_by" text DEFAULT 'system' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"uid" text NOT NULL,
	"email" text NOT NULL,
	"name" text DEFAULT 'Staff Member' NOT NULL,
	"role" text DEFAULT 'RECEPTION' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_uid_unique" UNIQUE("uid")
);
--> statement-breakpoint
ALTER TABLE "guest_requests" ADD CONSTRAINT "guest_requests_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_days" ADD CONSTRAINT "inventory_days_room_type_id_room_types_id_fk" FOREIGN KEY ("room_type_id") REFERENCES "public"."room_types"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_room_type_id_room_types_id_fk" FOREIGN KEY ("room_type_id") REFERENCES "public"."room_types"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_assigned_room_id_rooms_id_fk" FOREIGN KEY ("assigned_room_id") REFERENCES "public"."rooms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_room_type_id_room_types_id_fk" FOREIGN KEY ("room_type_id") REFERENCES "public"."room_types"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "inventory_days_room_date_idx" ON "inventory_days" USING btree ("room_type_id","date");--> statement-breakpoint
CREATE INDEX "payment_events_reservation_idx" ON "payment_events" USING btree ("reservation_code");--> statement-breakpoint
CREATE INDEX "reservations_dates_idx" ON "reservations" USING btree ("check_in","check_out");--> statement-breakpoint
CREATE INDEX "reservations_room_status_idx" ON "reservations" USING btree ("room_type_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "reservations_idempotency_key_idx" ON "reservations" USING btree ("idempotency_key") WHERE "reservations"."idempotency_key" is not null;