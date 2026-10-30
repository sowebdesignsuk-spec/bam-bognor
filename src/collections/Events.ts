import { facebookImportEndpoint } from '../lib/facebookEndpoint'
import { TITLE_CELL, listThumbField } from '../fields/listColumns'
import type {
  Access,
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
  CollectionConfig,
  Where,
} from 'payload'
import { APIError } from 'payload'
import { isMemberUser, isStaffUser, staff, staffField } from '../access'
import { slugField } from '../fields/slug'
import { escapeHtml, getRoutingAddress, layout, sendSafe, siteUrl } from '../lib/email'
import { getManagedListings } from '../lib/listings'
import { getAllowance } from '../lib/membership'
import { computeListUntil } from '../lib/recurrence'
import { revalidatePaths } from '../lib/revalidate'

/* ---------------- access ---------------- */

const readEvents: Access = ({ req: { user } }) => {
  if (isStaffUser(user)) return true
  const published: Where = { status: { equals: 'published' } }
  if (isMemberUser(user)) return { or: [published, { submittedBy: { equals: user!.id } }] }
  return published
}

/** Members may submit only if their membership is active and their tier allows it. */
const createEvents: Access = async ({ req }) => {
  const { user, payload } = req
  if (isStaffUser(user)) return true
  if (!isMemberUser(user)) return false
  const member = await payload.findByID({ collection: 'members', id: user!.id, depth: 1, overrideAccess: true, req })
  const tier = member?.tier && typeof member.tier === 'object' ? member.tier : null
  return member?.membershipStatus === 'active' && Boolean(tier?.permissions?.canSubmitEvents)
}

/** Members may edit their own submissions while still pending review. */
const updateEvents: Access = ({ req: { user } }) => {
  if (isStaffUser(user)) return true
  if (isMemberUser(user)) {
    const own: Where = { and: [{ submittedBy: { equals: user!.id } }, { status: { equals: 'pending' } }] }
    return own
  }
  return false
}

/* ---------------- hooks ---------------- */

const enforceWorkflow: CollectionBeforeChangeHook = async ({ req, operation, data, originalDoc }) => {
  const { user, payload } = req

  if (isMemberUser(user)) {
    data.status = 'pending'
    data.featured = false
    if (operation === 'create') data.submittedBy = user!.id
    else data.submittedBy = originalDoc?.submittedBy

    const allowance = await getAllowance(payload, user!.id, req)
    if (operation === 'create' && allowance.blockedReason === 'limit_reached') {
      throw new APIError(
        `You've used all ${allowance.limit} event listings for this membership year. Upgrade to Plus for unlimited events.`,
        403,
        undefined,
        true,
      )
    }
    if (!allowance.tier?.permissions?.canRequestFeatured) data.featureRequested = false

    // Members can only link events to organisations they manage.
    const orgId = typeof data.organisation === 'object' ? data.organisation?.id : data.organisation
    if (orgId) {
      const { organisations } = await getManagedListings(payload, user!.id)
      if (!organisations.some((o) => String(o.id) === String(orgId))) data.organisation = null
    }

    // "My venue isn't listed": create a draft venue for editors to complete.
    if (operation === 'create' && !data.venue && data.newVenue?.name) {
      const venue = await payload.create({
        collection: 'venues',
        draft: true,
        overrideAccess: true,
        req,
        data: {
          name: data.newVenue.name,
          address: { line1: data.newVenue.address || '' },
          _status: 'draft',
        } as any,
      })
      data.venue = venue.id
    }
  }

  const start = data.startDateTime ? new Date(data.startDateTime) : null
  const end = data.endDateTime ? new Date(data.endDateTime) : null
  if (start && end && end < start) throw new APIError('The end time must be after the start time.', 400, undefined, true)
  if (start) data.listUntil = computeListUntil(start, end, data.recurrence).toISOString()

  return data
}

