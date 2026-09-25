import type { Metadata } from 'next'
import type { Page } from '@/payload-types'
import { getPayloadClient, mediaUrl } from './site'

export async function getPageBySlug(slug: string): Promise<Page | null> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, depth: 2, limit: 1, overrideAccess: false })
  return (docs[0] as Page) ?? null
}

/** Page title, description and share image from the page's SEO tab, falling back to its heading and intro. */
export function pageMetadata(p: Page | null, fallback: { title?: string; description?: string } = {}): Metadata {
  if (!p) return fallback
  const title = p.meta?.title || p.title || fallback.title
  const description = p.meta?.description || p.intro || fallback.description || undefined
  const image = mediaUrl(p.meta?.image, 'og') ?? mediaUrl(p.meta?.image)
  return {
    title: p.slug === 'home' ? { absolute: title ?? 'Bognor Arts & Music' } : title,
    description,
    openGraph: { title: title ?? undefined, description, ...(image ? { images: [image] } : {}) },
  }
}
