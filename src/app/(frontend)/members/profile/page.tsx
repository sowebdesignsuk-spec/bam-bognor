import type { Metadata } from 'next'
import React from 'react'
import { DetailHero } from '@/components/DetailHero'
import { requireMember } from '@/lib/memberAuth'
import { getPayloadClient } from '@/lib/site'
import { ProfileForm } from '../forms'

export const metadata: Metadata = { title: 'My details', robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function ProfilePage() {
  const me = await requireMember('/members/profile')
  const payload = await getPayloadClient()
  const member = await payload.findByID({ collection: 'members', id: me.id, depth: 1, overrideAccess: true })
  const tier = member.tier && typeof member.tier === 'object' ? member.tier : null
  const initial = {
    email: member.email,
    name: member.name ?? '',
    phone: member.phone ?? '',
    location: member.location ?? '',
    website: member.website ?? '',
    practiceType: member.practiceType ?? '',
    practiceDescription: member.practiceDescription ?? '',
    areasOfInterest: member.areasOfInterest ?? '',
    skills: member.skills ?? '',
    showInDirectory: Boolean(member.showInDirectory),
  }
  return (
    <>
      <DetailHero back={{ href: '/members', label: 'My dashboard' }} title="My details" intro="Keep your contact details and profile up to date." />
      <div className="form-page">
        <ProfileForm initial={initial} canList={Boolean(tier?.permissions?.hasPublicListing)} />
      </div>
    </>
  )
}
