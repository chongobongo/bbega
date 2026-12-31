// Calendar service - reading and booking the calendar
// src\lib\calendar\service.ts
//
// Server-only. Every function takes a transaction from withRls, so the database's rules decide
// what each person can see and change (src/db/schema/calendar.ts).
//
// Repeating bookings are stored week by week. Weeks that fall on a closure are skipped (a set
// number of weeks still gets that many lessons). "Until Bill ends it" books a year ahead, and
// topUpOpenSeries() keeps it a year ahead whenever Bill opens the Calendar.

import "server-only"
import { and, asc, eq, gte, inArray, sql } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"
import type { Transaction } from "@/db"
import { calendarItems, calendarSeries, locations, profiles, type CalendarItem } from "@/db/schema"
import type { CalendarAudience, CalendarKind, CalendarStatus } from "./kinds"
import { isLesson } from "./kinds"
import { addDays, dateKey, formatDayShort, STUDIO_TZ } from "./time"

const OPEN_SERIES_WEEKS = 52
const TOP_UP_WHEN_WEEKS_LEFT = 26

export type CalendarEntry = CalendarItem & {
  studentName: string | null
  studentEmail: string | null
  locationName: string | null
  locationAddress: string | null
  locationNotes: string | null
  seriesWeeks: number | null
  seriesEndedAt: Date | null
}

// UTC moment for the start of a studio-time date
const startOfDay = (key: string) => sql`((${key}::date)::timestamp at time zone ${STUDIO_TZ})`

const student = alias(profiles, "student")

function entryQuery(tx: Transaction) {
  return tx
    .select({
      item: calendarItems,
      studentName: student.displayName,
      studentEmail: student.email,
      locationName: locations.name,
      locationAddress: locations.address,
      locationNotes: locations.notes,
      seriesWeeks: calendarSeries.weeks,
      seriesEndedAt: calendarSeries.endedAt,
    })
    .from(calendarItems)
    .leftJoin(student, eq(student.id, calendarItems.studentId))
    .leftJoin(locations, eq(locations.id, calendarItems.locationId))
    .leftJoin(calendarSeries, eq(calendarSeries.id, calendarItems.seriesId))
}

type EntryRow = Awaited<ReturnType<ReturnType<typeof entryQuery>["execute"]>>[number]
const toEntry = (r: EntryRow): CalendarEntry => ({
  ...r.item,
  studentName: r.studentName,
  studentEmail: r.studentEmail,
  locationName: r.locationName,
  locationAddress: r.locationAddress,
  locationNotes: r.locationNotes,
  seriesWeeks: r.seriesWeeks,
  seriesEndedAt: r.seriesEndedAt,
})

// Everything this person may see between two studio dates (from inclusive, to exclusive)
export async function listEntries(tx: Transaction, fromKey: string, toKey: string): Promise<CalendarEntry[]> {
  const rows = await entryQuery(tx)
    .where(and(sql`${calendarItems.startsAt} < ${startOfDay(toKey)}`, sql`${calendarItems.endsAt} > ${startOfDay(fromKey)}`))
    .orderBy(asc(calendarItems.startsAt), asc(calendarItems.allDay))
  return rows.map(toEntry)
}

export async function getEntry(tx: Transaction, id: string): Promise<CalendarEntry | null> {
  const [row] = await entryQuery(tx).where(eq(calendarItems.id, id)).limit(1)
  return row ? toEntry(row) : null
}

// A person's own lessons plus the events, live streams and closures meant for them, from now on.
// (Filtered by person as well as by the database's rules, so staff previewing a student
// dashboard don't see everyone's lessons.)
export async function listUpcomingFor(tx: Transaction, userId: string, limit = 50, days = 120): Promise<CalendarEntry[]> {
  const rows = await entryQuery(tx)
    .where(
      and(
        sql`${calendarItems.endsAt} > now()`,
        sql`${calendarItems.startsAt} < now() + make_interval(days => ${days}::int)`,
        sql`(${calendarItems.studentId} = ${userId} or ${calendarItems.audience} <> 'private')`,
      ),
    )
    .orderBy(asc(calendarItems.startsAt))
    .limit(limit)
  return rows.map(toEntry)
}

