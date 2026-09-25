import type { Payload } from 'payload'
import { ensureContactForm, ensureDonations, ensureHomePage } from './pages'
import { STARTER_PAGES } from './seed'
import { ensureStarterTiers } from './tiers'

/**
 * Starter records the site needs (membership types, Homepage, contact form).
 * Runs when the app starts; each step does nothing if the record already exists, so edits
 * made in the admin are never overwritten. Kept out of migrations so that migrations only
 * change the database structure.
 */
export async function ensureStarterData(payload: Payload): Promise<void> {
  if (process.env.SKIP_STARTER_DATA === 'true') return
  try {
    await ensureStarterTiers(payload)
    await ensureHomePage(payload)
    for (const [title, slug] of STARTER_PAGES) {
      const found = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
      if (!found.docs.length) {
        await payload.create({ collection: 'pages', overrideAccess: true, data: { title, slug, pageName: title, intro: 'Placeholder page: BAM to supply the final copy.', _status: 'published' } as any })
      }
    }
    await ensureContactForm(payload)
    await ensureDonations(payload)
  } catch (err) {
    payload.logger.warn({ err, msg: 'Starter data check skipped' })
  }
}
