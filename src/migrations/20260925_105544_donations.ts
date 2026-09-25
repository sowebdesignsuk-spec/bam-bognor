import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_donations_frequency" AS ENUM('one_off', 'monthly');
  CREATE TYPE "public"."enum_donations_status" AS ENUM('started', 'paid', 'failed', 'refunded');
  CREATE TABLE "donations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"reference" varchar,
  	"amount" numeric NOT NULL,
  	"frequency" "enum_donations_frequency" DEFAULT 'one_off' NOT NULL,
  	"status" "enum_donations_status" DEFAULT 'started' NOT NULL,
  	"donor_name" varchar,
  	"donor_email" varchar,
  	"message" varchar,
  	"in_memory_of" varchar,
  	"anonymous" boolean,
  	"show_on_wall" boolean,
  	"hide_from_wall" boolean,
  	"gift_aid_declared" boolean,
  	"gift_aid_full_name" varchar,
  	"gift_aid_house_name_or_number" varchar,
  	"gift_aid_postcode" varchar,
  	"is_renewal" boolean,
  	"subscription_active" boolean,
  	"paid_at" timestamp(3) with time zone,
  	"stripe_checkout_session_id" varchar,
  	"stripe_payment_intent_id" varchar,
  	"stripe_subscription_id" varchar,
  	"stripe_invoice_id" varchar,
  	"stripe_customer_id" varchar,
  	"stripe_livemode" boolean,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "pages_blocks_donation" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar DEFAULT 'Make a donation',
  	"intro" varchar,
  	"show_progress" boolean DEFAULT true,
  	"show_wall" boolean DEFAULT true,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_donation" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar DEFAULT 'Make a donation',
  	"intro" varchar,
  	"show_progress" boolean DEFAULT true,
  	"show_wall" boolean DEFAULT true,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "donation_settings_amounts" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"amount" numeric NOT NULL,
  	"description" varchar,
  	"is_default" boolean
  );
  
  CREATE TABLE "donation_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"minimum" numeric DEFAULT 3,
  	"allow_monthly" boolean DEFAULT true,
  	"target_show" boolean DEFAULT true,
  	"target_heading" varchar DEFAULT 'Help us reach our goal this year',
  	"target_amount" numeric DEFAULT 2000,
  	"target_count_from" timestamp(3) with time zone,
  	"target_starting_amount" numeric,
  	"show_wall" boolean DEFAULT true,
  	"wall_heading" varchar DEFAULT 'Thank you to our supporters',
  	"wall_count" numeric DEFAULT 12,
  	"gift_aid_enabled" boolean DEFAULT false,
  	"gift_aid_charity_name" varchar,
  	"manage_url" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "donations_id" integer;
  ALTER TABLE "pages_blocks_donation" ADD CONSTRAINT "pages_blocks_donation_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_donation" ADD CONSTRAINT "_pages_v_blocks_donation_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "donation_settings_amounts" ADD CONSTRAINT "donation_settings_amounts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."donation_settings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "donations_status_idx" ON "donations" USING btree ("status");
  CREATE INDEX "donations_stripe_stripe_checkout_session_id_idx" ON "donations" USING btree ("stripe_checkout_session_id");
  CREATE INDEX "donations_stripe_stripe_subscription_id_idx" ON "donations" USING btree ("stripe_subscription_id");
  CREATE INDEX "donations_stripe_stripe_invoice_id_idx" ON "donations" USING btree ("stripe_invoice_id");
  CREATE INDEX "donations_updated_at_idx" ON "donations" USING btree ("updated_at");
  CREATE INDEX "donations_created_at_idx" ON "donations" USING btree ("created_at");
  CREATE INDEX "pages_blocks_donation_order_idx" ON "pages_blocks_donation" USING btree ("_order");
  CREATE INDEX "pages_blocks_donation_parent_id_idx" ON "pages_blocks_donation" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_donation_path_idx" ON "pages_blocks_donation" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_donation_order_idx" ON "_pages_v_blocks_donation" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_donation_parent_id_idx" ON "_pages_v_blocks_donation" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_donation_path_idx" ON "_pages_v_blocks_donation" USING btree ("_path");
  CREATE INDEX "donation_settings_amounts_order_idx" ON "donation_settings_amounts" USING btree ("_order");
  CREATE INDEX "donation_settings_amounts_parent_id_idx" ON "donation_settings_amounts" USING btree ("_parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_donations_fk" FOREIGN KEY ("donations_id") REFERENCES "public"."donations"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_donations_id_idx" ON "payload_locked_documents_rels" USING btree ("donations_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "donations" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages_blocks_donation" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_donation" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "donation_settings_amounts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "donation_settings" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "donations" CASCADE;
  DROP TABLE "pages_blocks_donation" CASCADE;
  DROP TABLE "_pages_v_blocks_donation" CASCADE;
  DROP TABLE "donation_settings_amounts" CASCADE;
  DROP TABLE "donation_settings" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_donations_fk";
  
  DROP INDEX "payload_locked_documents_rels_donations_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "donations_id";
  DROP TYPE "public"."enum_donations_frequency";
  DROP TYPE "public"."enum_donations_status";`)
}
