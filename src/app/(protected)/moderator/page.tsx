// Moderator Dashboard - placeholder until it's built
// src\app\(protected)\moderator\page.tsx

import type { Metadata } from "next"
import { Container } from "@/components/layout/Container"

export const metadata: Metadata = {
  title: "Moderator Dashboard | Bill Blair's Electric Guitar Academy",
}

export default function ModeratorDashboardPage() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <span className="rounded-full border border-blue-300 bg-blue-50 px-4 py-1 text-sm font-medium tracking-wide text-blue-800 uppercase">
          Coming Soon
        </span>
        <h1 className="mt-6 font-secondary-display text-4xl sm:text-5xl lg:text-6xl">Moderator Dashboard</h1>
        <p className="mt-4 max-w-2xl text-lg text-stone-700">
          The moderator tools will live here: the forum and student&ndash;instructor exchanges.
        </p>
      </Container>
    </main>
  )
}
