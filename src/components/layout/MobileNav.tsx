"use client"

// Mobile Nav - menu button and drop-down for small screens (hidden from md up)
// src\components\layout\MobileNav.tsx

import Link from "next/link"
import { useEffect, useState } from "react"
import type { NavLink } from "./nav-links"

type MobileNavProps = {
  links: NavLink[]
  signedIn: boolean
  signOutAction: () => Promise<void>
}

export function MobileNav({ links, signedIn, signOutAction }: MobileNavProps) {
  const [open, setOpen] = useState(false)

  // Close the menu with the Escape key
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
        className="flex size-11 items-center justify-center rounded-lg text-stone-800 hover:bg-stone-200"
      >
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
          {open ? (
            <path d="M6 6l12 12M18 6L6 18" />
          ) : (
            <path d="M4 7h16M4 12h16M4 17h16" />
          )}
        </svg>
      </button>

      {open && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="absolute inset-x-0 top-full border-b border-stone-200 bg-white shadow-md"
        >
          <ul className="flex flex-col px-4 py-2">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-3 py-3 text-lg text-stone-800 hover:bg-stone-100"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            {signedIn && (
              <li>
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="block w-full cursor-pointer rounded-lg px-3 py-3 text-left text-lg text-stone-800 hover:bg-stone-100"
                  >
                    Sign Out
                  </button>
                </form>
              </li>
            )}
          </ul>
        </nav>
      )}
    </div>
  )
}
