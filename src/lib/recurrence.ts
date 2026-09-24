import * as rruleModule from 'rrule'
import type { Weekday } from 'rrule'

// rrule ships CommonJS; normalise between Node ESM (default export) and bundlers (named exports).
const rrule: typeof rruleModule = ((rruleModule as any).default ?? rruleModule) as typeof rruleModule
const { RRule, RRuleSet } = rrule
type RRuleSet = InstanceType<typeof rrule.RRuleSet>

/**
 * Volunteer-friendly recurrence: editors pick a pattern from a dropdown rather than writing
 * iCal RRULEs. We translate it to an RRule here and expand occurrences for listings.
 */
export type RecurrenceInput = {
  frequency?: 'none' | 'weekly' | 'fortnightly' | 'monthly_date' | 'monthly_weekday' | null
  until?: string | null
  exceptions?: { date?: string | null }[] | null
}

const WEEKDAYS = [RRule.SU, RRule.MO, RRule.TU, RRule.WE, RRule.TH, RRule.FR, RRule.SA]

export function buildRuleSet(start: Date, rec?: RecurrenceInput | null): RRuleSet | null {
  if (!rec?.frequency || rec.frequency === 'none' || !rec.until) return null
  const until = new Date(rec.until)
  until.setHours(23, 59, 59, 999)

  let options: ConstructorParameters<typeof rrule.RRule>[0]
  switch (rec.frequency) {
    case 'weekly':
      options = { freq: RRule.WEEKLY, interval: 1 }
      break
    case 'fortnightly':
      options = { freq: RRule.WEEKLY, interval: 2 }
      break
    case 'monthly_date':
      options = { freq: RRule.MONTHLY, bymonthday: start.getDate() }
      break
    case 'monthly_weekday': {
      // e.g. "2nd Thursday of the month"
      const nth = Math.ceil(start.getDate() / 7)
      const wd: Weekday = WEEKDAYS[start.getDay()].nth(nth > 4 ? -1 : nth)
      options = { freq: RRule.MONTHLY, byweekday: [wd] }
      break
    }
    default:
      return null
  }

  const set = new RRuleSet()
  set.rrule(new RRule({ ...options, dtstart: start, until }))
  for (const ex of rec.exceptions ?? []) {
    if (!ex?.date) continue
    const d = new Date(ex.date)
    d.setHours(start.getHours(), start.getMinutes(), start.getSeconds(), 0)
    set.exdate(d)
  }
  return set
}

/** All occurrence start times between `from` and `to` (a single-date event returns just its start). */
export function occurrencesBetween(start: Date, rec: RecurrenceInput | null | undefined, from: Date, to: Date): Date[] {
  const set = buildRuleSet(start, rec)
  if (!set) return start >= from && start <= to ? [start] : []
  return set.between(from, to, true)
}

/** The moment an event stops being "upcoming": end of its last occurrence. */
export function computeListUntil(start: Date, end: Date | null, rec?: RecurrenceInput | null): Date {
  const duration = end ? Math.max(0, end.getTime() - start.getTime()) : 0
  const set = buildRuleSet(start, rec)
  if (!set) return new Date(start.getTime() + duration)
  const all = set.all()
  const last = all.length ? all[all.length - 1] : start
  return new Date(last.getTime() + duration)
}

const PATTERN_TEXT: Record<string, string> = {
  weekly: 'Every week',
  fortnightly: 'Every two weeks',
  monthly_date: 'Every month',
  monthly_weekday: 'Monthly',
}
const ORDINAL = ['first', 'second', 'third', 'fourth', 'last']
const DAY = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'Europe/London' })
const UNTIL = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })

/** Plain British-English summary, e.g. "Every week until 23 December 2026". */
export function describeRecurrence(start: Date, rec?: RecurrenceInput | null): string | null {
  if (!buildRuleSet(start, rec) || !rec?.frequency || !rec.until) return null
  let text = PATTERN_TEXT[rec.frequency] ?? 'Repeats'
  if (rec.frequency === 'monthly_weekday') {
    const nth = Math.ceil(start.getDate() / 7)
    text = `Monthly on the ${ORDINAL[Math.min(nth, 5) - 1]} ${DAY.format(start)}`
  }
  return `${text} until ${UNTIL.format(new Date(rec.until))}`
}
