import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { Member } from '@/payload-types'
import { getPayloadClient } from './site'

/** Payload's auth cookie (cookiePrefix "payload"). Shared by staff and members; the token says which collection. */
export const AUTH_COOKIE = 'payload-token'
const WEEK = 60 * 60 * 24 * 7

export async function setAuthCookie(token: string) {
  ;(await cookies()).set(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: WEEK,
  })
}

export async function clearAuthCookie() {
  ;(await cookies()).delete(AUTH_COOKIE)
}

export type Viewer = { kind: 'member'; member: Member } | { kind: 'staff'; email: string } | { kind: 'guest' }

/** Who is looking at the page: a signed-in member, a staff user (admin/editor) or a guest. */
export async function getViewer(): Promise<Viewer> {
  const payload = await getPayloadClient()
  try {
    const { user } = await payload.auth({ headers: await headers() })
    if (user?.collection === 'members') return { kind: 'member', member: user as unknown as Member }
    if (user?.collection === 'users') return { kind: 'staff', email: (user as any).email }
  } catch {
    // expired or invalid token: treat as signed out
  }
  return { kind: 'guest' }
}

/** For member-only pages: returns the member or sends guests to the sign-in page. */
export async function requireMember(next?: string): Promise<Member> {
  const viewer = await getViewer()
  if (viewer.kind !== 'member') redirect(`/members${next ? `?next=${encodeURIComponent(next)}` : ''}`)
  return viewer.member
}
