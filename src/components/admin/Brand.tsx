import '@fontsource-variable/fraunces/soft.css'
import '@fontsource-variable/nunito'
import React from 'react'

/** BAM logo on the admin login screen. */
export function AdminLogo() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/bam-logo-256.png" alt="Bognor Arts and Music" width={96} height={96} style={{ borderRadius: '50%' }} />
      <span style={{ fontFamily: 'Georgia, serif', fontWeight: 700, fontSize: 22, lineHeight: 1.2 }}>
        bognor arts and music
        <br />
        <span style={{ fontSize: 14, fontWeight: 400, opacity: 0.75 }}>Website admin</span>
      </span>
    </div>
  )
}

/** Small BAM mark in the admin navigation. */
export function AdminIcon() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand/bam-logo-128.png" alt="BAM" width={28} height={28} style={{ borderRadius: '50%' }} />
}
