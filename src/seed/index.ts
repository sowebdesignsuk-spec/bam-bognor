/**
 * CLI seed:  pnpm seed
 * Loads starter categories/tiers/pages plus removable sample content (see seed.ts).
 * Optional: SEED_ADMIN_EMAIL + SEED_ADMIN_PASSWORD also creates the first administrator.
 * On the live site, admins can use the "Load sample content" button on the dashboard instead.
 */
import config from '@payload-config'
import { getPayload } from 'payload'
import { seedDatabase } from './seed'

async function run() {
  const payload = await getPayload({ config: await config })
  if (process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
    const { totalDocs } = await payload.count({ collection: 'users', where: { email: { equals: process.env.SEED_ADMIN_EMAIL } } })
    if (!totalDocs) {
      await payload.create({
        collection: 'users',
        data: { email: process.env.SEED_ADMIN_EMAIL, password: process.env.SEED_ADMIN_PASSWORD, name: 'BAM Administrator', roles: ['admin'] },
      })
    }
  }
  const { created } = await seedDatabase(payload)
  payload.logger.info(`✅ Seed complete (${created} records created)`)
  process.exit(0)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
