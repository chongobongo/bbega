// Admin - Calendar: one lesson, event, live stream or closure
// src\app\(protected)\admin\calendar\item\[id]\page.tsx
//
// Details, attendance, changing this one, and for weekly bookings every week of the series
// with a way to stop it.

import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { AttendanceForm, DeleteItemForm, EditClosureForm, EditItemForm, StopSeriesForm } from "@/components/calendar/ItemForms"
import { Container } from "@/components/layout/Container"
import { withRls } from "@/db"
import { getSessionClaims } from "@/lib/auth/dal"
import { isLesson, KIND_COLOURS, KIND_LABELS, STATUS_LABELS, AUDIENCE_LABELS } from "@/lib/calendar/kinds"
import { getEntry, listLocations, listSeriesEntries } from "@/lib/calendar/service"
import { addDays, dateKey, formatDayLong, formatDayShort, formatHHMM, formatTimeRange, STUDIO_TZ_LABEL, todayKey } from "@/lib/calendar/time"

export const metadata: Metadata = {
  title: "Calendar Item | Admin | Bill Blair's Electric Guitar Academy",
}

export default function ItemPage({ params, searchParams }: PageProps<"/admin/calendar/item/[id]">) {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <div className="mx-auto max-w-3xl">
          <Suspense fallback={<GateLoading />}>
            <Item params={params} searchParams={searchParams} />
          </Suspense>
        </div>
      </Container>
    </main>
  )
}

const card = "rounded-lg border border-stone-200 bg-white p-5 shadow-sm sm:p-6"

