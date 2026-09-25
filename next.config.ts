import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const indexing = process.env.SITE_INDEXING === 'true' && process.env.VERCEL_ENV !== 'preview'

const nextConfig: NextConfig = {
  // Belt and braces with robots.txt: tell search engines not to index anything until launch.
  async headers() {
    return indexing ? [] : [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]
  },
  // Event posters are resized in the browser before upload, so 4MB is plenty (Vercel's request limit is 4.5MB).
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
