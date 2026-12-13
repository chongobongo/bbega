// Public Layout - adds the site header and footer to every page in (public)
// src\app\(public)\layout.tsx

import type { ReactNode } from "react"
import { SiteHeader } from "@/components/layout/SiteHeader"
import { SiteFooter } from "@/components/layout/SiteFooter"

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    // flex-1 fills the screen height so the footer always sits at the bottom
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  )
}
