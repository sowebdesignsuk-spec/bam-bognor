import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_listing_claims_kind" AS ENUM('claim', 'new');
  CREATE TYPE "public"."enum_listing_claims_listing_type" AS ENUM('venue', 'organisation');
  CREATE TYPE "public"."enum_listing_claims_status" AS ENUM('pending', 'approved', 'rejected');
  CREATE TYPE "public"."enum_listing_invites_listing_type" AS ENUM('venue', 'organisation');
  CREATE TYPE "public"."enum_listing_views_listing_type" AS ENUM('venue', 'organisation');
  CREATE TABLE "listing_claims" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"summary" varchar,
  	"kind" "enum_listing_claims_kind" DEFAULT 'claim' NOT NULL,
  	"listing_type" "enum_listing_claims_listing_type" NOT NULL,
  	"venue_id" integer,
  	"organisation_id" integer,
  	"member_id" integer NOT NULL,
  	"role" varchar,
  	"note" varchar,
  	"status" "enum_listing_claims_status" DEFAULT 'pending' NOT NULL,
  	"message_to_claimant" varchar,
  	"admin_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "listing_invites" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"token" varchar NOT NULL,
  	"listing_type" "enum_listing_invites_listing_type" NOT NULL,
  	"venue_id" integer,
  	"organisation_id" integer,
  	"email" varchar NOT NULL,
  	"invited_by_id" integer,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"accepted_by_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "listing_views" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"listing_type" "enum_listing_views_listing_type" NOT NULL,
  	"listing_id" numeric NOT NULL,
  	"month" varchar NOT NULL,
  	"count" numeric DEFAULT 0 NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "venues_rels" ADD COLUMN "members_id" integer;
  ALTER TABLE "_venues_v_rels" ADD COLUMN "members_id" integer;
  ALTER TABLE "organisations_rels" ADD COLUMN "media_id" integer;
  ALTER TABLE "organisations_rels" ADD COLUMN "members_id" integer;
  ALTER TABLE "_organisations_v_rels" ADD COLUMN "media_id" integer;
  ALTER TABLE "_organisations_v_rels" ADD COLUMN "members_id" integer;
  ALTER TABLE "membership_tiers" ADD COLUMN "public" boolean DEFAULT true;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "listing_claims_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "listing_invites_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "listing_views_id" integer;
  ALTER TABLE "listing_claims" ADD CONSTRAINT "listing_claims_venue_id_venues_id_fk" FOREIGN KEY ("venue_id") REFERENCES "public"."venues"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "listing_claims" ADD CONSTRAINT "listing_claims_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."organisations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "listing_claims" ADD CONSTRAINT "listing_claims_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "listing_invites" ADD CONSTRAINT "listing_invites_venue_id_venues_id_fk" FOREIGN KEY ("venue_id") REFERENCES "public"."venues"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "listing_invites" ADD CONSTRAINT "listing_invites_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."organisations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "listing_invites" ADD CONSTRAINT "listing_invites_invited_by_id_members_id_fk" FOREIGN KEY ("invited_by_id") REFERENCES "public"."members"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "listing_invites" ADD CONSTRAINT "listing_invites_accepted_by_id_members_id_fk" FOREIGN KEY ("accepted_by_id") REFERENCES "public"."members"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "listing_claims_venue_idx" ON "listing_claims" USING btree ("venue_id");
  CREATE INDEX "listing_claims_organisation_idx" ON "listing_claims" USING btree ("organisation_id");
  CREATE INDEX "listing_claims_member_idx" ON "listing_claims" USING btree ("member_id");
  CREATE INDEX "listing_claims_status_idx" ON "listing_claims" USING btree ("status");
  CREATE INDEX "listing_claims_updated_at_idx" ON "listing_claims" USING btree ("updated_at");
  CREATE INDEX "listing_claims_created_at_idx" ON "listing_claims" USING btree ("created_at");
  CREATE UNIQUE INDEX "listing_invites_token_idx" ON "listing_invites" USING btree ("token");
  CREATE INDEX "listing_invites_venue_idx" ON "listing_invites" USING btree ("venue_id");
  CREATE INDEX "listing_invites_organisation_idx" ON "listing_invites" USING btree ("organisation_id");
  CREATE INDEX "listing_invites_invited_by_idx" ON "listing_invites" USING btree ("invited_by_id");
  CREATE INDEX "listing_invites_accepted_by_idx" ON "listing_invites" USING btree ("accepted_by_id");
  CREATE INDEX "listing_invites_updated_at_idx" ON "listing_invites" USING btree ("updated_at");
  CREATE INDEX "listing_invites_created_at_idx" ON "listing_invites" USING btree ("created_at");
  CREATE INDEX "listing_views_updated_at_idx" ON "listing_views" USING btree ("updated_at");
  CREATE INDEX "listing_views_created_at_idx" ON "listing_views" USING btree ("created_at");
  CREATE UNIQUE INDEX "listingType_listingId_month_idx" ON "listing_views" USING btree ("listing_type","listing_id","month");
  ALTER TABLE "venues_rels" ADD CONSTRAINT "venues_rels_members_fk" FOREIGN KEY ("members_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_venues_v_rels" ADD CONSTRAINT "_venues_v_rels_members_fk" FOREIGN KEY ("members_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "organisations_rels" ADD CONSTRAINT "organisations_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "organisations_rels" ADD CONSTRAINT "organisations_rels_members_fk" FOREIGN KEY ("members_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_organisations_v_rels" ADD CONSTRAINT "_organisations_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_organisations_v_rels" ADD CONSTRAINT "_organisations_v_rels_members_fk" FOREIGN KEY ("members_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_listing_claims_fk" FOREIGN KEY ("listing_claims_id") REFERENCES "public"."listing_claims"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_listing_invites_fk" FOREIGN KEY ("listing_invites_id") REFERENCES "public"."listing_invites"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_listing_views_fk" FOREIGN KEY ("listing_views_id") REFERENCES "public"."listing_views"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "venues_rels_members_id_idx" ON "venues_rels" USING btree ("members_id");
  CREATE INDEX "_venues_v_rels_members_id_idx" ON "_venues_v_rels" USING btree ("members_id");
  CREATE INDEX "organisations_rels_media_id_idx" ON "organisations_rels" USING btree ("media_id");
  CREATE INDEX "organisations_rels_members_id_idx" ON "organisations_rels" USING btree ("members_id");
  CREATE INDEX "_organisations_v_rels_media_id_idx" ON "_organisations_v_rels" USING btree ("media_id");
  CREATE INDEX "_organisations_v_rels_members_id_idx" ON "_organisations_v_rels" USING btree ("members_id");
  CREATE INDEX "payload_locked_documents_rels_listing_claims_id_idx" ON "payload_locked_documents_rels" USING btree ("listing_claims_id");
  CREATE INDEX "payload_locked_documents_rels_listing_invites_id_idx" ON "payload_locked_documents_rels" USING btree ("listing_invites_id");
  CREATE INDEX "payload_locked_documents_rels_listing_views_id_idx" ON "payload_locked_documents_rels" USING btree ("listing_views_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "listing_claims" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "listing_invites" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "listing_views" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "listing_claims" CASCADE;
  DROP TABLE "listing_invites" CASCADE;
  DROP TABLE "listing_views" CASCADE;
  ALTER TABLE "venues_rels" DROP CONSTRAINT "venues_rels_members_fk";
  
  ALTER TABLE "_venues_v_rels" DROP CONSTRAINT "_venues_v_rels_members_fk";
  
  ALTER TABLE "organisations_rels" DROP CONSTRAINT "organisations_rels_media_fk";
  
  ALTER TABLE "organisations_rels" DROP CONSTRAINT "organisations_rels_members_fk";
  
  ALTER TABLE "_organisations_v_rels" DROP CONSTRAINT "_organisations_v_rels_media_fk";
  
  ALTER TABLE "_organisations_v_rels" DROP CONSTRAINT "_organisations_v_rels_members_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_listing_claims_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_listing_invites_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_listing_views_fk";
  
  DROP INDEX "venues_rels_members_id_idx";
  DROP INDEX "_venues_v_rels_members_id_idx";
  DROP INDEX "organisations_rels_media_id_idx";
  DROP INDEX "organisations_rels_members_id_idx";
  DROP INDEX "_organisations_v_rels_media_id_idx";
  DROP INDEX "_organisations_v_rels_members_id_idx";
  DROP INDEX "payload_locked_documents_rels_listing_claims_id_idx";
  DROP INDEX "payload_locked_documents_rels_listing_invites_id_idx";
  DROP INDEX "payload_locked_documents_rels_listing_views_id_idx";
  ALTER TABLE "venues_rels" DROP COLUMN "members_id";
  ALTER TABLE "_venues_v_rels" DROP COLUMN "members_id";
  ALTER TABLE "organisations_rels" DROP COLUMN "media_id";
  ALTER TABLE "organisations_rels" DROP COLUMN "members_id";
  ALTER TABLE "_organisations_v_rels" DROP COLUMN "media_id";
  ALTER TABLE "_organisations_v_rels" DROP COLUMN "members_id";
  ALTER TABLE "membership_tiers" DROP COLUMN "public";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "listing_claims_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "listing_invites_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "listing_views_id";
  DROP TYPE "public"."enum_listing_claims_kind";
  DROP TYPE "public"."enum_listing_claims_listing_type";
  DROP TYPE "public"."enum_listing_claims_status";
  DROP TYPE "public"."enum_listing_invites_listing_type";
  DROP TYPE "public"."enum_listing_views_listing_type";`)
}
