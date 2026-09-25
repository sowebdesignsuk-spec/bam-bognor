import type { CollectionAfterChangeHook } from 'payload'
import { escapeHtml, getRoutingAddress, layout, sendSafe, siteUrl } from './email'

/**
 * If a form has no "Emails" set up in the admin, send new messages to BAM's general
 * address (Settings → Site settings), so nothing sent through the website is missed.
 */
export const notifyFormSubmission: CollectionAfterChangeHook = async ({ doc, operation, req }) => {
  if (operation !== 'create') return doc
  try {
    const formId = typeof doc.form === 'object' ? doc.form?.id : doc.form
    const form: any = await req.payload.findByID({ collection: 'forms', id: formId, depth: 0, overrideAccess: true, req })
    if (form?.emails?.length) return doc // the form's own emails are sent by the form builder
    const rows = (doc.submissionData ?? [])
      .map((r: any) => `<tr><th align="left" style="padding:4px 12px 4px 0;vertical-align:top">${escapeHtml(String(r.field))}</th><td style="padding:4px 0;white-space:pre-wrap">${escapeHtml(String(r.value ?? ''))}</td></tr>`)
      .join('')
    const replyTo = (doc.submissionData ?? []).find((r: any) => /email/i.test(r.field))?.value
    await sendSafe(req.payload, {
      to: await getRoutingAddress(req.payload, 'info'),
      replyTo: replyTo || undefined,
      subject: `New message: ${form?.title ?? 'website form'}`,
      html: layout(`New message from the ${escapeHtml(form?.title ?? 'website')}`, `<table>${rows}</table><p><a href="${siteUrl()}/admin/collections/form-submissions/${doc.id}">Open in the admin</a></p>`),
    })
  } catch (err) {
    req.payload.logger.error({ err, msg: 'Form notification failed' })
  }
  return doc
}
