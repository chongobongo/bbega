// Admin - Calendar tab: every lesson, event, live stream and closure
// src\app\(protected)\admin\calendar\page.tsx
//
// Month (the default), week, or an upcoming list, in studio time. ?view=month|week|list&date=YYYY-MM-DD
// Opening it also keeps "until Bill ends it" weekly bookings a year ahead.

import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { AgendaList, MonthGrid, WeekColumns } from "@/components/calendar/CalendarViews"
import { Container } from "@/components/layout/Container"
import { withRls } from "@/db"
import { getSessionClaims } from "@/lib/auth/dal"
import { CALENDAR_KINDS, KIND_COLOURS, KIND_LABELS } from "@/lib/calendar/kinds"
import { listEntries, topUpOpenSeries } from "@/lib/calendar/service"
import {
  addDays,
  addMonths,
  formatDayShort,
  formatMonth,
  isDateKey,
  startOfMonth,
  startOfWeek,
  STUDIO_TZ_LABEL,
  todayKey,
} from "@/lib/calendar/time"

export const metadata: Metadata = {
  title: "Calendar | Admin | Bill Blair's Electric Guitar Academy",
}

export default function CalendarPage({ searchParams }: PageProps<"/admin/calendar">) {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <Suspense fallback={<GateLoading />}>
          <Calendar searchParams={searchParams} />
        </Suspense>
      </Container>
    </main>
  )
}

type View = "month" | "week" | "list"
const VIEWS: { key: View; label: string }[] = [
  { key: "month", label: "Month" },
  { key: "week", label: "Week" },
  { key: "list", label: "List" },
]

const pill = "flex h-10 items-center rounded-lg border border-stone-300 bg-white px-3 text-stone-800 hover:bg-stone-50"
const href = (view: View, date: string) => `/admin/calendar?view=${view}&date=${date}`

async function Calendar({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams
  const one = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : "")
  const view: View = one("view") === "week" || one("view") === "list" ? (one("view") as View) : "month"
  const date = isDateKey(one("date")) ? one("date") : todayKey()

  // The dates on screen
  let from: string, to: string, heading: string, prev: string, next: string
  if (view === "month") {
    const month = startOfMonth(date)
    from = startOfWeek(month)
    to = addDays(from, 42)
    heading = formatMonth(month)
    prev = addMonths(month, -1)
    next = addMonths(month, 1)
  } else if (view === "week") {
    from = startOfWeek(date)
    to = addDays(from, 7)
    heading = `${formatDayShort(from)} – ${formatDayShort(addDays(from, 6))}`
    prev = addDays(from, -7)
    next = addDays(from, 7)
  } else {
    from = date
    to = addDays(date, 30)
    heading = `${formatDayShort(from)} – ${formatDayShort(addDays(to, -1))}`
    prev = addDays(date, -30)
    next = to
  }

  const claims = await getSessionClaims()
  if (!claims) return null
  const entries = await withRls(claims, async (tx) => {
    await topUpOpenSeries(tx)
    return listEntries(tx, from, to)
  })

  const itemHref = (e: { id: string }) => `/admin/calendar/item/${e.id}`

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-secondary-display text-4xl sm:text-5xl lg:text-6xl">Calendar</h1>
          <p className="mt-2 text-stone-700">All times are {STUDIO_TZ_LABEL}.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/admin/calendar/new?date=${date}`} className="flex h-10 items-center rounded-lg bg-blue-600 px-4 text-white hover:bg-blue-700">
            + Add to Calendar
          </Link>
          <Link href="/admin/calendar/locations" className={pill}>
            Locations
          </Link>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={href(view, prev)} className={pill} aria-label="Earlier">
            &larr;
          </Link>
          <Link href={href(view, todayKey())} className={pill}>
            Today
          </Link>
          <Link href={href(view, next)} className={pill} aria-label="Later">
            &rarr;
          </Link>
          <h2 className="ml-2 text-xl font-semibold">{heading}</h2>
        </div>
        <nav aria-label="Calendar view" className="flex rounded-lg border border-stone-300 bg-white p-0.5">
          {VIEWS.map((v) => (
            <Link
              key={v.key}
              href={href(v.key, date)}
              aria-current={v.key === view ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 text-sm ${v.key === view ? "bg-stone-900 text-white" : "text-stone-700 hover:bg-stone-100"}`}
            >
              {v.label}
            </Link>
          ))}
        </nav>
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-600" aria-label="Colour key">
        {CALENDAR_KINDS.map((k) => (
          <li key={k} className="flex items-center gap-1.5">
            <span className={`size-3 rounded-full ${KIND_COLOURS[k].dot}`} aria-hidden="true" />
            {KIND_LABELS[k]}
          </li>
        ))}
      </ul>

      <div className="mt-4">
        {view === "month" && (
          <MonthGrid month={startOfMonth(date)} entries={entries} itemHref={itemHref} dayHref={(day) => href("week", day)} />
        )}
        {view === "week" && <WeekColumns week={from} entries={entries} itemHref={itemHref} />}
        {view === "list" && <AgendaList entries={entries} itemHref={itemHref} forStaff empty="Nothing booked in these 30 days." />}
      </div>
    </>
  )
}
