import type { Payload } from 'payload'

/**
 * On-demand revalidation so the public site updates within seconds of an editor saving.
 * Wrapped because hooks also run outside Next.js (seed scripts, tests), where this throws.
 */
export async function revalidatePaths(payload: Payload, paths: string[]): Promise<void> {
  try {
    const { revalidatePath } = await import('next/cache')
    for (const p of paths) revalidatePath(p)
  } catch {
    payload.logger.debug(`Skipped revalidation (not in Next.js runtime): ${paths.join(', ')}`)
  }
}
