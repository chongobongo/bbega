"use client"

// Location Form - add a place lessons happen, or change one
// src\components\calendar\LocationForm.tsx
//
// A location in use can't be deleted, only switched off, so past lessons keep their place.

import { useActionState } from "react"
import { saveLocation } from "@/app/(protected)/admin/calendar/actions"
import { area, field } from "./BookingForm"

type LocationFields = { id: string; name: string; address: string | null; notes: string | null; active: boolean }

export function LocationForm({ location }: { location?: LocationFields }) {
  const [state, action, pending] = useActionState(saveLocation, undefined)
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      {location && <input type="hidden" name="id" value={location.id} />}
      <label className="flex flex-col gap-1">
        <span className="font-medium">Name</span>
        <input name="name" defaultValue={location?.name} required maxLength={100} placeholder="Bill's studio" className={field} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-medium">Address</span>
        <input name="address" defaultValue={location?.address ?? ""} maxLength={300} className={field} />
      </label>
      <label className="flex flex-col gap-1 sm:col-span-2">
        <span className="font-medium">Notes for students</span>
        <span className="text-sm text-stone-600">Parking, which door, buzzer. Shown only to students booked here.</span>
        <textarea name="notes" defaultValue={location?.notes ?? ""} maxLength={1000} className={area} />
      </label>
      {location && (
        <label className="flex items-center gap-3 sm:col-span-2">
          <input type="checkbox" name="active" defaultChecked={location.active} className="size-5 accent-blue-600" />
          In use (switch off to hide it from new bookings)
        </label>
      )}
      <div className="flex flex-col gap-2 sm:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="flex h-11 cursor-pointer items-center justify-center rounded-lg bg-blue-600 px-5 text-white hover:bg-blue-700 disabled:opacity-60 sm:w-fit"
        >
          {pending ? "Saving…" : location ? "Save" : "Add Location"}
        </button>
        {state?.error && (
          <p role="alert" className="text-red-700">
            {state.error}
          </p>
        )}
        {state?.message && (
          <p role="status" className="text-green-800">
            {state.message}
          </p>
        )}
      </div>
    </form>
  )
}
