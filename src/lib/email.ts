import type { Payload } from 'payload'

export type RoutingKey = 'info' | 'events' | 'membership'

const FALLBACK: Record<RoutingKey, string | undefined> = {
  info: process.env.EMAIL_INFO,
  events: process.env.EMAIL_EVENTS,
  membership: process.env.EMAIL_MEMBERSHIP,
}

/** Notification addresses live in the Site Settings global so BAM can change them without a developer. */
export async function getRoutingAddress(payload: Payload, key: RoutingKey): Promise<string | undefined> {
  try {
    const settings = await payload.findGlobal({ slug: 'site-settings', overrideAccess: true, depth: 0 })
    return (settings as any)?.emailRouting?.[key] || FALLBACK[key]
  } catch {
    return FALLBACK[key]
  }
}

export const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

/**
 * Sends an email but never throws: a failed notification must not block an editor saving a record.
 * Without RESEND_API_KEY set, Payload logs emails to the console instead of sending them.
 */
export async function sendSafe(
  payload: Payload,
  message: { to?: string; subject: string; html: string; replyTo?: string },
): Promise<void> {
  if (!message.to) return
  try {
    await payload.sendEmail({ to: message.to, subject: message.subject, html: message.html, replyTo: message.replyTo })
  } catch (err) {
    payload.logger.error({ err, msg: `Email failed: ${message.subject}` })
  }
}

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Minimal branded wrapper; replaced by React Email templates in the workflows phase. */
export const layout = (heading: string, body: string) => `
<div style="font-family:system-ui,sans-serif;max-width:560px;margin:auto;line-height:1.5;color:#1a1a1a">
  <h1 style="font-size:20px">${escapeHtml(heading)}</h1>
  ${body}
  <p style="color:#666;font-size:13px;margin-top:32px">Bognor Arts &amp; Music (BAM)</p>
</div>`
