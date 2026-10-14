'use server'
import crypto from 'crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { escapeHtml, layout, sendSafe, siteUrl } from './email'
import { addManager, canManage, LISTING_COLLECTION, memberTier, tierAllowsListing, tierManagerLimit, type ListingType } from './listings'
import { getViewer, setAuthCookie } from './memberAuth'
import { getPayloadClient } from './site'
import { checkSpam } from './spam'
import { textToRichText } from './datetime'

export type ListingFormState = {
  message?: string | null
  ok?: string | null
  fieldErrors?: Record<string, string>
  values?: Record<string, any>
  inviteLink?: string | null
}

const str = (f: FormData, k: string, max = 2000) => String(f.get(k) ?? '').trim().slice(0, max)
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
const asType = (v: string): ListingType | null => (v === 'venue' || v === 'organisation' ? v : null)
const notAllowed = (type: ListingType) => `Your membership is for ${type === 'venue' ? 'organisations' : 'venues'} only, so it can’t be used to manage ${type === 'venue' ? 'a venue' : 'an organisation'}. Contact BAM if you need to change your membership.`

/**
 * Returns the signed-in member, or creates a free Listing account from the form
 * (name, email, password) and signs them in. Returns an error message instead when that fails.
 */
async function ensureAccount(form: FormData, e: Record<string, string>): Promise<{ memberId?: number; error?: string }> {
  const viewer = await getViewer()
  if (viewer.kind === 'member') return { memberId: viewer.member.id as number }
  if (viewer.kind === 'staff') return { error: 'You’re signed in as BAM staff. Use the admin area to manage listings, or sign out first.' }

  const name = str(form, 'accountName', 120)
  const email = str(form, 'accountEmail', 200).toLowerCase()
  const password = String(form.get('accountPassword') ?? '')
  if (!name) e.accountName = 'Enter your name'
  if (!isEmail(email)) e.accountEmail = 'Enter a valid email address'
  if (password.length < 10) e.accountPassword = 'Use at least 10 characters for your password'
  if (Object.keys(e).length) return {}

  const payload = await getPayloadClient()
  const existing = await payload.count({ collection: 'members', overrideAccess: true, where: { email: { equals: email } } })
  if (existing.totalDocs) return { error: 'There’s already an account with this email address. Sign in first, then try again.' }
  const tier = (await payload.find({ collection: 'membership-tiers', where: { slug: { equals: 'listing-account' } }, limit: 1, depth: 0, overrideAccess: true })).docs[0]
  if (!tier) return { error: 'Sorry, listing accounts aren’t available right now. Please contact BAM.' }
  const member = await payload.create({
    collection: 'members',
    overrideAccess: true,
    data: { name, email, password, tier: tier.id, membershipStatus: 'active', memberSince: new Date().toISOString() } as any,
  })
  const login = await payload.login({ collection: 'members', data: { email, password } })
  if (login.token) await setAuthCookie(login.token)
  return { memberId: member.id as number }
}

function accountValues(form: FormData) {
  return { accountName: str(form, 'accountName'), accountEmail: str(form, 'accountEmail') }
}

/** "Claim this listing": creates (or uses) an account and sends the claim to BAM for approval. */
export async function submitClaim(_prev: ListingFormState, form: FormData): Promise<ListingFormState> {
  const type = asType(str(form, 'type'))
  const id = Number(form.get('id'))
  const values = { ...accountValues(form), role: str(form, 'role', 120), note: str(form, 'note', 1000), confirm: form.get('confirm') === 'on' ? 'on' : '' }
  if (!type || !id) return { message: 'Something went wrong. Please go back and try again.' }
  const e: Record<string, string> = {}
  if (!values.role) e.role = 'Tell us your role, e.g. manager, owner, secretary'
  if (!values.confirm) e.confirm = 'Please confirm you’re allowed to manage this listing'
  const spam = await checkSpam(form)
  if (spam) return { message: spam, values }
  const { memberId, error } = await ensureAccount(form, e)
  if (error) return { message: error, values }
  if (Object.keys(e).length || !memberId) return { message: 'Please fix the following', fieldErrors: e, values }

  const payload = await getPayloadClient()
  if (!tierAllowsListing(await memberTier(payload, memberId), type)) return { message: notAllowed(type), values }
  const listing: any = await payload.findByID({ collection: LISTING_COLLECTION[type], id, depth: 0, overrideAccess: true }).catch(() => null)
  if (!listing) return { message: 'We couldn’t find that listing.', values }
  if ((listing.managers ?? []).length) return { message: 'This listing is already managed. Ask one of its managers to invite you, or contact BAM.', values }
  const dup = await payload.count({
    collection: 'listing-claims',
    overrideAccess: true,
    where: { and: [{ member: { equals: memberId } }, { [type]: { equals: id } }, { status: { equals: 'pending' } }] },
  })
  if (!dup.totalDocs) {
    await payload.create({
      collection: 'listing-claims',
      overrideAccess: true,
      data: { kind: 'claim', listingType: type, [type]: id, member: memberId, role: values.role, note: values.note || undefined, status: 'pending' } as any,
    })
  }
  redirect('/members?claimed=1')
}