// A person's past lessons (newest first), with attendance
export async function listPastLessonsFor(tx: Transaction, userId: string, limit = 20): Promise<CalendarEntry[]> {
  const rows = await entryQuery(tx)
    .where(and(eq(calendarItems.studentId, userId), sql`${calendarItems.endsAt} <= now()`))
    .orderBy(sql`${calendarItems.startsAt} desc`)
    .limit(limit)
  return rows.map(toEntry)
}

// The other weeks of a repeating booking
export async function listSeriesEntries(tx: Transaction, seriesId: string): Promise<CalendarItem[]> {
  return tx.select().from(calendarItems).where(eq(calendarItems.seriesId, seriesId)).orderBy(asc(calendarItems.startsAt))
}

// ---------- Planning weeks ----------

type Occurrence = { day: string; startsAt: Date; endsAt: Date }
type Plan = { occurrences: Occurrence[]; skipped: string[] }

// The weeks a booking would land on, starting firstDate at startTime (studio time).
// weeks = how many to book; closures are skipped and don't count.
async function planWeeks(
  tx: Transaction,
  firstDate: string,
  startTime: string,
  minutes: number,
  weeks: number,
  skipClosures: boolean,
): Promise<Plan> {
  const rows = await tx.execute<{ day: string; starts_at: string; ends_at: string; closed: boolean }>(sql`
    with o as (
      select gs::date as day, ((gs::date + ${startTime}::time) at time zone ${STUDIO_TZ}) as s
      from generate_series(${firstDate}::date, ${firstDate}::date + ${(weeks + 26) * 7}::int, interval '7 days') gs
    )
    select o.day::text as day, o.s as starts_at, o.s + make_interval(mins => ${minutes}::int) as ends_at,
      exists (
        select 1 from public.calendar_items c
        where c.kind = 'closure' and c.status <> 'cancelled'
          and c.starts_at < o.s + make_interval(mins => ${minutes}::int) and c.ends_at > o.s
      ) as closed
    from o order by o.day`)

  const occurrences: Occurrence[] = []
  const skipped: string[] = []
  for (const r of rows) {
    if (occurrences.length >= weeks) break
    if (skipClosures && r.closed) {
      skipped.push(r.day)
      continue
    }
    occurrences.push({ day: r.day, startsAt: new Date(r.starts_at), endsAt: new Date(r.ends_at) })
  }
  return { occurrences, skipped }
}

// Lessons already booked at any of these times
async function lessonConflicts(tx: Transaction, times: { startsAt: Date; endsAt: Date }[], ignoreId?: string) {
  if (!times.length) return []
  const json = JSON.stringify(times.map((t) => ({ s: t.startsAt.toISOString(), e: t.endsAt.toISOString() })))
  return tx.execute<{ id: string; starts_at: string; name: string | null }>(sql`
    select distinct i.id, i.starts_at, coalesce(nullif(p.display_name, ''), p.email) as name
    from public.calendar_items i
    join jsonb_to_recordset(${json}::jsonb) as o(s timestamptz, e timestamptz) on i.starts_at < o.e and i.ends_at > o.s
    left join public.profiles p on p.id = i.student_id
    where i.kind in ('in_person', 'online') and i.status <> 'cancelled'
      ${ignoreId ? sql`and i.id <> ${ignoreId}` : sql``}
    order by i.starts_at`)
}

export class CalendarError extends Error {}

function conflictMessage(conflicts: { starts_at: string; name: string | null }[]) {
  const list = conflicts
    .slice(0, 5)
    .map((c) => `${formatDayShort(dateKey(new Date(c.starts_at)))} (${c.name ?? "a lesson"})`)
    .join(", ")
  const more = conflicts.length > 5 ? ` and ${conflicts.length - 5} more` : ""
  return `That time overlaps lessons already booked: ${list}${more}. Pick another time, or move those first.`
}

