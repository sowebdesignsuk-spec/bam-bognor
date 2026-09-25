'use client'
import { RichText } from '@payloadcms/richtext-lexical/react'
import React, { useActionState } from 'react'
import { submitSiteForm, type SiteFormState } from '@/lib/formActions'
import { FieldError, FormErrors, SpamGuard } from './SpamGuard'

type Field = { blockType: string; name?: string; label?: string; required?: boolean; width?: number; defaultValue?: any; options?: { label: string; value: string }[]; message?: any; id?: string }

/** Renders a form built in Admin → Forms (contact form and any others BAM creates). */
export function SiteForm({ form, siteKey }: { form: { id: number; fields: Field[]; submitButtonLabel?: string; confirmationMessage?: any; confirmationType?: string; redirect?: { url?: string } }; siteKey?: string }) {
  const [state, action, pending] = useActionState<SiteFormState, FormData>(submitSiteForm, {})
  const v = state.values ?? {}
  const err = state.fieldErrors

  if (state.done) {
    if (form.confirmationType === 'redirect' && form.redirect?.url) {
      if (typeof window !== 'undefined') window.location.assign(form.redirect.url)
      return null
    }
    return (
      <div className="form-success form-success--big" role="status">
        {form.confirmationMessage ? <RichText data={form.confirmationMessage} /> : <p>Thanks! Your message has been sent. We’ll get back to you soon.</p>}
      </div>
    )
  }

  return (
    <form action={action} className="bam-form bam-form--card" noValidate>
      <FormErrors message={state.message} fieldErrors={err} />
      <input type="hidden" name="__formId" value={form.id} />
      <div className="site-form__fields">
        {form.fields.map((f, i) => {
          const key = f.id ?? `${f.name}-${i}`
          const wide = !f.width || f.width > 50 || f.blockType === 'textarea' || f.blockType === 'message'
          const cls = wide ? 'site-form__field site-form__field--wide' : 'site-form__field'
          const inv = f.name && err?.[f.name] ? { 'aria-invalid': true as const, 'aria-describedby': `e-${f.name}` } : {}
          const tag = f.required ? <span className="req">required</span> : null
          switch (f.blockType) {
            case 'message':
              return f.message ? <div key={key} className={`${cls} prose`}><RichText data={f.message} /></div> : null
            case 'textarea':
              return (
                <label key={key} className={cls} id={`f-${f.name}`}>
                  {f.label} {tag}
                  <textarea name={f.name} rows={6} defaultValue={v[f.name!] ?? f.defaultValue ?? ''} {...inv} />
                  <FieldError name={f.name!} errors={err} />
                </label>
              )
            case 'select':
              return (
                <label key={key} className={cls} id={`f-${f.name}`}>
                  {f.label} {tag}
                  <select name={f.name} defaultValue={v[f.name!] ?? f.defaultValue ?? ''} {...inv}>
                    <option value="">Choose…</option>
                    {(f.options ?? []).map((o) => <option key={o.value} value={o.label}>{o.label}</option>)}
                  </select>
                  <FieldError name={f.name!} errors={err} />
                </label>
              )
            case 'checkbox':
              return (
                <div key={key} className="site-form__field site-form__field--wide" id={`f-${f.name}`}>
                  <label className="check">
                    <input type="checkbox" name={f.name} defaultChecked={v[f.name!] ? v[f.name!] === 'Yes' : Boolean(f.defaultValue)} {...inv} />
                    <span>{f.label} {tag}</span>
                  </label>
                  <FieldError name={f.name!} errors={err} />
                </div>
              )
            default:
              return (
                <label key={key} className={cls} id={`f-${f.name}`}>
                  {f.label} {tag}
                  <input
                    name={f.name}
                    type={f.blockType === 'email' ? 'email' : f.blockType === 'number' ? 'number' : 'text'}
                    autoComplete={f.blockType === 'email' ? 'email' : /name/i.test(f.name ?? '') ? 'name' : /phone/i.test(f.name ?? '') ? 'tel' : undefined}
                    defaultValue={v[f.name!] ?? f.defaultValue ?? ''}
                    {...inv}
                  />
                  <FieldError name={f.name!} errors={err} />
                </label>
              )
          }
        })}
      </div>
      <SpamGuard siteKey={siteKey} />
      <div className="bam-form__submit">
        <button type="submit" disabled={pending}>{pending ? 'Sending…' : form.submitButtonLabel || 'Send'}</button>
      </div>
    </form>
  )
}
