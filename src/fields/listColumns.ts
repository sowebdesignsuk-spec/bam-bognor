import type { Field } from 'payload'

/** Extra list-view columns (they don't appear on the edit form). */
const C = '/components/admin/cells'

export const YES_NO_CELL = `${C}#YesNoCell`

export const listThumbField = (from: string): Field => ({
  name: 'listThumb',
  type: 'ui',
  label: 'Photo',
  admin: { components: { Cell: `${C}#ThumbCell` } },
  custom: { from },
})

export const listStatusField: Field = {
  name: 'listStatus',
  type: 'ui',
  label: 'On the website?',
  admin: { components: { Cell: `${C}#DraftStatusCell` } },
}

export const TITLE_CELL = `${C}#TitleCell`
