import type { CollectionConfig } from 'payload'
import { listStatusField } from '../fields/listColumns'
import { publishedOrStaff, staff } from '../access'
import { buttonsField, pageBlocks } from '../blocks'
import { slugField } from '../fields/slug'
import { revalidatePaths } from '../lib/revalidate'

const isHome = (data: any) => data?.slug === 'home'

/**
 * Website pages: the Homepage, About, Membership, Contact and legal pages.
 * Every page has a top banner, main text, optional extra sections and an SEO tab.
 * The page with the web address "home" drives the homepage and gets extra homepage settings.
 */
export const Pages: CollectionConfig = {
  slug: 'pages',
  defaultSort: 'title',
  labels: { singular: 'Page', plural: 'Pages' },
  admin: {
    preview: (doc) => {
      if (!doc?.slug) return null
      return `${process.env.NEXT_PUBLIC_SITE_URL || ''}/${doc.slug === 'home' ? '' : doc.slug}`
    },
    useAsTitle: 'pageName',
    group: 'Website content',
    defaultColumns: ['pageName', 'title', 'listStatus', 'updatedAt'],
    description:
      'The Homepage and information pages such as About, Contact and Privacy. Open a page, make your changes, then press Publish changes. They appear on the website within a few seconds. Use "Save draft" to keep changes without publishing them.',
  },
  versions: { drafts: true },
  access: { read: publishedOrStaff, create: staff, update: staff, delete: staff },
  hooks: {
    afterChange: [
      async ({ doc, req }) => {
        await revalidatePaths(req.payload, [doc.slug === 'home' ? '/' : `/${doc.slug}`])
        return doc
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Top banner',
          description: 'The blue banner at the top of the page.',
          fields: [
            {
              name: 'title',
              type: 'text',
              required: true,
              label: 'Page heading',
              admin: { description: 'The large heading in the banner, e.g. "About BAM".' },
            },
            {
              name: 'tagline',
              type: 'text',
              label: 'Handwritten tagline',
              admin: { description: 'The short white handwritten line above the heading, e.g. "hello from the seaside". Keep it to a few words.' },
            },
            {
              name: 'intro',
              type: 'textarea',
              label: 'Introduction',
              admin: { description: 'One or two sentences under the heading. Keep it short.' },
            },
            {
              name: 'heroImage',
              type: 'upload',
              relationTo: 'media',
              label: 'Banner picture',
              admin: { description: 'Shown as a tilted postcard. Leave empty to use the standard BAM illustration.' },
            },
            buttonsField('heroButtons', 'Banner buttons'),
            {
              name: 'showSearch',
              type: 'checkbox',
              label: 'Show the "Find events" search box in the banner',
              defaultValue: true,
              admin: { condition: isHome },
            },
          ],
        },
        {
          label: 'Page text',
          fields: [
            {
              name: 'content',
              type: 'richText',
              label: 'Page text',
              admin: {
                description:
                  'The main text of the page. Use the toolbar like a word processor: the "T" menu turns a line into a heading, B / I / U format text, the chain button adds a link, and the + menu adds bullet lists, images, quotes and dividers.',
              },
            },
          ],
        },
        {
          label: 'Extra sections',
          description: 'Add sections such as text with a picture, cards, a quote or a call to action. Drag them to change the order.',
          fields: [
            {
              name: 'layout',
              type: 'blocks',
              label: 'Sections',
              labels: { singular: 'Section', plural: 'Sections' },
              blocks: pageBlocks,
            },
          ],
        },
        {
          label: 'Homepage sections',
          description: 'Choose which of the automatic homepage sections to show and what their headings say.',
          admin: { condition: isHome },
          fields: [
            {
              name: 'home',
              type: 'group',
              label: false,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'showComingUp', type: 'checkbox', label: 'Show "Coming up" events', defaultValue: true, admin: { width: '40%' } },
                    { name: 'comingUpHeading', type: 'text', label: 'Heading', defaultValue: 'Coming up', admin: { width: '60%' } },
                  ],
                },
                {
                  name: 'customSectionsPosition',
                  type: 'radio',
                  label: 'Where to show the Extra sections',
                  defaultValue: 'afterEvents',
                  options: [
                    { label: 'After "Coming up"', value: 'afterEvents' },
                    { label: 'After "Latest news"', value: 'afterNews' },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'showExplore', type: 'checkbox', label: 'Show "Explore BAM" postcards', defaultValue: true, admin: { width: '40%' } },
                    { name: 'exploreHeading', type: 'text', label: 'Heading', defaultValue: 'Explore BAM', admin: { width: '30%' } },
                    { name: 'exploreTagline', type: 'text', label: 'Handwritten tagline', defaultValue: 'wish you were here!', admin: { width: '30%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'showNews', type: 'checkbox', label: 'Show "Latest news"', defaultValue: true, admin: { width: '40%' } },
                    { name: 'newsHeading', type: 'text', label: 'Heading', defaultValue: 'Latest news', admin: { width: '60%' } },
                  ],
                },
                { name: 'showNewsletter', type: 'checkbox', label: 'Show the newsletter sign-up', defaultValue: true },
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'pageName',
      type: 'text',
      label: 'Page name',
      admin: { position: 'sidebar', description: 'How this page is listed in the admin, e.g. "Homepage". Filled in from the heading if left blank.' },
      hooks: {
        beforeValidate: [({ value, data, originalDoc }) => value || (data?.slug === 'home' ? 'Homepage' : (data?.title ?? originalDoc?.title))],
      },
    },
    {
      ...slugField('title'),
      admin: {
        position: 'sidebar',
        description: 'The page’s web address. "home" is the homepage. Don’t change this for existing pages, or links to them will break.',
      },
    } as any,
    listStatusField,
  ],
}
