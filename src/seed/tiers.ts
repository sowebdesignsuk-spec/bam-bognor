import type { Payload } from 'payload'

/** The membership types agreed with BAM (September 2026). Editors can change all of this in the admin. */
export const STARTER_TIERS = [
  {
    slug: 'basic',
    legacySlug: 'friend',
    name: 'Basic',
    isPaid: false,
    sortOrder: 1,
    description: 'Free membership. Stay in touch with BAM and list the occasional event.',
    benefits: ['BAM newsletter and news of opportunities', 'List up to 2 events a year on What’s On'],
    permissions: { canSubmitEvents: true, eventSubmissionLimit: 2, canRequestFeatured: false, canManageOrganisation: false, hasPublicListing: false },
  },
  {
    slug: 'plus',
    legacySlug: 'member',
    name: 'Plus',
    isPaid: true,
    annualPrice: 20,
    sortOrder: 2,
    highlightLabel: 'Most popular',
    description: 'For artists, musicians and creatives who want to make the most of BAM.',
    benefits: [
      'Unlimited events on What’s On',
      'Ask for your events to be featured on the homepage',
      'Manage your organisation’s profile',
      'Listed in the BAM member directory',
      'BAM newsletter and news of opportunities',
    ],
    permissions: { canSubmitEvents: true, eventSubmissionLimit: null, canRequestFeatured: true, canManageOrganisation: true, organisationLogins: 1, hasPublicListing: true },
  },
  {
    slug: 'plus-concession',
    name: 'Plus Concession',
    isPaid: true,
    annualPrice: 10,
    sortOrder: 3,
    requiresConcessionDeclaration: true,
    description: 'Everything in Plus at half price for students, over-65s and anyone unwaged.',
    benefits: [
      'Everything in Plus',
      'Half price for students, over-65s and anyone unwaged',
      'No proof needed: just tick the box when you apply',
    ],
    permissions: { canSubmitEvents: true, eventSubmissionLimit: null, canRequestFeatured: true, canManageOrganisation: true, organisationLogins: 1, hasPublicListing: true },
  },
  {
    slug: 'plus-organisation',
    name: 'Plus Organisation',
    isPaid: true,
    annualPrice: 50,
    sortOrder: 4,
    forOrganisations: true,
    description: 'For groups, venues, societies and companies.',
    benefits: [
      'Everything in Plus, for your whole organisation',
      'Up to 3 people can manage your profile and events',
      'Your organisation listed in the directory',
    ],
    permissions: { canSubmitEvents: true, eventSubmissionLimit: null, canRequestFeatured: true, canManageOrganisation: true, organisationLogins: 3, hasPublicListing: true },
  },
  {
    slug: 'venue',
    name: 'Venue',
    isPaid: false,
    sortOrder: 5,
    forVenues: true,
    description: 'Free membership for venues: list your venue and its events.',
    benefits: ['Your venue listed in the BAM venue directory and on the map', 'Update your venue’s details and photos yourself', 'List your events on What’s On'],
    permissions: { canSubmitEvents: true, eventSubmissionLimit: null, canRequestFeatured: false, canManageOrganisation: true, listingTypes: 'venue', organisationLogins: 1, hasPublicListing: false },
  },
  {
    slug: 'listing-account',
    name: 'Listing account',
    isPaid: false,
    sortOrder: 90,
    public: false,
    description: 'Free account for people who run a venue or organisation and want to manage its listing.',
    benefits: ['Manage your venue or organisation listing', 'List up to 2 events a year on What\u2019s On'],
    permissions: { canSubmitEvents: true, eventSubmissionLimit: 2, canRequestFeatured: false, canManageOrganisation: true, organisationLogins: 3, hasPublicListing: false },
  },
] as const

/**
 * Creates the agreed membership types, converting the old placeholder "Friend" and "Member"
 * types in place so existing members and applications keep their links.
 * Types that already exist under the new slug are left alone (BAM may have edited them).
 */
export async function ensureStarterTiers(payload: Payload, req?: any): Promise<void> {
  for (const t of STARTER_TIERS) {
    const { legacySlug, benefits, ...rest } = t as any
    const data = { ...rest, active: true, benefits: benefits.map((text: string) => ({ text })) }
    const existing = await payload.find({ collection: 'membership-tiers', where: { slug: { equals: t.slug } }, limit: 1, depth: 0, overrideAccess: true, req })
    if (existing.docs[0]) continue
    const legacy = legacySlug
      ? await payload.find({ collection: 'membership-tiers', where: { slug: { equals: legacySlug } }, limit: 1, depth: 0, overrideAccess: true, req })
      : null
    if (legacy?.docs[0]) {
      await payload.update({ collection: 'membership-tiers', id: legacy.docs[0].id, data, overrideAccess: true, req })
    } else {
      await payload.create({ collection: 'membership-tiers', data, overrideAccess: true, req })
    }
  }
}
