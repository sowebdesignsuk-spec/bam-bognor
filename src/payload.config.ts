import { postgresAdapter } from '@payloadcms/db-postgres'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { resendAdapter } from '@payloadcms/email-resend'
import { formBuilderPlugin } from '@payloadcms/plugin-form-builder'
import { searchPlugin } from '@payloadcms/plugin-search'
import { seoPlugin } from '@payloadcms/plugin-seo'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { staff } from './access'
import { bamEditor } from './lib/editor'
import { Donations } from './collections/Donations'
import { Events } from './collections/Events'
import { ListingClaims, ListingInvites, ListingViews } from './collections/ListingClaims'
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
import { DonationSettings } from './globals/DonationSettings'
import { Navigation, SiteSettings } from './globals/SiteSettings'
import { blobStorage } from './lib/blobStorage'
import { migrations } from './migrations'
import { emailStatusEndpoint, emailTestEndpoint } from './lib/emailEndpoints'
import { deleteSampleContent, geocodeVenues, importPhotos, importVenues, loadSampleContent } from './seed/endpoints'
import { notifyFormSubmission } from './lib/forms'
import { exportDonations, stripeWebhook } from './lib/donations/endpoints'
import { listingViewEndpoint } from './lib/listingViews'
import { ensureStarterData } from './seed/starter'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SITE_URL || '',
  admin: {
    user: Users.slug,
    avatar: { Component: '/components/admin/Avatar#Avatar' }, // photo or initials, name and role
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
    Donations,
    ListingClaims,
    ListingInvites,
    ListingViews,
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
  globals: [SiteSettings, Navigation, DonationSettings],
  endpoints: [emailStatusEndpoint, emailTestEndpoint, loadSampleContent, deleteSampleContent, importVenues, importPhotos, geocodeVenues, stripeWebhook, exportDonations, listingViewEndpoint],
  // Creates the agreed membership types, the Homepage and the contact form if they are missing.
  onInit: ensureStarterData,
  editor: bamEditor,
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
  // Email: Resend once BAM has its own domain; until then a Gmail (or any SMTP) account works.
  // With neither set (local dev), Payload logs emails to the console instead.
  email: process.env.RESEND_API_KEY
    ? resendAdapter({
        apiKey: process.env.RESEND_API_KEY,
        defaultFromAddress: process.env.EMAIL_FROM || 'noreply@example.org',
        defaultFromName: 'Bognor Arts & Music',
      })
    : process.env.SMTP_USER && process.env.SMTP_PASS
      ? nodemailerAdapter({
          defaultFromAddress: process.env.EMAIL_FROM || process.env.SMTP_USER,
          defaultFromName: 'Bognor Arts & Music',
          skipVerify: true,
          // Optional while testing: send every email to one inbox instead of the real recipient
          overrideRecipientAddress: process.env.EMAIL_SEND_ALL_TO || undefined,
          transportOptions: {
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: Number(process.env.SMTP_PORT || 465),
            secure: Number(process.env.SMTP_PORT || 465) === 465,
            auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS.replace(/\s+/g, '') },
          },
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
      formOverrides: {
        labels: { singular: 'Form', plural: 'Forms' },
        admin: {
          group: 'Website content',
          description:
            'Website forms such as the contact form. Change the questions, the thank-you message and who gets emailed, without a developer. To show a form on a page, add a "Form" section to that page.',
        },
        access: { read: () => true, create: staff, update: staff, delete: staff },
      },
      formSubmissionOverrides: {
        labels: { singular: 'Message', plural: 'Form messages' },
        defaultSort: '-createdAt',
        admin: {
          group: 'Website content',
          defaultColumns: ['form', 'createdAt', 'handled'],
          description: 'Messages people have sent using the website forms. Tick "Dealt with" when you have replied.',
        },
        access: { read: staff, update: staff, delete: staff },
        fields: ({ defaultFields }) => [
          ...defaultFields,
          { name: 'handled', type: 'checkbox', label: 'Dealt with', defaultValue: false, admin: { position: 'sidebar' } },
          { name: 'notes', type: 'textarea', label: 'Internal notes', admin: { position: 'sidebar' } },
        ],
        hooks: { afterChange: [notifyFormSubmission] },
      },
    }),
    blobStorage({ collections: ['media'] }),
  ],
})
