import type { CollectionAfterChangeHook, CollectionConfig } from 'payload'
import { staff, staffField } from '../access'
import { escapeHtml, getRoutingAddress, layout, sendSafe, siteUrl } from '../lib/email'
import { addManager, LISTING_COLLECTION } from '../lib/listings'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

const onChange: CollectionAfterChangeHook = async ({ doc, previousDoc, operation, req, context }) => {
  const { payload } = req
  if (context?.skipNotifications) return doc
  const type = doc.listingType as 'venue' | 'organisation'
  const listingId = idOf(type === 'venue' ? doc.venue : doc.organisation)
  const coll = LISTING_COLLECTION[type]
  const listing: any = listingId ? await payload.findByID({ collection: coll, id: listingId, depth: 0, overrideAccess: true, draft: true, req }).catch(() => null) : null
  const member: any = await payload.findByID({ collection: 'members', id: idOf(doc.member), depth: 0, overrideAccess: true, req }).catch(() => null)
  const listingName = listing?.name ?? 'your listing'
  const isNew = doc.kind === 'new'

  if (operation === 'create') {
    await sendSafe(payload, {
      to: await getRoutingAddress(payload, 'info'),
      subject: isNew ? `New ${type} added for approval: ${listingName}` : `Listing claim: ${listingName}`,
      html: layout(
        isNew ? `New ${type} to approve` : 'Someone has claimed a listing',
        `<p>${escapeHtml(member?.name ?? 'Someone')} (${escapeHtml(doc.role || 'no role given')}) ${isNew ? 'has added' : 'wants to manage'} <strong>${escapeHtml(listingName)}</strong>.</p>
         ${doc.note ? `<blockquote>${escapeHtml(doc.note)}</blockquote>` : ''}
         <p><a href="${siteUrl()}/admin/collections/listing-claims/${doc.id}">Review it</a></p>`,
      ),
    })
    return doc
  }

  if (previousDoc?.status === doc.status) return doc

  if (doc.status === 'approved' && listingId && member) {
    const ok = await addManager(payload, type, listingId, member.id, req)
    if (isNew && listing?._status !== 'published') {
      await payload.update({ collection: coll, id: listingId, overrideAccess: true, req, context: { skipNotifications: true }, data: { _status: 'published' } as any })
    }
    await sendSafe(payload, {
      to: member.email,
      subject: isNew ? `${listingName} is now listed on BAM` : `You now manage ${listingName} on BAM`,
      html: layout(
        isNew ? 'Your listing is live' : 'Your claim has been approved',
        ok
          ? `<p>You can now update <strong>${escapeHtml(listingName)}</strong> from your member area.</p><p><a href="${siteUrl()}/members">Go to my dashboard</a></p>`
          : `<p>Your claim for ${escapeHtml(listingName)} was approved, but the listing already has the maximum number of managers. Please contact BAM.</p>`,
      ),
    })
  }

  if (doc.status === 'rejected' && member) {
    await sendSafe(payload, {
      to: member.email,
      subject: `About your request for ${listingName}`,
      replyTo: await getRoutingAddress(payload, 'info'),
      html: layout(
        'We couldn’t approve your request',
        `<p>Thanks for your interest in managing <strong>${escapeHtml(listingName)}</strong>. We weren’t able to approve it this time.</p>${doc.messageToClaimant ? `<p>${escapeHtml(doc.messageToClaimant)}</p>` : ''}<p>Just reply to this email if you have any questions.</p>`,
      ),
    })
  }
  return doc
}

