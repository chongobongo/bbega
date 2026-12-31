"use client"

// Item Forms - what Bill can do with one calendar item
// src\components\calendar\ItemForms.tsx
//
//   AttendanceForm  attended, no-show, cancelled (or back to scheduled), with a note
//   EditItemForm    change this one item's date, time, length, place, link or wording
//   EditClosureForm change a closure's days
//   StopSeriesForm  end a weekly booking from a date on
//   DeleteItemForm  remove it from the calendar

import { useActionState, useState } from "react"
import { editItem, markItem, removeItem, stopSeries, type CalendarFormState } from "@/app/(protected)/admin/calendar/actions"
import { AUDIENCE_LABELS, LENGTH_OPTIONS, STATUS_LABELS, formatLength, type CalendarAudience, type CalendarKind, type CalendarStatus } from "@/lib/calendar/kinds"
import { area, field, type Place } from "./BookingForm"

const button = "flex h-11 cursor-pointer items-center justify-center rounded-lg px-5 disabled:opacity-60"
const primary = `${button} bg-blue-600 text-white hover:bg-blue-700`
const secondary = `${button} border border-stone-300 bg-white hover:bg-stone-50`

function Result({ state }: { state: CalendarFormState }) {
  if (!state) return null
  if (state.error)
    return (
      <p role="alert" className="text-red-700">
        {state.error}
      </p>
    )
  return (
    <p role="status" className="text-green-800">
      {state.message}
    </p>
  )
}

export function AttendanceForm({ id, status, note, isLesson }: { id: string; status: CalendarStatus; note: string | null; isLesson: boolean }) {
  const [state, action, pending] = useActionState(markItem, undefined)
  const choices: CalendarStatus[] = isLesson ? ["scheduled", "attended", "no_show", "cancelled"] : ["scheduled", "cancelled"]
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={id} />
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Status</legend>
        {choices.map((s) => (
          <label
            key={s}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50"
          >
            <input type="radio" name="status" value={s} defaultChecked={s === status} className="accent-blue-600" />
            {STATUS_LABELS[s]}
          </label>
        ))}
      </fieldset>
      <label className="flex flex-col gap-1">
        <span className="font-medium">Note</span>
        <span className="text-sm text-stone-600">{isLesson ? "What you worked on, or why it was cancelled. The student sees it." : "Optional."}</span>
        <textarea name="note" defaultValue={note ?? ""} maxLength={1000} className={area} />
      </label>
      <button type="submit" disabled={pending} className={`${primary} sm:w-fit`}>
        {pending ? "Saving…" : "Save"}
      </button>
      <Result state={state} />
    </form>
  )
}

export type EditableItem = {
  id: string
  kind: CalendarKind
  title: string
  description: string | null
  date: string
  time: string
  minutes: number
  locationId: string | null
  meetingUrl: string | null
  audience: CalendarAudience
}

