'use client'
import { useEffect } from 'react'

/** Counts one page view per visit to a venue or organisation page (for the managers' stats). */
export function ViewBeacon({ type, id }: { type: 'venue' | 'organisation'; id: number }) {
  useEffect(() => {
    const key = `bam-viewed-${type}-${id}`
    try {
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, '1')
    } catch {
      // storage unavailable: count anyway
    }
    fetch('/api/listing-view', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type, id }), keepalive: true }).catch(() => {})
  }, [type, id])
  return null
}
