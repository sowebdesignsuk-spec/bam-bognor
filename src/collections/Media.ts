import type { CollectionConfig } from 'payload'
import { anyone, staff, staffOrMember } from '../access'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Image', plural: 'Image library' },
  admin: {
    group: 'Website content',
    description: 'Photos, posters and logos used on the website. Every image needs a short description ("alt text") so people using screen readers know what it shows.',
  },
  access: {
    read: anyone,
    create: staffOrMember, // members upload event posters via the submission form
    update: staff,
    delete: staff,
  },
  hooks: {
    beforeChange: [
      ({ req, operation, data }) => {
        if (operation === 'create' && req.user?.collection === 'members') data.uploadedByMember = req.user.id
        return data
      },
    ],
  },
  fields: [
    {
      name: 'alt',
      label: 'Alt text',
      type: 'text',
      required: true,
      admin: { description: 'Describe the image for people using screen readers. For posters, summarise what the poster says.' },
    },
    {
      type: 'row',
      fields: [
        { name: 'credit', type: 'text', admin: { width: '40%', description: 'Photographer / artist credit, if required, e.g. "Jane Smith, CC BY-SA 2.0". Shown under the photo.' } },
        { name: 'creditUrl', type: 'text', label: 'Credit link', admin: { width: '30%', description: 'Where the photo came from (optional).' } },
        { name: 'licenceUrl', type: 'text', label: 'Licence link', admin: { width: '30%', description: 'Link to the licence, for Creative Commons photos (optional).' } },
      ],
    },
    {
      name: 'uploadedByMember',
      type: 'relationship',
      relationTo: 'members',
      admin: { readOnly: true, position: 'sidebar' },
    },
  ],
  upload: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    // Keep originals sensible: members often upload 12MB phone photos.
    resizeOptions: { width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true },
    formatOptions: { format: 'webp', options: { quality: 82 } },
    imageSizes: [
      { name: 'thumbnail', width: 400, height: 300, position: 'centre' },
      { name: 'card', width: 800, height: 600, position: 'centre' },
      { name: 'poster', width: 900, withoutEnlargement: true },
      { name: 'hero', width: 1600, height: 900, position: 'centre' },
      { name: 'og', width: 1200, height: 630, position: 'centre' },
    ],
    adminThumbnail: 'thumbnail',
    focalPoint: true,
  },
}
