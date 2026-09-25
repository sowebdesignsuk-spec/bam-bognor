'use client'

import React from 'react'

/** Colour-coded status label for list views (events + membership applications). */
const STYLES: Record<string, { label: string; tone: string }> = {
  pending: { label: 'Waiting for review', tone: 'warn' },
  published: { label: 'Live on website', tone: 'ok' },
  rejected: { label: 'Rejected', tone: 'bad' },
  new: { label: 'New: please review', tone: 'warn' },
  more_info_requested: { label: 'Waiting for applicant', tone: 'info' },
  approved: { label: 'Approved', tone: 'ok' },
  awaiting_payment: { label: 'Awaiting payment', tone: 'info' },
  active: { label: 'Active', tone: 'ok' },
  past_due: { label: 'Payment overdue', tone: 'warn' },
  lapsed: { label: 'Lapsed', tone: 'bad' },
  cancelled: { label: 'Cancelled', tone: 'bad' },
  suspended: { label: 'Suspended', tone: 'bad' },
  started: { label: 'Started, not paid', tone: 'info' },
  paid: { label: 'Paid', tone: 'ok' },
  failed: { label: 'Payment failed', tone: 'bad' },
  refunded: { label: 'Refunded', tone: 'info' },
}

export function StatusCell({ cellData }: { cellData?: string }) {
  if (!cellData) return null
  const s = STYLES[cellData] ?? { label: cellData, tone: 'info' }
  return <span className={`bam-pill bam-pill--${s.tone}`}>{s.label}</span>
}
