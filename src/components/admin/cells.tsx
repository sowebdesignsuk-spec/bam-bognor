import Link from 'next/link'
import React from 'react'

/**
 * List-view cells for the admin: Yes/No pills instead of "true/false", prices in words,
 * status pills and small photos, so tables are quick to scan.
 */

type CellProps = { cellData?: any; rowData?: Record<string, any>; collectionSlug?: string; payload?: any; field?: any }

export function YesNoCell({ cellData }: CellProps) {
  return cellData ? (
    <span className="bam-pill bam-pill--ok">✓ Yes</span>
  ) : (
    <span className="bam-pill bam-pill--muted">No</span>
  )
}

export function PriceCell({ rowData }: CellProps) {
  if (!rowData?.isPaid) return <span className="bam-pill bam-pill--info">Free</span>
  const n = Number(rowData.annualPrice)
  return <strong className="bam-price">{Number.isFinite(n) ? `£${n % 1 ? n.toFixed(2) : n}` : '£?'}<small> a year</small></strong>
}

const STATUS: Record<string, { label: string; tone: string }> = {
  published: { label: 'Live on website', tone: 'ok' },
  draft: { label: 'Draft (not live)', tone: 'muted' },
  changed: { label: 'Live, unsaved changes', tone: 'warn' },
}

/** For collections with drafts: a clear pill instead of the plain word. */
export function DraftStatusCell({ rowData }: CellProps) {
  const s = STATUS[rowData?._status === 'published' ? 'published' : 'draft']
  return <span className={`bam-pill bam-pill--${s.tone}`}>{s.label}</span>
}

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

/** A small photo (first image of the field named in the column's settings), linking to the record. */
export async function ThumbCell({ rowData, collectionSlug, payload, field }: CellProps) {
  const fieldName: string = field?.custom?.from ?? 'images'
  const raw = rowData?.[fieldName]
  const first = Array.isArray(raw) ? raw[0] : raw
  let url: string | null = null
  if (first) {
    const media = typeof first === 'object' && first.url ? first : await payload?.findByID({ collection: 'media', id: idOf(first), depth: 0 }).catch(() => null)
    url = media?.sizes?.thumbnail?.url || media?.url || null
  }
  const href = `/admin/collections/${collectionSlug}/${rowData?.id}`
  return (
    <Link href={href} className="bam-thumb" tabIndex={-1} aria-hidden="true">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" loading="lazy" />
      ) : (
        <span className="bam-thumb__empty">No photo</span>
      )}
    </Link>
  )
}

/** Membership types: how many members are on this type. */
export async function MemberCountCell({ rowData, payload }: CellProps) {
  if (!rowData?.id || !payload) return null
  const { totalDocs } = await payload.count({ collection: 'members', where: { tier: { equals: rowData.id } }, overrideAccess: true })
  return (
    <Link href={`/admin/collections/members?where[tier][equals]=${rowData.id}`} className="bam-count">
      <strong>{totalDocs}</strong> {totalDocs === 1 ? 'member' : 'members'}
    </Link>
  )
}

/** Membership types: what the type lets people do, as small tags. */
export function TierFeaturesCell({ rowData }: CellProps) {
  const p = rowData?.permissions ?? {}
  const tags: string[] = []
  if (p.canSubmitEvents) tags.push(p.eventSubmissionLimit ? `${p.eventSubmissionLimit} events a year` : 'Unlimited events')
  if (p.canRequestFeatured) tags.push('Homepage features')
  if (p.canManageOrganisation) tags.push(p.listingTypes === 'venue' ? 'Manages a venue' : p.listingTypes === 'organisation' ? 'Manages an organisation' : 'Manages listings')
  if (p.hasPublicListing) tags.push('Directory listing')
  if (!tags.length) return <span className="bam-muted">Newsletter only</span>
  return (
    <span className="bam-tags">
      {tags.map((t) => (
        <span key={t} className="bam-tag">{t}</span>
      ))}
    </span>
  )
}

/** The record's name as a bold link (used when a photo column comes first). */
export function TitleCell({ cellData, rowData, collectionSlug }: CellProps) {
  return (
    <Link href={`/admin/collections/${collectionSlug}/${rowData?.id}`} className="bam-title-link">
      {cellData || 'Untitled'}
    </Link>
  )
}
