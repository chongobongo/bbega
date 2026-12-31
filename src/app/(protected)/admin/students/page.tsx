// Admin - Students tab: every in-person and online student, and Free Members
// src\app\(protected)\admin\students\page.tsx
//
// ?show=in_person|online|free|all and ?q= to search. Each name opens the student's profile,
// where Bill edits them and books their lessons.

import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { Container } from "@/components/layout/Container"
import { withRls } from "@/db"
import { directoryCounts, listStudentDirectory, type DirectoryFilter } from "@/lib/admin/students"
import { getSessionClaims } from "@/lib/auth/dal"
import { LEVEL_LABELS, MEMBERSHIP_LABELS, STUDENT_TYPE_LABELS } from "@/lib/auth/roles"
import { dateKey, formatDayShort, formatTime } from "@/lib/calendar/time"
import { formatDateTime } from "@/lib/data/format"

export const metadata: Metadata = {
  title: "Students | Admin | Bill Blair's Electric Guitar Academy",
}

export default function StudentsPage({ searchParams }: PageProps<"/admin/students">) {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <h1 className="font-secondary-display text-4xl sm:text-5xl lg:text-6xl">Students</h1>
        <p className="mt-3 max-w-2xl text-lg text-stone-700">
          Everyone learning with you, in person and online. Open a student to edit their details or book their lessons.
        </p>
        <Suspense fallback={<GateLoading />}>
          <Directory searchParams={searchParams} />
        </Suspense>
      </Container>
    </main>
  )
}

const FILTERS: { key: DirectoryFilter; label: string }[] = [
  { key: "in_person", label: "In-person" },
  { key: "online", label: "Online" },
  { key: "free", label: "Free Members" },
  { key: "all", label: "Everyone" },
]

async function Directory({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams
  const show = FILTERS.some((f) => f.key === params.show) ? (params.show as DirectoryFilter) : "in_person"
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : ""
  const claims = await getSessionClaims()
  if (!claims) return null
  const [rows, counts] = await withRls(claims, async (tx) => [await listStudentDirectory(tx, show, q), await directoryCounts(tx)] as const)

  return (
    <>
      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Which students" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Link
              key={f.key}
              href={`/admin/students?show=${f.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              aria-current={f.key === show ? "page" : undefined}
              className={`flex h-10 items-center gap-2 rounded-full border px-4 ${f.key === show ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white text-stone-800 hover:bg-stone-50"}`}
            >
              {f.label}
              <span className={`text-sm ${f.key === show ? "text-stone-300" : "text-stone-500"}`}>{counts[f.key]}</span>
            </Link>
          ))}
        </nav>
        <form method="get" action="/admin/students" className="flex gap-2">
          <input type="hidden" name="show" value={show} />
          <label className="sr-only" htmlFor="student-search">
            Search by name or email
          </label>
          <input
            id="student-search"
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search name or email"
            className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 sm:w-64"
          />
          <button type="submit" className="h-10 cursor-pointer rounded-lg bg-blue-600 px-4 text-white hover:bg-blue-700">
            Search
          </button>
        </form>
      </div>

      {rows.length === 0 ? (
        <p className="mt-6 text-stone-600">{q ? "No one matches that search." : "No one here yet."}</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-stone-200 bg-white shadow-sm">
          <table className="w-full text-left">
            <caption className="sr-only">Students</caption>
            <thead className="bg-stone-50 text-sm text-stone-600">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">Student</th>
                <th scope="col" className="px-4 py-2 font-medium">Type</th>
                <th scope="col" className="px-4 py-2 font-medium whitespace-nowrap">Recommended level</th>
                <th scope="col" className="px-4 py-2 font-medium">Membership</th>
                <th scope="col" className="px-4 py-2 font-medium whitespace-nowrap">Next lesson</th>
                <th scope="col" className="px-4 py-2 font-medium whitespace-nowrap">Lessons attended</th>
                <th scope="col" className="px-4 py-2 font-medium whitespace-nowrap">Last sign-in</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((s) => (
                <tr key={s.id} className="align-top hover:bg-stone-50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/students/${s.id}`} className="font-medium text-blue-700 underline hover:text-blue-800">
                      {s.name || s.email}
                    </Link>
                    {s.name && <span className="block text-sm break-all text-stone-600">{s.email}</span>}
                    {s.pendingRequest && (
                      <Link href="/admin/requests" className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                        Request waiting
                      </Link>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {s.role === "free_member" ? "Free Member" : s.studentType ? STUDENT_TYPE_LABELS[s.studentType] : "Student"}
                  </td>
                  <td className="px-4 py-3">{s.level ? LEVEL_LABELS[s.level] : "None yet"}</td>
                  <td className="px-4 py-3">{MEMBERSHIP_LABELS[s.membership]}</td>
                  <td className="px-4 py-3 text-sm whitespace-nowrap">
                    {s.nextLesson ? `${formatDayShort(dateKey(s.nextLesson))}, ${formatTime(s.nextLesson)}` : <span className="text-stone-500">None booked</span>}
                  </td>
                  <td className="px-4 py-3">{s.lessonsAttended}</td>
                  <td className="px-4 py-3 text-sm whitespace-nowrap">{s.lastSignIn ? formatDateTime(s.lastSignIn) : "Never"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
