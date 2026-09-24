import type { CollectionConfig } from 'payload'
import { publishedOrStaff, staff } from '../access'
import { contactField, socialLinksField } from '../fields/socials'
import { slugField } from '../fields/slug'
import { revalidatePaths } from '../lib/revalidate'

/** Local organisations directory (spec s8). Upcoming events are pulled in via the `organisation` field on events. */
export const Organisations: CollectionConfig = {
  slug: 'organisations',
  defaultSort: 'name',
  labels: { singular: 'Organisation', plural: 'Organisations' },
  admin: {
    preview: (doc) => (doc?.slug && (doc._status === 'published' || doc.status === 'published') ? `${process.env.NEXT_PUBLIC_SITE_URL || ''}/organisations/${doc.slug}` : null),
    useAsTitle: 'name',
    group: "What's On",
    defaultColumns: ['name', 'organisationType', '_status'],
    description: 'Local groups, societies and companies. Their upcoming events show on their page automatically.',
  },
  versions: { drafts: true },
  access: { read: publishedOrStaff, create: staff, update: staff, delete: staff },
  hooks: {
    afterChange: [
      async ({ doc, req }) => {
        await revalidatePaths(req.payload, ['/organisations', `/organisations/${doc.slug}`])
        return doc
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'shortDescription', type: 'textarea', maxLength: 300 },
    { name: 'about', type: 'richText' },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    { name: 'organisationType', type: 'relationship', relationTo: 'organisation-types', hasMany: true },
    { name: 'activities', type: 'textarea', label: 'Relevant activities' },
    contactField,
    { name: 'website', type: 'text' },
    socialLinksField,
    slugField('name'),
  ],
}
