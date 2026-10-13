/**
 * "Import from Facebook": turns a Facebook event link plus the event text a person copies from
 * Facebook into values for the event form. Facebook doesn't let other sites read events directly,
 * so this works from what the person pastes (and, best effort, the link preview Facebook shows).
 * Everything it fills in is shown to the person to check before anything is saved.
 */

export type Named = { id: number; name: string }

export type FacebookImport = {
  /** Values in the shape the event form uses (dates as YYYY-MM-DD, times as HH:MM). */
  values: Record<string, string | string[]>
  /** The picture from Facebook's link preview, if it could be read. */
  imageUrl?: string
  /** Plain-English notes about anything that couldn't be filled in. */
  missing: string[]
  /** True when a Facebook event link was given in a recognisable form. */
  linkOk: boolean
}

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6,
  jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
}
const MONTH_RE = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)'
const DAY_RE = '(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*'
const TIME_RE = '(\\d{1,2})(?:[:.](\\d{2}))?\\s*(am|pm)?'

/** Canonical https://www.facebook.com/events/<id>/ link, or null if it isn't a Facebook event link. */
export function normaliseFacebookUrl(raw: string): string | null {
  const s = (raw || '').trim()
  if (!s) return null
  let u: URL
  try {
    u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`)
  } catch {
    return null
  }
  const host = u.hostname.toLowerCase().replace(/^(www|m|mbasic|web|l)\./, '')
  if (host === 'fb.me') return u.pathname.startsWith('/e/') ? `https://fb.me${u.pathname}` : null
  if (host !== 'facebook.com' && host !== 'fb.com') return null
  const m = u.pathname.match(/\/events\/(?:[^/]+\/){0,2}?(\d{6,})(?:\/|$)/)
  if (m) return `https://www.facebook.com/events/${m[1]}/`
  const share = u.pathname.match(/^\/share\/e\/([\w-]+)/)
  if (share) return `https://www.facebook.com/share/e/${share[1]}/`
  return null
}

const pad = (n: number) => String(n).padStart(2, '0')
const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`

function toTime(h: string | undefined, m: string | undefined, ap: string | undefined, fallbackAp?: string): string | null {
  if (!h) return null
  let hh = Number(h)
  const mm = m ? Number(m) : 0
  const a = (ap || fallbackAp || '').toLowerCase()
  if (a === 'pm' && hh < 12) hh += 12
  if (a === 'am' && hh === 12) hh = 0
  if (hh > 23 || mm > 59) return null
  // "at 7" with no am/pm on an evening listing: treat 1–11 without minutes as pm
  if (!a && !m && hh >= 1 && hh <= 11) hh += 12
  return `${pad(hh)}:${pad(mm)}`
}

/** Picks the year: as written, or the next time that date comes round. */
function resolveYear(d: number, m: number, y: number | undefined, now: Date): number {
  if (y) return y < 100 ? 2000 + y : y
  const thisYear = now.getFullYear()
  const candidate = new Date(Date.UTC(thisYear, m - 1, d))
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return candidate.getTime() < today - 86400000 ? thisYear + 1 : thisYear
}

type When = { startDate?: string; startTime?: string; endDate?: string; endTime?: string; line?: string }

/** Finds the first date (and times) in the text, in the formats Facebook and people commonly use. */
export function findWhen(text: string, now = new Date()): When {
  const lines = text.split(/\r?\n/)
  const dayMonth = new RegExp(`(?:${DAY_RE}\\.?,?\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH_RE}\\.?,?(?:\\s+(\\d{4}))?`, 'gi')
  const monthDay = new RegExp(`(?:${DAY_RE}\\.?,?\\s+)?${MONTH_RE}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?(?:\\s+(\\d{4}))?`, 'gi')
  const numeric = /\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/g
  const relative = /\b(today|tomorrow|tonight)\b/i

  for (const line of lines) {
    const found: { d: number; m: number; y?: number; index: number; end: number }[] = []
    for (const r of line.matchAll(dayMonth)) found.push({ d: Number(r[1]), m: MONTHS[r[2].toLowerCase()], y: r[3] ? Number(r[3]) : undefined, index: r.index!, end: r.index! + r[0].length })
    if (!found.length) for (const r of line.matchAll(monthDay)) found.push({ d: Number(r[2]), m: MONTHS[r[1].toLowerCase()], y: r[3] ? Number(r[3]) : undefined, index: r.index!, end: r.index! + r[0].length })
    if (!found.length) for (const r of line.matchAll(numeric)) found.push({ d: Number(r[1]), m: Number(r[2]), y: Number(r[3]), index: r.index!, end: r.index! + r[0].length })
    let rel: Date | null = null
    if (!found.length) {
      const r = line.match(relative)
      if (r && /\b(at|from)\b|\d[:.]\d{2}|\d\s*(am|pm)/i.test(line)) {
        rel = new Date(now)
        if (r[1].toLowerCase() === 'tomorrow') rel.setDate(rel.getDate() + 1)
        found.push({ d: rel.getDate(), m: rel.getMonth() + 1, y: rel.getFullYear(), index: r.index!, end: r.index! + r[0].length })
      }
    }
    const valid = found.filter((f) => f.m >= 1 && f.m <= 12 && f.d >= 1 && f.d <= 31)
    if (!valid.length) continue

    const first = valid[0]
    const y = resolveYear(first.d, first.m, first.y, now)
    const out: When = { startDate: iso(y, first.m, first.d), line }
    // Times: look after the first date on the same line
    const rest = line.slice(first.end)
    const times = [...rest.matchAll(new RegExp(`(?:^|[^\\d])${TIME_RE}(?=$|[^\\d])`, 'gi'))].filter((t) => t[2] || t[3])
    if (valid[1]) {
      // A range across two dates: "18 Oct at 19:00 – 19 Oct at 02:00"
      const second = valid[1]
      out.endDate = iso(resolveYear(second.d, second.m, second.y ?? y, now), second.m, second.d)
      const before = line.slice(first.end, second.index)
      const t1 = before.match(new RegExp(TIME_RE + '(?=\\s|$|[^\\d])', 'i'))
      const after = line.slice(second.end).match(new RegExp(TIME_RE, 'i'))
      if (t1 && (t1[2] || t1[3])) out.startTime = toTime(t1[1], t1[2], t1[3]) ?? undefined
      if (after && (after[2] || after[3])) out.endTime = toTime(after[1], after[2], after[3]) ?? undefined
    } else if (times.length) {
      const endAp = times[1]?.[3]
      out.startTime = toTime(times[0][1], times[0][2], times[0][3], times[0][3] ? undefined : endAp) ?? undefined
      if (times[1]) out.endTime = toTime(times[1][1], times[1][2], times[1][3]) ?? undefined
    } else {
      // Times on the next line, e.g. a date badge followed by "19:30 – 23:00"
      const idx = lines.indexOf(line)
      const next = lines[idx + 1] || ''
      const nt = [...next.matchAll(new RegExp(TIME_RE, 'gi'))].filter((t) => t[2] || t[3])
      if (nt[0]) out.startTime = toTime(nt[0][1], nt[0][2], nt[0][3], nt[1]?.[3]) ?? undefined
      if (nt[1]) out.endTime = toTime(nt[1][1], nt[1][2], nt[1][3]) ?? undefined
    }
    return out
  }
  return {}
}

/** Lines Facebook shows around an event that aren't part of the event itself. */
const NOISE = [
  /^(public|private)\b.*$/i,
  /^anyone on or off facebook$/i,
  /^(details|about|discussion|going|interested|invite|share|more|see more|see less|see all|tickets|find tickets|buy tickets|meet your hosts?|hosts?|guests?|reply|like|comment|follow|message|edit|report event)$/i,
  /^\d[\d,.]*k?\s+(people\s+)?(responded|going|interested|went|replied)/i,
  /people responded$/i,
  /^duration:?\s/i,
  /^(event by|hosted by|organised by|organized by)\b/i,
  /^(log in|sign up|create new account|forgotten password\??)$/i,
  /^facebook$/i,
  /^·+$/,
  /^suggested events/i,
  /^(add to calendar|save)$/i,
]
const isNoise = (l: string) => !l || NOISE.some((r) => r.test(l))

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[’']/g, '')
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b(the|at|bognor regis|bognor|felpham|aldwick)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Best match for a place or organisation name among the listed ones (whole-name match in the text). */
export function matchName<T extends Named>(text: string, options: T[]): T | undefined {
  const hay = ` ${norm(text)} `
  let best: T | undefined
  let bestLen = 0
  for (const o of options) {
    const n = norm(o.name)
    if (n.length < 4) continue
    if (hay.includes(` ${n} `) && n.length > bestLen) {
      best = o
      bestLen = n.length
    }
  }
  return best
}

/** Event category names mapped from common words (matched to whatever categories the site has). */
const CATEGORY_WORDS: Record<string, RegExp> = {
  music: /\b(music|gig|band|bands|jazz|blues|folk|rock|choir|concert|orchestra|acoustic|open mic|singer|songwriter|dj|tribute|recital|karaoke)\b/i,
  arts: /\b(art|arts|exhibition|gallery|painting|craft|crafts|photography|sculpture|artist|poetry|spoken word)\b/i,
  theatre: /\b(theatre|theater|play|panto|pantomime|musical|drama|comedy|stand-?up|improv|dance|ballet|performance)\b/i,
  comedy: /\b(comedy|comedian|stand-?up)\b/i,
  heritage: /\b(heritage|history|historic|museum|walk|tour)\b/i,
  community: /\b(community|fundraiser|charity|quiz|fair|market|festival|meet-?up|social)\b/i,
  family: /\b(family|families|kids|children|child-friendly|all ages)\b/i,
  workshop: /\b(workshop|class|course|lesson)\b/i,
  film: /\b(film|cinema|screening|movie)\b/i,
}

function guessCategories(text: string, categories: Named[]): string[] {
  const out: string[] = []
  for (const c of categories) {
    const key = c.name.toLowerCase().split(/[\s/&]+/)[0]
    const re = CATEGORY_WORDS[key]
    if (re && re.test(text)) out.push(String(c.id))
  }
  return out
}

const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"')]+/gi

/** Reads the pasted Facebook text (and optional link preview) into event form values. */
export function parseFacebookEvent(
  input: { url?: string; text?: string; preview?: { title?: string; description?: string; image?: string } },
  lists: { venues: Named[]; organisations: Named[]; categories: Named[] },
  now = new Date(),
): FacebookImport {
  const fbUrl = input.url ? normaliseFacebookUrl(input.url) : null
  const text = (input.text || '').replace(/ /g, ' ').replace(/[ \t]+/g, ' ')
  const preview = input.preview || {}
  const lines = text.split(/\r?\n/).map((l) => l.trim())
  const values: Record<string, string | string[]> = {}
  const missing: string[] = []
  if (fbUrl) values.facebookUrl = fbUrl

  // When
  const when = findWhen(text || preview.description || '', now)
  if (when.startDate) values.startDate = when.startDate
  if (when.startTime) values.startTime = when.startTime
  if (when.endTime) values.endTime = when.endTime
  if (when.endDate && when.endDate !== when.startDate) values.endDate = when.endDate
  if (!when.startDate) missing.push('the date')
  else if (!when.startTime) missing.push('the start time')

  // Title: the link preview's title, else the first real line after the date (or the first line)
  const content = lines.filter((l) => !isNoise(l))
  const dateIdx = when.line ? content.indexOf(when.line.trim()) : -1
  let title = (preview.title || '').replace(/\s*\|\s*Facebook$/i, '').trim()
  if (!title) {
    const after = content.slice(dateIdx + 1).find((l) => l !== when.line?.trim() && !/^\d+$/.test(l) && !/^[A-Z]{3}$/.test(l) && l.length >= 3 && l.length <= 140)
    title = after || content.find((l) => l.length >= 3 && l.length <= 140 && l !== when.line?.trim()) || ''
  }
  if (title) values.title = title.slice(0, 120)
  else missing.push('the event name')

  // Who: "Event by X" / "Hosted by X"
  const byLine = lines.find((l) => /^(event by|hosted by|organised by|organized by)\s+/i.test(l))
  const by = byLine?.replace(/^(event by|hosted by|organised by|organized by)\s+/i, '') || ''
  const org = matchName(by, lists.organisations) || matchName(text, lists.organisations)
  if (org) values.organisation = String(org.id)

  // Where: a listed venue named anywhere, else the line after the title
  const venue = matchName(text, lists.venues) || (preview.description ? matchName(preview.description, lists.venues) : undefined)
  if (venue) values.venue = String(venue.id)
  else {
    const titleIdx = title ? content.indexOf(title) : -1
    const place = content
      .slice(titleIdx + 1, titleIdx + 4)
      .find((l) => l !== when.line?.trim() && l.length <= 120 && !URL_RE.test(l) && !/^\d+$/.test(l))
    URL_RE.lastIndex = 0
    if (place) {
      const [name, ...addr] = place.split(/,\s*/)
      values.newVenueName = name
      if (addr.length) values.newVenueAddress = addr.join(', ')
    }
    missing.push(place ? 'a venue that’s already listed (we’ve put the place name from Facebook instead)' : 'the venue')
  }

  // Description: everything after "Details" (or the longest block of text)
  const detailsIdx = lines.findIndex((l) => /^(details|about)$/i.test(l))
  let body: string[] = []
  if (detailsIdx >= 0) {
    for (const l of lines.slice(detailsIdx + 1)) {
      if (/^(see less|meet your hosts?|tickets|find tickets|discussion|suggested events|guests?)$/i.test(l)) break
      body.push(l)
    }
  } else {
    const blocks = text.split(/\n\s*\n/).map((b) => b.trim())
    const longest = blocks.sort((a, b) => b.length - a.length)[0] || ''
    body = longest.length > 60 ? longest.split(/\r?\n/) : []
  }
  body = body.filter((l) => !isNoise(l) && l !== title && l !== when.line?.trim())
  let description = body.join('\n').replace(/\n{3,}/g, '\n\n').trim()
  if (!description && preview.description) description = preview.description
  if (description) values.description = description
  else missing.push('the description')

  // Tickets / links (anything that isn't Facebook)
  const urls = (text.match(URL_RE) || []).map((u) => u.replace(/[.,;:]+$/, '')).filter((u) => !/facebook\.com|fb\.me|fb\.com/i.test(u))
  if (urls[0]) values.bookingUrl = /^https?:\/\//i.test(urls[0]) ? urls[0] : `https://${urls[0]}`

  // Price
  const all = `${title}\n${text}`
  if (/\b(free (entry|admission|event|to attend|gig)|entry (is )?free|admission (is )?free|no charge)\b/i.test(all)) values.isFree = 'on'
  else {
    const price = all.match(/£\s?\d+(?:\.\d{2})?(?:\s*(?:\/|or|-|–)\s*£\s?\d+(?:\.\d{2})?)*(?:\s*(?:concessions?|concs?|adv(?:ance)?|otd|on the door|members?))?/i)
    if (price) values.priceText = price[0].replace(/\s+/g, ' ').trim()
  }

  // Age
  const age = all.match(/\b(18|16|12)\s*\+/)
  if (age) values.ageGroup = age[1]
  else if (/\b(family|families|all ages|kids welcome|child-friendly)\b/i.test(all)) values.ageGroup = 'family'

  // Categories
  const cats = guessCategories(all, lists.categories)
  if (cats.length) values.categories = cats
  else missing.push('a category')

  // Summary: first sentence of the description
  if (description) {
    const first = description.split(/(?<=[.!?])\s+|\n/)[0]
    if (first && first.length >= 20 && first.length <= 200) values.summary = first
  }

  return { values, imageUrl: preview.image, missing, linkOk: Boolean(fbUrl) }
}

/**
 * Best effort: reads the link preview (title, description, picture) Facebook gives for an event link.
 * Facebook often asks for a log-in instead, in which case this returns nothing and the pasted text is used.
 */
export async function fetchFacebookPreview(url: string): Promise<{ title?: string; description?: string; image?: string }> {
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 6000)
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BAM-website/1.0; +https://bam-bognor.vercel.app)', 'Accept-Language': 'en-GB,en;q=0.9' },
    })
    clearTimeout(t)
    if (!res.ok) return {}
    const html = (await res.text()).slice(0, 400_000)
    const meta = (prop: string) => {
      const m =
        html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']*)["']`, 'i')) ||
        html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${prop}["']`, 'i'))
      return m ? decode(m[1]) : undefined
    }
    const title = meta('og:title')
    // A log-in page isn't an event preview
    if (!title || /^(facebook|log in|log into facebook)/i.test(title)) return {}
    return { title, description: meta('og:description'), image: meta('og:image') }
  } catch {
    return {}
  }
}

function decode(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
}