// ---------- Booking ----------

export type NewBooking = {
  kind: Exclude<CalendarKind, "closure">
  title: string
  description: string | null
  studentId: string | null
  date: string
  time: string
  minutes: number
  locationId: string | null
  meetingUrl: string | null
  audience: CalendarAudience
  repeat: "once" | "weekly" | "weeks"
  weeks: number // used when repeat is "weeks"
}

export async function createBooking(tx: Transaction, b: NewBooking, userId: string) {
  const lesson = isLesson(b.kind)
  const count = b.repeat === "once" ? 1 : b.repeat === "weeks" ? b.weeks : OPEN_SERIES_WEEKS
  const plan = await planWeeks(tx, b.date, b.time, b.minutes, count, b.repeat !== "once")
  if (b.repeat === "once" && lesson) {
    const closed = await tx.execute<{ n: number }>(sql`
      select count(*)::int as n from public.calendar_items c
      where c.kind = 'closure' and c.status <> 'cancelled'
        and c.starts_at < ${plan.occurrences[0].endsAt.toISOString()}::timestamptz
        and c.ends_at > ${plan.occurrences[0].startsAt.toISOString()}::timestamptz`)
    if (closed[0]?.n) throw new CalendarError("The studio is closed that day. Pick another day, or remove the closure first.")
  }
  if (plan.occurrences.length < count) throw new CalendarError("Couldn't fit that many weeks. Please try fewer weeks.")

  if (lesson) {
    const conflicts = await lessonConflicts(tx, plan.occurrences)
    if (conflicts.length) throw new CalendarError(conflictMessage(conflicts))
  }

  let seriesId: string | null = null
  if (b.repeat !== "once") {
    const [series] = await tx
      .insert(calendarSeries)
      .values({
        kind: b.kind,
        title: b.title,
        studentId: b.studentId,
        firstDate: plan.occurrences[0].day,
        startTime: b.time,
        minutes: b.minutes,
        weeks: b.repeat === "weeks" ? b.weeks : null,
        createdBy: userId,
      })
      .returning({ id: calendarSeries.id })
    seriesId = series.id
  }

  const inserted = await tx
    .insert(calendarItems)
    .values(
      plan.occurrences.map((o) => ({
        seriesId,
        kind: b.kind,
        title: b.title,
        description: b.description,
        startsAt: o.startsAt,
        endsAt: o.endsAt,
        studentId: lesson ? b.studentId : null,
        locationId: b.locationId,
        meetingUrl: b.meetingUrl,
        audience: lesson ? ("private" as const) : b.audience,
        createdBy: userId,
      })),
    )
    .returning({ id: calendarItems.id })

  return { firstId: inserted[0].id, count: inserted.length, skipped: plan.skipped }
}

// Closed days (inclusive), optionally cancelling the lessons booked on them
export async function createClosure(
  tx: Transaction,
  c: { title: string; description: string | null; fromDate: string; toDate: string; cancelLessons: boolean },
  userId: string,
) {
  const [item] = await tx
    .insert(calendarItems)
    .values({
      kind: "closure",
      title: c.title,
      description: c.description,
      startsAt: sql`${startOfDay(c.fromDate)}` as unknown as Date,
      endsAt: sql`${startOfDay(addDays(c.toDate, 1))}` as unknown as Date,
      allDay: true,
      audience: "members",
      createdBy: userId,
    })
    .returning()

  let cancelled = 0
  if (c.cancelLessons) {
    const rows = await tx
      .update(calendarItems)
      .set({ status: "cancelled", note: `Studio closed: ${c.title}`, updatedAt: new Date() })
      .where(
        and(
          inArray(calendarItems.kind, ["in_person", "online"]),
          eq(calendarItems.status, "scheduled"),
          sql`${calendarItems.startsAt} < ${item.endsAt.toISOString()}::timestamptz`,
          sql`${calendarItems.endsAt} > ${item.startsAt.toISOString()}::timestamptz`,
        ),
      )
      .returning({ id: calendarItems.id })
    cancelled = rows.length
  }
  return { id: item.id, cancelled }
}

