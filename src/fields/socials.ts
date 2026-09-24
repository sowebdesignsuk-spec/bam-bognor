import type { Field } from 'payload'

export const socialLinksField: Field = {
  name: 'socials',
  label: 'Social media links',
  type: 'array',
  labels: { singular: 'Link', plural: 'Links' },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'platform',
          type: 'select',
          required: true,
          options: ['Facebook', 'Instagram', 'X / Twitter', 'TikTok', 'YouTube', 'LinkedIn', 'Bandcamp', 'SoundCloud', 'Spotify', 'Other'],
        },
        { name: 'url', type: 'text', required: true, label: 'URL' },
      ],
    },
  ],
}

export const contactField: Field = {
  name: 'contact',
  type: 'group',
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', label: 'Contact name' },
        { name: 'email', type: 'email' },
        { name: 'phone', type: 'text' },
      ],
    },
  ],
}
