'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'

type NavLink = { label: string; href: string }

/**
 * Main navigation + search.
 * Desktop: inline links. Mobile/tablet (≤ 1180px): a "Menu" button toggling a full-width panel.
 * Accessible disclosure pattern: aria-expanded/aria-controls, Escape closes and returns focus,
 * closes on navigation.
 */
export function HeaderNav({ links, signedIn = false }: { links: NavLink[]; signedIn?: boolean }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`))

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="menu-toggle"
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="menu-toggle__icon" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        {open ? 'Close' : 'Menu'}
      </button>
      <div id="site-menu" className="site-menu" data-open={open}>
        <nav aria-label="Main">
          <ul className="nav">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} aria-current={isActive(l.href) ? 'page' : undefined}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <form action="/search" role="search" className="header-search">
          <label htmlFor="site-q" className="visually-hidden">Search the site</label>
          <input id="site-q" name="q" type="search" placeholder="Search…" autoComplete="off" />
          <button type="submit" className="header-search__btn">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <span className="visually-hidden">Search</span>
          </button>
        </form>
        <Link href="/members" className="header-login" title={signedIn ? 'My account' : 'Member login'} aria-current={isActive('/members') ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></svg>
          <span className="header-login__text">{signedIn ? 'My account' : 'Member login'}</span>
        </Link>
        <Link href="/donate" className="header-donate" aria-current={isActive('/donate') ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="currentColor"><path d="M12 21s-7.5-4.6-9.6-9.3C1 8.4 3 5 6.4 5c2 0 3.6 1.1 4.6 2.7h2C14 6.1 15.6 5 17.6 5 21 5 23 8.4 21.6 11.7 19.5 16.4 12 21 12 21z" /></svg>
          Donate
        </Link>
      </div>
    </>
  )
}