// ---------- Changing one item ----------

export type ItemChanges = {
  title: string
  description: string | null
  date: string
  time: string
  minutes: number
  locationId: string | null
  meetingUrl: string | null
  audience: CalendarAudience
}

export async function updateItem(tx: Transaction, id: string, c: ItemChanges) {
  const [current] = await tx.select().from(calendarItems).where(eq(calendarItems.id, id)).limit(1)
  if (!current) throw new CalendarError("That calendar item no longer exists.")
  if (current.kind === "closure") throw new CalendarError("Closures are changed with their own form.")

  const [times] = await tx.execute<{ s: string; e: string }>(sql`
    select ((${c.date}::date + ${c.time}::time) at time zone ${STUDIO_TZ}) as s,
      ((${c.date}::date + ${c.time}::time) at time zone ${STUDIO_TZ}) + make_interval(mins => ${c.minutes}::int) as e`)
  const startsAt = new Date(times.s)
  const endsAt = new Date(times.e)

  if (isLesson(current.kind) && current.status !== "cancelled") {
    const conflicts = await lessonConflicts(tx, [{ startsAt, endsAt }], id)
    if (conflicts.length) throw new CalendarError(conflictMessage(conflicts))
  }

  await tx
    .update(calendarItems)
    .set({
      title: c.title,
      description: c.description,
      startsAt,
      endsAt,
      locationId: c.locationId,
      meetingUrl: c.meetingUrl,
      audience: isLesson(current.kind) ? "private" : c.audience,
      updatedAt: new Date(),
    })
    .where(eq(calendarItems.id, id))
}

export async function updateClosure(
  tx: Transaction,
  id: string,
  c: { title: string; description: string | null; fromDate: string; toDate: string },
) {
  await tx
    .update(calendarItems)
    .set({
      title: c.title,
      description: c.description,
      startsAt: sql`${startOfDay(c.fromDate)}` as unknown as Date,
      endsAt: sql`${startOfDay(addDays(c.toDate, 1))}` as unknown as Date,
      updatedAt: new Date(),
    })
    .where(and(eq(calendarItems.id, id), eq(calendarItems.kind, "closure")))
}

// Attended, no-show, cancelled, or back to scheduled; with Bill's note
export async function setStatus(tx: Transaction, id: string, status: CalendarStatus, note: string | null) {
  const [current] = await tx.select().from(calendarItems).where(eq(calendarItems.id, id)).limit(1)
  if (!current) throw new CalendarError("That calendar item no longer exists.")
  // Un-cancelling a lesson puts it back on the calendar, so it mustn't clash with another
  if (current.status === "cancelled" && status !== "cancelled" && isLesson(current.kind)) {
    const conflicts = await lessonConflicts(tx, [current], id)
    if (conflicts.length) throw new CalendarError(conflictMessage(conflicts))
  }
  await tx.update(calendarItems).set({ status, note, updatedAt: new Date() }).where(eq(calendarItems.id, id))
}

export async function deleteItem(tx: Transaction, id: string) {
  await tx.delete(calendarItems).where(eq(calendarItems.id, id))
}

// Stop a repeating booking from a date on: its later weeks that haven't happened are removed
export async function endSeries(tx: Transaction, seriesId: string, fromKey: string) {
  const removed = await tx
    .delete(calendarItems)
    .where(
      and(
        eq(calendarItems.seriesId, seriesId),
        eq(calendarItems.status, "scheduled"),
        gte(calendarItems.startsAt, sql`${startOfDay(fromKey)}`),
      ),
    )
    .returning({ id: calendarItems.id })
  await tx.update(calendarSeries).set({ endedAt: new Date(), updatedAt: new Date() }).where(eq(calendarSeries.id, seriesId))
  return removed.length
}

