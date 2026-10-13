'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { londonToUtc, textToRichText } from '@/lib/datetime'
import { downloadFacebookImage, isFacebookImage } from '@/lib/facebookRead'
import { normaliseFacebookUrl } from '@/lib/facebookImport'
import { getAllowance } from '@/lib/membership'
import { requireMember } from '@/lib/memberAuth'
import { getPayloadClient } from '@/lib/site'

export type EventFormState = { message?: string | null; fieldErrors?: Record<string, string>; values?: Record<string, string | string[]> }

const str = (f: FormData, k: string, max = 5000) => String(f.get(k) ?? '').trim().slice(0, max)
const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

export async function submitEvent(_prev: EventFormState, form: FormData): Promise<EventFormState> {
  const me = await requireMember('/members/events/new')
  const payload = await getPayloadClient()
  const allowance = await getAllowance(payload, me.id)

  const keys = ['title', 'summary', 'description', 'startDate', 'startTime', 'endDate', 'endTime', 'frequency', 'until', 'venue', 'newVenueName', 'newVenueAddress', 'priceText', 'bookingUrl', 'bookingContact', 'accessibilityInfo', 'ageGroup', 'otherInfo', 'organisation', 'posterAlt', 'facebookUrl', 'posterUrl']
  const values: Record<string, string | string[]> = {}
  for (const k of keys) values[k] = str(form, k)
  values.categories = form.getAll('categories').map(String)
  for (const k of ['isFree', 'imageRights', 'featureRequested']) if (form.get(k) === 'on') values[k] = 'on'
  const v = values as Record<string, string>

  if (!allowance.canSubmit) {
    return {
      message:
        allowance.blockedReason === 'limit_reached'
          ? `You’ve used all ${allowance.limit} event listings for this membership year. Upgrade to Plus for unlimited events.`
          : 'Your membership doesn’t allow event submissions at the moment. Contact BAM if you think this is wrong.',
      values,
    }
  }

  const e: Record<string, string> = {}
  if (!v.title) e.title = 'Enter the name of your event'
  if (!v.description || v.description.length < 20) e.description = 'Describe your event in a few sentences, including everything on the poster'
  if (!(values.categories as string[]).length) e.categories = 'Choose at least one category'
  const start = londonToUtc(v.startDate, v.startTime || '00:00')
  if (!start) e.startDate = 'Enter the date and start time'
  else if (start.getTime() < Date.now() - 60 * 60 * 1000) e.startDate = 'The start date is in the past'
  let end = v.endTime ? londonToUtc(v.endDate || v.startDate, v.endTime) : null
  // Finishes after midnight (e.g. 21:00 – 02:00)
  if (start && end && end <= start && !v.endDate && Number(v.endTime.slice(0, 2)) < 6) end = new Date(end.getTime() + 24 * 60 * 60 * 1000)
  if (start && end && end <= start) e.endTime = 'The end time must be after the start time'
  if (!v.venue && !v.newVenueName) e.venue = 'Choose a venue, or enter the venue’s name if it isn’t listed'
  if (v.frequency && v.frequency !== 'none' && !v.until) e.until = 'Tell us when the repeats end'
  if (v.bookingUrl && !/^https?:\/\//i.test(v.bookingUrl)) e.bookingUrl = 'Web addresses should start with https://'

  const poster = form.get('poster')
  const hasPoster = poster instanceof File && poster.size > 0
  const fbPoster = !hasPoster && form.get('usePosterUrl') === 'on' && v.posterUrl && isFacebookImage(v.posterUrl) ? v.posterUrl : ''
  if (!fbPoster) values.usePosterUrl = 'off'
  if (fbPoster) {
    if (!v.posterAlt) e.posterAlt = 'Describe the image for people who can’t see it'
    if (v.imageRights !== 'on') e.imageRights = 'Confirm you have permission to use this image'
  }
  if (hasPoster) {
    if (!TYPES.includes(poster.type)) e.poster = 'The image must be a JPG, PNG or WebP file'
    else if (poster.size > MAX_BYTES) e.poster = 'The image is too large. Please use one under 5MB'
    if (!v.posterAlt) e.posterAlt = 'Describe the image for people who can’t see it'
    if (v.imageRights !== 'on') e.imageRights = 'Confirm you have permission to use this image'
  }
  if (Object.keys(e).length) return { message: 'Please fix the following', fieldErrors: e, values }

  const user = { ...allowance.member, collection: 'members' } as any
  try {
    let posterId: number | undefined
    if (hasPoster) {
      const file = poster as File
      const media = await payload.create({
        collection: 'media',
        user,
        overrideAccess: false,
        data: { alt: v.posterAlt },
        file: { data: Buffer.from(await file.arrayBuffer()), mimetype: file.type, name: file.name || 'poster.jpg', size: file.size },
      })
      posterId = media.id as number
    } else if (fbPoster) {
      const img = await downloadFacebookImage(fbPoster)
      if (img) {
        const media = await payload.create({
          collection: 'media',
          user,
          overrideAccess: false,
          data: { alt: v.posterAlt },
          file: { data: img.data, mimetype: img.mimetype, name: 'facebook-event.jpg', size: img.data.length },
        })
        posterId = media.id as number
      }
    }

    await payload.create({
      collection: 'events',
      user,
      overrideAccess: false,
      data: {
        title: v.title,
        summary: v.summary ? v.summary.slice(0, 200) : undefined,
        description: textToRichText(v.description) as any,
        poster: posterId,
        categories: (values.categories as string[]).map(Number).filter(Boolean),
        startDateTime: start!.toISOString(),
        endDateTime: end ? end.toISOString() : undefined,
        recurrence: {
          frequency: (v.frequency || 'none') as any,
          until: v.until ? londonToUtc(v.until, '23:59')?.toISOString() : undefined,
        },
        venue: v.venue ? Number(v.venue) : undefined,
        newVenue: v.venue ? undefined : { name: v.newVenueName, address: v.newVenueAddress },
        organisation: v.organisation ? Number(v.organisation) : undefined,
        price: { isFree: v.isFree === 'on', priceText: v.isFree === 'on' ? undefined : v.priceText || undefined },
        bookingUrl: v.bookingUrl || undefined,
        facebookUrl: normaliseFacebookUrl(v.facebookUrl) || undefined,
        bookingContact: v.bookingContact || undefined,
        accessibilityInfo: v.accessibilityInfo || undefined,
        ageGroup: (v.ageGroup || undefined) as any,
        otherInfo: v.otherInfo || undefined,
        imageRightsConfirmed: v.imageRights === 'on',
        featureRequested: v.featureRequested === 'on',
        status: 'pending',
      },
    })
  } catch (err: any) {
    payload.logger.error({ err, msg: 'Event submission failed' })
    const msg = err?.isPublic && err?.message ? err.message : 'Sorry, something went wrong sending your event. Please try again.'
    return { message: msg, values }
  }
  revalidatePath('/members')
  redirect('/members?submitted=1')
}
