import React from 'react'

/**
 * Hand-drawn style wave echoing the BAM logo. Decorative only.
 * `fill` colours the area below the wave so it can blend into the next section.
 */
export function WaveDivider({ fill = 'var(--paper)', className }: { fill?: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path
        d="M0 52 C 120 20, 220 20, 330 48 S 540 86, 660 54 S 860 8, 980 40 S 1180 90, 1300 56 S 1400 30, 1440 40 L1440 90 L0 90 Z"
        fill={fill}
      />
    </svg>
  )
}

/** Short brush-stroke underline used under section headings. */
export function WaveUnderline({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 14" width="96" height="12" aria-hidden="true" focusable="false">
      <path d="M2 9 C 18 1, 30 1, 44 8 S 70 14, 84 7 S 108 1, 118 6" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  )
}
