/**
 * Seeds categories, tiers and sample content so the site is clickable from day one.
 * Safe to re-run: existing records (matched by slug/name) are left alone.
 *
 *   pnpm seed
 *
 * Optional: SEED_ADMIN_EMAIL + SEED_ADMIN_PASSWORD creates the first administrator.
 * Sample venues/organisations/events are PLACEHOLDERS, not real BAM data.
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const lexical = (...paras: string[]) => ({
  root: {
    type: 'root', version: 1, direction: 'ltr' as const, format: '' as const, indent: 0,
    children: paras.map((text) => ({
      type: 'paragraph', version: 1, direction: 'ltr' as const, format: '' as const, indent: 0, textFormat: 0,
      children: [{ type: 'text', version: 1, text, format: 0, detail: 0, mode: 'normal', style: '' }],
    })),
  },
})

const inDays = (d: number, hour = 19, minute = 30) => {
  const x = new Date()
  x.setDate(x.getDate() + d)
  x.setHours(hour, minute, 0, 0)
  return x.toISOString()
}

async function run() {
  const payload = await getPayload({ config: await config })
  const ctx = { skipNotifications: true }

  async function ensure(collection: any, where: any, data: any, extra: any = {}) {
    const found = await payload.find({ collection, where, limit: 1, depth: 0, overrideAccess: true })
    if (found.docs[0]) return found.docs[0] as any
    return (await payload.create({ collection, data, overrideAccess: true, context: ctx, ...extra })) as any
  }
  const byName = async (collection: any, names: string[]) =>
    Promise.all(names.map((name) => ensure(collection, { name: { equals: name } }, { name })))

  // ---- First admin ----
  if (process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
    await ensure('users', { email: { equals: process.env.SEED_ADMIN_EMAIL } }, {
      email: process.env.SEED_ADMIN_EMAIL,
      password: process.env.SEED_ADMIN_PASSWORD,
      name: 'BAM Administrator',
      roles: ['admin'],
    })
  }

  // ---- Categories (spec s5 initial list; others are placeholders pending BAM sign-off) ----
  const eventCats = await byName('event-categories', ['Music', 'Arts', 'Theatre', 'Heritage', 'Community', 'Family'])
  const venueTypes = await byName('venue-types', ['Theatre', 'Pub / Bar', 'Church / Hall', 'Gallery', 'Community Centre', 'Outdoor Space', 'Café'])
  const facilities = await byName('facilities', ['Stage', 'PA system', 'Piano', 'Stage lighting', 'Bar', 'Kitchen', 'Green room', 'Projector'])
  const access = await byName('accessibility-features', ['Step-free access', 'Accessible toilet', 'Hearing loop', 'Wheelchair spaces', 'Accessible parking', 'Assistance dogs welcome'])
  const orgTypes = await byName('organisation-types', ['Band / Ensemble', 'Choir', 'Theatre Company', 'Arts Group', 'Heritage Society', 'Community Group', 'Promoter'])
  const newsCats = await byName('news-categories', ['News', 'Interviews', 'Announcements', 'Community Stories', 'Project Updates', 'Calls for Participation'])
  const cat = (n: string) => eventCats.find((c) => c.name === n).id

  // ---- Membership tiers (names/prices are placeholders until BAM decides) ----
  await ensure('membership-tiers', { slug: { equals: 'friend' } }, {
    name: 'Friend', slug: 'friend', isPaid: false, sortOrder: 1,
    description: 'Free membership. Join the BAM community and submit your events.',
    permissions: { canSubmitEvents: true, canManageOrganisation: true, hasPublicListing: false },
  })
  await ensure('membership-tiers', { slug: { equals: 'member' } }, {
    name: 'Member', slug: 'member', isPaid: true, annualPrice: 20, sortOrder: 2,
    description: 'Paid annual membership (benefits to be confirmed by BAM).',
    permissions: { canSubmitEvents: true, canManageOrganisation: true, hasPublicListing: true },
  })

  // ---- Sample venues (placeholders) ----
  const venue = (name: string, data: any) =>
    ensure('venues', { name: { equals: name } }, { name, _status: 'published', ...data })
  const v1 = await venue('Sample Seafront Theatre', {
    venueType: [venueTypes[0].id], capacity: 350, area: 'Seafront',
    address: { line1: '1 Example Esplanade', town: 'Bognor Regis', postcode: 'PO21 1AA' },
    description: lexical('Placeholder venue: replace with details from the BAM venue survey.'),
    facilities: [facilities[0].id, facilities[1].id, facilities[3].id, facilities[4].id],
    accessibilityFeatures: [access[0].id, access[1].id, access[2].id],
    parking: 'Pay and display car park nearby.', publicTransport: 'Short walk from Bognor Regis station.',
  })
  const v2 = await venue('Sample Town Centre Hall', {
    venueType: [venueTypes[2].id], capacity: 120, area: 'Town Centre',
    address: { line1: '10 Example Street', town: 'Bognor Regis', postcode: 'PO21 1BB' },
    description: lexical('Placeholder venue: replace with details from the BAM venue survey.'),
    facilities: [facilities[2].id, facilities[5].id], accessibilityFeatures: [access[0].id],
  })
  const v3 = await venue('Sample Arts Café', {
    venueType: [venueTypes[6].id, venueTypes[3].id], capacity: 40, area: 'Town Centre',
    address: { line1: '5 Example Arcade', town: 'Bognor Regis', postcode: 'PO21 1CC' },
    description: lexical('Placeholder venue: replace with details from the BAM venue survey.'),
    facilities: [facilities[4].id], accessibilityFeatures: [access[5].id],
  })

  // ---- Sample organisations (placeholders) ----
  const o1 = await ensure('organisations', { name: { equals: 'Sample Community Choir' } }, {
    name: 'Sample Community Choir', _status: 'published', organisationType: [orgTypes[1].id],
    shortDescription: 'Placeholder organisation for testing the directory.', activities: 'Weekly rehearsals, seasonal concerts.',
  })
  const o2 = await ensure('organisations', { name: { equals: 'Sample Heritage Society' } }, {
    name: 'Sample Heritage Society', _status: 'published', organisationType: [orgTypes[4].id],
    shortDescription: 'Placeholder organisation for testing the directory.', activities: 'Talks, guided walks, archive projects.',
  })

  // ---- Sample events ----
  const event = (title: string, data: any) =>
    ensure('events', { title: { equals: title } }, {
      title, status: 'published', description: lexical(`${title}: sample event for testing. Full details would go here.`), ...data,
    })
  await event('Sample Jazz Night', { categories: [cat('Music')], startDateTime: inDays(5), endDateTime: inDays(5, 22, 30), venue: v1.id, price: { priceText: '£10 / £8 concessions' }, featured: true, summary: 'An evening of live jazz on the seafront.' })
  await event('Sample Open Mic', {
    categories: [cat('Music'), cat('Community')], startDateTime: inDays(2, 20, 0), endDateTime: inDays(2, 23, 0), venue: v3.id, price: { isFree: true },
    summary: 'Weekly open mic: all welcome.', recurrence: { frequency: 'weekly', until: inDays(90) },
  })
  await event('Sample Choir Concert', { categories: [cat('Music'), cat('Family')], startDateTime: inDays(12, 15, 0), venue: v2.id, organisation: o1.id, price: { priceText: '£6, under-16s free' }, ageGroup: 'all', featured: true })
  await event('Sample Heritage Walk', { categories: [cat('Heritage')], startDateTime: inDays(9, 10, 30), endDateTime: inDays(9, 12, 0), organisation: o2.id, price: { isFree: true }, summary: 'A guided walk through old Bognor.', featured: true })
  await event('Sample Pop-up Exhibition', { categories: [cat('Arts')], startDateTime: inDays(20, 10, 0), endDateTime: inDays(20, 17, 0), venue: v3.id, price: { isFree: true } })
  await event('Sample Past Event (should be hidden)', { categories: [cat('Arts')], startDateTime: inDays(-10, 19, 0), venue: v2.id })

  // ---- News & pages ----
  await ensure('posts', { title: { equals: 'Welcome to the new BAM website' } }, {
    title: 'Welcome to the new BAM website', _status: 'published', category: newsCats[2].id, publishedAt: new Date().toISOString(),
    excerpt: 'Placeholder article: the first launch news post goes here.', content: lexical('Placeholder article content.'),
  })
  for (const [title, slug] of [['About BAM', 'about'], ['Membership', 'membership'], ['Contact', 'contact'], ['Privacy policy', 'privacy'], ['Cookie policy', 'cookies'], ['Accessibility statement', 'accessibility'], ['Submission guidelines', 'submission-guidelines']]) {
    await ensure('pages', { slug: { equals: slug } }, { title, slug, _status: 'published', intro: 'Placeholder page: BAM to supply the final copy.' })
  }

  payload.logger.info('✅ Seed complete')
  process.exit(0)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
