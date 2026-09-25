import type { CollectionConfig } from 'payload'
import { staff, staffField, staffOrSelfMember } from '../access'
import { socialLinksField } from '../fields/socials'
import { layout, siteUrl } from '../lib/email'

/**
 * Approved BAM members. A separate auth collection from staff `users`, so members can never
 * sign in to /admin. They use the front-end member portal (/members) instead.
 * Members are created by approving a membership application, not by self-registration.
 */
export const Members: CollectionConfig = {
  slug: 'members',
  labels: { singular: 'Member', plural: 'Members' },
  admin: {
    useAsTitle: 'name',
    group: 'Membership',
    defaultColumns: ['name', 'email', 'tier', 'membershipStatus', 'memberSince'],
    listSearchableFields: ['name', 'email'],
    description: 'Approved BAM members. Members are added automatically when you approve a membership application.',
  },
  auth: {
    forgotPassword: {
      generateEmailSubject: () => 'Reset your BAM password',
      generateEmailHTML: (args) => {
        const url = `${siteUrl()}/members/reset-password?token=${args?.token}`
        return layout('Reset your password', `<p>Someone asked to reset the password for your BAM member account. If that was you, use this link within the next hour:</p><p><a href="${url}">Choose a new password</a></p><p>If it wasn't you, you can ignore this email.</p>`)
      },
    },
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    tokenExpiration: 60 * 60 * 24 * 7,
  },
  access: {
    create: staff,
    read: staffOrSelfMember,
    update: staffOrSelfMember,
    delete: staff,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      type: 'row',
      fields: [
        { name: 'phone', type: 'text' },
        { name: 'location', type: 'text', admin: { description: 'Town / area' } },
      ],
    },
    { name: 'website', type: 'text' },
    socialLinksField,
    {
      name: 'organisations',
      type: 'relationship',
      relationTo: 'organisations',
      hasMany: true,
      access: { update: staffField },
      admin: { description: 'Organisation profiles this member can manage and submit events for. Their membership type sets how many people can share one organisation (Plus Organisation: 3).' },
      validate: async (value: any, { req, id, siblingData }: any) => {
        const ids: (number | string)[] = (value ?? []).map((o: any) => (typeof o === 'object' ? o?.id : o)).filter(Boolean)
        if (!ids.length) return true
        const tierId = typeof siblingData?.tier === 'object' ? siblingData.tier?.id : siblingData?.tier
        const tier = tierId ? await req.payload.findByID({ collection: 'membership-tiers', id: tierId, depth: 0, overrideAccess: true, req }).catch(() => null) : null
        const limit = tier?.permissions?.organisationLogins || 1
        for (const orgId of ids) {
          const { totalDocs } = await req.payload.count({
            collection: 'members',
            overrideAccess: true,
            req,
            where: { and: [{ organisations: { in: [orgId] } }, ...(id ? [{ id: { not_equals: id } }] : [])] },
          })
          if (totalDocs + 1 > limit) {
            return `This organisation already has ${totalDocs} ${totalDocs === 1 ? 'person' : 'people'} managing it. ${tier?.name ?? 'This membership'} allows ${limit}.`
          }
        }
        return true
      },
    },
    { name: 'practiceType', type: 'text', label: 'Type of practice / activity' },
    { name: 'practiceDescription', type: 'textarea', label: 'Artistic / creative / community practice' },
    { name: 'areasOfInterest', type: 'textarea' },
    { name: 'skills', type: 'textarea', label: 'Relevant skills or experience' },
    { name: 'showInDirectory', type: 'checkbox', defaultValue: true, label: 'Show me in the member directory (paid members)' },

    // ---- Membership & billing (staff / Stripe webhooks only) ----
    {
      name: 'tier',
      type: 'relationship',
      relationTo: 'membership-tiers',
      required: true,
      access: { update: staffField },
      admin: { position: 'sidebar' },
    },
    {
      name: 'membershipStatus',
      type: 'select',
      required: true,
      defaultValue: 'active',
      access: { update: staffField },
      admin: { position: 'sidebar', components: { Cell: '/components/admin/StatusCell#StatusCell' } },
      options: [
        { label: 'Awaiting payment', value: 'awaiting_payment' },
        { label: 'Active', value: 'active' },
        { label: 'Payment overdue', value: 'past_due' },
        { label: 'Lapsed', value: 'lapsed' },
        { label: 'Cancelled', value: 'cancelled' },
        { label: 'Suspended', value: 'suspended' },
      ],
    },
    { name: 'memberSince', type: 'date', access: { update: staffField }, admin: { position: 'sidebar' } },
    {
      name: 'billing',
      type: 'group',
      access: { update: staffField },
      admin: { description: 'Maintained automatically by Stripe (Phase 4).' },
      fields: [
        { name: 'stripeCustomerId', type: 'text', admin: { readOnly: true } },
        { name: 'stripeSubscriptionId', type: 'text', admin: { readOnly: true } },
        { name: 'currentPeriodEnd', type: 'date', admin: { readOnly: true } },
      ],
    },
    {
      name: 'application',
      type: 'relationship',
      relationTo: 'membership-applications',
      access: { update: staffField },
      admin: { readOnly: true, position: 'sidebar' },
    },
    { name: 'adminNotes', type: 'textarea', access: { read: staffField, update: staffField } },
  ],
}
