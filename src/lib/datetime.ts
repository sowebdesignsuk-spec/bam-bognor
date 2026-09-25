/** Converts a date and time typed in the UK ("2026-10-03" + "19:30") into a UTC Date, allowing for BST. */
export function londonToUtc(date: string, time = '00:00'): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null
  const [y, m, d] = date.split('-').map(Number)
  const [hh, mm] = time.split(':').map(Number)
  const guess = Date.UTC(y, m - 1, d, hh, mm)
  // Find the London offset at that moment and subtract it.
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(new Date(guess))
    .reduce<Record<string, number>>((acc, p) => (p.type !== 'literal' ? { ...acc, [p.type]: Number(p.value) } : acc), {})
  const asLondon = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour % 24, parts.minute)
  return new Date(guess - (asLondon - guess))
}

/** Plain text (blank lines between paragraphs) into the rich-text format used by the editor. */
export function textToRichText(text: string) {
  const paras = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  return {
    root: {
      type: 'root', version: 1, direction: 'ltr' as const, format: '' as const, indent: 0,
      children: paras.map((p) => ({
        type: 'paragraph', version: 1, direction: 'ltr' as const, format: '' as const, indent: 0, textFormat: 0,
        children: p.split('\n').flatMap((line, i) => [
          ...(i > 0 ? [{ type: 'linebreak', version: 1 }] : []),
          { type: 'text', version: 1, text: line, format: 0, detail: 0, mode: 'normal', style: '' },
        ]),
      })),
    },
  }
}

/** Rich text back to plain text (paragraphs separated by blank lines), for simple member-facing forms. */
export function richTextToText(value: any): string {
  const walk = (node: any): string => {
    if (!node) return ''
    if (node.type === 'text') return node.text ?? ''
    if (node.type === 'linebreak') return '\n'
    return (node.children ?? []).map(walk).join('')
  }
  return (value?.root?.children ?? []).map(walk).filter((t: string) => t.trim()).join('\n\n')
}
