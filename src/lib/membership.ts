import type { Payload } from 'payload'
import type { Member, MembershipTier } from '@/payload-types'

/** Start of the member's current membership year: the latest anniversary of when they joined. */
export function membershipYearStart(joined: Date, now = new Date()): Date {
  const start = new Date(joined)
  start.setFullYear(now.getFullYear())
  if (start > now) start.setFullYear(now.getFullYear() - 1)
  return start
}

export type Allowance = {
  member: Member
  tier: MembershipTier | null
  active: boolean
  canSubmit: boolean
  limit: number | null
  used: number
  remaining: number | null
  yearStart: Date
  yearEnd: Date
  /** Why the member can't submit right now, in plain words (null when they can). */
  blockedReason: null | 'inactive' | 'not_allowed' | 'limit_reached'
}

/** Works out what a member can do right now: their tier, whether they can submit, and how many events they have left this membership year. */
export async function getAllowance(payload: Payload, memberId: number | string, req?: any): Promise<Allowance> {
  const member = (await payload.findByID({ collection: 'members', id: memberId, depth: 1, overrideAccess: true, req })) as Member
  const tier = member.tier && typeof member.tier === 'object' ? (member.tier as MembershipTier) : null
  const joined = new Date(member.memberSince || member.createdAt)
  const yearStart = membershipYearStart(joined)
  const yearEnd = new Date(yearStart)
  yearEnd.setFullYear(yearEnd.getFullYear() + 1)

  const active = member.membershipStatus === 'active'
  const allowed = Boolean(tier?.permissions?.canSubmitEvents)
  const rawLimit = tier?.permissions?.eventSubmissionLimit
  const limit = typeof rawLimit === 'number' ? rawLimit : null

  const { totalDocs: used } = await payload.count({
    collection: 'events',
    overrideAccess: true,
    req,
    where: { and: [{ submittedBy: { equals: member.id } }, { createdAt: { greater_than_equal: yearStart.toISOString() } }, { status: { not_equals: 'rejected' } }] },
  })
  const remaining = limit === null ? null : Math.max(0, limit - used)
  const blockedReason = !active ? 'inactive' : !allowed ? 'not_allowed' : remaining === 0 ? 'limit_reached' : null

  return { member, tier, active, canSubmit: blockedReason === null, limit, used, remaining, yearStart, yearEnd, blockedReason }
}