async function Item({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { id } = await params
  const query = await searchParams
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound()
  const claims = await getSessionClaims()
  if (!claims) return null
  const data = await withRls(claims, async (tx) => {
    const entry = await getEntry(tx, id)
    if (!entry) return null
    const [places, series] = await Promise.all([
      listLocations(tx, true),
      entry.seriesId ? listSeriesEntries(tx, entry.seriesId) : Promise.resolve([]),
    ])
    return { entry, places, series }
  })
  if (!data) notFound()
  const { entry: e, places, series } = data

  const day = dateKey(e.startsAt)
  const lastDay = dateKey(new Date(e.endsAt.getTime() - 1))
  const back = `/admin/calendar?view=week&date=${day}`
  const added = Number(query.added) || 0
  const skipped = typeof query.skipped === "string" ? query.skipped.split(",").filter(Boolean) : []
  const cancelled = typeof query.cancelled === "string" ? Number(query.cancelled) : null
  const lesson = isLesson(e.kind)
  const minutes = Math.round((e.endsAt.getTime() - e.startsAt.getTime()) / 60000)
  const today = todayKey()
  const futureWeeks = series.filter((s) => dateKey(s.startsAt) >= today && s.status === "scheduled").length

  return (
    <>
      <Link href={back} className="text-blue-700 underline hover:text-blue-800">
        &larr; Calendar
      </Link>

      {added > 0 && (
        <p role="status" className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-green-900">
          Added {added === 1 ? "to the calendar" : `${added} weeks`}.
          {skipped.length > 0 && ` Skipped because the studio is closed: ${skipped.map(formatDayShort).join(", ")}.`}
        </p>
      )}
      {cancelled !== null && (
        <p role="status" className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-green-900">
          Closure added. {cancelled ? `${cancelled} lesson${cancelled === 1 ? " was" : "s were"} cancelled.` : "No lessons were booked on those days."}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className={`rounded-full border px-3 py-0.5 text-sm font-medium ${KIND_COLOURS[e.kind].chip}`}>{KIND_LABELS[e.kind]}</span>
        {e.status !== "scheduled" && (
          <span className="rounded-full bg-stone-900 px-3 py-0.5 text-sm font-medium text-white">{STATUS_LABELS[e.status]}</span>
        )}
      </div>
      <h1 className="mt-3 font-secondary-display text-4xl sm:text-5xl">
        {lesson ? e.studentName || e.studentEmail : e.title}
      </h1>
      <p className="mt-2 text-lg text-stone-700">
        {e.allDay
          ? lastDay === day
            ? formatDayLong(day)
            : `${formatDayLong(day)} to ${formatDayLong(lastDay)}`
          : `${formatDayLong(day)}, ${formatTimeRange(e)} ${STUDIO_TZ_LABEL}`}
      </p>

      <dl className={`${card} mt-6 grid gap-x-6 gap-y-2 sm:grid-cols-[10rem_1fr]`}>
        {lesson && (
          <>
            <dt className="font-medium text-stone-700">Student</dt>
            <dd>
              {e.studentId ? (
                <Link href={`/admin/students/${e.studentId}`} className="text-blue-700 underline hover:text-blue-800">
                  {e.studentName || e.studentEmail}
                </Link>
              ) : (
                e.studentName || e.studentEmail
              )}
              {e.studentName && <span className="text-stone-600"> · {e.studentEmail}</span>}
            </dd>
          </>
        )}
        {e.locationName && (
          <>
            <dt className="font-medium text-stone-700">Where</dt>
            <dd>
              {e.locationName}
              {e.locationAddress && <span className="block text-stone-600">{e.locationAddress}</span>}
            </dd>
          </>
        )}
        {e.meetingUrl && (
          <>
            <dt className="font-medium text-stone-700">Meeting link</dt>
            <dd className="break-all">
              <a href={e.meetingUrl} target="_blank" rel="noreferrer" className="text-blue-700 underline">
                {e.meetingUrl}
              </a>
            </dd>
          </>
        )}
        <dt className="font-medium text-stone-700">Who sees it</dt>
        <dd>{lesson ? "The student" : AUDIENCE_LABELS[e.audience]}</dd>
        {e.seriesId && (
          <>
            <dt className="font-medium text-stone-700">Repeats</dt>
            <dd>
              {e.seriesEndedAt ? "Weekly (stopped)" : e.seriesWeeks ? `Weekly for ${e.seriesWeeks} weeks` : "Every week until you end it"}
            </dd>
          </>
        )}
        {e.description && (
          <>
            <dt className="font-medium text-stone-700">{lesson ? "Note for the student" : "Description"}</dt>
            <dd className="whitespace-pre-line">{e.description}</dd>
          </>
        )}
      </dl>

      {e.kind !== "closure" && (
        <section aria-labelledby="attendance" className={`${card} mt-6`}>
          <h2 id="attendance" className="text-xl font-semibold">
            {lesson ? "Attendance" : "Status"}
          </h2>
          <div className="mt-3">
            <AttendanceForm id={e.id} status={e.status} note={e.note} isLesson={lesson} />
          </div>
        </section>
      )}

      {series.length > 1 && e.seriesId && (
        <section aria-labelledby="weeks" className={`${card} mt-6`}>
          <h2 id="weeks" className="text-xl font-semibold">
            Every week ({series.length})
          </h2>
          <p className="mt-1 text-stone-600">
            {series.filter((s) => s.status === "attended").length} attended · {futureWeeks} still to come
          </p>
          <ul className="mt-3 flex max-h-72 flex-col overflow-y-auto rounded-lg border border-stone-200">
            {series.map((s) => (
              <li key={s.id} className="border-b border-stone-100 last:border-0">
                <Link
                  href={`/admin/calendar/item/${s.id}`}
                  aria-current={s.id === e.id ? "page" : undefined}
                  className={`flex justify-between gap-3 px-3 py-2 hover:bg-stone-50 ${s.id === e.id ? "bg-blue-50 font-medium" : ""}`}
                >
                  <span className={s.status === "cancelled" ? "line-through" : ""}>
                    {formatDayShort(dateKey(s.startsAt))}, {formatTimeRange(s)}
                  </span>
                  <span className="text-sm text-stone-600">{STATUS_LABELS[s.status]}</span>
                </Link>
              </li>
            ))}
          </ul>
          {!e.seriesEndedAt && futureWeeks > 0 && (
            <div className="mt-4 border-t border-stone-200 pt-4">
              <StopSeriesForm seriesId={e.seriesId} fromDate={day >= today ? day : addDays(today, 1)} />
            </div>
          )}
        </section>
      )}

      <section aria-labelledby="change" className={`${card} mt-6`}>
        <h2 id="change" className="text-xl font-semibold">
          {e.seriesId ? "Change this week only" : "Change"}
        </h2>
        <div className="mt-3">
          {e.kind === "closure" ? (
            <EditClosureForm id={e.id} title={e.title} description={e.description} fromDate={day} toDate={lastDay} />
          ) : (
            <EditItemForm
              item={{
                id: e.id,
                kind: e.kind,
                title: e.title,
                description: e.description,
                date: day,
                time: formatHHMM(e.startsAt),
                minutes,
                locationId: e.locationId,
                meetingUrl: e.meetingUrl,
                audience: e.audience,
              }}
              places={places.filter((p) => p.active || p.id === e.locationId).map((p) => ({ id: p.id, name: p.name }))}
            />
          )}
        </div>
      </section>

      <section aria-labelledby="remove" className={`${card} mt-6`}>
        <h2 id="remove" className="text-xl font-semibold">
          Remove
        </h2>
        <div className="mt-3">
          <DeleteItemForm id={e.id} back={back} />
        </div>
      </section>
    </>
  )
}
