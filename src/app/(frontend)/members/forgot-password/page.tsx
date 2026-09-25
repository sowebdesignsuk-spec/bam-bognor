import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { DetailHero } from '@/components/DetailHero'
import { turnstileSiteKey } from '@/lib/spam'
import { ForgotForm } from '../forms'

export const metadata: Metadata = { title: 'Reset your password', robots: { index: false } }

export default function ForgotPasswordPage() {
  return (
    <>
      <DetailHero back={{ href: '/members', label: 'Member area' }} title="Forgotten your password?" intro="No problem. We’ll email you a link to choose a new one." />
      <div className="auth-layout auth-layout--single">
        <ForgotForm siteKey={turnstileSiteKey()} />
        <p className="bam-form__hint">Remembered it? <Link href="/members">Sign in</Link></p>
      </div>
    </>
  )
}
