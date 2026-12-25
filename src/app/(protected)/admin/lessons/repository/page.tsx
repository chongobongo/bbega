// Admin - Lesson Repository: replaced lessons, kept until deleted
// src\app\(protected)\admin\lessons\repository\page.tsx

import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { Container } from "@/components/layout/Container"
import { RepositoryActions } from "@/components/lessons/RepositoryActions"
import { withRls } from "@/db"
import { getSessionClaims } from "@/lib/auth/dal"
import { lessonLabel } from "@/lib/lessons/numbering"
import { listAdminLessons } from "@/lib/lessons/service"

export const metadata: Metadata = {
  title: "Lesson Repository | Bill Blair's Electric Guitar Academy",
}

export default function RepositoryPage() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <Link href="/admin/lessons" className="text-blue-700 underline hover:text-blue-800">
          &larr; Lesson Maker
        </Link>
        <h1 className="mt-4 font-secondary-display text-4xl sm:text-5xl lg:text-6xl">Lesson Repository</h1>
        <p className="mt-3 max-w-2xl text-lg text-stone-700">
          Lessons that were replaced. Restore swaps one back into its old place. Only admins can delete, and deleting
          is permanent.
        </p>
        <Suspense fallback={<GateLoading />}>
          <RepositoryList />
        </Suspense>
      </Container>
    </main>
  )
}

async function RepositoryList() {
  const claims = await getSessionClaims()
  if (!claims) return null
  const rows = await withRls(claims, (tx) => listAdminLessons(tx, ["repository"]))
  if (rows.length === 0) return <p className="mt-8 text-stone-600">The Repository is empty.</p>

  return (
    <ul className="mt-8 divide-y divide-stone-100 overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
      {rows.map((row) => {
        const label = lessonLabel(row.level, row.number, row.part, row.title)
        return (
          <li key={row.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <span>
              <span className="block font-semibold text-stone-900">{label}</span>
              <span className="text-sm text-stone-500">Moved here {row.updatedAt.toLocaleDateString("en-US")}</span>
            </span>
            <RepositoryActions lessonId={row.id} label={label} canRestore={row.number !== null} />
          </li>
        )
      })}
    </ul>
  )
}
