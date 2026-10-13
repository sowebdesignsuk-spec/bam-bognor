'use server'
import { readFacebookEventFor, type FacebookReadResult } from '@/lib/facebookRead'
import { requireMember } from '@/lib/memberAuth'
import { getPayloadClient } from '@/lib/site'

export type FacebookStepState = { error?: string; result?: FacebookReadResult; url?: string; text?: string }

/** Members: read a Facebook event link and pasted text, ready to pre-fill the event form. */
export async function readFacebookEvent(_prev: FacebookStepState, form: FormData): Promise<FacebookStepState> {
  await requireMember('/members/events/new')
  const url = String(form.get('fbUrl') ?? '').trim().slice(0, 500)
  const text = String(form.get('fbText') ?? '').slice(0, 20000)
  if (!url && !text.trim()) return { error: 'Paste the Facebook event link, and the event details if you can.', url, text }
  const payload = await getPayloadClient()
  const result = await readFacebookEventFor(payload, url, text)
  if (url && !result.linkOk) return { error: 'That doesn’t look like a Facebook event link. It should look like facebook.com/events/123456…', url, text }
  if (!result.values.title && !result.values.startDate) {
    return { error: 'We couldn’t read the event from that. Open the event on Facebook, select the date, name, place and details, copy them and paste them in the box.', url, text }
  }
  return { result, url, text }
}
