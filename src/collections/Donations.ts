import type { CollectionAfterChangeHook, CollectionConfig } from 'payload'
import { YES_NO_CELL } from '../fields/listColumns'
import { staff, staffField } from '../access'
import { escapeHtml, getRoutingAddress, layout, sendSafe, siteUrl } from '../lib/email'
import { revalidatePaths } from '../lib/revalidate'

/** Email BAM when a donation is confirmed as paid (first payment or a monthly renewal). */
const notifyPaid: CollectionAfterChangeHook = async ({ doc, previousDoc, req, context }) => {
  if (context?.skipNotifications) return doc
  const becamePaid = doc.status === 'paid' && previousDoc?.status !== 'paid'
  if (becamePaid) {
    const who = doc.anonymous ? 'An anonymous supporter' : escapeHtml(doc.donorName || 'A supporter')
    const kind = doc.frequency === 'monthly' ? (doc.isRenewal ? 'monthly donation (renewal)' : 'new monthly donation') : 'one-off donation'
    await sendSafe(req.payload, {
      to: await getRoutingAddress(req.payload, 'info'),
      subject: `New donation: £${Number(doc.amount).toFixed(2)} (${kind})`,
      html: layout(
        'Someone has donated to BAM',
        `<p>${who} made a ${kind} of <strong>£${Number(doc.amount).toFixed(2)}</strong>.</p>
         ${doc.message ? `<blockquote>${escapeHtml(doc.message)}</blockquote>` : ''}
         ${doc.inMemoryOf ? `<p>In memory / honour of: ${escapeHtml(doc.inMemoryOf)}</p>` : ''}
         <p><a href="${siteUrl()}/admin/collections/donations/${doc.id}">View in the admin</a></p>`,
      ),
    })
  }
  if (becamePaid || doc.status !== previousDoc?.status || doc.hideFromWall !== previousDoc?.hideFromWall) {
    await revalidatePaths(req.payload, ['/donate'])
  }
  return doc
}

export const Donations: CollectionConfig = {
  slug: 'donations',
  defaultSort: '-createdAt',
  labels: { singular: 'Donation', plural: 'Donations' },
  admin: {
    useAsTitle: 'reference',
    group: 'Donations',
    defaultColumns: ['createdAt', 'amount', 'frequency', 'donorName', 'status', 'showOnWall'],
    listSearchableFields: ['donorName', 'donorEmail', 'message'],
    description:
      'Donations made through the website. They are added automatically by Stripe: you don’t need to create them. Refunds and payouts are handled in the Stripe dashboard. Download a spreadsheet: /api/donations/export',
  },
  access: {
    read: staff,
    create: () => false, // created by the website and Stripe only
    update: staff,
    delete: staff,
  },
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        const amount = Number(data.amount ?? originalDoc?.amount ?? 0)
        const who = data.anonymous ?? originalDoc?.anonymous ? 'Anonymous' : data.donorName ?? originalDoc?.donorName ?? 'Supporter'
        data.reference = `£${amount.toFixed(2)} from ${who}`
        return data
      },
    ],
    afterChange: [notifyPaid],
  },
  fields: [
    { name: 'reference', type: 'text', admin: { hidden: true } },
    {
      type: 'row',
      fields: [
        { name: 'amount', type: 'number', label: 'Amount (£)', required: true, min: 0, admin: { readOnly: true, width: '33%' } },
        {
          name: 'frequency',
          type: 'select',
          required: true,
          defaultValue: 'one_off',
          admin: { readOnly: true, width: '33%' },
          options: [
            { label: 'One-off', value: 'one_off' },
            { label: 'Monthly', value: 'monthly' },
          ],
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'started',
          index: true,
          access: { update: staffField },
          admin: { width: '33%', components: { Cell: '/components/admin/StatusCell#StatusCell' } },
          options: [
            { label: 'Started, not paid', value: 'started' },
            { label: 'Paid', value: 'paid' },
            { label: 'Payment failed', value: 'failed' },
            { label: 'Refunded', value: 'refunded' },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'donorName', type: 'text', label: 'Name', admin: { width: '50%' } },
        { name: 'donorEmail', type: 'email', label: 'Email', admin: { width: '50%' } },
      ],
    },
    { name: 'message', type: 'textarea', label: 'Message from the donor' },
    { name: 'inMemoryOf', type: 'text', label: 'In memory / honour of' },
    {
      type: 'row',
      fields: [
        { name: 'anonymous', type: 'checkbox', label: 'Asked to stay anonymous' },
        { name: 'showOnWall', type: 'checkbox', label: 'Happy to be shown on the supporters wall', admin: { components: { Cell: YES_NO_CELL } } },
        { name: 'hideFromWall', type: 'checkbox', label: 'Hide from the supporters wall', admin: { description: 'Tick to hide this message from the website.' } },
      ],
    },
    {
      name: 'giftAid',
      type: 'group',
      label: 'Gift Aid',
      admin: { condition: (data) => Boolean(data?.giftAid?.declared) },
      fields: [
        { name: 'declared', type: 'checkbox', label: 'Gift Aid declaration made' },
        { name: 'fullName', type: 'text' },
        { name: 'houseNameOrNumber', type: 'text' },
        { name: 'postcode', type: 'text' },
      ],
    },
    // ---- Monthly giving and Stripe (sidebar) ----
    { name: 'isRenewal', type: 'checkbox', label: 'Monthly renewal payment', admin: { position: 'sidebar', readOnly: true } },
    {
      name: 'subscriptionActive',
      type: 'checkbox',
      label: 'Monthly giving still active',
      admin: { position: 'sidebar', readOnly: true, condition: (data) => data?.frequency === 'monthly' && !data?.isRenewal },
    },
    { name: 'paidAt', type: 'date', admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    {
      name: 'stripe',
      type: 'group',
      label: 'Stripe references',
      admin: { position: 'sidebar' },
      fields: [
        { name: 'checkoutSessionId', type: 'text', index: true, admin: { readOnly: true } },
        { name: 'paymentIntentId', type: 'text', admin: { readOnly: true } },
        { name: 'subscriptionId', type: 'text', index: true, admin: { readOnly: true } },
        { name: 'invoiceId', type: 'text', index: true, admin: { readOnly: true } },
        { name: 'customerId', type: 'text', admin: { readOnly: true } },
        { name: 'livemode', type: 'checkbox', label: 'Real payment (not a test)', admin: { readOnly: true } },
      ],
    },
    { name: 'notes', type: 'textarea', label: 'Internal notes', admin: { position: 'sidebar' } },
  ],
}
