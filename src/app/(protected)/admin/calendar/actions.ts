// Calendar actions - Bill books, changes and marks calendar items, and manages locations
// src\app\(protected)\admin\calendar\actions.ts
//
// Checked twice: requireRole() here, and the database's own rules (admins only). The database
// also refuses overlapping lessons, whatever the form sends.

"use server"

import { eq } from "drizzle-orm"
import { refresh } from "next/cache"
import { redirect } from "next/navigation"
import { withRls, type SessionClaims } from "@/db"
import { locations } from "@/db/schema"
import { requireRole } from "@/lib/auth/dal"
import { CALENDAR_KINDS, isLesson, type CalendarAudience, type CalendarKind, type CalendarStatus } from "@/lib/calendar/kinds"
import {
  CalendarError,
  createBooking,
  createClosure,
  deleteItem,
  endSeries,
  setStatus,
  updateClosure,
  updateItem,
  type NewBooking,
} from "@/lib/calendar/service"
import { dateKey, isDateKey, isTime } from "@/lib/calendar/time"

export type CalendarFormState = { error?: string; message?: string } | undefined

const AUDIENCES: CalendarAudience[] = ["public", "members", "students"]
const STATUSES: CalendarStatus[] = ["scheduled", "attended", "cancelled", "no_show"]

const text = (fd: FormData, name: string, max = 200) => String(fd.get(name) ?? "").trim().slice(0, max)
const optional = (fd: FormData, name: string, max = 200) => text(fd, name, max) || null

async function admin() {
  const { user, claims } = await requireRole(["admin"])
  return { user, claims }
}

// Runs a calendar change as the signed-in admin and turns problems into a message for the form
async function run(claims: SessionClaims, work: Parameters<typeof withRls>[1]): Promise<CalendarFormState | null> {
  try {
    await withRls(claims, work)
    return null
  } catch (error) {
    if (error instanceof CalendarError) return { error: error.message }
    const code = (error as { cause?: { code?: string }; code?: string })?.cause?.code ?? (error as { code?: string })?.code
    if (code === "23P01") return { error: "That time overlaps another lesson. Pick another time." }
    console.error("[calendar] Couldn't save.", error)
    return { error: "Couldn't save. Please try again." }
  }
}

function readUrl(fd: FormData): string | null | false {
  const url = optional(fd, "meetingUrl", 500)
  if (!url) return null
  try {
    const parsed = new URL(url)
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? url : false
  } catch {
    return false
  }
}

// ---------- Add ----------

export async function addBooking(_prev: CalendarFormState, fd: FormData): Promise<CalendarFormState> {
  let who
  try {
    who = await admin()
  } catch {
    return { error: "Only admins can change the calendar." }
  }

  const kind = text(fd, "kind") as CalendarKind
  if (!CALENDAR_KINDS.includes(kind)) return { error: "Pick what you're adding." }

  if (kind === "closure") {
    const fromDate = text(fd, "fromDate")
    const toDate = text(fd, "toDate") || fromDate
    if (!isDateKey(fromDate) || !isDateKey(toDate)) return { error: "Please pick the first and last closed days." }
    if (toDate < fromDate) return { error: "The last day can't be before the first." }
    let result = { id: "", cancelled: 0 }
    const problem = await run(who.claims, async (tx) => {
      result = await createClosure(
        tx,
        {
          title: text(fd, "title", 120) || "Studio closed",
          description: optional(fd, "description", 1000),
          fromDate,
          toDate,
          cancelLessons: fd.get("cancelLessons") === "on",
        },
        who.user.id,
      )
    })
    if (problem) return problem
    redirect(`/admin/calendar/item/${result.id}?cancelled=${result.cancelled}`)
  }

  const date = text(fd, "date")
  const time = text(fd, "time")
  const minutes = Number(fd.get("minutes"))
  const repeat = text(fd, "repeat") as NewBooking["repeat"]
  const weeks = Number(fd.get("weeks"))
  const studentId = optional(fd, "studentId", 60)
  const locationId = optional(fd, "locationId", 60)
  const meetingUrl = readUrl(fd)
  const audience = (text(fd, "audience") || "members") as CalendarAudience

  if (!isDateKey(date)) return { error: "Please pick a date." }
  if (!isTime(time)) return { error: "Please pick a start time." }
  if (!Number.isInteger(minutes) || minutes < 5 || minutes > 720) return { error: "Please pick a length." }
  if (!["once", "weekly", "weeks"].includes(repeat)) return { error: "Please pick how it repeats." }
  if (repeat === "weeks" && (!Number.isInteger(weeks) || weeks < 2 || weeks > 52)) {
    return { error: "Number of weeks must be from 2 to 52." }
  }
  if (meetingUrl === false) return { error: "The meeting link should start with https://" }
  if (date < dateKey(new Date()) && repeat !== "once") return { error: "A repeating booking can't start in the past." }

  const lesson = isLesson(kind)
  if (lesson && !studentId) return { error: "Please pick the student." }
  if (kind === "in_person" && !locationId) return { error: "Please pick where the lesson is." }
  if (!lesson && !AUDIENCES.includes(audience)) return { error: "Please pick who can see it." }
  const title = text(fd, "title", 120) || (kind === "in_person" ? "In-person lesson" : kind === "online" ? "Online lesson" : "")
  if (!title) return { error: "Please give it a title." }

  let result = { firstId: "", count: 0, skipped: [] as string[] }
  const problem = await run(who.claims, async (tx) => {
    result = await createBooking(
      tx,
      {
        kind: kind as NewBooking["kind"],
        title,
        description: optional(fd, "description", 1000),
        studentId: lesson ? studentId : null,
        date,
        time,
        minutes,
        locationId,
        meetingUrl: meetingUrl || null,
        audience,
        repeat,
        weeks,
      },
      who.user.id,
    )
  })
  if (problem) return problem
  const skipped = result.skipped.length ? `&skipped=${result.skipped.join(",")}` : ""
  redirect(`/admin/calendar/item/${result.firstId}?added=${result.count}${skipped}`)
}

