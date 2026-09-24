import { formatAddress, getPayloadClient, nextOccurrence } from '@/lib/site'

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

/** "Add to calendar" download for a single event (next occurrence). */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'events', where: { slug: { equals: slug } }, depth: 1, limit: 1, overrideAccess: false })
  const ev = docs[0]
  if (!ev) return new Response('Not found', { status: 404 })

  const start = nextOccurrence(ev) ?? new Date(ev.startDateTime)
  const duration = ev.endDateTime ? new Date(ev.endDateTime).getTime() - new Date(ev.startDateTime).getTime() : 2 * 3600e3
  const end = new Date(start.getTime() + duration)
  const venue = typeof ev.venue === 'object' && ev.venue ? ev.venue : null
  const site = process.env.NEXT_PUBLIC_SITE_URL || ''

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Bognor Arts & Music//EN',
    'BEGIN:VEVENT',
    `UID:event-${ev.id}-${stamp(start)}@bam`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(ev.title)}`,
    ev.summary ? `DESCRIPTION:${esc(ev.summary)}` : '',
    venue ? `LOCATION:${esc(`${venue.name}, ${formatAddress(venue)}`)}` : '',
    `URL:${site}/whats-on/${ev.slug}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean).join('\r\n')

  return new Response(ics, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${ev.slug}.ics"`,
    },
  })
}
