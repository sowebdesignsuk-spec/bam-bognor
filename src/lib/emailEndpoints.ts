import type { Endpoint } from 'payload'
import { isStaffUser } from '../access'
import { getRoutingAddress, layout, siteUrl } from './email'

/** Which way the website sends email, in plain words for the admin. */
export function emailMode(): { mode: 'resend' | 'smtp' | 'none'; from?: string; sendAllTo?: string } {
  if (process.env.RESEND_API_KEY) return { mode: 'resend', from: process.env.EMAIL_FROM }
  if (process.env.SMTP_USER && process.env.SMTP_PASS)
    return { mode: 'smtp', from: process.env.EMAIL_FROM || process.env.SMTP_USER, sendAllTo: process.env.EMAIL_SEND_ALL_TO || undefined }
  return { mode: 'none' }
}

/** GET /api/email-status, POST /api/email-test (BAM staff): check email works without waiting for a real notification. */
export const emailStatusEndpoint: Endpoint = {
  path: '/email-status',
  method: 'get',
  handler: async (req) => {
    if (!isStaffUser(req.user)) return Response.json({ error: 'BAM staff only' }, { status: 403 })
    const [info, events, membership] = await Promise.all((['info', 'events', 'membership'] as const).map((k) => getRoutingAddress(req.payload, k)))
    return Response.json({ ...emailMode(), routing: { info, events, membership }, you: (req.user as any)?.email })
  },
}

export const emailTestEndpoint: Endpoint = {
  path: '/email-test',
  method: 'post',
  handler: async (req) => {
    if (!isStaffUser(req.user)) return Response.json({ error: 'BAM staff only' }, { status: 403 })
    const m = emailMode()
    if (m.mode === 'none') return Response.json({ error: 'Email isn’t set up yet, so nothing can be sent. See the steps above.' }, { status: 400 })
    const body = (await req.json?.().catch(() => ({}))) ?? {}
    const to = String(body.to || (req.user as any)?.email || '').trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return Response.json({ error: 'Enter an email address to send the test to.' }, { status: 400 })
    try {
      await req.payload.sendEmail({
        to,
        subject: 'Test email from the BAM website',
        html: layout('It works!', `<p>This is a test email from the BAM website (${siteUrl()}). Notifications such as new membership applications, event submissions and contact form messages will arrive like this.</p>`),
      })
      return Response.json({ ok: true, to })
    } catch (err: any) {
      req.payload.logger.error({ err, msg: 'Test email failed' })
      const msg = String(err?.message || err)
      const hint = /invalid login|username and password|535|EAUTH/i.test(msg)
        ? 'Gmail refused the login. Check SMTP_USER is the full Gmail address and SMTP_PASS is a 16-letter App password (not the normal Gmail password).'
        : msg
      return Response.json({ error: `The email couldn’t be sent: ${hint}` }, { status: 500 })
    }
  },
}
