import type { CollectionConfig } from 'payload'
import { publishedOrStaff, staff } from '../access'
import { slugField } from '../fields/slug'
import { revalidatePaths } from '../lib/revalidate'

/**
 * General content pages: About, Membership info, legal pages.
 * Layout blocks (hero, CTA, cards) are added in the design phase.
 */
export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Page', plural: 'Pages' },
  admin: {
    preview: (doc) => (doc?.slug && (doc._status === 'published' || doc.status === 'published') ? `${process.env.NEXT_PUBLIC_SITE_URL || ''}/${doc.slug}` : null),
    useAsTitle: 'title',
    group: 'Website content',
    defaultColumns: ['title', 'slug', '_status'],
    description: 'Information pages such as About, Contact and Privacy. Changes appear on the website once you press Publish.',
  },
  versions: { drafts: true },
  access: { read: publishedOrStaff, create: staff, update: staff, delete: staff },
  hooks: {
    afterChange: [
      async ({ doc, req }) => {
        await revalidatePaths(req.payload, [`/${doc.slug}`])
        return doc
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'intro', type: 'textarea' },
    { name: 'content', type: 'richText' },
    slugField('title'),
  ],
}
