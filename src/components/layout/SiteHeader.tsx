// Site Header - logo plus navigation
// src\components\layout\SiteHeader.tsx
//
// Small screens: short "BBEGA" logo and a menu button.
// md (768px) and up: full academy name and links shown in a row.
// Signed-in users also see a badge with their role beside the logo, and the logo and menus
// take them to their own home page instead of the cover page (see SiteNav).
// Developers also get a "Preview as" bar above it (DeveloperBar).

import { Suspense } from "react"
import { DeveloperBar } from "@/components/auth/DeveloperBar"
import { RoleBadge } from "@/components/auth/RoleBadge"
import { Container } from "./Container"
import { Logo, LogoLink, SiteNav } from "./SiteNav"

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-stone-200 bg-white/95 backdrop-blur">
      <Suspense fallback={null}>
        <DeveloperBar />
      </Suspense>
      <Container className="relative flex h-16 items-center justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Suspense fallback={<Logo href="/" />}>
            <LogoLink />
          </Suspense>
          {/* Reads the sign-in cookie, so it loads after the rest of the header */}
          <Suspense fallback={null}>
            <RoleBadge />
          </Suspense>
        </div>

        {/* The menus depend on who's signed in; nothing shows for the split second it takes to check */}
        <Suspense fallback={<div className="size-11" aria-hidden="true" />}>
          <SiteNav />
        </Suspense>
      </Container>
    </header>
  )
}
