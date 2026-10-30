import type { CollectionConfig } from 'payload'
import { TITLE_CELL, listStatusField, listThumbField } from '../fields/listColumns'
import { publishedOrStaff, staff } from '../access'
import { listingUpdateAccess, managersField, memberEditStatus, notifyListingEdit } from '../lib/listings'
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
    defaultColumns: ['listThumb', 'name', 'organisationType', 'listStatus'],
    description: 'Local groups, societies and companies. Their upcoming events show on their page automatically. Organisations can be claimed by the people who run them: approve claims under Listing claims. Managers’ changes go live straight away and you’re emailed; use the Versions tab to undo anything.',
  },
  versions: { drafts: true },
  access: { read: publishedOrStaff, create: staff, update: listingUpdateAccess('organisation'), delete: staff },
  hooks: {
    beforeChange: [memberEditStatus],
    afterChange: [
      notifyListingEdit('organisation'),
      async ({ doc, req }) => {
        await revalidatePaths(req.payload, ['/organisations', `/organisations/${doc.slug}`])
        return doc
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true, admin: { components: { Cell: TITLE_CELL } } },
    { name: 'shortDescription', type: 'textarea', maxLength: 300 },
    { name: 'about', type: 'richText' },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    { name: 'gallery', type: 'upload', relationTo: 'media', hasMany: true, label: 'Photos', admin: { description: 'Photos shown on the organisation’s page.' } },
    { name: 'organisationType', type: 'relationship', relationTo: 'organisation-types', hasMany: true },
    { name: 'activities', type: 'textarea', label: 'Relevant activities' },
    contactField,
    { name: 'website', type: 'text' },
    socialLinksField,
    slugField('name'),
    managersField,
    listThumbField('logo'),
    listStatusField,
  ],
}
