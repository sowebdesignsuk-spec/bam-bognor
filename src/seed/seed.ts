/**
 * Sample ("dummy") content so the site can be demonstrated before real content exists.
 * All names are fictional. Every sample record is listed here, so `removeSampleContent`
 * can delete exactly these records later and leave real content alone.
 *
 * Categories, venue types, facilities etc. and the membership tiers are *starter data*:
 * they are created if missing but never removed.
 */
import type { Payload } from 'payload'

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

const SAMPLE_NOTE = 'This is a sample listing used to demonstrate the website.'

/** Alt text for each sample illustration (original artwork in public/sample, see scripts/generate-sample-images.py). */
export const SAMPLE_IMAGES: Record<string, string> = {
  'jazz-pier': 'Illustration of a pier at night under a full moon, with music notes in the sky',
  'open-mic': 'Illustration of a microphone on stage in a spotlight',
  choir: 'Illustration of a choir singing in two rows',
  'heritage-walk': 'Illustration of colourful seafront buildings beside the sea',
  exhibition: 'Illustration of seaside paintings hanging in a gallery',
  theatre: 'Illustration of a lighthouse on a theatre stage between red curtains',
  'family-art': 'Illustration of a paint palette and brush surrounded by colourful paint splodges',
  folk: 'Illustration of an acoustic guitar on a pub stage under fairy lights',
  brass: 'Illustration of a brass band playing in a park bandstand on a sunny day',
  talk: 'Illustration of historic seafront buildings at sunset',
  jam: 'Illustration of piano keys with colourful music notes',
  welcome: 'Illustration of a sunny beach with seagulls',
  venue: 'Illustration of a venue building with a map pin',
}

/** Loads a sample image from disk (local) or from the site itself (Vercel, where /public is served by the CDN). */
async function loadSampleImage(key: string, baseUrl?: string): Promise<Buffer | null> {
  try {
    const fs = await import('fs/promises')
    const path = await import('path')
    return await fs.readFile(path.join(process.cwd(), 'public', 'sample', `${key}.jpg`))
  } catch {
    if (!baseUrl) return null
    try {
      const res = await fetch(`${baseUrl}/sample/${key}.jpg`)
      return res.ok ? Buffer.from(await res.arrayBuffer()) : null
    } catch {
      return null
    }
  }
}

/* ---------------- starter data (kept) ---------------- */
const STARTER = {
  'event-categories': ['Music', 'Arts', 'Theatre', 'Heritage', 'Community', 'Family'],
  'venue-types': ['Theatre', 'Pub / Bar', 'Church / Hall', 'Gallery', 'Community Centre', 'Outdoor Space', 'Café'],
  facilities: ['Stage', 'PA system', 'Piano', 'Stage lighting', 'Bar', 'Kitchen', 'Green room', 'Projector'],
  'accessibility-features': ['Step-free access', 'Accessible toilet', 'Hearing loop', 'Wheelchair spaces', 'Accessible parking', 'Assistance dogs welcome'],
  'organisation-types': ['Band / Ensemble', 'Choir', 'Theatre Company', 'Arts Group', 'Heritage Society', 'Community Group', 'Promoter'],
  'news-categories': ['News', 'Interviews', 'Announcements', 'Community Stories', 'Project Updates', 'Calls for Participation'],
} as const

/* ---------------- sample content (removable) ---------------- */
export const SAMPLE_VENUES = [
  { key: 'pier', image: 'jazz-pier', name: 'The Pier Pavilion', type: 'Theatre', capacity: 320, area: 'Seafront', line1: '1 Promenade Walk', postcode: 'PO21 1AA',
    facilities: ['Stage', 'PA system', 'Stage lighting', 'Bar', 'Green room'], access: ['Step-free access', 'Accessible toilet', 'Hearing loop', 'Wheelchair spaces'],
    parking: 'Pay and display car park 200m along the seafront.', transport: '10-minute walk from Bognor Regis station.' },
  { key: 'hall', image: 'venue', name: 'St Clement’s Hall', type: 'Church / Hall', capacity: 140, area: 'Town Centre', line1: '12 Chapel Street', postcode: 'PO21 1BB',
    facilities: ['Piano', 'Kitchen', 'Projector'], access: ['Step-free access', 'Accessible toilet'],
    parking: 'On-street parking nearby.', transport: 'Bus stops on the High Street, 2 minutes away.' },
  { key: 'cafe', image: 'exhibition', name: 'Driftwood Arts Café', type: 'Café', capacity: 45, area: 'Town Centre', line1: '5 Arcade Lane', postcode: 'PO21 1CC',
    facilities: ['Bar', 'PA system'], access: ['Assistance dogs welcome'], parking: 'Town centre car parks.', transport: '5-minute walk from the station.' },
  { key: 'anchor', image: 'folk', name: 'The Anchor Inn', type: 'Pub / Bar', capacity: 90, area: 'Felpham', line1: '40 Harbour Road', postcode: 'PO22 7AA',
    facilities: ['Stage', 'PA system', 'Bar'], access: ['Step-free access'], parking: 'Small car park at the rear.', transport: 'Bus route 700 stops outside.' },
  { key: 'gardens', image: 'brass', name: 'Hotham Green Bandstand', type: 'Outdoor Space', capacity: 500, area: 'Town Centre', line1: 'Hotham Green', postcode: 'PO21 1DD',
    facilities: ['Stage'], access: ['Step-free access', 'Wheelchair spaces', 'Accessible parking'], parking: 'Blue badge bays at the park entrance.', transport: 'Short walk from the town centre.' },
]

