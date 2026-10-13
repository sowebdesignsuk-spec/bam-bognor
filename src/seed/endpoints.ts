import type { Endpoint } from 'payload'
import { isAdminUser } from '../access'
import { revalidatePaths } from '../lib/revalidate'
import { removeSampleContent, seedDatabase } from './seed'
import { importVenueList, importVenuePhotos } from './venueList'
import { geocodeAllVenues } from '../lib/geocode'

const REVALIDATE = ['/', '/whats-on', '/venues', '/organisations', '/news', '/sitemap.xml']

/** POST /api/sample-content: load sample content (administrators only). */
export const loadSampleContent: Endpoint = {
  path: '/sample-content',
  method: 'post',
  handler: async (req) => {
    if (!isAdminUser(req.user)) return Response.json({ error: 'Administrators only' }, { status: 403 })
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host')
    const proto = req.headers.get('x-forwarded-proto') || 'https'
    const result = await seedDatabase(req.payload, { baseUrl: host ? `${proto}://${host}` : process.env.NEXT_PUBLIC_SITE_URL })
    await revalidatePaths(req.payload, REVALIDATE)
    return Response.json({ ok: true, ...result })
  },
}

/** DELETE /api/sample-content: remove only the sample records (administrators only). */
export const deleteSampleContent: Endpoint = {
  path: '/sample-content',
  method: 'delete',
  handler: async (req) => {
    if (!isAdminUser(req.user)) return Response.json({ error: 'Administrators only' }, { status: 403 })
    const result = await removeSampleContent(req.payload)
    await revalidatePaths(req.payload, REVALIDATE)
    return Response.json({ ok: true, ...result })
  },
}

/** POST /api/venue-list: import BAM's venue spreadsheet as draft venues (administrators only). */
export const importVenues: Endpoint = {
  path: '/venue-list',
  method: 'post',
  handler: async (req) => {
    if (!isAdminUser(req.user)) return Response.json({ error: 'Administrators only' }, { status: 403 })
    const result = await importVenueList(req.payload)
    return Response.json({ ok: true, ...result })
  },
}

/** POST /api/venue-photos: add openly licensed photos to imported venues that have none (administrators only). */
export const importPhotos: Endpoint = {
  path: '/venue-photos',
  method: 'post',
  handler: async (req) => {
    if (!isAdminUser(req.user)) return Response.json({ error: 'Administrators only' }, { status: 403 })
    const result = await importVenuePhotos(req.payload)
    return Response.json({ ok: true, ...result })
  },
}

/** POST /api/venue-map: find map positions for venues from their postcodes (administrators only). */
export const geocodeVenues: Endpoint = {
  path: '/venue-map',
  method: 'post',
  handler: async (req) => {
    if (!isAdminUser(req.user)) return Response.json({ error: 'Administrators only' }, { status: 403 })
    const result = await geocodeAllVenues(req.payload)
    await revalidatePaths(req.payload, ['/venues'])
    return Response.json({ ok: true, ...result })
  },
}
