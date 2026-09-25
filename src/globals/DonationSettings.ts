import type { GlobalConfig } from 'payload'
import { staff } from '../access'
import { revalidatePaths } from '../lib/revalidate'

/** Everything about the donation form that BAM can change without a developer. */
export const DonationSettings: GlobalConfig = {
  slug: 'donation-settings',
  label: 'Donation settings',
  admin: {
    group: 'Donations',
    description: 'Suggested amounts, the fundraising target, the supporters wall and Gift Aid. The Donate page itself is edited under Website content → Pages → Donate.',
  },
  access: { read: () => true, update: staff },
  hooks: { afterChange: [async ({ req }) => revalidatePaths(req.payload, ['/donate'])] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Amounts',
          fields: [
            {
              name: 'amounts',
              type: 'array',
              label: 'Suggested amounts',
              minRows: 1,
              maxRows: 6,
              labels: { singular: 'Amount', plural: 'Amounts' },
              admin: { description: 'The buttons people can pick. There is always an "Other amount" box as well.' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'amount', type: 'number', label: 'Amount (£)', required: true, min: 1, admin: { width: '25%' } },
                    { name: 'description', type: 'text', label: 'What it pays for', admin: { width: '55%', description: 'e.g. "Prints the posters for a community gig"' } },
                    { name: 'isDefault', type: 'checkbox', label: 'Selected first', admin: { width: '20%' } },
                  ],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'minimum', type: 'number', label: 'Smallest donation (£)', defaultValue: 3, min: 1, admin: { width: '33%' } },
                { name: 'allowMonthly', type: 'checkbox', label: 'Offer monthly giving', defaultValue: true, admin: { width: '33%' } },
              ],
            },
          ],
        },
        {
          label: 'Fundraising target',
          fields: [
            {
              name: 'target',
              type: 'group',
              label: false,
              fields: [
                { name: 'show', type: 'checkbox', label: 'Show the progress bar on the Donate page', defaultValue: true },
                { name: 'heading', type: 'text', defaultValue: 'Help us reach our goal this year', admin: { description: 'e.g. "Help us raise £2,000 for the summer festival"' } },
                {
                  type: 'row',
                  fields: [
                    { name: 'amount', type: 'number', label: 'Target (£)', defaultValue: 2000, min: 1, admin: { width: '50%' } },
                    {
                      name: 'countFrom',
                      type: 'date',
                      label: 'Count donations from',
                      admin: { width: '50%', description: 'Leave blank to count from 1 January this year.', date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' } },
                    },
                  ],
                },
                { name: 'startingAmount', type: 'number', label: 'Already raised offline (£)', min: 0, admin: { description: 'Optional: cash or bank transfers to add to the total.' } },
              ],
            },
          ],
        },
        {
          label: 'Supporters wall',
          fields: [
            { name: 'showWall', type: 'checkbox', label: 'Show the supporters wall on the Donate page', defaultValue: true },
            { name: 'wallHeading', type: 'text', defaultValue: 'Thank you to our supporters' },
            { name: 'wallCount', type: 'number', label: 'How many to show', defaultValue: 12, min: 3, max: 48 },
          ],
        },
        {
          label: 'Gift Aid',
          fields: [
            {
              name: 'giftAidEnabled',
              type: 'checkbox',
              label: 'Offer Gift Aid',
              defaultValue: false,
              admin: { description: 'Only registered charities can claim Gift Aid. Turning this on adds a Gift Aid declaration and asks for the donor’s name, house and postcode.' },
            },
            {
              name: 'giftAidCharityName',
              type: 'text',
              label: 'Charity name for the declaration',
              admin: { condition: (data) => Boolean(data?.giftAidEnabled) },
            },
          ],
        },
        {
          label: 'Monthly donors',
          fields: [
            {
              name: 'manageUrl',
              type: 'text',
              label: 'Link for monthly donors to manage their giving',
              admin: { description: 'Paste the Stripe "Customer portal" login link (Stripe dashboard → Settings → Billing → Customer portal). Shown on the thank-you page.' },
            },
          ],
        },
      ],
    },
  ],
}
