'use server'
import { getPayloadClient } from './site'
import { checkSpam } from './spam'

export type SiteFormState = { message?: string | null; done?: boolean; fieldErrors?: Record<string, string>; values?: Record<string, string> }

/** Handles any form built in Admin → Forms: checks required answers, then saves a Form message (which triggers the emails). */
export async function submitSiteForm(_prev: SiteFormState, data: FormData): Promise<SiteFormState> {
  const formId = Number(data.get('__formId'))
  const payload = await getPayloadClient()
  const form: any = await payload.findByID({ collection: 'forms', id: formId, depth: 0 }).catch(() => null)
  if (!form) return { message: 'Sorry, this form is no longer available.' }

  const values: Record<string, string> = {}
  const e: Record<string, string> = {}
  for (const f of form.fields ?? []) {
    if (!f.name || f.blockType === 'message') continue
    const raw = f.blockType === 'checkbox' ? (data.get(f.name) === 'on' ? 'Yes' : 'No') : String(data.get(f.name) ?? '').trim().slice(0, 5000)
    values[f.name] = raw
    const label = f.label || f.name
    if (f.required && (!raw || (f.blockType === 'checkbox' && raw !== 'Yes'))) e[f.name] = f.blockType === 'checkbox' ? `Tick “${label}”` : `Enter ${label.toLowerCase()}`
    else if (f.blockType === 'email' && raw && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) e[f.name] = 'Enter a valid email address'
    else if (f.blockType === 'number' && raw && Number.isNaN(Number(raw))) e[f.name] = `${label} must be a number`
  }
  if (Object.keys(e).length) return { message: 'Please fix the following', fieldErrors: e, values }

  const spam = await checkSpam(data)
  if (spam) return { message: spam, values }

  try {
    await payload.create({
      collection: 'form-submissions',
      data: { form: formId, submissionData: Object.entries(values).map(([field, value]) => ({ field, value })) } as any,
    })
  } catch (err) {
    payload.logger.error({ err, msg: 'Form submission failed' })
    return { message: 'Sorry, something went wrong sending your message. Please try again.', values }
  }
  return { done: true }
}
