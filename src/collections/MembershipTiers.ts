import type { CollectionConfig } from 'payload'
import { YES_NO_CELL } from '../fields/listColumns'
import { anyone, staff } from '../access'
import { slugField } from '../fields/slug'
import { revalidatePaths } from '../lib/revalidate'

/**
 * Membership types are data, not code: BAM can add new types, rename them, change prices,
 * reword the benefits list and switch features on or off per type without a developer.
 */
export const MembershipTiers: CollectionConfig = {
  slug: 'membership-tiers',
  defaultSort: 'sortOrder',
  labels: { singular: 'Membership type', plural: 'Membership types' },
  admin: {
    useAsTitle: 'name',
    group: 'Membership',
    defaultColumns: ['name', 'listPrice', 'listFeatures', 'listMembers', 'public', 'active'],
    description:
      'The kinds of membership people can join. You can add a new type at any time, change prices, reword the benefits shown on the Membership page, and choose what each type can do on the website.',
  },
  access: { read: anyone, create: staff, update: staff, delete: staff },
  hooks: {
    afterChange: [
      async ({ doc, req }) => {
        await revalidatePaths(req.payload, ['/membership', '/membership/apply'])
        return doc
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'About this type',
          fields: [
            { name: 'name', type: 'text', required: true, admin: { description: 'For example "Plus" or "Plus Organisation".' } },
            { name: 'description', type: 'textarea', admin: { description: 'One or two sentences shown on the Membership page and the application form.' } },
            {
              type: 'row',
              fields: [
                { name: 'isPaid', type: 'checkbox', label: 'Paid membership', defaultValue: false, admin: { components: { Cell: YES_NO_CELL } } },
                {
                  name: 'annualPrice',
                  type: 'number',
                  label: 'Price per year (£)',
                  min: 0,
                  admin: { condition: (data) => Boolean(data?.isPaid) },
                },
              ],
            },
            {
              name: 'requiresConcessionDeclaration',
              type: 'checkbox',
              label: 'Concession rate',
              admin: { description: 'Applicants for this type must tick a box confirming they qualify (student, over 65 or unwaged). No proof is asked for.' },
            },
            {
              name: 'forOrganisations',
              type: 'checkbox',
              label: 'For organisations',
              admin: { description: 'Asks applicants for their organisation name.' },
            },
            {
              name: 'forVenues',
              type: 'checkbox',
              label: 'For venues',
              admin: { description: 'Asks applicants for their venue’s name and address. Approving the application creates a draft venue that they manage.' },
            },
            {
              name: 'benefits',
              type: 'array',
              labels: { singular: 'Benefit', plural: 'Benefits' },
              admin: {
                description: 'The ticked list shown on the Membership page. Add, reword, reorder or remove benefits freely. Changing this text does not change what members can do; use the Website features tab for that.',
                initCollapsed: true,
                components: { RowLabel: '/components/admin/BenefitRowLabel#BenefitRowLabel' },
              },
              fields: [{ name: 'text', type: 'text', required: true, label: 'Benefit' }],
            },
          ],
        },
        {
          label: 'Website features',
          description: 'What members on this type can do on the website.',
          fields: [
            {
              name: 'permissions',
              type: 'group',
              label: false,
              fields: [
                { name: 'canSubmitEvents', type: 'checkbox', defaultValue: true, label: 'Can submit events to What’s On' },
                {
                  name: 'eventSubmissionLimit',
                  type: 'number',
                  label: 'Events per year',
                  min: 0,
                  admin: {
                    description: 'How many events a member can submit in each membership year. Leave blank for unlimited.',
                    condition: (_, sibling) => Boolean(sibling?.canSubmitEvents),
                  },
                },
                { name: 'canRequestFeatured', type: 'checkbox', defaultValue: false, label: 'Can ask for events to be featured on the homepage' },
                { name: 'canManageOrganisation', type: 'checkbox', defaultValue: false, label: 'Can manage venue or organisation listings' },
                {
                  name: 'listingTypes',
                  type: 'radio',
                  label: 'Which listings',
                  defaultValue: 'both',
                  options: [
                    { label: 'Venues and organisations', value: 'both' },
                    { label: 'Venues only', value: 'venue' },
                    { label: 'Organisations only', value: 'organisation' },
                  ],
                  admin: {
                    layout: 'horizontal',
                    description: 'Members on a “Venues only” type can claim and manage venues but not organisations (and the other way round).',
                    condition: (_, sibling) => Boolean(sibling?.canManageOrganisation),
                  },
                },
                {
                  name: 'organisationLogins',
                  type: 'number',
                  label: 'People who can manage each listing',
                  min: 1,
                  max: 3,
                  admin: {
                    description: 'How many people (including the member) can manage one venue or organisation. Leave blank for one; the most is 3.',
                    condition: (_, sibling) => Boolean(sibling?.canManageOrganisation),
                  },
                },
                { name: 'hasPublicListing', type: 'checkbox', defaultValue: false, label: 'Listed in the member directory' },
              ],
            },
          ],
        },
      ],
    },
    { name: 'listPrice', type: 'ui', label: 'Price', admin: { components: { Cell: '/components/admin/cells#PriceCell' } } },
    { name: 'listFeatures', type: 'ui', label: 'What members can do', admin: { components: { Cell: '/components/admin/cells#TierFeaturesCell' } } },
    { name: 'listMembers', type: 'ui', label: 'Members', admin: { components: { Cell: '/components/admin/cells#MemberCountCell' } } },
    // ---- Sidebar ----
    slugField('name'),
    { name: 'public', type: 'checkbox', defaultValue: true, label: 'Show on the Membership page', admin: { components: { Cell: YES_NO_CELL }, position: 'sidebar', description: 'Untick for behind-the-scenes types such as Listing account.' } },
    { name: 'active', type: 'checkbox', defaultValue: true, label: 'Open to new members', admin: { components: { Cell: YES_NO_CELL }, position: 'sidebar', description: 'Untick to stop offering this type. Existing members keep it.' } },
    { name: 'sortOrder', type: 'number', defaultValue: 0, label: 'Order on the page', admin: { position: 'sidebar', description: 'Lower numbers show first.' } },
    { name: 'highlightLabel', type: 'text', label: 'Highlight label', admin: { position: 'sidebar', description: 'Optional badge such as "Most popular". Leave blank for none.' } },
    {
      name: 'stripePriceId',
      type: 'text',
      label: 'Stripe price ID',
      admin: {
        position: 'sidebar',
        readOnly: true,
        condition: (data) => Boolean(data?.isPaid),
        description: 'Filled in automatically once Stripe is connected.',
      },
    },
  ],
}
