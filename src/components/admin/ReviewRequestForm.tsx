"use client"

// Review Request Form - Approve or Decline one student form
// src\components\admin\ReviewRequestForm.tsx
//
// Approve: confirm the recommended level, add an optional note. Decline: the note is required,
// and the person sees it on their dashboard.

import { useActionState, useState } from "react"
import { reviewRequest } from "@/app/(protected)/admin/requests/actions"
import { LEVEL_LABELS, LEVELS, type SkillLevel } from "@/lib/auth/roles"

const field = "h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-stone-900"

export function ReviewRequestForm({ id, level, kindLabel }: { id: string; level: SkillLevel | null; kindLabel: string }) {
  const [state, action, pending] = useActionState(reviewRequest, undefined)
  const [declining, setDeclining] = useState(false)

  return (
    <form action={action} className="flex flex-col gap-3 border-t border-stone-200 pt-4">
      <input type="hidden" name="id" value={id} />
      {!declining && (
        <label className="flex flex-col gap-1 text-sm text-stone-700 sm:max-w-xs">
          Recommended level
          <select name="level" defaultValue={level ?? ""} className={field}>
            <option value="">None yet</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {LEVEL_LABELS[l]}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="flex flex-col gap-1 text-sm text-stone-700">
        {declining ? "Why? They'll see this note." : "Note (optional)"}
        <textarea name="note" maxLength={1000} required={declining} className="min-h-20 rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900" />
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        {declining ? (
          <>
            <button
              type="submit"
              name="decision"
              value="decline"
              disabled={pending}
              className="h-11 cursor-pointer rounded-lg bg-red-700 px-5 text-white hover:bg-red-800 disabled:opacity-60"
            >
              {pending ? "Saving…" : "Decline Request"}
            </button>
            <button type="button" onClick={() => setDeclining(false)} className="h-11 cursor-pointer rounded-lg border border-stone-300 bg-white px-5 hover:bg-stone-50">
              Back
            </button>
          </>
        ) : (
          <>
            <button
              type="submit"
              name="decision"
              value="approve"
              disabled={pending}
              className="h-11 cursor-pointer rounded-lg bg-green-700 px-5 text-white hover:bg-green-800 disabled:opacity-60"
            >
              {pending ? "Saving…" : `Approve as ${kindLabel}`}
            </button>
            <button type="button" onClick={() => setDeclining(true)} className="h-11 cursor-pointer rounded-lg border border-stone-300 bg-white px-5 hover:bg-stone-50">
              Decline…
            </button>
          </>
        )}
      </div>
      <p className="text-sm text-stone-600">Approve once payment is arranged. Their lessons open right away.</p>
      {state?.error && (
        <p role="alert" className="text-red-700">
          {state.error}
        </p>
      )}
    </form>
  )
}
