// Site Header - logo plus navigation
// src\components\layout\SiteHeader.tsx
//
// Small screens: short "BBEGA" logo and a menu button.
// md (768px) and up: full academy name and links shown in a row.
// Signed-in users also see a badge with their role beside the logo.

import Link from "next/link"
import { Suspense } from "react"
import { RoleBadge } from "@/components/auth/RoleBadge"
import { Container } from "./Container"
import { MobileNav } from "./MobileNav"
import { navLinks } from "./nav-links"

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-stone-200 bg-white/95 backdrop-blur">
      <Container className="relative flex h-16 items-center justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" className="font-display text-2xl text-stone-900 sm:text-3xl">
            <span className="lg:hidden">BBEGA</span>
            <span className="hidden lg:inline">Bill Blair&apos;s Electric Guitar Academy</span>
          </Link>
          {/* Reads the sign-in cookie, so it loads after the rest of the header */}
          <Suspense fallback={null}>
            <RoleBadge />
          </Suspense>
        </div>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="rounded-lg px-4 py-2 text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-900"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <MobileNav />
      </Container>
    </header>
  )
}
