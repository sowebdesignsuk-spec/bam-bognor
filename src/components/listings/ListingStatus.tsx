import Link from 'next/link'
import React from 'react'
import { ViewBeacon } from './ViewBeacon'

/**
 * Top of the page: view counter and, for managed listings, a "Verified" badge.
 * Sidebar (position="side"): a small "Claim this listing" card under the details box, for unmanaged listings.
 */
export function ListingStatus({ type, listing, position = 'top' }: { type: 'venue' | 'organisation'; listing: any; position?: 'top' | 'side' }) {
  const managed = (listing.managers ?? []).length > 0
  if (position === 'side') {
    if (managed) return null
    return (
      <aside className="claim-card" aria-label="Claim this listing">
        <h2 className="claim-card__title">{type === 'venue' ? 'Run this venue?' : 'Part of this organisation?'}</h2>
        <p>Manage this listing for free: update the details, add photos and list your events.</p>
        <Link className="button" href={`/claim/${type}/${listing.id}`}>Claim this listing</Link>
      </aside>
    )
  }
  return (
    <>
      <ViewBeacon type={type} id={listing.id} />
      {managed && (
        <p className="listing-verified">
          <span className="verified-badge" title={`This listing is managed by the ${type} itself`}>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
            Verified
          </span>
          <span>Managed by {type === 'venue' ? 'the venue' : 'the organisation'} itself</span>
        </p>
      )}
    </>
  )
}
