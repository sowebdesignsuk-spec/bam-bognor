import { describe, expect, it } from 'vitest'
import { findWhen, matchName, normaliseFacebookUrl, parseFacebookEvent } from '@/lib/facebookImport'

/** Reading pasted Facebook event text into the event form (no database needed). */
const now = new Date('2026-10-13T12:00:00Z')
const lists = {
  venues: [
    { id: 1, name: 'The Waverley' },
    { id: 2, name: 'Regis Centre & Alexandra Theatre' },
    { id: 3, name: 'Felpham Memorial Village Hall' },
  ],
  organisations: [{ id: 7, name: 'Bognor Jazz Club' }],
  categories: [
    { id: 11, name: 'Music' },
    { id: 12, name: 'Arts' },
    { id: 13, name: 'Theatre' },
    { id: 14, name: 'Family' },
  ],
}

describe('Facebook links', () => {
  it('recognises event links and tidies them', () => {
    expect(normaliseFacebookUrl('https://www.facebook.com/events/1234567890123/?ref=newsfeed')).toBe('https://www.facebook.com/events/1234567890123/')
    expect(normaliseFacebookUrl('m.facebook.com/events/1234567890123')).toBe('https://www.facebook.com/events/1234567890123/')
    expect(normaliseFacebookUrl('https://facebook.com/events/s/jazz-night/1234567890123/')).toBe('https://www.facebook.com/events/1234567890123/')
    expect(normaliseFacebookUrl('https://www.facebook.com/share/e/AbC123xyz/')).toBe('https://www.facebook.com/share/e/AbC123xyz/')
    expect(normaliseFacebookUrl('https://example.com/events/123456789')).toBeNull()
    expect(normaliseFacebookUrl('https://www.facebook.com/bognorjazz')).toBeNull()
  })
})

describe('Dates and times', () => {
  it('reads Facebook’s usual heading', () => {
    expect(findWhen('SATURDAY, 18 OCTOBER 2026 AT 19:30 – 23:00', now)).toMatchObject({ startDate: '2026-10-18', startTime: '19:30', endTime: '23:00' })
  })
  it('reads short and US-style dates, am/pm and missing years', () => {
    expect(findWhen('Sat, 25 Oct at 20:00', now)).toMatchObject({ startDate: '2026-10-25', startTime: '20:00' })
    expect(findWhen('Saturday, October 18, 2026 at 7:30 PM – 11 PM', now)).toMatchObject({ startDate: '2026-10-18', startTime: '19:30', endTime: '23:00' })
    expect(findWhen('Fri 9 Jan 7pm-10pm', now)).toMatchObject({ startDate: '2027-01-09', startTime: '19:00', endTime: '22:00' })
  })
  it('reads events that run over two days', () => {
    expect(findWhen('18 Oct at 21:00 – 19 Oct at 02:00', now)).toMatchObject({ startDate: '2026-10-18', startTime: '21:00', endDate: '2026-10-19', endTime: '02:00' })
  })
  it('reads "tomorrow at"', () => {
    expect(findWhen('Tomorrow at 19:00', now)).toMatchObject({ startDate: '2026-10-14', startTime: '19:00' })
  })
})

describe('Matching names', () => {
  it('finds listed venues inside longer text', () => {
    expect(matchName('The Waverley, Marine Drive West, Bognor Regis', lists.venues)?.id).toBe(1)
    expect(matchName('Alexandra Theatre', lists.venues)).toBeUndefined()
    expect(matchName('Felpham Memorial Village Hall, Vicarage Lane', lists.venues)?.id).toBe(3)
  })
})

describe('Whole event', () => {
  it('fills the form from text copied off a Facebook event page', () => {
    const text = `SATURDAY, 18 OCTOBER 2026 AT 19:30 – 23:00
Jazz Night at The Waverley
The Waverley
Event by Bognor Jazz Club
The Waverley, Marine Drive West, Bognor Regis PO21 2QA
Public · Anyone on or off Facebook
Details
An evening of classic and modern jazz with the Seafront Quartet.

Tickets £10 / £8 concessions, 18+ only.
www.ticketsource.co.uk/bognorjazz
See less
Meet your hosts`
    const r = parseFacebookEvent({ url: 'https://www.facebook.com/events/1234567890123/?ref=x', text }, lists, now)
    expect(r.linkOk).toBe(true)
    expect(r.values).toMatchObject({
      facebookUrl: 'https://www.facebook.com/events/1234567890123/',
      title: 'Jazz Night at The Waverley',
      startDate: '2026-10-18',
      startTime: '19:30',
      endTime: '23:00',
      venue: '1',
      organisation: '7',
      bookingUrl: 'https://www.ticketsource.co.uk/bognorjazz',
      priceText: '£10 / £8 concessions',
      ageGroup: '18',
      categories: ['11'],
    })
    expect(String(r.values.description)).toContain('Seafront Quartet')
    expect(String(r.values.description)).not.toContain('Meet your hosts')
    expect(r.missing).toEqual([])
  })

  it('puts an unlisted place in the "not listed" venue boxes and says what’s missing', () => {
    const text = `Sun, 2 Nov at 14:00
Family Craft Afternoon
St Mary's Church Hall, Aldwick Road, Bognor Regis
Free entry. Make lanterns and decorations, all ages welcome.`
    const r = parseFacebookEvent({ text }, lists, now)
    expect(r.values).toMatchObject({ title: 'Family Craft Afternoon', startDate: '2026-11-02', startTime: '14:00', newVenueName: "St Mary's Church Hall", isFree: 'on', ageGroup: 'family' })
    expect(r.values.categories).toEqual(expect.arrayContaining(['12', '14']))
    expect(r.missing.join(' ')).toMatch(/venue/)
  })

  it('uses the link preview when only a link is given', () => {
    const r = parseFacebookEvent(
      { url: 'https://www.facebook.com/events/999999999/', preview: { title: 'Panto: Cinderella', description: 'Sat 6 Dec at 14:30 · Regis Centre & Alexandra Theatre', image: 'https://example.com/p.jpg' } },
      lists,
      now,
    )
    expect(r.values).toMatchObject({ title: 'Panto: Cinderella', startDate: '2026-12-06', startTime: '14:30', venue: '2' })
    expect(r.imageUrl).toBe('https://example.com/p.jpg')
  })
})
