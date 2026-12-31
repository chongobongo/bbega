"use client"

// Form Parts - the pieces both student forms share
// src\components\join\FormParts.tsx
//
// About you (level, experience, goals), the under-18 guardian questions, and the messages.

import { useState } from "react"
import type { JoinState } from "@/app/(protected)/account/join/actions"
import { LEVEL_LABELS, LEVELS, type SkillLevel } from "@/lib/auth/roles"

export const field = "h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-lg text-stone-900"
export const area = "min-h-28 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-lg text-stone-900"
export const fieldset = "flex flex-col gap-4 rounded-lg border border-stone-200 bg-white p-5 shadow-sm sm:p-6"
export const legend = "px-1 text-xl font-semibold"
export const submit =
  "flex h-12 cursor-pointer items-center justify-center rounded-lg bg-blue-600 px-8 text-lg text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-fit"

// A choice card: a radio or checkbox styled as a big tappable box
export const choice =
  "flex cursor-pointer flex-col gap-1 rounded-lg border border-stone-300 bg-white p-4 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50 has-[:checked]:ring-1 has-[:checked]:ring-blue-600 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-600"

export function FieldError({ state, name }: { state: JoinState; name: string }) {
  const message = state?.fields?.[name]
  if (!message) return null
  return (
    <p id={`${name}-error`} className="text-red-700">
      {message}
    </p>
  )
}

export function FormMessage({ state }: { state: JoinState }) {
  if (!state?.error) return null
  return (
    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-800">
      {state.error}
    </p>
  )
}

export function AboutYouFields({ state, level }: { state: JoinState; level: SkillLevel | null }) {
  return (
    <fieldset className={fieldset}>
      <legend className={legend}>About you</legend>
      <label className="flex flex-col gap-1">
        <span className="font-medium">Which level fits you?</span>
        <span className="text-sm text-stone-600">
          Just a starting point. You&apos;ll be able to open every level, and Bill can change it.
        </span>
        <select name="level" defaultValue={level ?? ""} className={field}>
          <option value="">Not sure yet</option>
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {LEVEL_LABELS[l]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-medium">Your playing so far</span>
        <span className="text-sm text-stone-600">How long you&apos;ve played, what you can play, any lessons before. Optional.</span>
        <textarea name="experience" maxLength={1000} className={area} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-medium">What would you like to learn?</span>
        <span className="text-sm text-stone-600">Songs, styles, players you love, goals. Optional.</span>
        <textarea name="goals" maxLength={1000} className={area} />
      </label>
    </fieldset>
  )
}

export function GuardianFields({ state }: { state: JoinState }) {
  const [isMinor, setIsMinor] = useState(false)
  return (
    <fieldset className={fieldset}>
      <legend className={legend}>Age</legend>
      <label className="flex items-center gap-3 text-lg">
        <input
          type="checkbox"
          name="isMinor"
          checked={isMinor}
          onChange={(e) => setIsMinor(e.target.checked)}
          className="size-6 accent-blue-600"
        />
        The student is 17 or under
      </label>
      {isMinor && (
        <div className="flex flex-col gap-4">
          <p className="text-stone-700">We&apos;ll need a parent or guardian&apos;s details.</p>
          <label className="flex flex-col gap-1">
            <span className="font-medium">Parent or guardian&apos;s name</span>
            <input name="guardianName" required maxLength={100} autoComplete="off" className={field} aria-describedby="guardianName-error" />
            <FieldError state={state} name="guardianName" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-medium">Their email</span>
            <input name="guardianEmail" type="email" required maxLength={200} autoComplete="off" className={field} aria-describedby="guardianEmail-error" />
            <FieldError state={state} name="guardianEmail" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-medium">Their phone</span>
            <span className="text-sm text-stone-600">Optional.</span>
            <input name="guardianPhone" type="tel" maxLength={40} autoComplete="off" className={field} />
          </label>
        </div>
      )}
    </fieldset>
  )
}
