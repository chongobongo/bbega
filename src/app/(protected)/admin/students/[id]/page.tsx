// Admin - Students: one student's profile
// src\app\(protected)\admin\students\[id]\page.tsx
//
// Their details (name, account type, student type, recommended level, membership), what they
// wrote on their student form, their video-lesson progress, and their lessons with Bill:
// book new ones, and open any lesson to move it, cancel it or mark attendance.

import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { RenameStudentForm } from "@/components/admin/RenameStudentForm"
import { GateLoading } from "@/components/auth/AccessGate"
import { UserAccessForm } from "@/components/auth/UserAccessForm"
import { Container } from "@/components/layout/Container"
import { withRls } from "@/db"
import { getStudentProfile } from "@/lib/admin/students"
import { describePlan } from "@/lib/applications"
import { getSessionClaims } from "@/lib/auth/dal"
import { LEVEL_LABELS, LEVELS, MEMBERSHIP_LABELS, STUDENT_TYPE_LABELS } from "@/lib/auth/roles"
import { KIND_COLOURS, KIND_LABELS, STATUS_LABELS } from "@/lib/calendar/kinds"
import { listLessonsForStudent, type CalendarEntry } from "@/lib/calendar/service"
import { dateKey, formatDayShort, formatTimeRange, STUDIO_TZ_LABEL } from "@/lib/calendar/time"
import { formatDateTime } from "@/lib/data/format"

export const metadata: Metadata = {
  title: "Student | Admin | Bill Blair's Electric Guitar Academy",
}

export default function StudentPage({ params }: PageProps<"/admin/students/[id]">) {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <Suspense fallback={<GateLoading />}>
          <Student params={params} />
        </Suspense>
      </Container>
    </main>
  )
}

const card = "rounded-lg border border-stone-200 bg-white p-5 shadow-sm sm:p-6"
const button = "flex h-11 items-center justify-center rounded-lg px-4"

