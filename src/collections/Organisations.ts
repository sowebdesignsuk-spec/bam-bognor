import type { Access, CollectionConfig } from 'payload'
import { isMemberUser, isStaffUser, publishedOrStaff, staff } from '../access'
import { escapeHtml, getRoutingAddress, layout, sendSafe, siteUrl } from '../lib/email'
import { contactField, socialLinksField } from '../fields/socials'
import { slugField } from '../fields/slug'
import { revalidatePaths } from '../lib/revalidate'

/** Members can update organisations they manage; their changes are saved as drafts for an editor to publish. */
const updateOrganisations: Access = async ({ req }) => {
  const { user, payload } = req
  if (isStaffUser(user)) return true
  if (!isMemberUser(user)) return false
  const member = await payload.findByID({ collection: 'members', id: user!.id, depth: 1, overrideAccess: true, req })
  const tier = member?.tier && typeof member.tier === 'object' ? member.tier : null
  if (member?.membershipStatus !== 'active' || !tier?.permissions?.canManageOrganisation) return false
  const ids = (member.organisations ?? []).map((o: any) => (typeof o === 'object' ? o.id : o))
  return ids.length ? { id: { in: ids } } : false
}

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
    description: 'Local groups, societies and companies. Their upcoming events show on their page automatically. When a member edits their organisation, the changes wait here as a draft: open it, check the changes, then press Publish changes.',
  },
  versions: { drafts: true },
  access: { read: publishedOrStaff, create: staff, update: updateOrganisations, delete: staff },
  hooks: {
    beforeChange: [
      ({ req, data }) => {
        // Members can never publish: their edits wait for an editor.
        if (isMemberUser(req.user)) data._status = 'draft'
        return data
      },
    ],
    afterChange: [
      async ({ doc, req, context }) => {
        if (isMemberUser(req.user) && !context?.skipNotifications) {
          await sendSafe(req.payload, {
            to: await getRoutingAddress(req.payload, 'info'),
            subject: `Organisation profile updated: ${doc.name}`,
            html: layout(
              'A member has updated their organisation',
              `<p>${escapeHtml((req.user as any)?.name ?? 'A member')} has sent changes to <strong>${escapeHtml(doc.name)}</strong>.</p><p><a href="${siteUrl()}/admin/collections/organisations/${doc.id}">Review and publish the changes</a></p>`,
            ),
          })
        }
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
