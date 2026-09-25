import Link from 'next/link'
import React from 'react'
import { ViewBeacon } from './ViewBeacon'

/** "Verified" badge for managed listings, or a "Claim this listing" prompt for unmanaged ones. */
export function ListingStatus({ type, listing }: { type: 'venue' | 'organisation'; listing: any }) {
  const managed = (listing.managers ?? []).length > 0
  return (
    <>
      <ViewBeacon type={type} id={listing.id} />
      {managed ? (
        <p className="listing-verified">
          <span className="verified-badge" title={`This listing is managed by the ${type} itself`}>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
            Verified
          </span>
          <span>Managed by {type === 'venue' ? 'the venue' : 'the organisation'} itself</span>
        </p>
      ) : (
        <div className="claim-cta">
          <p>{type === 'venue' ? 'Is this your venue?' : 'Is this your organisation?'} Manage this listing for free: update details, add photos and list your events.</p>
          <Link className="button" href={`/claim/${type}/${listing.id}`}>Claim this listing</Link>
        </div>
      )}
    </>
  )
}