export const SAMPLE_ORGS = [
  { key: 'choir', name: 'Seaside Voices Community Choir', type: 'Choir', short: 'A friendly, non-auditioned community choir singing everything from folk to pop.', activities: 'Weekly rehearsals on Tuesdays, seasonal concerts, charity singalongs.' },
  { key: 'heritage', name: 'Old Bognor History Society', type: 'Heritage Society', short: 'Exploring and sharing the history of Bognor Regis and its people.', activities: 'Monthly talks, guided heritage walks, archive digitisation.' },
  { key: 'theatre', name: 'Tidewater Players', type: 'Theatre Company', short: 'Amateur theatre company staging two productions a year.', activities: 'Plays, pantomime, youth drama workshops.' },
  { key: 'jazz', name: 'Promenade Jazz Collective', type: 'Band / Ensemble', short: 'Local jazz musicians running regular gigs and jam sessions.', activities: 'Monthly jazz nights, open jam sessions, school workshops.' },
]

type SampleEvent = { image: string; title: string; cats: string[]; start: [number, number, number]; end?: [number, number, number]; venue?: string; org?: string; price: { isFree?: boolean; priceText?: string }; summary: string; featured?: boolean; age?: string; weekly?: number }
export const SAMPLE_EVENTS: SampleEvent[] = [
  { image: 'jazz-pier', title: 'Jazz on the Pier', cats: ['Music'], start: [5, 19, 30], end: [5, 22, 30], venue: 'pier', org: 'jazz', price: { priceText: '£12 / £10 concessions' }, summary: 'An evening of swinging standards and new tunes by the sea.', featured: true },
  { image: 'open-mic', title: 'Open Mic at Driftwood', cats: ['Music', 'Community'], start: [2, 20, 0], end: [2, 23, 0], venue: 'cafe', price: { isFree: true }, summary: 'Weekly open mic: musicians, poets and comedians all welcome.', weekly: 90 },
  { image: 'choir', title: 'Seaside Voices Autumn Concert', cats: ['Music', 'Family'], start: [12, 15, 0], end: [12, 17, 0], venue: 'hall', org: 'choir', price: { priceText: '£6, under-16s free' }, summary: 'Songs for autumn from our community choir, with tea and cake.', age: 'all', featured: true },
  { image: 'heritage-walk', title: 'Hidden Bognor Heritage Walk', cats: ['Heritage'], start: [9, 10, 30], end: [9, 12, 0], org: 'heritage', price: { isFree: true }, summary: 'A guided stroll through the stories behind the seafront.', featured: true },
  { image: 'exhibition', title: 'Coastlines: Pop-up Exhibition', cats: ['Arts'], start: [20, 10, 0], end: [20, 17, 0], venue: 'cafe', price: { isFree: true }, summary: 'Paintings and prints of the Sussex coast by local artists.' },
  { image: 'theatre', title: 'Tidewater Players: The Lighthouse Keeper', cats: ['Theatre'], start: [16, 19, 30], end: [16, 22, 0], venue: 'pier', org: 'theatre', price: { priceText: '£14' }, summary: 'A new comedy-drama about the last keeper of a Sussex lighthouse.', age: '12' },
  { image: 'family-art', title: 'Family Art Morning', cats: ['Arts', 'Family'], start: [6, 10, 0], end: [6, 12, 0], venue: 'hall', price: { priceText: '£3 per child' }, summary: 'Messy painting and collage for children aged 4–11 and their grown-ups.', age: 'family' },
  { image: 'folk', title: 'Folk Session at The Anchor', cats: ['Music'], start: [4, 20, 0], end: [4, 23, 0], venue: 'anchor', price: { isFree: true }, summary: 'Bring an instrument or just come and listen.', weekly: 60 },
  { image: 'brass', title: 'Bandstand Brass Afternoon', cats: ['Music', 'Community'], start: [13, 14, 0], end: [13, 16, 0], venue: 'gardens', price: { isFree: true }, summary: 'Brass band favourites on Hotham Green. Bring a picnic.' },
  { image: 'talk', title: 'Talk: Bognor Before the Pier', cats: ['Heritage', 'Community'], start: [23, 19, 0], end: [23, 20, 30], venue: 'hall', org: 'heritage', price: { priceText: '£4, members free' }, summary: 'An illustrated talk on Bognor’s early days as a seaside resort.' },
  { image: 'jam', title: 'Jazz Jam Session', cats: ['Music'], start: [27, 20, 0], end: [27, 23, 0], venue: 'anchor', org: 'jazz', price: { isFree: true }, summary: 'Open jam with a house rhythm section. All levels welcome.' },
  { image: 'exhibition', title: 'Sample Past Event', cats: ['Arts'], start: [-10, 19, 0], venue: 'hall', price: { isFree: true }, summary: 'This event has finished and should not appear in listings.' },
]

