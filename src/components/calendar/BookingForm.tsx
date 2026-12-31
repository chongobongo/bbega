"use client"

// Booking Form - add a lesson, event, live stream or closure to the calendar
// src\components\calendar\BookingForm.tsx
//
// The fields change with what's being added. Lessons and live streams can repeat weekly,
// either until Bill ends it or for a set number of weeks. Weeks on a closure are skipped.

import Link from "next/link"
import { startTransition, useActionState, useState } from "react"
import { addBooking } from "@/app/(protected)/admin/calendar/actions"
import { AUDIENCE_LABELS, CALENDAR_KINDS, KIND_COLOURS, KIND_LABELS, LENGTH_OPTIONS, formatLength, type CalendarKind } from "@/lib/calendar/kinds"

export type Person = { id: string; label: string }
export type Place = { id: string; name: string }

export const field = "h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-lg text-stone-900"
export const area = "min-h-24 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-lg text-stone-900"
const label = "flex flex-col gap-1"
const hint = "text-sm text-stone-600"

export function BookingForm({
  date,
  kind: initialKind,
  studentId,
  people,
  places,
}: {
  date: string
  kind: CalendarKind
  studentId?: string
  people: Person[]
  places: Place[]
}) {
  const [state, action, pending] = useActionState(addBooking, undefined)
  const [kind, setKind] = useState<CalendarKind>(initialKind)
  const [repeat, setRepeat] = useState<"once" | "weekly" | "weeks">(initialKind === "in_person" || initialKind === "online" ? "weekly" : "once")
  const lesson = kind === "in_person" || kind === "online"

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        startTransition(() => action(data))
      }}
      className="flex flex-col gap-6"
    >
      {state?.error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-800">
          {state.error}
        </p>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-lg font-semibold">What are you adding?</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {CALENDAR_KINDS.map((k) => (
            <label
              key={k}
              className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 has-[:checked]:ring-2 has-[:checked]:ring-blue-600 ${KIND_COLOURS[k].chip}`}
            >
              <input
                type="radio"
                name="kind"
                value={k}
                checked={kind === k}
                onChange={() => {
                  setKind(k)
                  setRepeat(k === "in_person" || k === "online" ? "weekly" : "once")
                }}
                className="accent-blue-600"
              />
              <span className="font-medium">{KIND_LABELS[k]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {kind === "closure" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={`${label} sm:col-span-2`}>
            <span className="font-medium">Title</span>
            <input name="title" defaultValue="Studio closed" maxLength={120} className={field} />
          </label>
          <label className={label}>
            <span className="font-medium">First closed day</span>
            <input type="date" name="fromDate" defaultValue={date} required className={field} />
          </label>
          <label className={label}>
            <span className="font-medium">Last closed day</span>
            <input type="date" name="toDate" defaultValue={date} required className={field} />
          </label>
          <label className={`${label} sm:col-span-2`}>
            <span className="font-medium">Note</span>
            <span className={hint}>Optional. Students see it, e.g. &quot;Holiday break, back January 5&quot;.</span>
            <textarea name="description" maxLength={1000} className={area} />
          </label>
          <label className="flex items-center gap-3 text-lg sm:col-span-2">
            <input type="checkbox" name="cancelLessons" defaultChecked className="size-6 accent-blue-600" />
            Cancel the lessons already booked on these days
          </label>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {lesson ? (
            <label className={`${label} sm:col-span-2`}>
              <span className="font-medium">Student</span>
              <select name="studentId" required defaultValue={studentId ?? ""} className={field}>
                <option value="" disabled>
                  Pick a student
                </option>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className={`${label} sm:col-span-2`}>
              <span className="font-medium">Title</span>
              <input name="title" required maxLength={120} className={field} placeholder={kind === "event" ? "Winter recital" : "Blues soloing live"} />
            </label>
          )}

          <label className={label}>
            <span className="font-medium">{repeat === "once" ? "Date" : "First date"}</span>
            <input type="date" name="date" defaultValue={date} required className={field} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>
              <span className="font-medium">Start time</span>
              <input type="time" name="time" defaultValue="16:00" step={300} required className={field} />
            </label>
            <label className={label}>
              <span className="font-medium">Length</span>
              <select name="minutes" defaultValue={lesson ? 30 : 60} className={field}>
                {LENGTH_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {formatLength(m)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {kind === "in_person" && (
            <label className={`${label} sm:col-span-2`}>
              <span className="font-medium">Where</span>
              {places.length ? (
                <select name="locationId" required defaultValue={places.length === 1 ? places[0].id : ""} className={field}>
                  <option value="" disabled>
                    Pick a location
                  </option>
                  {places.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-red-700">
                  Add a location first:{" "}
                  <Link href="/admin/calendar/locations" className="underline">
                    Locations
                  </Link>
                </span>
              )}
            </label>
          )}
          {kind === "event" && places.length > 0 && (
            <label className={`${label} sm:col-span-2`}>
              <span className="font-medium">Where</span>
              <select name="locationId" defaultValue="" className={field}>
                <option value="">Not at one of the locations</option>
                {places.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {(kind === "online" || kind === "live_stream") && (
            <label className={`${label} sm:col-span-2`}>
              <span className="font-medium">Meeting link</span>
              <span className={hint}>
                {kind === "online" ? "Zoom, Google Meet or FaceTime link. Optional; you can add it later." : "Optional for now; live streaming comes later."}
              </span>
              <input type="url" name="meetingUrl" maxLength={500} placeholder="https://" className={field} />
            </label>
          )}

          {!lesson && (
            <label className={`${label} sm:col-span-2`}>
              <span className="font-medium">Who can see it</span>
              <select name="audience" defaultValue={kind === "event" ? "public" : "students"} className={field}>
                {(["public", "members", "students"] as const).map((a) => (
                  <option key={a} value={a}>
                    {AUDIENCE_LABELS[a]}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className={`${label} sm:col-span-2`}>
            <span className="font-medium">{lesson ? "Note for the student" : "Description"}</span>
            <span className={hint}>Optional. {lesson ? "They see it on their schedule." : "Shown with it on the calendar."}</span>
            <textarea name="description" maxLength={1000} className={area} />
          </label>

          <fieldset className="flex flex-col gap-2 sm:col-span-2">
            <legend className="font-medium">Repeat</legend>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <label className="flex items-center gap-2 text-lg">
                <input type="radio" name="repeat" value="once" checked={repeat === "once"} onChange={() => setRepeat("once")} className="size-5 accent-blue-600" />
                Just once
              </label>
              <label className="flex items-center gap-2 text-lg">
                <input type="radio" name="repeat" value="weekly" checked={repeat === "weekly"} onChange={() => setRepeat("weekly")} className="size-5 accent-blue-600" />
                Every week until I end it
              </label>
              <label className="flex items-center gap-2 text-lg">
                <input type="radio" name="repeat" value="weeks" checked={repeat === "weeks"} onChange={() => setRepeat("weeks")} className="size-5 accent-blue-600" />
                Every week for
                <input
                  type="number"
                  name="weeks"
                  min={2}
                  max={52}
                  defaultValue={4}
                  disabled={repeat !== "weeks"}
                  aria-label="Number of weeks"
                  className="h-10 w-20 rounded-lg border border-stone-300 bg-white px-2 text-lg disabled:opacity-50"
                />
                weeks
              </label>
            </div>
            {repeat !== "once" && <p className={hint}>Weeks when the studio is closed are skipped.</p>}
          </fieldset>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="submit"
          disabled={pending}
          className="flex h-12 cursor-pointer items-center justify-center rounded-lg bg-blue-600 px-8 text-lg text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add to Calendar"}
        </button>
        <Link href="/admin/calendar" className="flex h-12 items-center justify-center rounded-lg border border-stone-300 bg-white px-6 text-lg hover:bg-stone-50">
          Cancel
        </Link>
      </div>
    </form>
  )
}
