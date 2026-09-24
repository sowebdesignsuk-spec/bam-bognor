import type { Access, FieldAccess, PayloadRequest, Where } from 'payload'

/**
 * Two auth collections exist:
 *  - `users`   → BAM staff (roles: admin | editor). Only these can use /admin.
 *  - `members` → approved BAM members. Front-end portal only.
 */

type AnyUser = PayloadRequest['user']

export const isStaffUser = (user: AnyUser): boolean => user?.collection === 'users'

export const isAdminUser = (user: AnyUser): boolean =>
  isStaffUser(user) && Array.isArray((user as any).roles) && (user as any).roles.includes('admin')

export const isMemberUser = (user: AnyUser): boolean => user?.collection === 'members'

/* ---------- collection-level access ---------- */

export const anyone: Access = () => true

export const staff: Access = ({ req: { user } }) => isStaffUser(user)

export const adminsOnly: Access = ({ req: { user } }) => isAdminUser(user)

/** Staff see everything; public/members see only published docs (Payload drafts `_status`). */
export const publishedOrStaff: Access = ({ req: { user } }) => {
  if (isStaffUser(user)) return true
  return { _status: { equals: 'published' } } as Where
}

/** Admins can manage any staff user; everyone else can only touch themselves. */
export const adminOrSelf: Access = ({ req: { user } }) => {
  if (isAdminUser(user)) return true
  if (isStaffUser(user)) return { id: { equals: user!.id } }
  return false
}

/** Staff can manage all members; a member can only see/update their own record. */
export const staffOrSelfMember: Access = ({ req: { user } }) => {
  if (isStaffUser(user)) return true
  if (isMemberUser(user)) return { id: { equals: user!.id } }
  return false
}

/** Any logged-in member or staff user. */
export const staffOrMember: Access = ({ req: { user } }) =>
  isStaffUser(user) || isMemberUser(user)

/* ---------- field-level access ---------- */

export const staffField: FieldAccess = ({ req: { user } }) => isStaffUser(user)

export const adminField: FieldAccess = ({ req: { user } }) => isAdminUser(user)
