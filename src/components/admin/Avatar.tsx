'use client'
import { useAuth } from '@payloadcms/ui'
import React from 'react'

/**
 * Top-right account button in the admin: the person's photo (or initials in BAM blue),
 * their first name and their role, instead of a plain grey icon.
 */
export function Avatar() {
  const { user } = useAuth<any>()
  const name: string = user?.name || user?.email || ''
  const initials = name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')
  const photo = user?.photo && typeof user.photo === 'object' ? user.photo.sizes?.thumbnail?.url || user.photo.url : null
  const role = user?.jobTitle || (user?.roles?.includes('admin') ? 'Administrator' : 'Editor')
  return (
    <span className="bam-avatar" title="Your account">
      <span className="bam-avatar__text">
        <span className="bam-avatar__name">{name.split(' ')[0]}</span>
        <span className="bam-avatar__role">{role}</span>
      </span>
      <span className="bam-avatar__circle" aria-hidden="true">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" />
        ) : (
          initials || '?'
        )}
      </span>
      <span className="visually-hidden">Your account</span>
    </span>
  )
}
