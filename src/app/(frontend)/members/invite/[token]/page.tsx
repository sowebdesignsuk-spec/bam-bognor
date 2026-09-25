import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { DetailHero } from '@/components/DetailHero'
import { AcceptInviteForm } from '@/components/listings/AcceptInviteForm'
import { getViewer } from '@/lib/memberAuth'
import { getPayloadClient } from '@/lib/site'

export const metadata: Metadata = { title: 'Invitation', robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const payload = await getPayloadClient()
  const invite: any = (await payload.find({ collection: 'listing-invites', where: { token: { equals: token } }, limit: 1, depth: 1, overrideAccess: true })).docs[0]
  const valid = invite && !invite.acceptedBy && new Date(invite.expiresAt) > new Date()
  const listing = invite ? invite[invite.listingType] : null
  const viewer = await getViewer()
  return (
    <>
      <DetailHero tagline="you’re invited" title={valid && listing ? `Help manage ${listing.name}` : 'Invitation'} intro={valid ? `${invite.invitedBy?.name ?? 'A colleague'} has invited you to help manage this listing on the BAM website.` : undefined} />
      <div className="form-page auth-layout auth-layout--single">
        {valid ? (
          viewer.kind === 'staff' ? (
            <p className="notice">You’re signed in as BAM staff. Sign out of the admin first, then open this link again.</p>
          ) : (
            <AcceptInviteForm token={token} signedIn={viewer.kind === 'member'} email={invite.email} />
          )
        ) : (
          <p className="empty">This invitation has expired or has already been used. Ask your colleague to send a new one, or <Link href="/contact">contact BAM</Link>.</p>
        )}
      </div>
    </>
  )
}
