import type { Payload } from 'payload'

/**
 * The "home" page drives the homepage banner, section headings, extra sections and SEO.
 * Created with today's wording so nothing changes on the site until BAM edits it.
 */
export async function ensureHomePage(payload: Payload, req?: any): Promise<void> {
  const existing = await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0, overrideAccess: true, draft: true, req })
  if (existing.docs[0]) return
  await payload.create({
    collection: 'pages',
    overrideAccess: true,
    req,
    context: { skipNotifications: true },
    data: {
      title: 'Arts, music, heritage & community in Bognor Regis',
      slug: 'home',
      pageName: 'Homepage',
      tagline: "what's on in bognor",
      intro: "Bognor Arts & Music brings together the town's artists, musicians, venues and community groups, so there's always something on.",
      showSearch: true,
      heroButtons: [
        { label: 'Join BAM', url: '/membership', style: 'primary' },
        { label: 'Submit an event', url: '/members', style: 'ghost' },
      ],
      home: {
        showComingUp: true,
        comingUpHeading: 'Coming up',
        customSectionsPosition: 'afterEvents',
        showExplore: true,
        exploreHeading: 'Explore BAM',
        exploreTagline: 'wish you were here!',
        showNews: true,
        newsHeading: 'Latest news',
        showNewsletter: true,
      },
      meta: {
        title: 'Bognor Arts & Music (BAM): what’s on in Bognor Regis',
        description: 'Gigs, exhibitions, theatre, heritage walks and community events in Bognor Regis, plus local venues and arts organisations.',
      },
      _status: 'published',
    } as any,
  })
}
