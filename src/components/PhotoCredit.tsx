import React from 'react'

/** Small "Photo: …" line for photos that need a credit (e.g. Creative Commons images). */
export function PhotoCredit({ media, className = 'photo-credit' }: { media: any; className?: string }) {
  if (!media || typeof media !== 'object' || !media.credit) return null
  const text = media.credit as string
  return (
    <figcaption className={className}>
      Photo:{' '}
      {media.creditUrl ? <a href={media.creditUrl} rel="noopener noreferrer">{text}</a> : text}
      {media.licenceUrl && (
        <>
          {' '}(<a href={media.licenceUrl} rel="license noopener noreferrer">licence</a>)
        </>
      )}
    </figcaption>
  )
}
