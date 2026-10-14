import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_membership_tiers_permissions_listing_types" AS ENUM('both', 'venue', 'organisation');
  ALTER TABLE "membership_applications" ADD COLUMN "venue_name" varchar;
  ALTER TABLE "membership_applications" ADD COLUMN "venue_address" varchar;
  ALTER TABLE "membership_applications" ADD COLUMN "venue_postcode" varchar;
  ALTER TABLE "membership_tiers" ADD COLUMN "for_venues" boolean;
  ALTER TABLE "membership_tiers" ADD COLUMN "permissions_listing_types" "enum_membership_tiers_permissions_listing_types" DEFAULT 'both';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "membership_applications" DROP COLUMN "venue_name";
  ALTER TABLE "membership_applications" DROP COLUMN "venue_address";
  ALTER TABLE "membership_applications" DROP COLUMN "venue_postcode";
  ALTER TABLE "membership_tiers" DROP COLUMN "for_venues";
  ALTER TABLE "membership_tiers" DROP COLUMN "permissions_listing_types";
  DROP TYPE "public"."enum_membership_tiers_permissions_listing_types";`)
}
