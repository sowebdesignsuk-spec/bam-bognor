import type { CollectionConfig } from 'payload'
import { TITLE_CELL, listStatusField, listThumbField } from '../fields/listColumns'
import { publishedOrStaff, staff, staffField } from '../access'
import { contactField, socialLinksField } from '../fields/socials'
import { slugField } from '../fields/slug'
import { listingUpdateAccess, managersField, memberEditStatus, notifyListingEdit } from '../lib/listings'
import { revalidatePaths } from '../lib/revalidate'
import { geocodeVenue } from '../lib/geocode'

export const capacityBands = [
  { label: 'Up to 50', value: 'xs' },
  { label: '51–100', value: 's' },
  { label: '101–250', value: 'm' },
  { label: '251–500', value: 'l' },
  { label: '500+', value: 'xl' },
]

export const bandForCapacity = (n?: number | null): string | undefined => {
  if (n == null) return undefined
  if (n <= 50) return 'xs'
  if (n <= 100) return 's'
  if (n <= 250) return 'm'
  if (n <= 500) return 'l'
  return 'xl'
}

/** Venue directory (spec s7). Exact fields to be finalised against BAM's venue survey. */
export const Venues: CollectionConfig = {
  slug: 'venues',
  defaultSort: 'name',
  labels: { singular: 'Venue', plural: 'Venues' },
  admin: {
    preview: (doc) => (doc?.slug && (doc._status === 'published' || doc.status === 'published') ? `${process.env.NEXT_PUBLIC_SITE_URL || ''}/venues/${doc.slug}` : null),
    useAsTitle: 'name',
    group: "What's On",
    defaultColumns: ['listThumb', 'name', 'venueType', 'area', 'capacity', 'listStatus'],
    description: 'Places where events happen. Venues can be claimed by the people who run them: approve claims under Listing claims. Managers’ changes go live straight away and you’re emailed; use the Versions tab to undo anything.',
  },
  versions: { drafts: true },
  access: { read: publishedOrStaff, create: staff, update: listingUpdateAccess('venue'), delete: staff },
  hooks: {
    beforeChange: [
      memberEditStatus,
      geocodeVenue,
      ({ data, originalDoc }) => {
        data.capacityBand = bandForCapacity(data.capacity ?? originalDoc?.capacity)
        return data
      },
    ],
    afterChange: [
      notifyListingEdit('venue'),
      async ({ doc, req }) => {
        await revalidatePaths(req.payload, ['/venues', `/venues/${doc.slug}`])
        return doc
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Overview',
          fields: [
            { name: 'name', type: 'text', required: true, admin: { components: { Cell: TITLE_CELL } } },
            { name: 'venueType', type: 'relationship', relationTo: 'venue-types', hasMany: true },
            { name: 'description', type: 'richText' },
            { name: 'images', type: 'upload', relationTo: 'media', hasMany: true, label: 'Photos', admin: { description: 'The first photo is the main one. Drag to reorder.' } },
            {
              type: 'row',
              fields: [
                { name: 'capacity', type: 'number', min: 0, admin: { description: 'Maximum audience capacity' } },
                { name: 'capacityBand', type: 'select', options: capacityBands, admin: { readOnly: true, description: 'Set automatically from capacity' } },
              ],
            },
          ],
        },
        {
          label: 'Location & contact',
          fields: [
            {
              name: 'address',
              type: 'group',
              fields: [
                { name: 'line1', type: 'text', label: 'Address line 1' },
                { name: 'line2', type: 'text', label: 'Address line 2' },
                {
                  type: 'row',
                  fields: [
                    { name: 'town', type: 'text', defaultValue: 'Bognor Regis' },
                    { name: 'postcode', type: 'text' },
                  ],
                },
              ],
            },
            {
              name: 'area',
              type: 'text',
              admin: { description: 'Neighbourhood or area, used for filtering (e.g. Town Centre, Felpham, Aldwick).' },
            },
            {
              name: 'geo',
              type: 'group',
              label: 'Map position',
              admin: { description: 'Found automatically from the postcode. Only change these if the pin is in the wrong place (you can copy them from Google Maps: right-click the spot).' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'lat', type: 'number' },
                    { name: 'lng', type: 'number' },
                  ],
                },
              ],
            },
            contactField,
            { name: 'website', type: 'text' },
            socialLinksField,
          ],
        },
        {
          label: 'Facilities & access',
          fields: [
            { name: 'facilities', type: 'relationship', relationTo: 'facilities', hasMany: true },
            { name: 'performanceFacilities', type: 'textarea', label: 'Performance / event facilities (details)' },
            { name: 'accessibilityFeatures', type: 'relationship', relationTo: 'accessibility-features', hasMany: true },
            { name: 'accessibilityNotes', type: 'textarea', label: 'Accessibility information (details)' },
            { name: 'parking', type: 'textarea', label: 'Parking information' },
            { name: 'publicTransport', type: 'textarea', label: 'Public transport information' },
            { name: 'otherInfo', type: 'textarea', label: 'Other information (from venue survey)' },
          ],
        },
      ],
    },
    slugField('name'),
    managersField,
    {
      name: 'staffNotes',
      type: 'textarea',
      label: 'Staff notes',
      access: { read: staffField, update: staffField, create: staffField },
      admin: { position: 'sidebar', rows: 10, description: 'Only BAM staff see this. Never shown on the website.' },
    },
    listThumbField('images'),
    listStatusField,
  ],
}
