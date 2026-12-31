// Admin - Overview tab
// src\app\(protected)\admin\page.tsx
//
// A card for every admin section. New sections appear here automatically
// once they're added to src/components/admin/admin-sections.ts.

import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { adminSections } from "@/components/admin/admin-sections"
import { StatCard } from "@/components/data/StatCard"
import { Container } from "@/components/layout/Container"
import { ViewAsLinks } from "@/components/layout/ViewAsLinks"
import { withRls } from "@/db"
import { getSessionClaims } from "@/lib/auth/dal"
import { formatCount } from "@/lib/data/format"
import { getGlance } from "@/lib/data/overview"

export const metadata: Metadata = {
  title: "Admin Dashboard | Bill Blair's Electric Guitar Academy",
}

export default function AdminOverviewPage() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <h1 className="font-secondary-display text-4xl sm:text-5xl lg:text-6xl">Admin Dashboard</h1>
        <p className="mt-3 max-w-2xl text-lg text-stone-700">Everything for running the academy, one tab at a time.</p>

        <div className="mt-6">
          <ViewAsLinks
            dashboards={[
              { href: "/instructor", label: "Instructor" },
              { href: "/moderator", label: "Moderator" },
            ]}
          />
        </div>

        <Suspense fallback={<div className="mt-8 h-28" aria-hidden="true" />}>
          <AtAGlance />
        </Suspense>

        {/* 1 column on phones, 2 from sm, 3 from lg */}
        <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {adminSections.map((section) => (
            <li key={section.href}>
              <Link
                href={section.href}
                className="flex h-full flex-col gap-2 rounded-lg border border-stone-200 bg-white p-5 shadow-sm transition-colors hover:border-blue-300 hover:bg-blue-50"
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="text-xl font-semibold text-stone-900">{section.label}</span>
                  {!section.ready && (
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-600">
                      Coming soon
                    </span>
                  )}
                </span>
                <span className="text-stone-700">{section.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </main>
  )
}

// A few key numbers, linking to the Data tab
async function AtAGlance() {
  const claims = await getSessionClaims()
  if (!claims) return null
  const glance = await withRls(claims, (tx) => getGlance(tx))
  return (
    <section aria-labelledby="glance" className="mt-8">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="glance" className="text-xl font-semibold">
          At a glance
        </h2>
        <Link href="/admin/data" className="text-blue-700 underline hover:text-blue-800">
          All the numbers in Data
        </Link>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard
          label="Requests waiting"
          value={formatCount(glance.requests)}
          href="/admin/requests"
          tone={glance.requests ? "warning" : "plain"}
        />
        <StatCard label="Members" value={formatCount(glance.members)} href="/admin/data/database/members" />
        <StatCard label="Published lessons" value={formatCount(glance.published)} href="/admin/data/database/lessons?status=published" />
        <StatCard label="Lesson videos" value={formatCount(glance.videos)} href="/admin/data/media" />
        <StatCard label="Lessons completed this week" value={formatCount(glance.completedWeek)} href="/admin/data/database/progress" />
      </div>
    </section>
  )
}
