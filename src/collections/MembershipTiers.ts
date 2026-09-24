import type { CollectionConfig } from 'payload'
import { anyone, staff } from '../access'
import { slugField } from '../fields/slug'

/**
 * Membership tiers are data, not code, so BAM can rename tiers, change prices and decide
 * what each tier unlocks without a developer (paid benefits are still to be decided).
 */
export const MembershipTiers: CollectionConfig = {
  slug: 'membership-tiers',
  labels: { singular: 'Membership type', plural: 'Membership types' },
  admin: {
    useAsTitle: 'name',
    group: 'Membership',
    defaultColumns: ['name', 'isPaid', 'annualPrice', 'active'],
    description: 'The kinds of membership people can apply for (for example free and paid), their price and what each one allows.',
  },
  access: { read: anyone, create: staff, update: staff, delete: staff },
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField('name'),
    { name: 'description', type: 'textarea', admin: { description: 'Shown on the membership page.' } },
    { name: 'active', type: 'checkbox', defaultValue: true, admin: { description: 'Untick to stop offering this tier to new applicants.' } },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
    {
      type: 'row',
      fields: [
        { name: 'isPaid', type: 'checkbox', label: 'Paid tier', defaultValue: false },
        {
          name: 'annualPrice',
          type: 'number',
          label: 'Annual price (£)',
          min: 0,
          admin: { condition: (data) => Boolean(data?.isPaid) },
        },
      ],
    },
    {
      name: 'stripePriceId',
      type: 'text',
      label: 'Stripe Price ID',
      admin: {
        condition: (data) => Boolean(data?.isPaid),
        description: 'Set automatically once Stripe is connected (Phase 4). Changing the price creates a new Stripe Price.',
      },
    },
    {
      name: 'permissions',
      type: 'group',
      admin: { description: 'What members on this tier can do on the website.' },
      fields: [
        { name: 'canSubmitEvents', type: 'checkbox', defaultValue: true },
        {
          name: 'eventSubmissionLimit',
          type: 'number',
          min: 0,
          admin: { description: 'Maximum submissions per calendar month. Leave blank for no limit.', condition: (_, sibling) => Boolean(sibling?.canSubmitEvents) },
        },
        { name: 'canManageOrganisation', type: 'checkbox', defaultValue: true, label: 'Can manage an organisation profile' },
        { name: 'hasPublicListing', type: 'checkbox', defaultValue: false, label: 'Gets a public member listing (Phase 2)' },
      ],
    },
  ],
}
