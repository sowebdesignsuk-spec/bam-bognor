'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { clearAuthCookie, requireMember, setAuthCookie } from '@/lib/memberAuth'
import { getPayloadClient } from '@/lib/site'
import { checkSpam } from '@/lib/spam'

export type FormState = { message?: string | null; ok?: string | null; fieldErrors?: Record<string, string>; values?: Record<string, string> }

const str = (f: FormData, k: string, max = 2000) => String(f.get(k) ?? '').trim().slice(0, max)
const safeNext = (n: string) => (n.startsWith('/members') && !n.startsWith('//') ? n : '/members')

export async function signIn(_prev: FormState, form: FormData): Promise<FormState> {
  const email = str(form, 'email').toLowerCase()
  const password = String(form.get('password') ?? '')
  if (!email || !password) return { message: 'Enter your email address and password.', values: { email } }
  const payload = await getPayloadClient()
  try {
    const result = await payload.login({ collection: 'members', data: { email, password } })
    if (!result.token) throw new Error('No token')
    await setAuthCookie(result.token)
  } catch (err: any) {
    const locked = /locked/i.test(String(err?.message))
    return {
      message: locked
        ? 'Too many attempts. Your account is locked for 15 minutes. Reset your password if you have forgotten it.'
        : 'That email and password don’t match. Check them and try again, or reset your password.',
      values: { email },
    }
  }
  redirect(safeNext(str(form, 'next')))
}

export async function signOut() {
  await clearAuthCookie()
  redirect('/members?signedout=1')
}

export async function requestReset(_prev: FormState, form: FormData): Promise<FormState> {
  const spam = await checkSpam(form)
  if (spam) return { message: spam }
  const email = str(form, 'email').toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { message: 'Enter a valid email address.', values: { email } }
  const payload = await getPayloadClient()
  try {
    await payload.forgotPassword({ collection: 'members', data: { email } })
  } catch (err) {
    payload.logger.warn({ err, msg: 'Member password reset request failed' })
  }
  // Same message whether or not the account exists, so the form can't be used to check who is a member.
  return { ok: `If ${email} belongs to a BAM member, we’ve sent a link to reset the password. It works for one hour. Check your spam folder if it doesn’t arrive.` }
}

export async function resetPassword(_prev: FormState, form: FormData): Promise<FormState> {
  const token = str(form, 'token', 200)
  const password = String(form.get('password') ?? '')
  const confirm = String(form.get('confirm') ?? '')
  const e: Record<string, string> = {}
  if (password.length < 10) e.password = 'Use at least 10 characters'
  else if (password !== confirm) e.confirm = 'The two passwords don’t match'
  if (Object.keys(e).length) return { message: 'Please fix the following', fieldErrors: e }
  const payload = await getPayloadClient()
  try {
    const result = await payload.resetPassword({ collection: 'members', data: { token, password }, overrideAccess: true })
    if (result.token) await setAuthCookie(result.token)
  } catch {
    return { message: 'This link has expired or has already been used. Ask for a new one below.' }
  }
  redirect('/members?welcome=1')
}

export async function updateProfile(_prev: FormState, form: FormData): Promise<FormState> {
  const member = await requireMember('/members/profile')
  const values: Record<string, string> = {}
  for (const k of ['name', 'phone', 'location', 'website', 'practiceType', 'practiceDescription', 'areasOfInterest', 'skills']) values[k] = str(form, k)
  if (!values.name) return { message: 'Please fix the following', fieldErrors: { name: 'Enter your name' }, values }
  const payload = await getPayloadClient()
  try {
    await payload.update({
      collection: 'members',
      id: member.id,
      overrideAccess: false,
      user: { ...member, collection: 'members' } as any,
      data: { ...values, showInDirectory: form.get('showInDirectory') === 'on' },
    })
  } catch (err) {
    payload.logger.error({ err, msg: 'Profile update failed' })
    return { message: 'Sorry, we couldn’t save your changes. Please try again.', values }
  }
  revalidatePath('/members')
  return { ok: 'Your details have been saved.', values }
}
