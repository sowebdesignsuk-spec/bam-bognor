import type { Payload } from 'payload'
import { fetchFacebookPage, parseFacebookEvent, resolveFacebookUrl, type FacebookImport } from './facebookImport'

export type FacebookReadResult = FacebookImport & { duplicate?: { id: number; title: string; slug?: string | null; status?: string | null } }

/** Shared by the member form and the admin import: reads the link preview and pasted text against the site's lists. */
export async function readFacebookEventFor(payload: Payload, url: string, text: string, opts: { includeDrafts?: boolean } = {}): Promise<FacebookReadResult> {
  const fbUrl = url ? await resolveFacebookUrl(url) : null
  const [venues, organisations, categories, preview] = await Promise.all([
    payload.find({ collection: 'venues', limit: 1000, depth: 0, select: { name: true, _status: true } as any, overrideAccess: true }),
    payload.find({ collection: 'organisations', limit: 1000, depth: 0, select: { name: true, _status: true } as any, overrideAccess: true }),
    payload.find({ collection: 'event-categories', limit: 200, depth: 0, select: { name: true }, overrideAccess: true }),
    fbUrl && /\/events\/\d+/.test(fbUrl) ? fetchFacebookPage(fbUrl) : Promise.resolve({}),
  ])
  const pub = (docs: any[]) => docs.filter((d) => opts.includeDrafts || d._status === undefined || d._status === 'published').map((d) => ({ id: d.id as number, name: d.name as string }))
  const result: FacebookReadResult = parseFacebookEvent(
    { url: fbUrl ?? url, text, page: preview },
    { venues: pub(venues.docs as any[]), organisations: pub(organisations.docs as any[]), categories: categories.docs.map((d: any) => ({ id: d.id, name: d.name })) },
  )
  if (fbUrl) {
    const dup = await payload.find({ collection: 'events', where: { facebookUrl: { equals: fbUrl } }, limit: 1, depth: 0, overrideAccess: true })
    const d: any = dup.docs[0]
    if (d) result.duplicate = { id: d.id, title: d.title, slug: d.slug, status: d.status }
  }
  return result
}

/** Only pictures from Facebook's own image servers are fetched for posters. */
export const isFacebookImage = (u: string) => {
  try {
    const h = new URL(u).hostname
    return new URL(u).protocol === 'https:' && (/\.fbcdn\.net$/.test(h) || /\.facebook\.com$/.test(h))
  } catch {
    return false
  }
}

/** Downloads a Facebook picture (max 8MB) for use as the event poster. */
export async function downloadFacebookImage(u: string): Promise<{ data: Buffer; mimetype: string } | null> {
  if (!isFacebookImage(u)) return null
  try {
    const res = await fetch(u, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36',
        Accept: 'image/avif,image/webp,image/jpeg,image/png,image/*;q=0.8',
        Referer: 'https://www.facebook.com/',
      },
    })
    const type = (res.headers.get('content-type') || '').split(';')[0]
    if (!res.ok || !['image/jpeg', 'image/png', 'image/webp'].includes(type)) return null
    const data = Buffer.from(await res.arrayBuffer())
    return data.length < 1000 || data.length > 8 * 1024 * 1024 ? null : { data, mimetype: type }
  } catch {
    return null
  }
}