// ---------- Change one ----------

export async function editItem(_prev: CalendarFormState, fd: FormData): Promise<CalendarFormState> {
  let who
  try {
    who = await admin()
  } catch {
    return { error: "Only admins can change the calendar." }
  }
  const id = text(fd, "id", 60)
  const kind = text(fd, "kind") as CalendarKind

  if (kind === "closure") {
    const fromDate = text(fd, "fromDate")
    const toDate = text(fd, "toDate") || fromDate
    if (!isDateKey(fromDate) || !isDateKey(toDate) || toDate < fromDate) return { error: "Please check the closed days." }
    const problem = await run(who.claims, (tx) =>
      updateClosure(tx, id, { title: text(fd, "title", 120) || "Studio closed", description: optional(fd, "description", 1000), fromDate, toDate }),
    )
    if (problem) return problem
    refresh()
    return { message: "Saved." }
  }

  const date = text(fd, "date")
  const time = text(fd, "time")
  const minutes = Number(fd.get("minutes"))
  const meetingUrl = readUrl(fd)
  const audience = (text(fd, "audience") || "members") as CalendarAudience
  if (!isDateKey(date) || !isTime(time)) return { error: "Please check the date and time." }
  if (!Number.isInteger(minutes) || minutes < 5 || minutes > 720) return { error: "Please pick a length." }
  if (meetingUrl === false) return { error: "The meeting link should start with https://" }
  if (!isLesson(kind) && !AUDIENCES.includes(audience)) return { error: "Please pick who can see it." }
  if (kind === "in_person" && !optional(fd, "locationId", 60)) return { error: "Please pick where the lesson is." }
  const title = text(fd, "title", 120)
  if (!title) return { error: "Please give it a title." }

  const problem = await run(who.claims, (tx) =>
    updateItem(tx, id, {
      title,
      description: optional(fd, "description", 1000),
      date,
      time,
      minutes,
      locationId: optional(fd, "locationId", 60),
      meetingUrl: meetingUrl || null,
      audience,
    }),
  )
  if (problem) return problem
  refresh()
  return { message: "Saved. This change is for this one only." }
}

export async function markItem(_prev: CalendarFormState, fd: FormData): Promise<CalendarFormState> {
  let who
  try {
    who = await admin()
  } catch {
    return { error: "Only admins can change the calendar." }
  }
  const status = text(fd, "status") as CalendarStatus
  if (!STATUSES.includes(status)) return { error: "Unknown status." }
  const problem = await run(who.claims, (tx) => setStatus(tx, text(fd, "id", 60), status, optional(fd, "note", 1000)))
  if (problem) return problem
  refresh()
  return { message: "Saved." }
}

export async function removeItem(_prev: CalendarFormState, fd: FormData): Promise<CalendarFormState> {
  let who
  try {
    who = await admin()
  } catch {
    return { error: "Only admins can change the calendar." }
  }
  const back = text(fd, "back") || "/admin/calendar"
  const problem = await run(who.claims, (tx) => deleteItem(tx, text(fd, "id", 60)))
  if (problem) return problem
  redirect(back.startsWith("/admin/calendar") ? back : "/admin/calendar")
}

export async function stopSeries(_prev: CalendarFormState, fd: FormData): Promise<CalendarFormState> {
  let who
  try {
    who = await admin()
  } catch {
    return { error: "Only admins can change the calendar." }
  }
  const fromDate = text(fd, "fromDate")
  if (!isDateKey(fromDate)) return { error: "Please pick the date to stop from." }
  let removed = 0
  const problem = await run(who.claims, async (tx) => {
    removed = await endSeries(tx, text(fd, "seriesId", 60), fromDate)
  })
  if (problem) return problem
  refresh()
  return { message: removed ? `Stopped. ${removed} later week${removed === 1 ? "" : "s"} removed.` : "Stopped. No later weeks were booked." }
}

// ---------- Locations ----------

export async function saveLocation(_prev: CalendarFormState, fd: FormData): Promise<CalendarFormState> {
  let who
  try {
    who = await admin()
  } catch {
    return { error: "Only admins can change locations." }
  }
  const id = optional(fd, "id", 60)
  const name = text(fd, "name", 100)
  if (!name) return { error: "Please give the location a name." }
  const values = {
    name,
    address: optional(fd, "address", 300),
    notes: optional(fd, "notes", 1000),
    active: id ? fd.get("active") === "on" : true,
    updatedAt: new Date(),
  }
  const problem = await run(who.claims, async (tx) => {
    if (id) await tx.update(locations).set(values).where(eq(locations.id, id))
    else await tx.insert(locations).values(values)
  })
  if (problem) return problem
  refresh()
  return { message: id ? "Saved." : "Location added." }
}
