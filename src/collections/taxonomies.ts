import type { CollectionConfig } from 'payload'
import { anyone, staff } from '../access'
import { slugField } from '../fields/slug'

/** Simple admin-editable category lists (spec s5: "administrators can add or amend categories"). */
const taxonomy = (slug: string, singular: string, plural: string, description?: string): CollectionConfig => ({
  slug,
  labels: { singular, plural },
  admin: {
    useAsTitle: 'name',
    group: 'Lists & categories',
    defaultColumns: ['name', 'slug'],
    description,
  },
  access: { read: anyone, create: staff, update: staff, delete: staff },
  fields: [
    { name: 'name', type: 'text', required: true, unique: true },
    slugField('name'),
    { name: 'description', type: 'textarea' },
  ],
})

export const EventCategories = taxonomy('event-categories', 'Event category', 'Event categories', 'Music, Arts, Theatre, Heritage, Community, Family…')
export const VenueTypes = taxonomy('venue-types', 'Venue type', 'Venue types')
export const Facilities = taxonomy('facilities', 'Facility', 'Facilities', 'Venue facilities used for directory filtering (stage, PA, piano…).')
export const AccessibilityFeatures = taxonomy('accessibility-features', 'Accessibility feature', 'Accessibility features', 'Step-free access, accessible toilet, hearing loop…')
export const OrganisationTypes = taxonomy('organisation-types', 'Organisation type', 'Organisation types')
export const NewsCategories = taxonomy('news-categories', 'News category', 'News categories')

export const taxonomies = [EventCategories, VenueTypes, Facilities, AccessibilityFeatures, OrganisationTypes, NewsCategories]
