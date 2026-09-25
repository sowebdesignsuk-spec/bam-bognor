'use client'
import { useRowLabel } from '@payloadcms/ui'
import React from 'react'

/** Shows each benefit's own text as its row title instead of "Benefit 01". */
export function BenefitRowLabel() {
  const { data, rowNumber } = useRowLabel<{ text?: string }>()
  return <span>{data?.text || `Benefit ${String((rowNumber ?? 0) + 1).padStart(2, '0')}`}</span>
}
