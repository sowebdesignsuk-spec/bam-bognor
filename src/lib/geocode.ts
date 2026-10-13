import type { Payload } from 'payload'

/**
 * Map positions from UK postcodes, using postcodes.io (free, open data from the ONS / Ordnance Survey, no key needed).
 */
const clean = (p?: string | null) => (p || '').toUpperCase().replace(/\s+/g, '').trim()

export async function lookupPostcodes(postcodes: string[]): Promise<Record<string, { lat: number; lng: number }>> {
  const list = [...new Set(postcodes.map(clean).filter((p) => /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(p)))]
  const out: Record<string, { lat: number; lng: number }> = {}
  for (let i = 0; i < list.length; i += 100) {
    try {
      const ctrl = new AbortController()
      const t = setTimeout(() => ctrl.abort(), 8000)
      const res = await fetch('https://api.postcodes.io/postcodes', {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postcodes: list.slice(i, i + 100) }),
      })
      clearTimeout(t)
      if (!res.ok) continue
      const json = await res.json()
      for (const r of json.result ?? []) if (r?.result?.latitude) out[clean(r.query)] = { lat: r.result.latitude, lng: r.result.longitude }
    } catch {
      /* the map position can be added later */
    }
  }
  return out
}

/** Venues hook: when the postcode is new or changed (and no position was typed in), look up the map position. */
export const geocodeVenue = async ({ data, originalDoc }: { data: any; originalDoc?: any }) => {
  const postcode = data?.address?.postcode ?? originalDoc?.address?.postcode
  if (!postcode) return data
  const changed = clean(postcode) !== clean(originalDoc?.address?.postcode)
  const typed = data?.geo?.lat != null && (data.geo.lat !== originalDoc?.geo?.lat || data.geo.lng !== originalDoc?.geo?.lng)
  const hasGeo = (data?.geo?.lat ?? originalDoc?.geo?.lat) != null
  if (typed || (!changed && hasGeo)) return data
  const found = (await lookupPostcodes([postcode]))[clean(postcode)]
  if (found) data.geo = { lat: found.lat, lng: found.lng }
  return data
}

/** Fills in map positions for every venue that has a postcode but no position yet. */
export async function geocodeAllVenues(payload: Payload): Promise<{ updated: number; notFound: string[] }> {
  const res = await payload.find({ collection: 'venues', limit: 1000, depth: 0, draft: true, overrideAccess: true })
  const todo = res.docs.filter((v: any) => v.address?.postcode && (v.geo?.lat == null || v.geo?.lng == null))
  const found = await lookupPostcodes(todo.map((v: any) => v.address.postcode))
  let updated = 0
  const notFound: string[] = []
  for (const v of todo as any[]) {
    const g = found[clean(v.address.postcode)]
    if (!g) {
      notFound.push(v.name)
      continue
    }
    await payload.update({ collection: 'venues', id: v.id, draft: v._status !== 'published', overrideAccess: true, context: { skipNotifications: true }, data: { geo: g } as any })
    updated++
  }
  return { updated, notFound }
}
