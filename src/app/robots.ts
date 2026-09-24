import type { MetadataRoute } from 'next'

/**
 * Search engines are blocked until launch. Set SITE_INDEXING=true in Vercel's
 * Production environment variables (then redeploy) when BAM goes live.
 * Preview deployments are always blocked.
 */
export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const indexing = process.env.SITE_INDEXING === 'true' && process.env.VERCEL_ENV !== 'preview'
  if (!indexing) {
    return { rules: { userAgent: '*', disallow: '/' } }
  }
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/members', '/search'] },
    sitemap: `${base}/sitemap.xml`,
  }
}