// Keep "until Bill ends it" bookings a year ahead. Weeks on a closure or clashing with another
// lesson are skipped.
export async function topUpOpenSeries(tx: Transaction) {
  const open = await tx.execute<{ id: string; start_time: string; minutes: number; last_day: string }>(sql`
    select s.id, s.start_time, s.minutes,
      ((max(i.starts_at) at time zone ${STUDIO_TZ})::date)::text as last_day
    from public.calendar_series s
    join public.calendar_items i on i.series_id = s.id
    where s.weeks is null and s.ended_at is null
    group by s.id
    having max(i.starts_at) < now() + make_interval(weeks => ${TOP_UP_WHEN_WEEKS_LEFT}::int)`)

  for (const s of open) {
    const [template] = await tx.select().from(calendarItems).where(eq(calendarItems.seriesId, s.id)).orderBy(sql`starts_at desc`).limit(1)
    if (!template) continue
    const weeksWanted = OPEN_SERIES_WEEKS - TOP_UP_WHEN_WEEKS_LEFT
    const plan = await planWeeks(tx, addDays(s.last_day, 7), s.start_time, s.minutes, weeksWanted, true)
    const free: Occurrence[] = []
    for (const o of plan.occurrences) {
      if (isLesson(template.kind) && (await lessonConflicts(tx, [o])).length) continue
      free.push(o)
    }
    if (!free.length) continue
    await tx.insert(calendarItems).values(
      free.map((o) => ({
        seriesId: s.id,
        kind: template.kind,
        title: template.title,
        description: template.description,
        startsAt: o.startsAt,
        endsAt: o.endsAt,
        studentId: template.studentId,
        locationId: template.locationId,
        meetingUrl: template.meetingUrl,
        audience: template.audience,
        createdBy: template.createdBy,
      })),
    )
  }
}

// ---------- Pickers ----------

// Students (and Free Members) Bill can book, by name
export async function listBookablePeople(tx: Transaction) {
  return tx
    .select({ id: profiles.id, name: profiles.displayName, email: profiles.email, role: profiles.role, studentType: profiles.studentType })
    .from(profiles)
    .where(inArray(profiles.role, ["student", "free_member"]))
    .orderBy(sql`lower(coalesce(nullif(${profiles.displayName}, ''), ${profiles.email}))`)
}

export async function listLocations(tx: Transaction, includeInactive = false) {
  return tx
    .select()
    .from(locations)
    .where(includeInactive ? undefined : eq(locations.active, true))
    .orderBy(asc(locations.name))
}

// Public events for the tour's Events page (run with withAnon: the database only returns
// items whose audience is "public")
export async function listPublicEvents(tx: Transaction, limit = 20): Promise<CalendarEntry[]> {
  const rows = await tx
    .select()
    .from(calendarItems)
    .where(and(eq(calendarItems.kind, "event"), sql`${calendarItems.endsAt} > now()`))
    .orderBy(asc(calendarItems.startsAt))
    .limit(limit)
  // Locations aren't public (one could be a home), so public events show no address
  return rows.map((item) => ({
    ...item,
    studentName: null,
    studentEmail: null,
    locationName: null,
    locationAddress: null,
    locationNotes: null,
    seriesWeeks: null,
    seriesEndedAt: null,
  }))
}

// One student's lessons for Bill: what's coming up (oldest first) and the past (newest first)
export async function listLessonsForStudent(tx: Transaction, studentId: string) {
  const [upcoming, past] = await Promise.all([
    entryQuery(tx)
      .where(and(eq(calendarItems.studentId, studentId), sql`${calendarItems.endsAt} > now()`))
      .orderBy(asc(calendarItems.startsAt))
      .limit(40),
    entryQuery(tx)
      .where(and(eq(calendarItems.studentId, studentId), sql`${calendarItems.endsAt} <= now()`))
      .orderBy(sql`${calendarItems.startsAt} desc`)
      .limit(40),
  ])
  return { upcoming: upcoming.map(toEntry), past: past.map(toEntry) }
}
