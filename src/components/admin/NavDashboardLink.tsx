'use client'

import { usePathname } from 'next/navigation'
import React from 'react'

/** "Dashboard" and "View website" links at the top of the admin side menu. */
export function NavDashboardLink() {
  const pathname = usePathname()
  const onDashboard = pathname === '/admin' || pathname === '/admin/'
  return (
    <div className="bam-nav-top">
      <a href="/admin" className={`bam-nav-top__link${onDashboard ? ' is-active' : ''}`} aria-current={onDashboard ? 'page' : undefined}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
        </svg>
        Dashboard
      </a>
      <a href="/" className="bam-nav-top__link" target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 3h7v7M10 14 21 3M21 14v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h6" />
        </svg>
        View website<span className="visually-hidden"> (opens in a new tab)</span>
      </a>
    </div>
  )
}
