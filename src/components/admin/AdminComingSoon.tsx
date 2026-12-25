// Admin Coming Soon - placeholder for admin tabs that aren't built yet
// src\components\admin\AdminComingSoon.tsx

import type { ReactNode } from "react"
import { Container } from "@/components/layout/Container"

export function AdminComingSoon({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <span className="rounded-full border border-blue-300 bg-blue-50 px-4 py-1 text-sm font-medium tracking-wide text-blue-800 uppercase">
          Coming Soon
        </span>
        <h1 className="mt-6 font-secondary-display text-4xl sm:text-5xl lg:text-6xl">{title}</h1>
        <div className="mt-4 max-w-2xl space-y-3 text-lg text-stone-700">{children}</div>
      </Container>
    </main>
  )
}
