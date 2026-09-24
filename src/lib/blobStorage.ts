import { cloudStoragePlugin } from '@payloadcms/plugin-cloud-storage'
import type { Adapter } from '@payloadcms/plugin-cloud-storage/types'
import { buildStoragePathData } from '@payloadcms/plugin-cloud-storage/utilities'
import { del, put } from '@vercel/blob'
import path from 'path'
import type { Config, Plugin } from 'payload'

/**
 * Image storage on Vercel Blob.
 *
 * Why not @payloadcms/storage-vercel-blob? New Vercel Blob stores authenticate with a store ID
 * plus automatic (OIDC) credentials (`BLOB_STORE_ID`) and no longer issue `BLOB_READ_WRITE_TOKEN`,
 * which Payload's adapter requires. @vercel/blob ≥ 2.8 resolves either style automatically,
 * so this small adapter supports both:
 *   - BLOB_STORE_ID (new stores, credentials supplied by Vercel at runtime)
 *   - BLOB_READ_WRITE_TOKEN (older stores / local development)
 * Without either (local dev), uploads fall back to Payload's normal local disk storage.
 */
const resolveStoreId = (): string | undefined => {
  const fromId = process.env.BLOB_STORE_ID?.replace(/^store_/i, '')
  const fromToken = process.env.BLOB_READ_WRITE_TOKEN?.match(/^vercel_blob_rw_([a-z\d]+)_[a-z\d]+$/i)?.[1]
  return (fromId || fromToken)?.toLowerCase()
}

const encodeKey = (key: string) => {
  const dir = path.posix.dirname(key)
  const file = encodeURIComponent(path.posix.basename(key))
  return dir === '.' ? file : path.posix.join(dir, file)
}

export function blobStorage({ collections }: { collections: string[] }): Plugin {
  return (config: Config) => {
    const storeId = resolveStoreId()
    // Local development: store files on disk, but keep the same database fields as production.
    if (!storeId) {
      const disabled = Object.fromEntries(collections.map((slug) => [slug, { adapter: null }]))
      return cloudStoragePlugin({ alwaysInsertFields: true, collections: disabled, enabled: false })(config)
    }

    const baseUrl = `https://${storeId}.public.blob.vercel-storage.com`
    const urlFor = (key: string) => `${baseUrl}/${encodeKey(key)}`

    const adapter: Adapter = ({ prefix = '' }) => ({
      name: 'bam-vercel-blob',
      generateURL: ({ filename, prefix: docPrefix = '' }) =>
        urlFor(buildStoragePathData({ collectionPrefix: prefix, docPrefix, filename }).storageFilePath),
      handleUpload: async ({ file, storageFilePath }) => {
        await put(storageFilePath, file.buffer, {
          access: 'public',
          addRandomSuffix: false,
          allowOverwrite: true,
          cacheControlMaxAge: 60 * 60 * 24 * 365,
          contentType: file.mimeType,
        })
      },
      handleDelete: async ({ storageFilePath }) => {
        await del(urlFor(storageFilePath))
      },
      // Files are public on the Blob CDN; send requests for /api/media/file/... straight there.
      staticHandler: async (_req, { params: { filename, prefix: docPrefix = '' } }) => {
        const url = urlFor(buildStoragePathData({ collectionPrefix: prefix, docPrefix, filename }).storageFilePath)
        return Response.redirect(url, 302)
      },
    })

    const withAdapters = Object.fromEntries(collections.map((slug) => [slug, { adapter, disablePayloadAccessControl: true as const }]))
    return cloudStoragePlugin({ alwaysInsertFields: true, collections: withAdapters })({
      ...config,
      collections: (config.collections ?? []).map((c) =>
        collections.includes(c.slug) ? { ...c, upload: { ...(typeof c.upload === 'object' ? c.upload : {}), disableLocalStorage: true } } : c,
      ),
    })
  }
}
