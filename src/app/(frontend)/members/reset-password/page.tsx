import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { DetailHero } from '@/components/DetailHero'
import { ResetForm } from '../forms'

export const metadata: Metadata = { title: 'Choose your password', robots: { index: false } }

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams
  return (
    <>
      <DetailHero title="Choose your password" intro="Set a password for your BAM member account. You’ll be signed in straight away." />
      <div className="auth-layout auth-layout--single">
        {token ? (
          <ResetForm token={token} />
        ) : (
          <p className="empty">This link is missing its security code. Use the link in your email exactly as it was sent, or <Link href="/members/forgot-password">ask for a new link</Link>.</p>
        )}
      </div>
    </>
  )
}