/** Requests to manage a venue or organisation, and brand-new listings added by the public. */
export const ListingClaims: CollectionConfig = {
  slug: 'listing-claims',
  defaultSort: '-createdAt',
  labels: { singular: 'Listing claim', plural: 'Listing claims' },
  admin: {
    useAsTitle: 'summary',
    group: "What's On",
    defaultColumns: ['summary', 'kind', 'status', 'createdAt'],
    description:
      'People asking to manage a venue or organisation, and new listings they have added. Check the person is genuine (their role, email address, note), then set Status to Approved: they become a manager, and new listings go live. Or Reject with a short message.',
  },
  access: { read: staff, create: () => false, update: staff, delete: staff },
  hooks: {
    beforeChange: [
      async ({ data, req, originalDoc }) => {
        const type = data.listingType ?? originalDoc?.listingType
        const lid = idOf(type === 'venue' ? data.venue ?? originalDoc?.venue : data.organisation ?? originalDoc?.organisation)
        const mid = idOf(data.member ?? originalDoc?.member)
        const [l, m]: any[] = await Promise.all([
          lid ? req.payload.findByID({ collection: LISTING_COLLECTION[type as 'venue'], id: lid, depth: 0, overrideAccess: true, draft: true, req }).catch(() => null) : null,
          mid ? req.payload.findByID({ collection: 'members', id: mid, depth: 0, overrideAccess: true, req }).catch(() => null) : null,
        ])
        const kind = data.kind ?? originalDoc?.kind
        data.summary = `${m?.name ?? 'Someone'} ${kind === 'new' ? 'added' : 'claimed'} ${l?.name ?? 'a listing'}`
        return data
      },
    ],
    afterChange: [onChange],
  },
  fields: [
    { name: 'summary', type: 'text', admin: { hidden: true } },
    {
      type: 'row',
      fields: [
        {
          name: 'kind',
          type: 'select',
          required: true,
          defaultValue: 'claim',
          admin: { readOnly: true, width: '50%' },
          options: [
            { label: 'Claim an existing listing', value: 'claim' },
            { label: 'New listing added', value: 'new' },
          ],
        },
        {
          name: 'listingType',
          type: 'select',
          required: true,
          admin: { readOnly: true, width: '50%' },
          options: [
            { label: 'Venue', value: 'venue' },
            { label: 'Organisation', value: 'organisation' },
          ],
        },
      ],
    },
    { name: 'venue', type: 'relationship', relationTo: 'venues', admin: { condition: (d) => d?.listingType === 'venue' } },
    { name: 'organisation', type: 'relationship', relationTo: 'organisations', admin: { condition: (d) => d?.listingType === 'organisation' } },
    { name: 'member', type: 'relationship', relationTo: 'members', required: true, label: 'Person', admin: { readOnly: true } },
    { name: 'role', type: 'text', label: 'Their role', admin: { readOnly: true } },
    { name: 'note', type: 'textarea', label: 'Their note to BAM', admin: { readOnly: true } },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      index: true,
      access: { update: staffField },
      admin: { position: 'sidebar', components: { Cell: '/components/admin/StatusCell#StatusCell' }, description: 'Changing this emails the person.' },
      options: [
        { label: 'Waiting for review', value: 'pending' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected', value: 'rejected' },
      ],
    },
    {
      name: 'messageToClaimant',
      type: 'textarea',
      label: 'Message to the person',
      admin: { position: 'sidebar', condition: (d) => d?.status === 'rejected', description: 'Included in the email.' },
    },
    { name: 'adminNotes', type: 'textarea', label: 'Internal notes', admin: { position: 'sidebar' } },
  ],
}

/** Invitations from a listing's manager to a colleague (up to 3 managers per listing). */
export const ListingInvites: CollectionConfig = {
  slug: 'listing-invites',
  labels: { singular: 'Listing invitation', plural: 'Listing invitations' },
  admin: { hidden: true },
  access: { read: staff, create: () => false, update: staff, delete: staff },
  fields: [
    { name: 'token', type: 'text', required: true, unique: true, index: true },
    { name: 'listingType', type: 'select', required: true, options: ['venue', 'organisation'] },
    { name: 'venue', type: 'relationship', relationTo: 'venues' },
    { name: 'organisation', type: 'relationship', relationTo: 'organisations' },
    { name: 'email', type: 'email', required: true },
    { name: 'invitedBy', type: 'relationship', relationTo: 'members' },
    { name: 'expiresAt', type: 'date', required: true },
    { name: 'acceptedBy', type: 'relationship', relationTo: 'members' },
  ],
}

/** Monthly page-view counts for each listing (for the managers' stats). */
export const ListingViews: CollectionConfig = {
  slug: 'listing-views',
  labels: { singular: 'Listing views', plural: 'Listing views' },
  admin: { hidden: true },
  access: { read: staff, create: () => false, update: () => false, delete: staff },
  indexes: [{ fields: ['listingType', 'listingId', 'month'], unique: true }],
  fields: [
    { name: 'listingType', type: 'select', required: true, options: ['venue', 'organisation'] },
    { name: 'listingId', type: 'number', required: true },
    { name: 'month', type: 'text', required: true, admin: { description: 'YYYY-MM' } },
    { name: 'count', type: 'number', required: true, defaultValue: 0 },
  ],
}
