// Protected Layout - header and footer for every signed-in area
// src\app\(protected)\layout.tsx
//
// Signed-out visitors never reach these pages: src/proxy.ts sends them to /sign-in first,
// and each area checks the user again on the server (see components/auth/AccessGate.tsx).

import type { ReactNode } from "react"
import { SiteFooter } from "@/components/layout/SiteFooter"
import { SiteHeader } from "@/components/layout/SiteHeader"

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  )
}
