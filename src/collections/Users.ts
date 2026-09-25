import type { CollectionConfig } from 'payload'
import { adminField, adminOrSelf, adminsOnly, staff } from '../access'

/** BAM staff accounts — the only accounts that can sign in to /admin. */
export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Staff account', plural: 'Staff accounts' },
  admin: {
    useAsTitle: 'name',
    group: 'Settings',
    defaultColumns: ['name', 'email', 'roles'],
    description: 'People who can log in to this admin area. Administrators can change everything; Editors can manage content only.',
    hidden: ({ user }) => !(user as any)?.roles?.includes('admin'),
  },
  auth: {
    depth: 1,
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
  },
  access: {
    admin: ({ req: { user } }) => user?.collection === 'users',
    read: staff,
    create: adminsOnly,
    update: adminOrSelf,
    delete: adminsOnly,
  },
  hooks: {
    beforeChange: [
      // The very first account created becomes an Administrator.
      async ({ req, operation, data }) => {
        if (operation === 'create') {
          const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true })
          if (totalDocs === 0) data.roles = ['admin']
        }
        return data
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, label: 'Your name', admin: { width: '60%' } },
        { name: 'jobTitle', type: 'text', label: 'Role at BAM', admin: { width: '40%', description: 'e.g. Events volunteer' } },
      ],
    },
    {
      name: 'photo',
      type: 'upload',
      relationTo: 'media',
      label: 'Profile photo',
      admin: { description: 'Optional. Shown in the top-right corner of the admin. Without a photo, your initials are shown.' },
    },
    {
      name: 'roles',
      type: 'select',
      hasMany: true,
      required: true,
      defaultValue: ['editor'],
      saveToJWT: true,
      access: { create: adminField, update: adminField },
      options: [
        { label: 'Administrator (full access)', value: 'admin' },
        { label: 'Editor (content only)', value: 'editor' },
      ],
      admin: { description: 'Editors manage content but not staff accounts or site settings.' },
    },
  ],
}
