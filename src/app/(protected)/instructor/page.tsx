// Instructor Dashboard - placeholder until it's built
// src\app\(protected)\instructor\page.tsx

import type { Metadata } from "next"
import { Container } from "@/components/layout/Container"

export const metadata: Metadata = {
  title: "Instructor Dashboard | Bill Blair's Electric Guitar Academy",
}

export default function InstructorDashboardPage() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <span className="rounded-full border border-blue-300 bg-blue-50 px-4 py-1 text-sm font-medium tracking-wide text-blue-800 uppercase">
          Coming Soon
        </span>
        <h1 className="mt-6 font-secondary-display text-4xl sm:text-5xl lg:text-6xl">Instructor Dashboard</h1>
        <p className="mt-4 max-w-2xl text-lg text-stone-700">
          The instructor tools will live here: lessons, student progress, notes, uploads and messages.
        </p>
      </Container>
    </main>
  )
}
