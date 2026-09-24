import { postgresAdapter } from '@payloadcms/db-postgres'
import { resendAdapter } from '@payloadcms/email-resend'
import { formBuilderPlugin } from '@payloadcms/plugin-form-builder'
import { searchPlugin } from '@payloadcms/plugin-search'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { staff } from './access'
import { Events } from './collections/Events'
import { Media } from './collections/Media'
import { Members } from './collections/Members'
import { MembershipApplications } from './collections/MembershipApplications'
import { MembershipTiers } from './collections/MembershipTiers'
import { Organisations } from './collections/Organisations'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { taxonomies } from './collections/taxonomies'
import { Users } from './collections/Users'
import { Venues } from './collections/Venues'
import { Navigation, SiteSettings } from './globals/SiteSettings'
import { migrations } from './migrations'
import { deleteSampleContent, loadSampleContent } from './seed/endpoints'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SITE_URL || '',
  admin: {
    user: Users.slug,
    avatar: 'default', // built-in icon (no external Gravatar request)
    meta: {
      titleSuffix: ' | BAM admin',
      icons: [{ rel: 'icon', type: 'image/png', url: '/brand/bam-logo-128.png' }],
    },
    importMap: { baseDir: path.resolve(dirname) },
    components: {
      views: {
        dashboard: { Component: '/components/admin/Dashboard#Dashboard' },
      },
      beforeNavLinks: ['/components/admin/NavDashboardLink#NavDashboardLink'],
      graphics: {
        Logo: '/components/admin/Brand#AdminLogo',
        Icon: '/components/admin/Brand#AdminIcon',
      },
    },
  },
  collections: [
    Events,
    Venues,
    Organisations,
    Posts,
    Pages,
    Media,
    MembershipApplications,
    Members,
    MembershipTiers,
    ...taxonomies,
    Users,
  ],
  globals: [SiteSettings, Navigation],
  endpoints: [loadSampleContent, deleteSampleContent],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || '' },
    // Locally the schema is pushed automatically. In production, schema changes ship as migrations
    // (`pnpm payload migrate:create <name>`), applied by `pnpm ci` during the Vercel build.
    push: process.env.NODE_ENV !== 'production',
    prodMigrations: migrations,
  }),
  sharp,
  upload: { limits: { fileSize: 5_000_000 } }, // 5MB (spec s6)
  // Without a Resend key (local dev), Payload logs emails to the console instead.
  email: process.env.RESEND_API_KEY
    ? resendAdapter({
        apiKey: process.env.RESEND_API_KEY,
        defaultFromAddress: process.env.EMAIL_FROM || 'noreply@example.org',
        defaultFromName: 'Bognor Arts & Music',
      })
    : undefined,
  plugins: [
    seoPlugin({
      collections: ['events', 'venues', 'organisations', 'posts', 'pages'],
      uploadsCollection: 'media',
      tabbedUI: true,
      generateTitle: ({ doc }: any) => `${doc?.title ?? doc?.name ?? ''} | Bognor Arts & Music`,
      generateDescription: ({ doc }: any) => doc?.summary ?? doc?.excerpt ?? doc?.shortDescription ?? '',
    }),
    searchPlugin({
      collections: ['events', 'venues', 'organisations', 'posts'],
      defaultPriorities: { events: 10, venues: 20, organisations: 30, posts: 40 },
      searchOverrides: {
        admin: { group: 'Settings', hidden: true },
        fields: ({ defaultFields }) => [
          ...defaultFields,
          { name: 'excerpt', type: 'textarea', admin: { readOnly: true } },
          { name: 'slug', type: 'text', admin: { readOnly: true } },
          { name: 'isPublic', type: 'checkbox', index: true, admin: { readOnly: true } },
        ],
      },
      beforeSync: ({ originalDoc, searchDoc }) => ({
        ...searchDoc,
        title: originalDoc.title ?? originalDoc.name ?? searchDoc.title,
        excerpt: originalDoc.summary ?? originalDoc.excerpt ?? originalDoc.shortDescription ?? '',
        slug: originalDoc.slug,
        // Events use a custom status; everything else uses Payload drafts.
        isPublic: originalDoc.status ? originalDoc.status === 'published' : originalDoc._status === 'published',
      }),
    }),
    formBuilderPlugin({
      fields: { payment: false },
      redirectRelationships: ['pages'],
      formOverrides: { labels: { singular: 'Form', plural: 'Forms' }, admin: { group: 'Settings', description: 'Website forms such as the contact form. You can add or change the questions without a developer.', hidden: ({ user }) => !(user as any)?.roles?.includes('admin') }, access: { read: () => true, create: staff, update: staff, delete: staff } },
      formSubmissionOverrides: { labels: { singular: 'Form response', plural: 'Form responses' }, admin: { group: 'Settings', description: 'Messages people have sent using the website forms.', hidden: ({ user }) => !(user as any)?.roles?.includes('admin') } },
    }),
    vercelBlobStorage({
      enabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      collections: { media: true },
      token: process.env.BLOB_READ_WRITE_TOKEN,
    }),
  ],
})
