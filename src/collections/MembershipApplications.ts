import crypto from 'crypto'
import type { CollectionAfterChangeHook, CollectionConfig } from 'payload'
import { anyone, staff, staffField } from '../access'
import { socialLinksField } from '../fields/socials'
import { getRoutingAddress, layout, sendSafe, siteUrl, escapeHtml } from '../lib/email'
import { addManager, tierAllowsListing } from '../lib/listings'

/**
 * Spec s9 approval flow:
 * Applicant submits → admin notified + acknowledgement → review (editable) →
 * Approve / Request more info / Reject → member account created where appropriate.
 * Paid tiers: member is created as `awaiting_payment`; Stripe Checkout activates them (Phase 4).
 */
const onStatusChange: CollectionAfterChangeHook = async ({ doc, previousDoc, operation, req, context }) => {
  const { payload } = req
  if (context?.skipNotifications) return doc

  if (operation === 'create') {
    await sendSafe(payload, {
      to: doc.email,
      subject: 'We have received your BAM membership application',
      html: layout(
        `Thanks, ${doc.name}`,
        `<p>We've received your application to join Bognor Arts &amp; Music. A member of the team will review it and get back to you.</p>`,
      ),
    })
    await sendSafe(payload, {
      to: await getRoutingAddress(payload, 'membership'),
      subject: `New membership application: ${doc.name}`,
      html: layout('New membership application', `<p><a href="${siteUrl()}/admin/collections/membership-applications/${doc.id}">Review ${escapeHtml(doc.name)}'s application</a></p>`),
    })
    return doc
  }

  if (previousDoc?.status === doc.status) return doc

  if (doc.status === 'more_info_requested') {
    await sendSafe(payload, {
      to: doc.email,
      subject: 'Your BAM membership application: a quick question',
      replyTo: await getRoutingAddress(payload, 'membership'),
      html: layout(
        `Hi ${doc.name}`,
        `<p>Thanks for applying to BAM. Before we can go ahead we need a little more information:</p>
         <blockquote>${escapeHtml(doc.messageToApplicant || '')}</blockquote>
         <p>Just reply to this email.</p>`,
      ),
    })
  }

  if (doc.status === 'rejected') {
    await sendSafe(payload, {
      to: doc.email,
      subject: 'Your BAM membership application',
      replyTo: await getRoutingAddress(payload, 'membership'),
      html: layout(
        `Hi ${doc.name}`,
        `<p>Thank you for applying to BAM. Unfortunately we're unable to approve your application at this time.</p>
         ${doc.messageToApplicant ? `<p>${escapeHtml(doc.messageToApplicant)}</p>` : ''}`,
      ),
    })
  }

  if (doc.status === 'approved' && !doc.member) {
    const tierId = typeof doc.requestedTier === 'object' ? doc.requestedTier?.id : doc.requestedTier
    const tier = tierId ? await payload.findByID({ collection: 'membership-tiers', id: tierId, req, overrideAccess: true }) : null
    const isPaid = Boolean(tier?.isPaid)

    const member = await payload.create({
      collection: 'members',
      overrideAccess: true,
      req,
      data: {
        email: doc.email,
        // Random password; the member sets their own via the emailed reset link.
        password: crypto.randomBytes(24).toString('hex'),
        name: doc.name,
        phone: doc.phone,
        location: doc.location,
        website: doc.website,
        socials: doc.socials,
        practiceType: doc.practiceType,
        practiceDescription: doc.practiceDescription,
        areasOfInterest: doc.areasOfInterest,
        skills: doc.skills,
        tier: tierId,
        membershipStatus: isPaid ? 'awaiting_payment' : 'active',
        memberSince: isPaid ? undefined : new Date().toISOString(),
        application: doc.id,
      },
    })

    // Organisation members get a draft organisation profile for editors to finish and publish.
    if (tier?.permissions?.canManageOrganisation && tierAllowsListing(tier, 'organisation') && doc.organisationName) {
      const existingOrg = await payload.find({ collection: 'organisations', where: { name: { equals: doc.organisationName } }, limit: 1, depth: 0, overrideAccess: true, draft: true, req })
      const org =
        existingOrg.docs[0] ??
        (await payload.create({
          collection: 'organisations',
          draft: true,
          overrideAccess: true,
          req,
          data: { name: doc.organisationName, website: doc.website, shortDescription: (doc.practiceDescription || '').slice(0, 300), _status: 'draft' } as any,
        }))
      await payload.update({ collection: 'members', id: member.id, data: { organisations: [org.id] }, overrideAccess: true, req })
    }

    // Venue members get their venue (a draft for editors to check and publish), which they manage.
    if (tier?.permissions?.canManageOrganisation && tierAllowsListing(tier, 'venue') && doc.venueName) {
      const existing = await payload.find({ collection: 'venues', where: { name: { equals: doc.venueName } }, limit: 1, depth: 0, overrideAccess: true, draft: true, req })
      const venue =
        existing.docs[0] ??
        (await payload.create({
          collection: 'venues',
          draft: true,
          overrideAccess: true,
          req,
          context: { skipNotifications: true },
          data: {
            name: doc.venueName,
            address: { line1: doc.venueAddress || undefined, postcode: doc.venuePostcode || undefined },
            website: doc.website || undefined,
            staffNotes: `Created from ${doc.name}'s Venue membership application. Check the details, then publish.`,
            _status: 'draft',
          } as any,
        }))
      await addManager(payload, 'venue', venue.id, member.id, req)
    }

    await payload.update({
      collection: 'membership-applications',
      id: doc.id,
      data: { member: member.id },
      req,
      overrideAccess: true,
      context: { skipNotifications: true },
    })

    const token = await payload.forgotPassword({
      collection: 'members',
      data: { email: doc.email },
      disableEmail: true,
      req,
    })

    const setPasswordUrl = `${siteUrl()}/members/reset-password?token=${token}`
    await sendSafe(payload, {
      to: doc.email,
      subject: 'Welcome to BAM: your membership has been approved',
      html: layout(
        `Welcome to BAM, ${doc.name}!`,
        `<p>Your membership application has been approved.</p>
         ${isPaid ? `<p>Your membership (${escapeHtml(tier?.name ?? '')}) becomes active once your first annual payment is complete. We'll send your secure payment link separately.</p>` : ''}
         <p><a href="${setPasswordUrl}">Set your password and sign in</a></p>`,
      ),
    })
  }

  return doc
}

export const MembershipApplications: CollectionConfig = {
  slug: 'membership-applications',
  defaultSort: '-createdAt',
  labels: { singular: 'Membership application', plural: 'Membership applications' },
  admin: {
    useAsTitle: 'name',
    group: 'Membership',
    defaultColumns: ['name', 'organisationName', 'requestedTier', 'status', 'createdAt'],
    description: 'People who have filled in the "Join BAM" form. Open an application, read it, then set its Status. Approving one creates their member account and emails them automatically.',
    listSearchableFields: ['name', 'email', 'organisationName'],
  },
  access: {
    create: anyone, // public application form (Turnstile-protected on the front end)
    read: staff,
    update: staff,
    delete: staff,
  },
  hooks: {
    beforeChange: [
      ({ req, operation, data }) => {
        // Public submissions always start as "new", whatever the request says.
        if (operation === 'create' && req.user?.collection !== 'users') {
          data.status = 'new'
          data.member = undefined
          data.consentedAt = new Date().toISOString()
        }
        return data
      },
    ],
    afterChange: [onStatusChange],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Applicant',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'name', type: 'text', required: true },
                { name: 'organisationName', type: 'text', label: 'Organisation (if applicable)' },
              ],
            },
            {
              type: 'row',
              admin: { condition: (d) => Boolean(d?.venueName) },
              fields: [
                { name: 'venueName', type: 'text', label: 'Venue name' },
                { name: 'venueAddress', type: 'text', label: 'Venue address' },
                { name: 'venuePostcode', type: 'text', label: 'Venue postcode' },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'email', type: 'email', required: true },
                { name: 'phone', type: 'text' },
                { name: 'location', type: 'text' },
              ],
            },
            { name: 'website', type: 'text' },
            socialLinksField,
            { name: 'requestedTier', type: 'relationship', relationTo: 'membership-tiers', required: true, label: 'Membership type' },
            {
              name: 'concessionDeclared',
              type: 'checkbox',
              label: 'Confirmed they qualify for the concession rate',
              admin: { description: 'Honour system: student, over 65 or unwaged. No proof is asked for.' },
            },
          ],
        },
        {
          label: 'Practice',
          fields: [
            { name: 'practiceType', type: 'text', label: 'Type of practice / activity', required: true },
            { name: 'practiceDescription', type: 'textarea', label: 'Describe your artistic, creative or community practice', required: true },
            { name: 'areasOfInterest', type: 'textarea' },
            { name: 'skills', type: 'textarea', label: 'Relevant skills or experience' },
            {
              name: 'additionalAnswers',
              type: 'json',
              admin: { description: 'Answers to any extra questions BAM adds to the form later.' },
            },
          ],
        },
        {
          label: 'Consent',
          fields: [
            { name: 'privacyConsent', type: 'checkbox', required: true, label: 'Agreed to the privacy notice' },
            { name: 'newsletterOptIn', type: 'checkbox', label: 'Opted in to the newsletter' },
            { name: 'consentedAt', type: 'date', admin: { readOnly: true } },
          ],
        },
      ],
    },
    // ---- Review (sidebar, staff only) ----
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      access: { update: staffField },
      admin: {
        position: 'sidebar',
        description: 'Changing this sends the applicant an email.',
        components: { Cell: '/components/admin/StatusCell#StatusCell' },
      },
      options: [
        { label: 'New: please review', value: 'new' },
        { label: 'More information requested', value: 'more_info_requested' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected', value: 'rejected' },
      ],
    },
    {
      name: 'messageToApplicant',
      type: 'textarea',
      access: { read: staffField, update: staffField },
      admin: {
        position: 'sidebar',
        description: 'Included in the email when requesting more information or rejecting.',
        condition: (data) => ['more_info_requested', 'rejected'].includes(data?.status),
      },
    },
    { name: 'adminNotes', type: 'textarea', access: { read: staffField, update: staffField }, admin: { position: 'sidebar', description: 'Internal only.' } },
    {
      name: 'member',
      type: 'relationship',
      relationTo: 'members',
      access: { update: staffField },
      admin: { position: 'sidebar', readOnly: true, description: 'Created automatically on approval.' },
    },
  ],
}
