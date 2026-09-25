import type { Endpoint, Payload } from 'payload'

const month = (d = new Date()) => d.toISOString().slice(0, 7)
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse/i

/** POST /api/listing-view { type, id }: counts a page view for a venue or organisation (for managers' stats). */
export const listingViewEndpoint: Endpoint = {
  path: '/listing-view',
  method: 'post',
  handler: async (req) => {
    try {
      if (BOT.test(req.headers.get('user-agent') || '')) return Response.json({ ok: true })
      const body = (await req.json?.()) as { type?: string; id?: number }
      const type = body?.type
      const id = Number(body?.id)
      if (!(type === 'venue' || type === 'organisation') || !id) return Response.json({ ok: false }, { status: 400 })
      const m = month()
      const { payload } = req
      const found = await payload.find({
        collection: 'listing-views',
        where: { and: [{ listingType: { equals: type } }, { listingId: { equals: id } }, { month: { equals: m } }] },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      if (found.docs[0]) {
        await payload.update({ collection: 'listing-views', id: found.docs[0].id, overrideAccess: true, data: { count: (found.docs[0].count ?? 0) + 1 } })
      } else {
        await payload.create({ collection: 'listing-views', overrideAccess: true, data: { listingType: type, listingId: id, month: m, count: 1 } }).catch(() => null)
      }
      return Response.json({ ok: true })
    } catch {
      return Response.json({ ok: false }, { status: 200 })
    }
  },
}

export async function getListingViews(payload: Payload, type: 'venue' | 'organisation', id: number | string) {
  const now = new Date()
  const last = new Date(now.getFullYear(), now.getMonth() - 1, 15)
  const { docs } = await payload.find({
    collection: 'listing-views',
    where: { and: [{ listingType: { equals: type } }, { listingId: { equals: Number(id) } }, { month: { in: [month(now), month(last)] } }] },
    limit: 2,
    depth: 0,
    overrideAccess: true,
  })
  const get = (m: string) => docs.find((d: any) => d.month === m)?.count ?? 0
  return { thisMonth: get(month(now)), lastMonth: get(month(last)) }
}
