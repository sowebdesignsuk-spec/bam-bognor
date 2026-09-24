import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'

export const metadata: Metadata = { title: 'Member area', robots: { index: false } }

/** Placeholder: login, dashboard, event submission and "My events" arrive in the workflows phase. */
export default function MembersPage() {
  return (
    <>
      <h1>Member area</h1>
      <p className="lede">BAM members will be able to sign in here to submit events, see their submissions and update their details.</p>
      <p className="empty">Coming soon. Not a member yet? <Link href="/membership">Find out about joining BAM</Link>.</p>
    </>
  )
}