export function EditItemForm({ item, places }: { item: EditableItem; places: Place[] }) {
  const [state, action, pending] = useActionState(editItem, undefined)
  const lengths = LENGTH_OPTIONS.includes(item.minutes) ? LENGTH_OPTIONS : [...LENGTH_OPTIONS, item.minutes].sort((a, b) => a - b)
  const lesson = item.kind === "in_person" || item.kind === "online"
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="kind" value={item.kind} />
      <label className="flex flex-col gap-1 sm:col-span-2">
        <span className="font-medium">Title</span>
        <input name="title" defaultValue={item.title} required maxLength={120} className={field} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-medium">Date</span>
        <input type="date" name="date" defaultValue={item.date} required className={field} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-medium">Start</span>
          <input type="time" name="time" defaultValue={item.time} step={300} required className={field} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-medium">Length</span>
          <select name="minutes" defaultValue={item.minutes} className={field}>
            {lengths.map((m) => (
              <option key={m} value={m}>
                {formatLength(m)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {(item.kind === "in_person" || item.kind === "event") && (
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="font-medium">Where</span>
          <select name="locationId" defaultValue={item.locationId ?? ""} required={item.kind === "in_person"} className={field}>
            <option value="">{item.kind === "in_person" ? "Pick a location" : "Not at one of the locations"}</option>
            {places.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {(item.kind === "online" || item.kind === "live_stream") && (
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="font-medium">Meeting link</span>
          <input type="url" name="meetingUrl" defaultValue={item.meetingUrl ?? ""} maxLength={500} placeholder="https://" className={field} />
        </label>
      )}
      {!lesson && (
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="font-medium">Who can see it</span>
          <select name="audience" defaultValue={item.audience} className={field}>
            {(["public", "members", "students"] as const).map((a) => (
              <option key={a} value={a}>
                {AUDIENCE_LABELS[a]}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="flex flex-col gap-1 sm:col-span-2">
        <span className="font-medium">{lesson ? "Note for the student" : "Description"}</span>
        <textarea name="description" defaultValue={item.description ?? ""} maxLength={1000} className={area} />
      </label>
      <div className="flex flex-col gap-2 sm:col-span-2">
        <button type="submit" disabled={pending} className={`${primary} sm:w-fit`}>
          {pending ? "Saving…" : "Save Changes"}
        </button>
        <Result state={state} />
      </div>
    </form>
  )
}

export function EditClosureForm({ id, title, description, fromDate, toDate }: { id: string; title: string; description: string | null; fromDate: string; toDate: string }) {
  const [state, action, pending] = useActionState(editItem, undefined)
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="kind" value="closure" />
      <label className="flex flex-col gap-1 sm:col-span-2">
        <span className="font-medium">Title</span>
        <input name="title" defaultValue={title} maxLength={120} className={field} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-medium">First closed day</span>
        <input type="date" name="fromDate" defaultValue={fromDate} required className={field} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-medium">Last closed day</span>
        <input type="date" name="toDate" defaultValue={toDate} required className={field} />
      </label>
      <label className="flex flex-col gap-1 sm:col-span-2">
        <span className="font-medium">Note</span>
        <textarea name="description" defaultValue={description ?? ""} maxLength={1000} className={area} />
      </label>
      <p className="text-sm text-stone-600 sm:col-span-2">Changing the days doesn&apos;t cancel or restore any lessons.</p>
      <div className="flex flex-col gap-2 sm:col-span-2">
        <button type="submit" disabled={pending} className={`${primary} sm:w-fit`}>
          {pending ? "Saving…" : "Save Changes"}
        </button>
        <Result state={state} />
      </div>
    </form>
  )
}

export function StopSeriesForm({ seriesId, fromDate }: { seriesId: string; fromDate: string }) {
  const [state, action, pending] = useActionState(stopSeries, undefined)
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="seriesId" value={seriesId} />
      <label className="flex flex-col gap-1 sm:max-w-xs">
        <span className="font-medium">Stop from</span>
        <span className="text-sm text-stone-600">Weeks from this date on that haven&apos;t happened are removed.</span>
        <input type="date" name="fromDate" defaultValue={fromDate} required className={field} />
      </label>
      <button type="submit" disabled={pending} className={`${secondary} sm:w-fit`}>
        {pending ? "Stopping…" : "Stop Weekly Booking"}
      </button>
      <Result state={state} />
    </form>
  )
}

export function DeleteItemForm({ id, back }: { id: string; back: string }) {
  const [state, action, pending] = useActionState(removeItem, undefined)
  const [sure, setSure] = useState(false)
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="back" value={back} />
      {sure ? (
        <div className="flex flex-wrap items-center gap-2">
          <span>Remove it from the calendar for good?</span>
          <button type="submit" disabled={pending} className={`${button} bg-red-700 text-white hover:bg-red-800`}>
            {pending ? "Removing…" : "Yes, Remove"}
          </button>
          <button type="button" onClick={() => setSure(false)} className={secondary}>
            Keep It
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setSure(true)} className={`${secondary} text-red-800 sm:w-fit`}>
          Remove from Calendar…
        </button>
      )}
      <p className="text-sm text-stone-600">To keep a record that a lesson was cancelled, mark it Cancelled instead.</p>
      <Result state={state} />
    </form>
  )
}