async function Student({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound()
  const claims = await getSessionClaims()
  if (!claims) return null
  const data = await withRls(claims, async (tx) => {
    const profile = await getStudentProfile(tx, id)
    if (!profile) return null
    return { profile, lessons: await listLessonsForStudent(tx, id) }
  })
  if (!data) notFound()
  const { profile: s, lessons } = data

  const typeLabel = s.role === "free_member" ? "Free Member" : s.studentType ? STUDENT_TYPE_LABELS[s.studentType] : "Student"
  const r = s.latestRequest
  const attended = lessons.past.filter((l) => l.status === "attended").length
  const noShows = lessons.past.filter((l) => l.status === "no_show").length
  const defaultKind = s.studentType === "online" ? "online" : "in_person"

  return (
    <>
      <Link href={`/admin/students?show=${s.role === "free_member" ? "free" : (s.studentType ?? "online")}`} className="text-blue-700 underline hover:text-blue-800">
        &larr; Students
      </Link>

      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-secondary-display text-4xl break-all sm:text-5xl">{s.name || s.email}</h1>
          <p className="mt-2 text-lg text-stone-700">
            {typeLabel} · {s.level ? `${LEVEL_LABELS[s.level]} (recommended)` : "No recommended level"} · {MEMBERSHIP_LABELS[s.membership]}
          </p>
          <p className="text-stone-600">
            {s.email} · joined {formatDateTime(s.joined)} · last signed in {s.lastSignIn ? formatDateTime(s.lastSignIn) : "never"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/admin/calendar/new?kind=in_person&student=${s.id}`} className={`${button} bg-blue-600 text-white hover:bg-blue-700`}>
            Book In-Person Lesson
          </Link>
          <Link href={`/admin/calendar/new?kind=online&student=${s.id}`} className={`${button} border border-stone-300 bg-white hover:bg-stone-50`}>
            Book Online Lesson
          </Link>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="schedule" className={card}>
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="schedule" className="text-xl font-semibold">
              Coming up
            </h2>
            <span className="text-sm text-stone-600">{STUDIO_TZ_LABEL}</span>
          </div>
          {lessons.upcoming.length ? (
            <LessonList entries={lessons.upcoming} />
          ) : (
            <p className="mt-3 text-stone-600">
              No lessons booked.{" "}
              <Link href={`/admin/calendar/new?kind=${defaultKind}&student=${s.id}`} className="text-blue-700 underline">
                Book one
              </Link>
            </p>
          )}
        </section>

        <section aria-labelledby="past" className={card}>
          <h2 id="past" className="text-xl font-semibold">
            Past lessons
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            {attended} attended{noShows ? ` · ${noShows} no-show${noShows === 1 ? "" : "s"}` : ""}
          </p>
          {lessons.past.length ? <LessonList entries={lessons.past} showNotes /> : <p className="mt-3 text-stone-600">None yet.</p>}
        </section>
      </div>

      <section aria-labelledby="details" className={`${card} mt-6`}>
        <h2 id="details" className="text-xl font-semibold">
          Details
        </h2>
        <div className="mt-4 flex flex-col gap-6">
          <RenameStudentForm id={s.id} name={s.name} />
          <UserAccessForm userId={s.id} role={s.role} studentType={s.studentType} level={s.level} membershipStatus={s.membership} />
          <p className="text-sm text-stone-600">
            Changing the account type to Student with an active membership opens every lesson. Lessons already on the calendar
            stay booked.
          </p>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="progress" className={card}>
          <h2 id="progress" className="text-xl font-semibold">
            Video lessons completed
          </h2>
          <ul className="mt-3 flex flex-col gap-1">
            {LEVELS.map((l) => (
              <li key={l} className="flex justify-between">
                <span>{LEVEL_LABELS[l]}</span>
                <span className="font-medium">{s.completedByLevel[l] ?? 0}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="form" className={card}>
          <h2 id="form" className="text-xl font-semibold">
            Their student form
          </h2>
          {r ? (
            <dl className="mt-3 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[9rem_1fr]">
              <dt className="font-medium text-stone-700">Plan</dt>
              <dd>{describePlan(r)}</dd>
              <dt className="font-medium text-stone-700">Status</dt>
              <dd>
                {r.status === "pending" ? (
                  <Link href="/admin/requests" className="text-blue-700 underline">
                    Waiting for you
                  </Link>
                ) : r.status === "approved" ? (
                  "Approved"
                ) : (
                  "Declined"
                )}{" "}
                · sent {formatDateTime(r.createdAt)}
              </dd>
              {r.kind === "in_person" && (
                <>
                  <dt className="font-medium text-stone-700">Days and times</dt>
                  <dd>{[r.preferredDays?.join(", "), r.preferredTimes].filter(Boolean).join(" · ") || "-"}</dd>
                </>
              )}
              {r.timeZone && (
                <>
                  <dt className="font-medium text-stone-700">Time zone</dt>
                  <dd>{r.timeZone}</dd>
                </>
              )}
              <dt className="font-medium text-stone-700">Playing so far</dt>
              <dd className="whitespace-pre-line">{r.experience || "-"}</dd>
              <dt className="font-medium text-stone-700">Would like to learn</dt>
              <dd className="whitespace-pre-line">{r.goals || "-"}</dd>
              {r.isMinor && (
                <>
                  <dt className="font-medium text-stone-700">Parent or guardian</dt>
                  <dd>{[r.guardianName, r.guardianEmail, r.guardianPhone].filter(Boolean).join(" · ")}</dd>
                </>
              )}
            </dl>
          ) : (
            <p className="mt-3 text-stone-600">They haven&apos;t sent a student form.</p>
          )}
        </section>
      </div>
    </>
  )
}

function LessonList({ entries, showNotes = false }: { entries: CalendarEntry[]; showNotes?: boolean }) {
  return (
    <ul className="mt-3 flex max-h-96 flex-col overflow-y-auto rounded-lg border border-stone-200">
      {entries.map((e) => (
        <li key={e.id} className="border-b border-stone-100 last:border-0">
          <Link href={`/admin/calendar/item/${e.id}`} className="flex gap-3 px-3 py-2 hover:bg-stone-50">
            <span className={`mt-1.5 size-3 shrink-0 rounded-full ${KIND_COLOURS[e.kind].dot}`} aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className={`block ${e.status === "cancelled" ? "line-through" : ""}`}>
                {formatDayShort(dateKey(e.startsAt))}, {formatTimeRange(e)}
              </span>
              <span className="block text-sm text-stone-600">
                {[KIND_LABELS[e.kind], e.locationName, e.status !== "scheduled" ? STATUS_LABELS[e.status] : null].filter(Boolean).join(" · ")}
              </span>
              {showNotes && e.note && <span className="block text-sm text-stone-700">{e.note}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
