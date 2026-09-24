import type { MetadataRoute } from 'next'
import { getPayloadClient } from '@/lib/site'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const payload = await getPayloadClient()
  const opts = { limit: 1000, depth: 0, overrideAccess: false, select: { slug: true, updatedAt: true } } as const
  const [events, venues, orgs, posts, pages] = await Promise.all([
    payload.find({ collection: 'events', ...opts, where: { listUntil: { greater_than_equal: new Date().toISOString() } } }),
    payload.find({ collection: 'venues', ...opts }),
    payload.find({ collection: 'organisations', ...opts }),
    payload.find({ collection: 'posts', ...opts }),
    payload.find({ collection: 'pages', ...opts }),
  ])
  const map = (docs: any[], prefix: string) => docs.map((d) => ({ url: `${base}${prefix}/${d.slug}`, lastModified: d.updatedAt }))
  return [
    ...['', '/whats-on', '/venues', '/organisations', '/news'].map((p) => ({ url: `${base}${p}` })),
    ...map(events.docs, '/whats-on'),
    ...map(venues.docs, '/venues'),
    ...map(orgs.docs, '/organisations'),
    ...map(posts.docs, '/news'),
    ...map(pages.docs, ''),
  ]
}