export const SAMPLE_POSTS = [
  { image: 'welcome', title: 'Welcome to the new BAM website', cat: 'Announcements', excerpt: 'Everything happening in Bognor’s arts, music and community scene, in one place.' },
  { image: 'exhibition', title: 'Call for artists: Coastlines exhibition', cat: 'Calls for Participation', excerpt: 'We’re looking for local artists to take part in our autumn pop-up exhibition.' },
  { image: 'jazz-pier', title: 'Meet the Promenade Jazz Collective', cat: 'Interviews', excerpt: 'We chat to the musicians bringing live jazz back to the seafront.' },
  { image: 'venue', title: 'Venue survey: help us map Bognor’s spaces', cat: 'Project Updates', excerpt: 'Run a venue? Tell us about it so we can build the directory.' },
]

export const STARTER_PAGES: [string, string][] = [
  ['About BAM', 'about'], ['Membership', 'membership'], ['Contact', 'contact'], ['Privacy policy', 'privacy'],
  ['Cookie policy', 'cookies'], ['Accessibility statement', 'accessibility'], ['Submission guidelines', 'submission-guidelines'],
]

export async function seedDatabase(
  payload: Payload,
  opts: { baseUrl?: string } = {},
): Promise<{ created: number; images: number; imageError?: string }> {
  const ctx = { skipNotifications: true }
  let created = 0
  let images = 0
  let imageError: string | undefined

  // One media record per sample illustration (file name prefixed "sample-" so it can be removed later).
  const mediaIds: Record<string, number> = {}
  const mediaFor = async (key: string): Promise<number | undefined> => {
    if (imageError) return undefined
    if (mediaIds[key]) return mediaIds[key]
    const filename = `sample-${key}.jpg`
    const existing = await payload.find({ collection: 'media', where: { filename: { like: `sample-${key}` } }, limit: 1, depth: 0, overrideAccess: true })
    if (existing.docs[0]) return (mediaIds[key] = existing.docs[0].id as number)
    const data = await loadSampleImage(key, opts.baseUrl)
    if (!data) {
      imageError = 'Sample images could not be read.'
      return undefined
    }
    try {
      const doc = await payload.create({
        collection: 'media',
        data: { alt: SAMPLE_IMAGES[key] ?? 'Sample illustration' },
        file: { data, mimetype: 'image/jpeg', name: filename, size: data.length },
        overrideAccess: true,
        context: ctx,
      })
      images++
      return (mediaIds[key] = doc.id as number)
    } catch (err: any) {
      imageError = `Images could not be uploaded (${err?.message ?? 'unknown error'}). Is image storage connected in Vercel?`
      payload.logger.error({ err, msg: 'Sample image upload failed' })
      return undefined
    }
  }

  async function ensure(collection: any, where: any, data: any): Promise<any> {
    const found = await payload.find({ collection, where, limit: 1, depth: 0, overrideAccess: true })
    if (found.docs[0]) return found.docs[0]
    created++
    return payload.create({ collection, data, overrideAccess: true, context: ctx })
  }

  // Starter lists
  const ids: Record<string, Record<string, number>> = {}
  for (const [collection, names] of Object.entries(STARTER)) {
    ids[collection] = {}
    for (const name of names) ids[collection][name] = (await ensure(collection, { name: { equals: name } }, { name })).id
  }
  const id = (c: keyof typeof STARTER, n: string) => ids[c][n]

  // Membership tiers (placeholders until BAM decides names/prices/benefits)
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

  // Venues
  const venueIds: Record<string, number> = {}
  for (const v of SAMPLE_VENUES) {
    const venueImg = await mediaFor(v.image)
    const venueDoc = await ensure('venues', { name: { equals: v.name } }, {
      images: venueImg ? [venueImg] : undefined,
      name: v.name, _status: 'published', venueType: [id('venue-types', v.type)], capacity: v.capacity, area: v.area,
      address: { line1: v.line1, town: 'Bognor Regis', postcode: v.postcode },
      description: lexical(`${v.name} is ${/^[aeiou]/i.test(v.type) ? 'an' : 'a'} ${v.type.toLowerCase()} in ${v.area === 'Felpham' ? 'Felpham' : `Bognor Regis (${v.area.toLowerCase()})`}.`, SAMPLE_NOTE),
      facilities: v.facilities.map((f) => id('facilities', f)),
      accessibilityFeatures: v.access.map((a) => id('accessibility-features', a)),
      parking: v.parking, publicTransport: v.transport,
    })
    venueIds[v.key] = venueDoc.id
    if (venueImg && !(venueDoc.images ?? []).length) {
      await payload.update({ collection: 'venues', id: venueDoc.id, data: { images: [venueImg], _status: 'published' } as any, overrideAccess: true, context: ctx })
    }
  }

  // Organisations
  const orgIds: Record<string, number> = {}
  for (const o of SAMPLE_ORGS) {
    orgIds[o.key] = (await ensure('organisations', { name: { equals: o.name } }, {
      name: o.name, _status: 'published', organisationType: [id('organisation-types', o.type)],
      shortDescription: o.short, activities: o.activities, about: lexical(o.short, SAMPLE_NOTE),
    })).id
  }

  // Events
  for (const e of SAMPLE_EVENTS) {
    const poster = await mediaFor(e.image)
    const ev = await ensure('events', { title: { equals: e.title } }, {
      poster,
      title: e.title, status: 'published', summary: e.summary, featured: Boolean(e.featured),
      description: lexical(e.summary, SAMPLE_NOTE),
      categories: e.cats.map((c) => id('event-categories', c)),
      startDateTime: inDays(...e.start), endDateTime: e.end ? inDays(...e.end) : undefined,
      venue: e.venue ? venueIds[e.venue] : undefined, organisation: e.org ? orgIds[e.org] : undefined,
      price: e.price, ageGroup: e.age,
      recurrence: e.weekly ? { frequency: 'weekly', until: inDays(e.weekly) } : undefined,
    })
    // Sample events loaded before images existed: add the picture now.
    if (poster && !ev.poster) {
      await payload.update({ collection: 'events', id: ev.id, data: { poster }, overrideAccess: true, context: ctx })
    }
  }

  // News
  for (const [i, p] of SAMPLE_POSTS.entries()) {
    const heroImage = await mediaFor(p.image)
    const post = await ensure('posts', { title: { equals: p.title } }, {
      heroImage,
      title: p.title, _status: 'published', category: id('news-categories', p.cat),
      publishedAt: inDays(-i * 4, 9, 0), excerpt: p.excerpt, content: lexical(p.excerpt, SAMPLE_NOTE),
    })
    if (heroImage && !post.heroImage) {
      await payload.update({ collection: 'posts', id: post.id, data: { heroImage }, overrideAccess: true, context: ctx })
    }
  }

  // Starter pages (kept: BAM edits these into the real pages)
  for (const [title, slug] of STARTER_PAGES) {
    await ensure('pages', { slug: { equals: slug } }, { title, slug, _status: 'published', intro: 'Placeholder page: BAM to supply the final copy.' })
  }

  return { created, images, imageError }
}

/** Deletes only the sample venues, organisations, events and news listed above. */
export async function removeSampleContent(payload: Payload): Promise<{ deleted: number }> {
  let deleted = 0
  const del = async (collection: any, field: string, values: string[]) => {
    const res = await payload.delete({ collection, where: { [field]: { in: values } }, overrideAccess: true, context: { skipNotifications: true } })
    deleted += res.docs.length
  }
  await del('events', 'title', SAMPLE_EVENTS.map((e) => e.title))
  await del('posts', 'title', SAMPLE_POSTS.map((p) => p.title))
  await del('organisations', 'name', SAMPLE_ORGS.map((o) => o.name))
  await del('venues', 'name', SAMPLE_VENUES.map((v) => v.name))
  const media = await payload.delete({ collection: 'media', where: { filename: { like: 'sample-' } }, overrideAccess: true })
  deleted += media.docs.length
  return { deleted }
}
