// Calendar Views - month grid, week columns and an upcoming list of the same entries
// src\components\calendar\CalendarViews.tsx
//
// Server Components. Every entry links to its page (itemHref). Times are studio time.

import Link from "next/link"
import type { CalendarEntry } from "@/lib/calendar/service"
import { KIND_COLOURS, KIND_LABELS, isLesson } from "@/lib/calendar/kinds"
import { addDays, dateKey, formatDayLong, formatDayShort, formatTime, formatTimeRange, todayKey, WEEKDAY_NAMES } from "@/lib/calendar/time"

type ItemHref = (entry: CalendarEntry) => string

// What to call an entry on the calendar: the student's name for lessons
export function entryLabel(e: CalendarEntry, forStaff: boolean) {
  if (isLesson(e.kind)) return forStaff ? e.studentName || e.studentEmail || "Lesson" : e.title
  return e.title
}

// The studio dates an entry covers (a closure can cover several)
function daysCovered(e: CalendarEntry): string[] {
  const first = dateKey(e.startsAt)
  const last = dateKey(new Date(e.endsAt.getTime() - 1))
  const days = [first]
  while (days.length < 62 && days[days.length - 1] < last) days.push(addDays(days[days.length - 1], 1))
  return days
}

export function groupByDay(entries: CalendarEntry[]) {
  const map = new Map<string, CalendarEntry[]>()
  for (const e of entries) {
    for (const day of daysCovered(e)) {
      const list = map.get(day) ?? []
      list.push(e)
      map.set(day, list)
    }
  }
  return map
}

function Chip({ entry, href, compact }: { entry: CalendarEntry; href: string; compact?: boolean }) {
  const cancelled = entry.status === "cancelled"
  return (
    <Link
      href={href}
      className={`block truncate rounded border px-1.5 py-0.5 text-xs leading-5 hover:brightness-95 ${KIND_COLOURS[entry.kind].chip} ${cancelled ? "line-through opacity-60" : ""}`}
      title={`${KIND_LABELS[entry.kind]}: ${entryLabel(entry, true)}, ${formatTimeRange(entry)}`}
    >
      {!entry.allDay && <span className="font-semibold">{formatTime(entry.startsAt).replace(":00", "")} </span>}
      {compact ? entryLabel(entry, true) : `${entryLabel(entry, true)}`}
    </Link>
  )
}