/** "Add your venue / organisation": creates a hidden draft listing managed by the person, for BAM to approve. */
export async function submitNewListing(_prev: ListingFormState, form: FormData): Promise<ListingFormState> {
  const type = asType(str(form, 'type'))
  const values: Record<string, any> = {
    ...accountValues(form),
    name: str(form, 'name', 150),
    line1: str(form, 'line1', 150),
    postcode: str(form, 'postcode', 12),
    area: str(form, 'area', 80),
    shortDescription: str(form, 'shortDescription', 300),
    website: str(form, 'website', 300),
    role: str(form, 'role', 120),
    note: str(form, 'note', 1000),
    types: form.getAll('types').map(String),
  }
  if (!type) return { message: 'Something went wrong. Please try again.' }
  const e: Record<string, string> = {}
  if (!values.name) e.name = `Enter the ${type}’s name`
  if (type === 'venue' && !values.line1) e.line1 = 'Enter the address'
  if (values.website && !/^https?:\/\//i.test(values.website)) e.website = 'Web addresses should start with https://'
  if (!values.role) e.role = 'Tell us your role, e.g. manager, owner, secretary'
  const spam = await checkSpam(form)
  if (spam) return { message: spam, values }
  const { memberId, error } = await ensureAccount(form, e)
  if (error) return { message: error, values }
  if (Object.keys(e).length || !memberId) return { message: 'Please fix the following', fieldErrors: e, values }

  const payload = await getPayloadClient()
  if (!tierAllowsListing(await memberTier(payload, memberId), type)) return { message: notAllowed(type), values }
  const coll = LISTING_COLLECTION[type]
  const clash = await payload.count({ collection: coll, overrideAccess: true, where: { name: { equals: values.name } } })
  if (clash.totalDocs) return { message: `A ${type} called “${values.name}” is already listed. Find it in the directory and claim it instead.`, values }

  const typeIds = values.types.map(Number).filter(Boolean)
  const listing = await payload.create({
    collection: coll,
    overrideAccess: true,
    draft: true,
    context: { skipNotifications: true },
    data: (type === 'venue'
      ? { name: values.name, venueType: typeIds, address: { line1: values.line1, postcode: values.postcode || undefined }, area: values.area || undefined, website: values.website || undefined }
      : { name: values.name, organisationType: typeIds, shortDescription: values.shortDescription || undefined, website: values.website || undefined }) as any,
  })
  await payload.update({ collection: coll, id: listing.id, overrideAccess: true, draft: true, context: { skipNotifications: true }, data: { managers: [memberId], _status: 'draft' } as any })
  await payload.create({
    collection: 'listing-claims',
    overrideAccess: true,
    data: { kind: 'new', listingType: type, [type]: listing.id, member: memberId, role: values.role, note: values.note || undefined, status: 'pending' } as any,
  })
  redirect(`/members/listing/${type}/${listing.id}?added=1`)
}

/** A manager invites a colleague by email. Returns a link they can also share themselves. */
export async function inviteManager(_prev: ListingFormState, form: FormData): Promise<ListingFormState> {
  const viewer = await getViewer()
  if (viewer.kind !== 'member') return { message: 'Please sign in again.' }
  const type = asType(str(form, 'type'))
  const id = Number(form.get('id'))
  const email = str(form, 'email', 200).toLowerCase()
  if (!type || !id) return { message: 'Something went wrong.' }
  if (!isEmail(email)) return { message: 'Enter a valid email address.', values: { email } }
  const payload = await getPayloadClient()
  if (!(await canManage(payload, viewer.member.id, type, id))) return { message: 'You don’t manage this listing.' }
  const listing: any = await payload.findByID({ collection: LISTING_COLLECTION[type], id, depth: 0, overrideAccess: true, draft: true })
  const pending = await payload.count({
    collection: 'listing-invites',
    overrideAccess: true,
    where: { and: [{ [type]: { equals: id } }, { acceptedBy: { exists: false } }, { expiresAt: { greater_than: new Date().toISOString() } }] },
  })
  const limit = tierManagerLimit(await memberTier(payload, viewer.member.id))
  if ((listing.managers ?? []).length + pending.totalDocs >= limit) {
    return {
      message:
        limit === 1
          ? 'Your membership allows one person to manage this listing, so you can’t invite anyone else. Contact BAM if you need more people.'
          : `Your membership allows up to ${limit} people to manage this listing, including invitations waiting to be accepted.`,
      values: { email },
    }
  }
  const token = crypto.randomBytes(24).toString('base64url')
  await payload.create({
    collection: 'listing-invites',
    overrideAccess: true,
    data: { token, listingType: type, [type]: id, email, invitedBy: viewer.member.id, expiresAt: new Date(Date.now() + 14 * 864e5).toISOString() } as any,
  })
  const link = `${siteUrl()}/members/invite/${token}`
  await sendSafe(payload, {
    to: email,
    subject: `${viewer.member.name} invited you to help manage ${listing.name} on BAM`,
    html: layout(
      `Help manage ${escapeHtml(listing.name)}`,
      `<p>${escapeHtml(viewer.member.name)} has invited you to help manage <strong>${escapeHtml(listing.name)}</strong> on the Bognor Arts &amp; Music website.</p><p><a href="${link}">Accept the invitation</a> (the link works for 14 days).</p>`,
    ),
  })
  revalidatePath(`/members/listing/${type}/${id}`)
  return { ok: `Invitation sent to ${email}. You can also send them this link yourself:`, inviteLink: link }
}

/** Remove another manager, or leave the listing yourself. */
export async function removeManager(form: FormData) {
  const viewer = await getViewer()
  if (viewer.kind !== 'member') redirect('/members')
  const type = asType(str(form, 'type'))
  const id = Number(form.get('id'))
  const who = Number(form.get('memberId'))
  if (!type || !id || !who) return
  const payload = await getPayloadClient()
  if (!(await canManage(payload, viewer.member.id, type, id))) return
  const listing: any = await payload.findByID({ collection: LISTING_COLLECTION[type], id, depth: 0, overrideAccess: true, draft: true })
  const managers = (listing.managers ?? []).map((m: any) => (typeof m === 'object' ? m.id : m)).filter((m: any) => Number(m) !== who)
  await payload.update({ collection: LISTING_COLLECTION[type], id, overrideAccess: true, context: { skipNotifications: true }, data: { managers } as any })
  if (type === 'organisation' && who === viewer.member.id) {
    const orgs = ((viewer.member.organisations ?? []) as any[]).map((o) => (typeof o === 'object' ? o.id : o)).filter((o) => Number(o) !== id)
    await payload.update({ collection: 'members', id: viewer.member.id, overrideAccess: true, data: { organisations: orgs } as any })
  }
  if (who === viewer.member.id) redirect('/members')
  revalidatePath(`/members/listing/${type}/${id}`)
}

/** Accept an invitation (creating an account first if needed). */
export async function acceptInvite(_prev: ListingFormState, form: FormData): Promise<ListingFormState> {
  const token = str(form, 'token', 100)
  const payload = await getPayloadClient()
  const invite: any = (await payload.find({ collection: 'listing-invites', where: { token: { equals: token } }, limit: 1, depth: 0, overrideAccess: true })).docs[0]
  if (!invite || invite.acceptedBy || new Date(invite.expiresAt) < new Date()) return { message: 'This invitation has expired or has already been used. Ask for a new one.' }
  const e: Record<string, string> = {}
  const { memberId, error } = await ensureAccount(form, e)
  if (error) return { message: error, values: accountValues(form) }
  if (Object.keys(e).length || !memberId) return { message: 'Please fix the following', fieldErrors: e, values: accountValues(form) }
  const type = invite.listingType as ListingType
  const listingId = typeof invite[type] === 'object' ? invite[type]?.id : invite[type]
  if (!tierAllowsListing(await memberTier(payload, memberId), type)) return { message: notAllowed(type) }
  const ok = await addManager(payload, type, listingId, memberId)
  if (!ok) return { message: 'This listing already has the maximum number of managers.' }
  await payload.update({ collection: 'listing-invites', id: invite.id, overrideAccess: true, data: { acceptedBy: memberId } as any })
  redirect(`/members/listing/${type}/${listingId}?joined=1`)
}
