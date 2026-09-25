import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "venues" ADD COLUMN "staff_notes" varchar;
  ALTER TABLE "_venues_v" ADD COLUMN "version_staff_notes" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "venues" DROP COLUMN "staff_notes";
  ALTER TABLE "_venues_v" DROP COLUMN "version_staff_notes";`)
}
