import type { GlobalConfig } from 'payload'
import { adminsOnly, anyone, staff, staffField } from '../access'
import { socialLinksField } from '../fields/socials'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site settings',
  admin: { group: 'Settings', description: 'Contact details and social media links shown in the website footer, and the email addresses that receive notifications.' },
  access: { read: anyone, update: adminsOnly },
  fields: [
    { name: 'siteName', type: 'text', defaultValue: 'Bognor Arts & Music' },
    { name: 'tagline', type: 'text' },
    { name: 'emailCheck', type: 'ui', admin: { components: { Field: '/components/admin/EmailCheck#EmailCheck' } } },
    {
      name: 'emailRouting',
      type: 'group',
      label: 'Where notifications are sent',
      access: { read: staffField },
      fields: [
        { name: 'info', type: 'email', label: 'General enquiries (info@)' },
        { name: 'events', type: 'email', label: 'Event submissions (events@)' },
        { name: 'membership', type: 'email', label: 'Membership applications (membership@)' },
      ],
    },
    {
      name: 'contact',
      type: 'group',
      label: 'Public contact details (footer)',
      fields: [
        { name: 'email', type: 'email' },
        { name: 'phone', type: 'text' },
        { name: 'address', type: 'textarea' },
      ],
    },
    socialLinksField,
  ],
}

export const Navigation: GlobalConfig = {
  slug: 'navigation',
  label: 'Menus',
  admin: { group: 'Settings', description: 'The links shown in the website header and footer. Leave empty to use the standard menu.' },
  access: { read: anyone, update: staff },
  fields: [
    {
      name: 'headerLinks',
      type: 'array',
      maxRows: 8,
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', required: true },
            { name: 'href', type: 'text', required: true, admin: { description: 'e.g. /whats-on' } },
          ],
        },
      ],
    },
    {
      name: 'footerLinks',
      type: 'array',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', required: true },
            { name: 'href', type: 'text', required: true },
          ],
        },
      ],
    },
  ],
}