export function MonthGrid({ month, entries, itemHref, dayHref }: { month: string; entries: CalendarEntry[]; itemHref: ItemHref; dayHref: (day: string) => string }) {
  const first = addDays(month, -new Date(`${month}T12:00:00Z`).getUTCDay())
  const days = Array.from({ length: 42 }, (_, i) => addDays(first, i))
  const byDay = groupByDay(entries)
  const today = todayKey()
  const monthPrefix = month.slice(0, 7)

  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[44rem] grid-cols-7 overflow-hidden rounded-lg border border-stone-200 bg-stone-200 [gap:1px]">
        {WEEKDAY_NAMES.map((d) => (
          <div key={d} className="bg-stone-50 px-2 py-1 text-center text-sm font-medium text-stone-600">
            {d}
          </div>
        ))}
        {days.map((day) => {
          const list = byDay.get(day) ?? []
          const inMonth = day.startsWith(monthPrefix)
          return (
            <div key={day} className={`flex min-h-28 flex-col gap-1 p-1.5 ${inMonth ? "bg-white" : "bg-stone-50"}`}>
              <Link
                href={dayHref(day)}
                className={`self-start rounded-full px-1.5 text-sm hover:bg-stone-100 ${day === today ? "bg-blue-600 font-semibold text-white hover:bg-blue-700" : inMonth ? "text-stone-800" : "text-stone-400"}`}
                aria-label={formatDayLong(day)}
              >
                {Number(day.slice(8))}
              </Link>
              {list.slice(0, 4).map((e) => (
                <Chip key={e.id} entry={e} href={itemHref(e)} compact />
              ))}
              {list.length > 4 && (
                <Link href={dayHref(day)} className="px-1 text-xs text-stone-600 underline">
                  {list.length - 4} more
                </Link>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function WeekColumns({ week, entries, itemHref }: { week: string; entries: CalendarEntry[]; itemHref: ItemHref }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i))
  const byDay = groupByDay(entries)
  const today = todayKey()
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[56rem] grid-cols-7 gap-2">
        {days.map((day) => (
          <section key={day} aria-label={formatDayLong(day)} className="flex min-h-64 flex-col gap-2 rounded-lg border border-stone-200 bg-white p-2">
            <h3 className={`rounded px-1 text-sm font-semibold ${day === today ? "bg-blue-600 text-white" : "text-stone-700"}`}>
              {formatDayShort(day)}
            </h3>
            {(byDay.get(day) ?? []).map((e) => (
              <Link
                key={e.id}
                href={itemHref(e)}
                className={`rounded border p-2 text-sm hover:brightness-95 ${KIND_COLOURS[e.kind].chip} ${e.status === "cancelled" ? "line-through opacity-60" : ""}`}
              >
                <span className="block font-semibold">{formatTimeRange(e)}</span>
                <span className="block">{entryLabel(e, true)}</span>
                <span className="block text-xs opacity-80">
                  {KIND_LABELS[e.kind]}
                  {e.locationName ? ` · ${e.locationName}` : ""}
                </span>
              </Link>
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}

export function AgendaList({
  entries,
  itemHref,
  forStaff,
  empty,
}: {
  entries: CalendarEntry[]
  itemHref?: ItemHref
  forStaff: boolean
  empty: string
}) {
  const byDay = groupByDay(entries)
  const days = [...byDay.keys()].sort()
  if (!days.length) return <p className="text-stone-600">{empty}</p>
  return (
    <ol className="flex flex-col gap-5">
      {days.map((day) => (
        <li key={day}>
          <h3 className="mb-2 font-semibold text-stone-800">{formatDayLong(day)}</h3>
          <ul className="flex flex-col gap-2">
            {(byDay.get(day) ?? []).map((e) => {
              const body = <AgendaRow entry={e} forStaff={forStaff} />
              return (
                <li key={e.id}>
                  {itemHref ? (
                    <Link href={itemHref(e)} className="block rounded-lg border border-stone-200 bg-white p-3 shadow-sm hover:border-blue-300 hover:bg-blue-50">
                      {body}
                    </Link>
                  ) : (
                    <div className="rounded-lg border border-stone-200 bg-white p-3 shadow-sm">{body}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </li>
      ))}
    </ol>
  )
}

function AgendaRow({ entry: e, forStaff }: { entry: CalendarEntry; forStaff: boolean }) {
  return (
    <div className="flex gap-3">
      <span className={`mt-1.5 size-3 shrink-0 rounded-full ${KIND_COLOURS[e.kind].dot}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className={`font-medium ${e.status === "cancelled" ? "line-through" : ""}`}>
          {formatTimeRange(e)} · {entryLabel(e, forStaff)}
        </p>
        <p className="text-sm text-stone-600">
          {[e.title === KIND_LABELS[e.kind] && !forStaff ? null : KIND_LABELS[e.kind], e.locationName].filter(Boolean).join(" · ")}
          {e.status !== "scheduled" ? ` · ${e.status === "no_show" ? "No-show" : e.status[0].toUpperCase() + e.status.slice(1)}` : ""}
        </p>
        {!forStaff && e.locationAddress && <p className="text-sm text-stone-600">{e.locationAddress}</p>}
        {!forStaff && e.meetingUrl && e.status === "scheduled" && (
          <p className="text-sm">
            <a href={e.meetingUrl} target="_blank" rel="noreferrer" className="text-blue-700 underline">
              Join link
            </a>
          </p>
        )}
        {e.description && <p className="mt-1 text-sm whitespace-pre-line text-stone-700">{e.description}</p>}
        {!forStaff && e.status === "cancelled" && e.note && <p className="mt-1 text-sm text-stone-700">{e.note}</p>}
      </div>
    </div>
  )
}
