// Admin - Data tab: the heading and the Overview / Database / Media / Health checks tabs
// src\app\(protected)\admin\data\layout.tsx
//
// Admin only (the admin layout checks), and read-only apart from deleting unused Mux videos.

import type { ReactNode } from "react"
import { DataTabs } from "@/components/data/DataTabs"
import { Container } from "@/components/layout/Container"

export default function DataLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <h1 className="font-secondary-display text-4xl sm:text-5xl lg:text-6xl">Data</h1>
        <p className="mt-3 max-w-2xl text-lg text-stone-700">
          What&apos;s in the database and in Mux. Look only: changes are made on the Users and Lesson Maker tabs.
        </p>
        <DataTabs />
        <div className="mt-8">{children}</div>
      </Container>
    </main>
  )
}
