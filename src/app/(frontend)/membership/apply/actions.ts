'use server'
import { redirect } from 'next/navigation'
import { getPayloadClient } from '@/lib/site'
import { checkSpam } from '@/lib/spam'

export type ApplyState = {
  message?: string | null
  fieldErrors?: Record<string, string>
  values?: Record<string, string>
}

const str = (f: FormData, k: string, max = 2000) => String(f.get(k) ?? '').trim().slice(0, max)

export async function submitApplication(_prev: ApplyState, form: FormData): Promise<ApplyState> {
  const values: Record<string, string> = {}
  for (const k of ['tier', 'name', 'organisationName', 'venueName', 'venueAddress', 'venuePostcode', 'email', 'phone', 'location', 'website', 'practiceType', 'practiceDescription', 'areasOfInterest', 'skills']) {
    values[k] = str(form, k)
  }
  const concession = form.get('concessionDeclared') === 'on'
  const privacy = form.get('privacyConsent') === 'on'
  const newsletter = form.get('newsletterOptIn') === 'on'
  if (concession) values.concessionDeclared = 'on'
  if (privacy) values.privacyConsent = 'on'
  if (newsletter) values.newsletterOptIn = 'on'

  const spam = await checkSpam(form)
  if (spam) return { message: spam, values }

  const payload = await getPayloadClient()
  const tiers = await payload.find({ collection: 'membership-tiers', where: { and: [{ active: { equals: true } }, { public: { not_equals: false } }] }, limit: 50, depth: 0 })
  const tier = tiers.docs.find((t) => t.slug === values.tier)

  const e: Record<string, string> = {}
  if (!tier) e.tier = 'Choose a membership type'
  if (!values.name) e.name = 'Enter your name'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) e.email = 'Enter a valid email address, like name@example.com'
  if (tier?.forOrganisations && !values.organisationName) e.organisationName = 'Enter the name of your organisation'
  if (tier?.forVenues && !values.venueName) e.venueName = 'Enter the name of your venue'
  if (tier?.forVenues && !values.venueAddress) e.venueAddress = 'Enter the venue’s address'
  if (tier?.requiresConcessionDeclaration && !concession) e.concessionDeclared = 'Tick the box to confirm you qualify for the concession rate'
  if (!values.practiceType) e.practiceType = 'Tell us what kind of work or activity you do'
  if (!values.practiceDescription) e.practiceDescription = 'Tell us a little about your practice or group'
  if (!privacy) e.privacyConsent = 'Tick the box to agree to the privacy notice'
  if (Object.keys(e).length) return { message: 'Please fix the following', fieldErrors: e, values }

  const existingMember = await payload.count({ collection: 'members', overrideAccess: true, where: { email: { equals: values.email.toLowerCase() } } })
  if (existingMember.totalDocs > 0) {
    return { message: 'You are already a BAM member. Sign in to the member area instead, or reset your password if you have forgotten it.', values }
  }

  // Stop duplicate applications while one is still being reviewed.
  const open = await payload.count({
    collection: 'membership-applications',
    overrideAccess: true,
    where: { and: [{ email: { equals: values.email.toLowerCase() } }, { status: { in: ['new', 'more_info_requested'] } }] },
  })
  if (open.totalDocs > 0) {
    return { message: 'We already have an application from this email address and it is being reviewed. We will be in touch soon.', values }
  }

  try {
    await payload.create({
      collection: 'membership-applications',
      overrideAccess: false,
      data: {
        name: values.name,
        organisationName: tier!.forVenues ? undefined : values.organisationName || undefined,
        venueName: tier!.forVenues ? values.venueName : undefined,
        venueAddress: tier!.forVenues ? values.venueAddress : undefined,
        venuePostcode: tier!.forVenues ? values.venuePostcode || undefined : undefined,
        email: values.email.toLowerCase(),
        phone: values.phone || undefined,
        location: values.location || undefined,
        website: values.website || undefined,
        requestedTier: tier!.id,
        concessionDeclared: Boolean(tier!.requiresConcessionDeclaration && concession),
        practiceType: values.practiceType,
        practiceDescription: values.practiceDescription,
        areasOfInterest: values.areasOfInterest || undefined,
        skills: values.skills || undefined,
        privacyConsent: true,
        newsletterOptIn: newsletter,
        status: 'new',
      },
    })
  } catch (err) {
    payload.logger.error({ err, msg: 'Membership application failed' })
    return { message: 'Sorry, something went wrong sending your application. Please try again, or contact us.', values }
  }
  redirect(`/membership/apply/thanks?tier=${encodeURIComponent(tier!.slug ?? '')}`)
}
