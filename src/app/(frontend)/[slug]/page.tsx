import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'
import { getPayloadClient } from '@/lib/site'

/** CMS-managed pages: About, Membership info, Contact, Privacy, Cookies, Accessibility, etc. */
export const revalidate = 300

async function getPage(slug: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, depth: 1, limit: 1, overrideAccess: false })
  return docs[0] ?? null
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getPage((await params).slug)
  return p ? { title: p.meta?.title || p.title, description: p.meta?.description || p.intro || undefined } : {}
}

export default async function CmsPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getPage((await params).slug)
  if (!p) notFound()
  return (
    <article style={{ maxWidth: '72ch' }}>
      <h1>{p.title}</h1>
      {p.intro && <p className="lede">{p.intro}</p>}
      {p.content && <RichText data={p.content as any} />}
    </article>
  )
}
