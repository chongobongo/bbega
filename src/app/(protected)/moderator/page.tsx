// Moderator Dashboard - a placeholder until the forum and message review are built
// src\app\(protected)\moderator\page.tsx
//
// Moderators and admins (see layout.tsx).

import type { Metadata } from "next"
import Link from "next/link"
import { Container } from "@/components/layout/Container"
import { ViewAsLinks } from "@/components/layout/ViewAsLinks"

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
          Your tools will appear here as the forum and messages are built:
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-6 text-lg text-stone-700">
          <li>Flagged forum posts</li>
          <li>Student&ndash;instructor conversations to review</li>
          <li>A log of the actions you&apos;ve taken</li>
        </ul>
        <div className="mt-8">
          <ViewAsLinks />
        </div>
        <Link href="/account/settings" className="mt-8 inline-block text-blue-700 underline hover:text-blue-800">
          Account Settings
        </Link>
      </Container>
    </main>
  )
}
