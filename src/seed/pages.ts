import type { Payload } from 'payload'

/**
 * The "home" page drives the homepage banner, section headings, extra sections and SEO.
 * Created with today's wording so nothing changes on the site until BAM edits it.
 */
export async function ensureHomePage(payload: Payload, req?: any): Promise<void> {
  const existing = await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0, overrideAccess: true, draft: true, req })
  if (existing.docs[0]) return
  await payload.create({
    collection: 'pages',
    overrideAccess: true,
    req,
    context: { skipNotifications: true },
    data: {
      title: 'Arts, music, heritage & community in Bognor Regis',
      slug: 'home',
      pageName: 'Homepage',
      tagline: "what's on in bognor",
      intro: "Bognor Arts & Music brings together the town's artists, musicians, venues and community groups, so there's always something on.",
      showSearch: true,
      heroButtons: [
        { label: 'Join BAM', url: '/membership', style: 'primary' },
        { label: 'Submit an event', url: '/members', style: 'ghost' },
      ],
      home: {
        showComingUp: true,
        comingUpHeading: 'Coming up',
        customSectionsPosition: 'afterEvents',
        showExplore: true,
        exploreHeading: 'Explore BAM',
        exploreTagline: 'wish you were here!',
        showNews: true,
        newsHeading: 'Latest news',
        showNewsletter: true,
      },
      meta: {
        title: 'Bognor Arts & Music (BAM): what’s on in Bognor Regis',
        description: 'Gigs, exhibitions, theatre, heritage walks and community events in Bognor Regis, plus local venues and arts organisations.',
      },
      _status: 'published',
    } as any,
  })
}

const para = (text: string) => ({
  root: {
    type: 'root', version: 1, direction: 'ltr', format: '', indent: 0,
    children: [{ type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0, textFormat: 0, children: [{ type: 'text', version: 1, text, format: 0, detail: 0, mode: 'normal', style: '' }] }],
  },
})

/** The contact form (editable in Admin → Forms) and a Form section on the Contact page that shows it. */
export async function ensureContactForm(payload: Payload, req?: any): Promise<void> {
  const found = await payload.find({ collection: 'forms', where: { title: { equals: 'Contact form' } }, limit: 1, depth: 0, overrideAccess: true, req })
  const form =
    found.docs[0] ??
    (await payload.create({
      collection: 'forms',
      overrideAccess: true,
      req,
      data: {
        title: 'Contact form',
        submitButtonLabel: 'Send message',
        confirmationType: 'message',
        confirmationMessage: para('Thanks for getting in touch! A BAM volunteer will reply as soon as they can, usually within a few days.'),
        fields: [
          { blockType: 'text', name: 'name', label: 'Your name', required: true, width: 50 },
          { blockType: 'email', name: 'email', label: 'Email address', required: true, width: 50 },
          {
            blockType: 'select',
            name: 'subject',
            label: 'What is it about?',
            required: false,
            width: 100,
            options: [
              { label: 'General enquiry', value: 'general' },
              { label: 'Events and What’s On', value: 'events' },
              { label: 'Membership', value: 'membership' },
              { label: 'Venues', value: 'venues' },
              { label: 'Press and media', value: 'press' },
              { label: 'Something else', value: 'other' },
            ],
          },
          { blockType: 'textarea', name: 'message', label: 'Your message', required: true, width: 100 },
        ],
        emails: [],
      } as any,
    }))

  const contact = await payload.find({ collection: 'pages', where: { slug: { equals: 'contact' } }, limit: 1, depth: 0, overrideAccess: true, req })
  const page: any = contact.docs[0]
  if (page && !(page.layout ?? []).some((b: any) => b.blockType === 'form')) {
    await payload.update({
      collection: 'pages',
      id: page.id,
      overrideAccess: true,
      req,
      data: { layout: [...(page.layout ?? []), { blockType: 'form', heading: 'Send us a message', form: form.id }], _status: 'published' } as any,
    })
  }
}

/** The Donate page (with a Donation form section) and sensible default donation amounts. */
export async function ensureDonations(payload: Payload, req?: any): Promise<void> {
  const settings: any = await payload.findGlobal({ slug: 'donation-settings', depth: 0, overrideAccess: true, req })
  if (!settings?.amounts?.length) {
    await payload.updateGlobal({
      slug: 'donation-settings',
      overrideAccess: true,
      req,
      data: {
        amounts: [
          { amount: 5, description: 'Helps print posters for a community gig' },
          { amount: 10, description: 'Pays for materials at a family art workshop', isDefault: true },
          { amount: 25, description: 'Covers a musician’s travel to a free event' },
          { amount: 50, description: 'Hires a hall for a community rehearsal' },
        ],
        minimum: 3,
        allowMonthly: true,
        target: { show: true, heading: 'Help us raise £2,000 this year', amount: 2000 },
        showWall: true,
        wallHeading: 'Thank you to our supporters',
        wallCount: 12,
        giftAidEnabled: false,
      } as any,
    })
  }
  const found = await payload.find({ collection: 'pages', where: { slug: { equals: 'donate' } }, limit: 1, depth: 0, overrideAccess: true, draft: true, req })
  if (!found.docs.length) {
    await payload.create({
      collection: 'pages',
      overrideAccess: true,
      req,
      data: {
        title: 'Support BAM',
        pageName: 'Donate',
        slug: 'donate',
        tagline: 'every pound helps',
        intro: 'BAM is run by volunteers. Your donation helps us put on events, support local artists and keep Bognor’s creative community thriving.',
        layout: [
          {
            blockType: 'donation',
            heading: 'Make a donation',
            intro: 'Give once or every month. You’ll be taken to Stripe’s secure checkout to pay.',
            showProgress: true,
            showWall: true,
          },
        ],
        meta: { title: 'Donate to Bognor Arts & Music', description: 'Support arts, music and community events in Bognor Regis with a one-off or monthly donation.' },
        _status: 'published',
      } as any,
    })
  }
}
