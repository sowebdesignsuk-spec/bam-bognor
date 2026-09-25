import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import { ensureHomePage } from '../seed/pages'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages" ADD COLUMN "page_name" varchar;
  ALTER TABLE "_pages_v" ADD COLUMN "version_page_name" varchar;
  UPDATE "pages" SET "page_name" = CASE WHEN "slug" = 'home' THEN 'Homepage' ELSE "title" END WHERE "page_name" IS NULL;
  UPDATE "_pages_v" SET "version_page_name" = CASE WHEN "version_slug" = 'home' THEN 'Homepage' ELSE "version_title" END WHERE "version_page_name" IS NULL;`)

  // Data: the Home page, so the homepage banner, sections and SEO can be edited in Admin → Pages.
  await ensureHomePage(payload, req)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages" DROP COLUMN "page_name";
  ALTER TABLE "_pages_v" DROP COLUMN "version_page_name";`)
}
