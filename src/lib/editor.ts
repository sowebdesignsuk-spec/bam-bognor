import {
  FixedToolbarFeature,
  HeadingFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'

/**
 * The text editor used across the admin (pages, news, events, venues, organisations).
 * A fixed toolbar sits above the text like a word processor, so formatting is visible
 * without having to select text or type "/" first. Options nobody at BAM needs
 * (sub/superscript, code, checklists, indents, internal relationship links) are removed.
 */
const REMOVE = new Set(['heading', 'subscript', 'superscript', 'inlineCode', 'checklist', 'indent', 'relationship'])

export const bamEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures.filter((f) => !REMOVE.has(f.key)),
    HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }),
    FixedToolbarFeature(),
  ],
})
