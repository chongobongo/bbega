// Admin - Lesson Maker tab: every lesson by level, plus New Lesson and the Repository
// src\app\(protected)\admin\lessons\page.tsx

import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { Container } from "@/components/layout/Container"
import { StatusBadge } from "@/components/lessons/StatusBadge"
import { withRls } from "@/db"
import { getSessionClaims } from "@/lib/auth/dal"
import { LEVEL_LABELS, LEVELS } from "@/lib/auth/roles"
import { formatLessonNumber } from "@/lib/lessons/numbering"
import { listAdminLessons } from "@/lib/lessons/service"
import { createLessonAction } from "./actions"

export const metadata: Metadata = {
  title: "Lesson Maker | Bill Blair's Electric Guitar Academy",
}

export default function LessonMakerPage() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-secondary-display text-4xl sm:text-5xl lg:text-6xl">Lesson Maker</h1>
            <p className="mt-3 max-w-2xl text-lg text-stone-700">
              Every lesson by level. Drafts show where they&apos;ll go once published.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/admin/data/media"
              className="flex h-12 items-center justify-center rounded-lg border border-stone-300 bg-white px-5 text-lg text-stone-800 hover:bg-stone-50"
            >
              Media Library
            </Link>
            <Link
              href="/admin/lessons/repository"
              className="flex h-12 items-center justify-center rounded-lg border border-stone-300 bg-white px-5 text-lg text-stone-800 hover:bg-stone-50"
            >
              Repository
            </Link>
            <form action={createLessonAction}>
              <button
                type="submit"
                className="flex h-12 w-full cursor-pointer items-center justify-center rounded-lg bg-blue-600 px-5 text-lg text-white hover:bg-blue-700"
              >
                New Lesson
              </button>
            </form>
          </div>
        </div>

        <Suspense fallback={<GateLoading />}>
          <LessonLists />
        </Suspense>
      </Container>
    </main>
  )
}

async function LessonLists() {
  const claims = await getSessionClaims()
  if (!claims) return null
  const rows = await withRls(claims, (tx) => listAdminLessons(tx, ["draft", "published", "unpublished"]))

  return (
    <div className="mt-10 flex flex-col gap-10">
      {LEVELS.map((level) => {
        const inLevel = rows.filter((r) => r.level === level)
        return (
          <section key={level} aria-labelledby={`level-${level}`}>
            <h2 id={`level-${level}`} className="font-secondary-display text-3xl">
              {LEVEL_LABELS[level]} <span className="font-sans text-base text-stone-500">({inLevel.length})</span>
            </h2>
            {inLevel.length === 0 ? (
              <p className="mt-3 text-stone-600">No lessons yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-stone-100 overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
                {inLevel.map((row) => (
                  <li key={row.id}>
                    <Link
                      href={`/admin/lessons/${row.id}`}
                      className="flex flex-col gap-2 p-4 hover:bg-stone-50 sm:flex-row sm:items-center sm:gap-4"
                    >
                      <span className="w-16 shrink-0 text-lg font-semibold text-stone-900">
                        {formatLessonNumber(row.number, row.part)}
                      </span>
                      <span className="flex-1 text-stone-900">
                        {row.title || <em className="text-stone-500">Untitled</em>}
                        {row.unpublishNote && <span className="block text-sm text-stone-500">Note: {row.unpublishNote}</span>}
                      </span>
                      <StatusBadge status={row.status} hasDraft={row.hasDraft} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
