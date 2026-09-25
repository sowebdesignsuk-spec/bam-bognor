'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { textToRichText } from './datetime'
import { canManage, LISTING_COLLECTION, type ListingType } from './listings'
import { getViewer } from './memberAuth'
import { getPayloadClient } from './site'
import type { ListingFormState } from './listingActions'

const str = (f: FormData, k: string, max = 5000) => String(f.get(k) ?? '').trim().slice(0, max)
const TYPES = ['image/jpeg', 'image/png', 'image/webp']
const PLATFORMS = ['Facebook', 'Instagram', 'X / Twitter', 'TikTok', 'YouTube', 'LinkedIn', 'Bandcamp', 'SoundCloud', 'Spotify', 'Other']
const ids = (f: FormData, k: string) => f.getAll(k).map(Number).filter(Boolean)

/** Saves a manager's changes to their venue or organisation. Live straight away once BAM has approved the listing. */
export async function saveListing(_prev: ListingFormState, form: FormData): Promise<ListingFormState> {
  const viewer = await getViewer()
  if (viewer.kind !== 'member') return { message: 'Please sign in again.' }
  const type = str(form, 'type') as ListingType
  const id = Number(form.get('id'))
  if (!(type === 'venue' || type === 'organisation') || !id) return { message: 'Something went wrong.' }

  const v: Record<string, any> = {}
  for (const k of ['name', 'shortDescription', 'about', 'description', 'activities', 'contactName', 'contactEmail', 'contactPhone', 'website', 'line1', 'line2', 'town', 'postcode', 'area', 'capacity', 'performanceFacilities', 'accessibilityNotes', 'parking', 'publicTransport', 'otherInfo', 'logoAlt']) v[k] = str(form, k)
  v.types = form.getAll('types').map(String)
  v.facilities = form.getAll('facilities').map(String)
  v.access = form.getAll('access').map(String)
  const socials = [0, 1, 2, 3, 4].map((i) => ({ platform: str(form, `socialPlatform${i}`), url: str(form, `socialUrl${i}`, 300) })).filter((x) => x.url)
  v.socials = socials

  const e: Record<string, string> = {}
  if (!v.name) e.name = 'Enter the name'
  if (v.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.contactEmail)) e.contactEmail = 'Enter a valid email address'
  if (v.website && !/^https?:\/\//i.test(v.website)) e.website = 'Web addresses should start with https://'
  if (v.capacity && (!/^\d+$/.test(v.capacity) || Number(v.capacity) > 100000)) e.capacity = 'Capacity should be a number, e.g. 120'
  socials.forEach((s, i) => {
    if (!/^https?:\/\//i.test(s.url)) e[`socialUrl${i}`] = 'Social links should start with https://'
    if (!PLATFORMS.includes(s.platform)) s.platform = 'Other'
  })
  const files = form.getAll('newPhotos').filter((f): f is File => f instanceof File && f.size > 0)
  if (files.length > 8) e.newPhotos = 'Please add up to 8 photos at a time'
  if (files.some((f) => !TYPES.includes(f.type))) e.newPhotos = 'Photos must be JPG, PNG or WebP images'
  const logo = form.get('logo')
  const hasLogo = logo instanceof File && logo.size > 0
  if (hasLogo && !TYPES.includes(logo.type)) e.logo = 'The logo must be a JPG, PNG or WebP image'
  if (Object.keys(e).length) return { message: 'Please fix the following', fieldErrors: e, values: v }

  const payload = await getPayloadClient()
  if (!(await canManage(payload, viewer.member.id, type, id))) return { message: 'You don’t manage this listing.', values: v }
  const user = { ...viewer.member, collection: 'members' } as any
  const upload = async (f: File, alt: string) =>
    (
      await payload.create({
        collection: 'media',
        user,
        overrideAccess: false,
        data: { alt },
        file: { data: Buffer.from(await f.arrayBuffer()), mimetype: f.type, name: f.name || 'photo.jpg', size: f.size },
      })
    ).id as number

  try {
    const newIds: number[] = []
    for (const f of files) newIds.push(await upload(f, `${v.name} photo`))
    const photos = [...ids(form, 'keepPhotos'), ...newIds]
    const common = {
      name: v.name,
      website: v.website || null,
      socials,
      contact: { name: v.contactName || null, email: v.contactEmail || null, phone: v.contactPhone || null },
    }
    const data =
      type === 'venue'
        ? {
            ...common,
            venueType: v.types.map(Number).filter(Boolean),
            description: v.description ? textToRichText(v.description) : null,
            images: photos,
            capacity: v.capacity ? Number(v.capacity) : null,
            address: { line1: v.line1 || null, line2: v.line2 || null, town: v.town || 'Bognor Regis', postcode: v.postcode || null },
            area: v.area || null,
            facilities: v.facilities.map(Number).filter(Boolean),
            performanceFacilities: v.performanceFacilities || null,
            accessibilityFeatures: v.access.map(Number).filter(Boolean),
            accessibilityNotes: v.accessibilityNotes || null,
            parking: v.parking || null,
            publicTransport: v.publicTransport || null,
            otherInfo: v.otherInfo || null,
          }
        : {
            ...common,
            organisationType: v.types.map(Number).filter(Boolean),
            shortDescription: v.shortDescription.slice(0, 300) || null,
            about: v.about ? textToRichText(v.about) : null,
            activities: v.activities || null,
            gallery: photos,
            ...(hasLogo ? { logo: await upload(logo as File, v.logoAlt || `${v.name} logo`) } : {}),
          }
    const coll = LISTING_COLLECTION[type]
    const current: any = await payload.findByID({ collection: coll, id, depth: 0, overrideAccess: true })
    await payload.update({ collection: coll, id, user, overrideAccess: false, draft: current._status !== 'published', data: data as any })
    revalidatePath(`/members/listing/${type}/${id}`)
    revalidatePath(`/${type === 'venue' ? 'venues' : 'organisations'}`)
  } catch (err: any) {
    payload.logger.error({ err, msg: 'Listing update failed' })
    return { message: 'Sorry, we couldn’t save your changes. Please try again.', values: v }
  }
  redirect(`/members/listing/${type}/${id}?saved=1`)
}
