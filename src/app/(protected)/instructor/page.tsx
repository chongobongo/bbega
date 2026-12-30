// Instructor Dashboard - what needs the instructor's attention, starting with My Students
// src\app\(protected)\instructor\page.tsx
//
// Instructors and admins (see layout.tsx). Filmed lessons, messages, live streams and bookings join this
// page as those features are built.

import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { Container } from "@/components/layout/Container"
import { ViewAsLinks } from "@/components/layout/ViewAsLinks"
import { withRls } from "@/db"
import { getSessionClaims } from "@/lib/auth/dal"
import { accountLabel, LEVEL_LABELS, LEVELS, MEMBERSHIP_LABELS } from "@/lib/auth/roles"
import { formatDateTime } from "@/lib/data/format"
import { listStudents, type StudentRow } from "@/lib/staff/students"

export const metadata: Metadata = {
  title: "Instructor Dashboard | Bill Blair's Electric Guitar Academy",
}

export default function InstructorDashboardPage({ searchParams }: PageProps<"/instructor">) {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <h1 className="font-secondary-display text-4xl sm:text-5xl lg:text-6xl">Instructor Dashboard</h1>
        <p className="mt-3 max-w-2xl text-lg text-stone-700">Your students, and everything waiting for you.</p>
        <div className="mt-6">
          <ViewAsLinks />
        </div>

        <Suspense fallback={<GateLoading />}>
          <MyStudents searchParams={searchParams} />
        </Suspense>

        <section aria-labelledby="coming" className="mt-10 rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
          <h2 id="coming" className="text-xl font-semibold">
            Coming to this dashboard
          </h2>
          <ul className="mt-3 list-disc space-y-1 pl-6 text-stone-700">
            <li>Filmed in-person lessons waiting for review</li>
            <li>Unanswered messages from students</li>
            <li>Your upcoming live streams</li>
            <li>In-person lesson schedule</li>
          </ul>
        </section>
      </Container>
    </main>
  )
}

const field = "h-11 rounded-lg border border-stone-300 bg-white px-3 text-stone-800"

const SHOW = ["all", "ready", "inactive"] as const

// 30 days ago, worked out when the page is requested
const thirtyDaysAgo = () => Date.now() - 30 * 24 * 60 * 60 * 1000

async function MyStudents({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams
  const one = (key: string) => {
    const value = params[key]
    return ((Array.isArray(value) ? value[0] : value) ?? "").trim()
  }
  const level = LEVELS.find((l) => l === one("level")) ?? null
  const show = SHOW.find((s) => s === one("show")) ?? "all"
  const search = one("q").slice(0, 100).toLowerCase()

  const claims = await getSessionClaims()
  if (!claims) return null
  const students = await withRls(claims, (tx) => listStudents(tx))

  const monthAgo = thirtyDaysAgo()
  const ready = (s: StudentRow) => s.total > 0 && s.done >= s.total
  const inactive = (s: StudentRow) => (s.lastSignIn ?? s.joined).getTime() < monthAgo
  const shown = students.filter(
    (s) =>
      (!level || s.level === level) &&
      (show !== "ready" || ready(s)) &&
      (show !== "inactive" || inactive(s)) &&
      (!search || s.name.toLowerCase().includes(search) || s.email.toLowerCase().includes(search)),
  )

  return (
    <section aria-labelledby="students" className="mt-10">
      <h2 id="students" className="font-secondary-display text-3xl">
        My Students
      </h2>
      <p className="mt-2 text-stone-700">
        {students.length} students · {students.filter(ready).length} finished their recommended level ·{" "}
        {students.filter(inactive).length} inactive for 30+ days
      </p>

      <form method="get" action="/instructor" className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Search</span>
          <input type="search" name="q" defaultValue={one("q")} className={`${field} sm:w-56`} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Recommended level</span>
          <select name="level" defaultValue={level ?? ""} className={field}>
            <option value="">All levels</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {LEVEL_LABELS[l]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Show</span>
          <select name="show" defaultValue={show} className={field}>
            <option value="all">Everyone</option>
            <option value="ready">Finished their recommended level</option>
            <option value="inactive">Inactive 30+ days</option>
          </select>
        </label>
        <div className="flex gap-2">
          <button type="submit" className="h-11 cursor-pointer rounded-lg bg-blue-600 px-4 text-white hover:bg-blue-700">
            Apply
          </button>
          <Link href="/instructor" className="flex h-11 items-center rounded-lg border border-stone-300 bg-white px-4 text-stone-800 hover:bg-stone-50">
            Clear
          </Link>
        </div>
      </form>

      {shown.length === 0 ? (
        <p className="mt-4 text-stone-600">No students match.</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-lg border border-stone-200 bg-white shadow-sm">
          <table className="w-full text-left">
            <caption className="sr-only">My Students</caption>
            <thead className="bg-stone-50 text-sm text-stone-600">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">Student</th>
                <th scope="col" className="px-4 py-2 font-medium">Type</th>
                <th scope="col" className="px-4 py-2 font-medium whitespace-nowrap">Recommended level</th>
                <th scope="col" className="px-4 py-2 font-medium">Progress at that level</th>
                <th scope="col" className="px-4 py-2 font-medium">Membership</th>
                <th scope="col" className="px-4 py-2 font-medium whitespace-nowrap">Last sign-in</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {shown.map((s) => {
                const percent = s.total ? Math.round((s.done / s.total) * 100) : 0
                return (
                  <tr key={s.id} className="align-top">
                    <td className="px-4 py-3">
                      <span className="block font-medium">{s.name || s.email}</span>
                      {s.name && <span className="block text-sm break-all text-stone-600">{s.email}</span>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{accountLabel(s)}</td>
                    <td className="px-4 py-3">{s.level ? LEVEL_LABELS[s.level] : "None yet"}</td>
                    <td className="min-w-48 px-4 py-3">
                      {s.level && s.total > 0 ? (
                        <>
                          <span className="text-sm">
                            {s.done} of {s.total} lessons
                          </span>
                          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-stone-200" aria-hidden="true">
                            <div className="h-full rounded-full bg-green-600" style={{ width: `${percent}%` }} />
                          </div>
                          {ready(s) && <span className="mt-1 block text-sm font-medium text-green-800">Finished this level</span>}
                        </>
                      ) : (
                        <span className="text-sm text-stone-500">No lessons yet</span>
                      )}
                    </td>
                    <td className="px-4 py-3">{MEMBERSHIP_LABELS[s.membership]}</td>
                    <td className={`px-4 py-3 text-sm whitespace-nowrap ${inactive(s) ? "text-amber-800" : ""}`}>
                      {s.lastSignIn ? formatDateTime(s.lastSignIn) : "Never"}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
