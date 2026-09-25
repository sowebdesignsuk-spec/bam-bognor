import type { Block, Field } from 'payload'

/**
 * "Extra sections" editors can add to any page (including the homepage), in any order.
 * Each block is deliberately simple, with plain-English labels and help text.
 */

const linkFields: Field[] = [
  {
    type: 'row',
    fields: [
      { name: 'label', type: 'text', required: true, label: 'Button text', admin: { width: '35%' } },
      { name: 'url', type: 'text', required: true, label: 'Goes to', admin: { width: '35%', description: 'A page on this site like /membership, or a full web address.' } },
      {
        name: 'style',
        type: 'select',
        defaultValue: 'primary',
        admin: { width: '30%' },
        options: [
          { label: 'Yellow button', value: 'primary' },
          { label: 'Outline button', value: 'ghost' },
        ],
      },
    ],
  },
]

export const buttonsField = (name = 'buttons', label = 'Buttons'): Field => ({
  name,
  type: 'array',
  label,
  maxRows: 3,
  labels: { singular: 'Button', plural: 'Buttons' },
  fields: linkFields,
})

const TextBlock: Block = {
  slug: 'text',
  labels: { singular: 'Text', plural: 'Text sections' },
  fields: [
    { name: 'heading', type: 'text', admin: { description: 'Optional section heading.' } },
    { name: 'body', type: 'richText', label: 'Text', required: true },
  ],
}

const TextImageBlock: Block = {
  slug: 'textImage',
  labels: { singular: 'Text with image', plural: 'Text with image sections' },
  fields: [
    { name: 'heading', type: 'text' },
    { name: 'body', type: 'richText', label: 'Text', required: true },
    { name: 'image', type: 'upload', relationTo: 'media', required: true },
    {
      name: 'imageSide',
      type: 'radio',
      label: 'Image position',
      defaultValue: 'right',
      options: [
        { label: 'Image on the right', value: 'right' },
        { label: 'Image on the left', value: 'left' },
      ],
    },
    buttonsField(),
  ],
}

const CardsBlock: Block = {
  slug: 'cards',
  labels: { singular: 'Cards', plural: 'Card sections' },
  fields: [
    { name: 'heading', type: 'text' },
    { name: 'intro', type: 'textarea' },
    {
      name: 'cards',
      type: 'array',
      minRows: 1,
      maxRows: 8,
      labels: { singular: 'Card', plural: 'Cards' },
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'text', type: 'textarea' },
        { name: 'image', type: 'upload', relationTo: 'media', admin: { description: 'Optional.' } },
        {
          type: 'row',
          fields: [
            { name: 'linkLabel', type: 'text', label: 'Link text', admin: { width: '50%' } },
            { name: 'linkUrl', type: 'text', label: 'Link goes to', admin: { width: '50%' } },
          ],
        },
      ],
    },
  ],
}

const CtaBlock: Block = {
  slug: 'cta',
  labels: { singular: 'Call to action', plural: 'Calls to action' },
  fields: [
    { name: 'heading', type: 'text', required: true },
    { name: 'text', type: 'textarea' },
    buttonsField(),
  ],
}

const QuoteBlock: Block = {
  slug: 'quote',
  labels: { singular: 'Quote', plural: 'Quotes' },
  fields: [
    { name: 'quote', type: 'textarea', required: true },
    { name: 'person', type: 'text', label: 'Who said it' },
    { name: 'role', type: 'text', label: 'Their role or organisation' },
  ],
}

const ImageBlock: Block = {
  slug: 'image',
  labels: { singular: 'Image', plural: 'Images' },
  fields: [
    { name: 'image', type: 'upload', relationTo: 'media', required: true },
    { name: 'caption', type: 'text' },
    {
      name: 'size',
      type: 'radio',
      defaultValue: 'wide',
      options: [
        { label: 'Page width', value: 'wide' },
        { label: 'Text width', value: 'narrow' },
      ],
    },
  ],
}

const FormBlock: Block = {
  slug: 'form',
  labels: { singular: 'Form', plural: 'Forms' },
  fields: [
    { name: 'heading', type: 'text', admin: { description: 'For example "Send us a message".' } },
    { name: 'intro', type: 'textarea', admin: { description: 'Optional short text above the form.' } },
    {
      name: 'form',
      type: 'relationship',
      relationTo: 'forms',
      required: true,
      admin: { description: 'Choose a form. Edit its questions under Website content → Forms.' },
    },
  ],
}

const DonationBlock: Block = {
  slug: 'donation',
  labels: { singular: 'Donation form', plural: 'Donation forms' },
  fields: [
    { name: 'heading', type: 'text', defaultValue: 'Make a donation' },
    { name: 'intro', type: 'textarea', admin: { description: 'Optional short text above the form.' } },
    { name: 'showProgress', type: 'checkbox', label: 'Show the fundraising progress bar', defaultValue: true },
    { name: 'showWall', type: 'checkbox', label: 'Show the supporters wall below the form', defaultValue: true },
  ],
  admin: { disableBlockName: true },
}

export const pageBlocks: Block[] = [TextBlock, TextImageBlock, CardsBlock, CtaBlock, QuoteBlock, ImageBlock, FormBlock, DonationBlock]
