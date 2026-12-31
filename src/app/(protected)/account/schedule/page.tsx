// My Schedule - a student's lessons, plus the events, live streams and closures meant for them
// src\app\(protected)\account\schedule\page.tsx
//
// The next four months, then their past lessons with attendance and Bill's notes.

import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { AgendaList } from "@/components/calendar/CalendarViews"
import { Container } from "@/components/layout/Container"
import { withRls } from "@/db"
import { getAuthState, requireUser } from "@/lib/auth/dal"
import { STATUS_LABELS } from "@/lib/calendar/kinds"
import { listPastLessonsFor, listUpcomingFor } from "@/lib/calendar/service"
import { dateKey, formatDayShort, formatTimeRange, STUDIO_TZ_LABEL } from "@/lib/calendar/time"

export const metadata: Metadata = {
  title: "My Schedule | Bill Blair's Electric Guitar Academy",
}

export default function SchedulePage() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <div className="mx-auto max-w-3xl">
          <Suspense fallback={<GateLoading />}>
            <Schedule />
          </Suspense>
        </div>
      </Container>
    </main>
  )
}

async function Schedule() {
  const user = await requireUser("/account/schedule")
  const state = await getAuthState()
  if (state.status !== "signed-in") return null
  const [upcoming, past] = await withRls(state.claims, async (tx) => [await listUpcomingFor(tx, user.id), await listPastLessonsFor(tx, user.id)] as const)

  return (
    <>
      <Link href="/home" className="text-blue-700 underline hover:text-blue-800">
        &larr; My Dashboard
      </Link>
      <h1 className="mt-4 font-secondary-display text-4xl sm:text-5xl lg:text-6xl">My Schedule</h1>
      <p className="mt-2 text-lg text-stone-700">
        Your lessons, events and live streams. All times are {STUDIO_TZ_LABEL}. To move or cancel a lesson, contact Bill at
        least 24 hours before.
      </p>

      <section aria-labelledby="upcoming" className="mt-8">
        <h2 id="upcoming" className="font-secondary-display text-3xl">
          Coming up
        </h2>
        <div className="mt-4">
          <AgendaList entries={upcoming} forStaff={false} empty="Nothing on your calendar in the next four months." />
        </div>
      </section>

      {past.length > 0 && (
        <section aria-labelledby="past" className="mt-12">
          <h2 id="past" className="font-secondary-display text-3xl">
            Past lessons
          </h2>
          <ul className="mt-4 flex flex-col gap-2">
            {past.map((e) => (
              <li key={e.id} className="rounded-lg border border-stone-200 bg-white p-3 shadow-sm">
                <p className="flex flex-wrap justify-between gap-2">
                  <span className="font-medium">
                    {formatDayShort(dateKey(e.startsAt))}, {formatTimeRange(e)}
                  </span>
                  {e.status !== "scheduled" && <span className="text-sm text-stone-600">{STATUS_LABELS[e.status]}</span>}
                </p>
                {e.note && <p className="mt-1 text-sm whitespace-pre-line text-stone-700">{e.note}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
