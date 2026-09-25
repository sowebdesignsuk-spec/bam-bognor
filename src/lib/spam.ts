import { headers } from 'next/headers'

/**
 * Spam protection for public forms.
 * - Cloudflare Turnstile when TURNSTILE_SECRET_KEY / NEXT_PUBLIC_TURNSTILE_SITE_KEY are set (invisible, accessible).
 * - Always: a hidden "website_url" honeypot field and a minimum fill time, which stop most simple bots.
 */
export const turnstileSiteKey = () => process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ''

export async function checkSpam(form: FormData): Promise<string | null> {
  if (String(form.get('website_url') || '').trim()) return 'Something went wrong. Please try again.'
  const started = Number(form.get('form_started') || 0)
  if (started && Date.now() - started < 3000) return 'That was very quick! Please check your answers and try again.'

  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) return null
  const token = String(form.get('cf-turnstile-response') || '')
  if (!token) return 'Please wait for the security check to finish, then try again.'
  try {
    const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim()
    const body = new URLSearchParams({ secret, response: token, ...(ip ? { remoteip: ip } : {}) })
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body })
    const json = (await res.json()) as { success?: boolean }
    return json.success ? null : 'The security check failed. Please refresh the page and try again.'
  } catch {
    return 'We could not complete the security check. Please try again in a moment.'
  }
}
