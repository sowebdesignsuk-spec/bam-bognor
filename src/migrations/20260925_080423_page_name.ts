import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages" ADD COLUMN "page_name" varchar;
  ALTER TABLE "_pages_v" ADD COLUMN "version_page_name" varchar;
  UPDATE "pages" SET "page_name" = CASE WHEN "slug" = 'home' THEN 'Homepage' ELSE "title" END WHERE "page_name" IS NULL;
  UPDATE "_pages_v" SET "version_page_name" = CASE WHEN "version_slug" = 'home' THEN 'Homepage' ELSE "version_title" END WHERE "version_page_name" IS NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages" DROP COLUMN "page_name";
  ALTER TABLE "_pages_v" DROP COLUMN "version_page_name";`)
}