const notify: CollectionAfterChangeHook = async ({ doc, previousDoc, operation, req, context }) => {
  const { payload } = req
  if (context?.skipNotifications) return doc

  const memberId = typeof doc.submittedBy === 'object' ? doc.submittedBy?.id : doc.submittedBy
  const member = memberId
    ? await payload.findByID({ collection: 'members', id: memberId, depth: 0, overrideAccess: true, req }).catch(() => null)
    : null
  const eventUrl = `${siteUrl()}/whats-on/${doc.slug}`
  const adminUrl = `${siteUrl()}/admin/collections/events/${doc.id}`

  if (operation === 'create' && doc.status === 'pending') {
    await sendSafe(payload, {
      to: await getRoutingAddress(payload, 'events'),
      subject: `Event submitted for review: ${doc.title}`,
      html: layout('New event submission', `<p>${escapeHtml(member?.name ?? 'A member')} submitted <strong>${escapeHtml(doc.title)}</strong>.</p><p><a href="${adminUrl}">Review it</a></p>`),
    })
    if (member) {
      await sendSafe(payload, {
        to: member.email,
        subject: `We've received your event: ${doc.title}`,
        html: layout('Thanks for your submission', `<p>We've received <strong>${escapeHtml(doc.title)}</strong>. A BAM editor will review it shortly, and we'll email you when it's live.</p>`),
      })
    }
  }

  if (operation === 'update' && previousDoc?.status !== doc.status && member) {
    if (doc.status === 'published') {
      await sendSafe(payload, {
        to: member.email,
        subject: `Your event is live: ${doc.title}`,
        html: layout('Your event has been approved', `<p><strong>${escapeHtml(doc.title)}</strong> is now listed on the BAM website.</p><p><a href="${eventUrl}">View it</a></p>`),
      })
    }
    if (doc.status === 'rejected') {
      await sendSafe(payload, {
        to: member.email,
        subject: `About your event: ${doc.title}`,
        replyTo: await getRoutingAddress(payload, 'events'),
        html: layout(
          'Your event submission',
          `<p>Unfortunately we couldn't list <strong>${escapeHtml(doc.title)}</strong>.</p>${doc.rejectionReason ? `<p>${escapeHtml(doc.rejectionReason)}</p>` : ''}<p>Reply to this email if you have any questions.</p>`,
        ),
      })
    }
  }

  if (doc.status === 'published' || previousDoc?.status === 'published') {
    await revalidatePaths(payload, ['/', '/whats-on', `/whats-on/${doc.slug}`, '/venues/[slug]', '/organisations/[slug]'])
  }
  return doc
}

/* ---------------- collection ---------------- */

