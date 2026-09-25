import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import { ensureStarterTiers } from '../seed/tiers'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "membership_tiers_benefits" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  ALTER TABLE "membership_tiers" ALTER COLUMN "permissions_can_manage_organisation" SET DEFAULT false;
  ALTER TABLE "events" ADD COLUMN "feature_requested" boolean;
  ALTER TABLE "membership_applications" ADD COLUMN "concession_declared" boolean;
  ALTER TABLE "members" ADD COLUMN "show_in_directory" boolean DEFAULT true;
  ALTER TABLE "membership_tiers" ADD COLUMN "requires_concession_declaration" boolean;
  ALTER TABLE "membership_tiers" ADD COLUMN "for_organisations" boolean;
  ALTER TABLE "membership_tiers" ADD COLUMN "permissions_can_request_featured" boolean DEFAULT false;
  ALTER TABLE "membership_tiers" ADD COLUMN "permissions_organisation_logins" numeric;
  ALTER TABLE "membership_tiers" ADD COLUMN "highlight_label" varchar;
  ALTER TABLE "membership_tiers_benefits" ADD CONSTRAINT "membership_tiers_benefits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."membership_tiers"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "membership_tiers_benefits_order_idx" ON "membership_tiers_benefits" USING btree ("_order");
  CREATE INDEX "membership_tiers_benefits_parent_id_idx" ON "membership_tiers_benefits" USING btree ("_parent_id");`)

  // Data: the membership types agreed with BAM. Converts the old Friend/Member placeholders in place.
  await ensureStarterTiers(payload, req)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "membership_tiers_benefits" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "membership_tiers_benefits" CASCADE;
  ALTER TABLE "membership_tiers" ALTER COLUMN "permissions_can_manage_organisation" SET DEFAULT true;
  ALTER TABLE "events" DROP COLUMN "feature_requested";
  ALTER TABLE "membership_applications" DROP COLUMN "concession_declared";
  ALTER TABLE "members" DROP COLUMN "show_in_directory";
  ALTER TABLE "membership_tiers" DROP COLUMN "requires_concession_declaration";
  ALTER TABLE "membership_tiers" DROP COLUMN "for_organisations";
  ALTER TABLE "membership_tiers" DROP COLUMN "permissions_can_request_featured";
  ALTER TABLE "membership_tiers" DROP COLUMN "permissions_organisation_logins";
  ALTER TABLE "membership_tiers" DROP COLUMN "highlight_label";`)
}
