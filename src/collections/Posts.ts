import type { CollectionConfig } from 'payload'
import { TITLE_CELL, listStatusField, listThumbField } from '../fields/listColumns'
import { publishedOrStaff, staff } from '../access'
import { slugField } from '../fields/slug'
import { revalidatePaths } from '../lib/revalidate'

/** News / What's Happening (spec s11). */
export const Posts: CollectionConfig = {
  slug: 'posts',
  defaultSort: '-publishedAt',
  labels: { singular: 'News story', plural: 'News' },
  admin: {
    preview: (doc) => (doc?.slug && (doc._status === 'published' || doc.status === 'published') ? `${process.env.NEXT_PUBLIC_SITE_URL || ''}/news/${doc.slug}` : null),
    useAsTitle: 'title',
    group: 'Website content',
    description: 'News stories, interviews and announcements. Save as a draft while you write, then press Publish when it is ready to go on the website.',
    defaultColumns: ['listThumb', 'title', 'category', 'publishedAt', 'listStatus'],
  },
  versions: { drafts: { schedulePublish: true } },
  access: { read: publishedOrStaff, create: staff, update: staff, delete: staff },
  hooks: {
    beforeChange: [
      ({ data, req }) => {
        if (!data.publishedAt && data._status === 'published') data.publishedAt = new Date().toISOString()
        if (!data.author && req.user?.collection === 'users') data.author = req.user.id
        return data
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        await revalidatePaths(req.payload, ['/', '/news', `/news/${doc.slug}`])
        return doc
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true, admin: { components: { Cell: TITLE_CELL } } },
    { name: 'excerpt', type: 'textarea', maxLength: 250 },
    { name: 'heroImage', type: 'upload', relationTo: 'media', label: 'Main image' },
    { name: 'content', type: 'richText', required: true },
    slugField('title'),
    { name: 'category', type: 'relationship', relationTo: 'news-categories', admin: { position: 'sidebar' } },
    { name: 'author', type: 'relationship', relationTo: 'users', admin: { position: 'sidebar' } },
    { name: 'publishedAt', type: 'date', index: true, admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } } },
    listThumbField('heroImage'),
    listStatusField,
  ],
}