export const Events: CollectionConfig = {
  slug: 'events',
  defaultSort: '-startDateTime',
  labels: { singular: 'Event', plural: 'Events' },
  admin: {
    preview: (doc) => (doc?.slug && (doc._status === 'published' || doc.status === 'published') ? `${process.env.NEXT_PUBLIC_SITE_URL || ''}/whats-on/${doc.slug}` : null),
    useAsTitle: 'title',
    group: "What's On",
    defaultColumns: ['listThumb', 'title', 'startDateTime', 'venue', 'status'],
    listSearchableFields: ['title', 'summary'],
    components: { beforeListTable: ['/components/admin/FacebookImport#FacebookImport'] },
    description: 'Everything listed on What\'s On. Events sent in by members show as "Waiting for review": open one, check it, then change its Status to Published or Rejected. Past events disappear from the website automatically but stay here.',
  },
  access: { read: readEvents, create: createEvents, update: updateEvents, delete: staff },
  endpoints: [facebookImportEndpoint],
  hooks: { beforeChange: [enforceWorkflow], afterChange: [notify] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Details',
          fields: [
            { name: 'title', type: 'text', required: true, admin: { components: { Cell: TITLE_CELL } } },
            { name: 'summary', type: 'textarea', maxLength: 200, admin: { description: 'One or two sentences for listings (max 200 characters).' } },
            {
              name: 'description',
              type: 'richText',
              required: true,
              admin: { description: 'Include everything that is on the poster. People using screen readers cannot read poster images.' },
            },
            {
              name: 'poster',
              type: 'upload',
              relationTo: 'media',
              admin: { description: 'Main image or poster (JPG, PNG or WebP, max 5MB).' },
            },
            { name: 'categories', type: 'relationship', relationTo: 'event-categories', hasMany: true, required: true },
          ],
        },
        {
          label: 'When & where',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'startDateTime', label: 'Starts', type: 'date', required: true, admin: { date: { pickerAppearance: 'dayAndTime', displayFormat: 'd MMM yyyy, HH:mm' } } },
                { name: 'endDateTime', label: 'Ends', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime', displayFormat: 'd MMM yyyy, HH:mm' } } },
              ],
            },
            {
              name: 'recurrence',
              type: 'group',
              label: 'Repeats',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'frequency',
                      type: 'select',
                      defaultValue: 'none',
                      options: [
                        { label: 'Does not repeat', value: 'none' },
                        { label: 'Every week', value: 'weekly' },
                        { label: 'Every two weeks', value: 'fortnightly' },
                        { label: 'Monthly on the same date', value: 'monthly_date' },
                        { label: 'Monthly on the same weekday (e.g. 2nd Thursday)', value: 'monthly_weekday' },
                      ],
                    },
                    { name: 'until', label: 'Repeat until', type: 'date', admin: { condition: (_, s) => s?.frequency && s.frequency !== 'none' } },
                  ],
                },
                {
                  name: 'exceptions',
                  label: 'Skip these dates',
                  type: 'array',
                  admin: { condition: (_, s) => s?.frequency && s.frequency !== 'none' },
                  fields: [{ name: 'date', type: 'date', required: true }],
                },
              ],
            },
            { name: 'venue', type: 'relationship', relationTo: 'venues' },
            {
              name: 'newVenue',
              label: 'Venue not listed?',
              type: 'group',
              admin: { description: 'If the venue is not in the directory, enter it here. A draft venue will be created for editors to complete.' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'name', type: 'text' },
                    { name: 'address', type: 'text' },
                  ],
                },
              ],
            },
            {
              name: 'listUntil',
              type: 'date',
              index: true,
              admin: { readOnly: true, description: 'Calculated automatically: the event leaves public listings after this time.' },
            },
          ],
        },
        {
          label: 'Tickets & access',
          fields: [
            {
              name: 'price',
              type: 'group',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'isFree', type: 'checkbox', label: 'Free admission' },
                    { name: 'priceText', type: 'text', label: 'Price', admin: { condition: (_, s) => !s?.isFree, description: 'e.g. "£8 / £5 concessions"' } },
                  ],
                },
              ],
            },
            { name: 'bookingUrl', type: 'text', label: 'Booking / website URL' },
            { name: 'facebookUrl', type: 'text', label: 'Facebook event link', admin: { description: 'Filled in automatically when an event is imported from Facebook. Shown as a “Facebook event” link.' } },
            { name: 'bookingContact', type: 'text', label: 'Booking or contact details' },
            { name: 'accessibilityInfo', type: 'textarea', label: 'Accessibility information' },
            {
              name: 'ageGroup',
              type: 'select',
              label: 'Suitable for',
              options: [
                { label: 'All ages', value: 'all' },
                { label: 'Families / children', value: 'family' },
                { label: '12+', value: '12' },
                { label: '16+', value: '16' },
                { label: '18+ only', value: '18' },
              ],
            },
            { name: 'otherInfo', type: 'textarea', label: 'Other relevant information' },
            { name: 'imageRightsConfirmed', type: 'checkbox', label: 'Submitter confirmed they have permission to use the image' },
          ],
        },
      ],
    },
    slugField('title'),
    // ---- Workflow (sidebar) ----
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'published',
      index: true,
      access: { update: staffField },
      admin: {
        position: 'sidebar',
        description: 'Only Published events appear on the website.',
        components: { Cell: '/components/admin/StatusCell#StatusCell' },
      },
      options: [
        { label: 'Waiting for review', value: 'pending' },
        { label: 'Published (live on website)', value: 'published' },
        { label: 'Rejected', value: 'rejected' },
      ],
    },
    {
      name: 'rejectionReason',
      type: 'textarea',
      access: { update: staffField },
      admin: { position: 'sidebar', condition: (d) => d?.status === 'rejected', description: 'Sent to the member.' },
    },
    {
      name: 'featureRequested',
      type: 'checkbox',
      label: 'Member asked for this to be featured',
      admin: { position: 'sidebar', description: 'Paid members can ask for a homepage spot. Tick "Featured" below if you agree.' },
    },
    { name: 'featured', type: 'checkbox', access: { update: staffField }, admin: { position: 'sidebar', description: 'Show on the homepage.' } },
    { name: 'organisation', type: 'relationship', relationTo: 'organisations', admin: { position: 'sidebar' } },
    {
      name: 'submittedBy',
      type: 'relationship',
      relationTo: 'members',
      access: { update: staffField },
      admin: { position: 'sidebar', readOnly: true },
    },
    listThumbField('poster'),
  ],
}
