'use server'
import { revalidatePath } from 'next/cache'
import { textToRichText } from '@/lib/datetime'
import { requireMember } from '@/lib/memberAuth'
import { getPayloadClient } from '@/lib/site'

export type OrgFormState = { message?: string | null; ok?: string | null; fieldErrors?: Record<string, string>; values?: Record<string, any> }

const str = (f: FormData, k: string, max = 5000) => String(f.get(k) ?? '').trim().slice(0, max)
const TYPES = ['image/jpeg', 'image/png', 'image/webp']
const PLATFORMS = ['Facebook', 'Instagram', 'X / Twitter', 'TikTok', 'YouTube', 'LinkedIn', 'Bandcamp', 'SoundCloud', 'Spotify', 'Other']

export async function saveOrganisation(_prev: OrgFormState, form: FormData): Promise<OrgFormState> {
  const me = await requireMember('/members')
  const id = Number(form.get('id'))
  const values: Record<string, any> = {}
  for (const k of ['name', 'shortDescription', 'about', 'activities', 'contactName', 'contactEmail', 'contactPhone', 'website', 'logoAlt']) values[k] = str(form, k)
  values.types = form.getAll('types').map(String)
  const socials = PLATFORMS.length
    ? [0, 1, 2, 3, 4]
        .map((i) => ({ platform: str(form, `socialPlatform${i}`), url: str(form, `socialUrl${i}`, 300) }))
        .filter((x) => x.url)
    : []
  values.socials = socials

  const e: Record<string, string> = {}
  if (!values.name) e.name = 'Enter your organisation’s name'
  if (values.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.contactEmail)) e.contactEmail = 'Enter a valid email address'
  if (values.website && !/^https?:\/\//i.test(values.website)) e.website = 'Web addresses should start with https://'
  socials.forEach((s, i) => {
    if (!/^https?:\/\//i.test(s.url)) e[`socialUrl${i}`] = 'Social links should start with https://'
    if (!PLATFORMS.includes(s.platform)) s.platform = 'Other'
  })
  const logo = form.get('logo')
  const hasLogo = logo instanceof File && logo.size > 0
  if (hasLogo) {
    if (!TYPES.includes(logo.type)) e.logo = 'The logo must be a JPG, PNG or WebP image'
    else if (logo.size > 5 * 1024 * 1024) e.logo = 'The logo is too large. Please use one under 5MB'
  }
  if (Object.keys(e).length) return { message: 'Please fix the following', fieldErrors: e, values }

  const payload = await getPayloadClient()
  const user = { ...me, collection: 'members' } as any
  try {
    let logoId: number | undefined
    if (hasLogo) {
      const f = logo as File
      const media = await payload.create({
        collection: 'media',
        user,
        overrideAccess: false,
        data: { alt: values.logoAlt || `${values.name} logo` },
        file: { data: Buffer.from(await f.arrayBuffer()), mimetype: f.type, name: f.name || 'logo.jpg', size: f.size },
      })
      logoId = media.id as number
    }
    await payload.update({
      collection: 'organisations',
      id,
      user,
      overrideAccess: false,
      draft: true,
      data: {
        name: values.name,
        shortDescription: values.shortDescription.slice(0, 300) || undefined,
        about: values.about ? (textToRichText(values.about) as any) : undefined,
        ...(logoId ? { logo: logoId } : {}),
        organisationType: values.types.map(Number).filter(Boolean),
        activities: values.activities || undefined,
        contact: { name: values.contactName || undefined, email: values.contactEmail || undefined, phone: values.contactPhone || undefined },
        website: values.website || undefined,
        socials,
        _status: 'draft',
      } as any,
    })
  } catch (err: any) {
    payload.logger.error({ err, msg: 'Organisation update failed' })
    const forbidden = err?.status === 403 || /not allowed|forbidden/i.test(String(err?.message))
    return {
      message: forbidden
        ? 'You can’t edit this organisation. Your membership may not include organisation profiles, or you may not be linked to it.'
        : 'Sorry, we couldn’t save your changes. Please try again.',
      values,
    }
  }
  revalidatePath('/members')
  revalidatePath(`/members/organisation/${id}`)
  return { ok: 'Thanks! Your changes have been sent to BAM. They’ll appear on the website once an editor has checked them.', values }
}
