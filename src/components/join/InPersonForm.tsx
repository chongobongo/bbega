"use client"

// In-Person Student Form - lesson length and plan, preferred days and times, about you,
// and a guardian for under-18s
// src\components\join\InPersonForm.tsx

import { startTransition, useActionState, useState } from "react"
import { sendInPersonRequest } from "@/app/(protected)/account/join/actions"
import type { InPersonPlan } from "@/db/schema"
import type { SkillLevel } from "@/lib/auth/roles"
import {
  DAYS,
  formatPrice,
  IN_PERSON_INCLUDES,
  IN_PERSON_PLAN_INFO,
  IN_PERSON_PLANS,
  IN_PERSON_POLICIES,
  IN_PERSON_PRICES,
  LESSON_MINUTES,
  type LessonMinutes,
} from "@/lib/plans"
import { AboutYouFields, area, choice, FieldError, fieldset, FormMessage, GuardianFields, legend, submit } from "./FormParts"

export function InPersonForm({ level }: { level: SkillLevel | null }) {
  const [state, action, pending] = useActionState(sendInPersonRequest, undefined)
  const [minutes, setMinutes] = useState<LessonMinutes>(30)
  const [plan, setPlan] = useState<InPersonPlan>("weekly")

  return (
    <form
      // Sent this way (not action=) so the answers stay filled in if something needs fixing
      onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        startTransition(() => action(data))
      }}
      className="flex flex-col gap-6"
    >
      <FormMessage state={state} />

      <fieldset className={fieldset}>
        <legend className={legend}>Lesson length</legend>
        <div className="grid grid-cols-3 gap-3">
          {LESSON_MINUTES.map((m) => (
            <label key={m} className={`${choice} items-center text-center`}>
              <input
                type="radio"
                name="minutes"
                value={m}
                checked={minutes === m}
                onChange={() => setMinutes(m)}
                className="sr-only"
              />
              <span className="text-2xl font-semibold">{m}</span>
              <span className="text-sm text-stone-600">minutes</span>
            </label>
          ))}
        </div>
        <FieldError state={state} name="minutes" />
      </fieldset>

      <fieldset className={fieldset}>
        <legend className={legend}>Plan</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {IN_PERSON_PLANS.map((p) => (
            <label key={p} className={choice}>
              <span className="flex items-center gap-3">
                <input
                  type="radio"
                  name="plan"
                  value={p}
                  checked={plan === p}
                  onChange={() => setPlan(p)}
                  className="size-5 accent-blue-600"
                />
                <span className="text-lg font-semibold">{IN_PERSON_PLAN_INFO[p].label}</span>
              </span>
              <span className="text-2xl font-semibold">{formatPrice(IN_PERSON_PRICES[p][minutes])}</span>
              <span className="text-sm text-stone-600">{IN_PERSON_PLAN_INFO[p].note}</span>
            </label>
          ))}
        </div>
        <FieldError state={state} name="plan" />
        <p className="text-stone-700">{IN_PERSON_INCLUDES}</p>
        <ul className="list-disc pl-6 text-sm text-stone-600">
          {IN_PERSON_POLICIES.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </fieldset>

      <fieldset className={fieldset} aria-describedby="preferredDays-error">
        <legend className={legend}>When suits you?</legend>
        <p className="text-stone-700">Bill will look for a regular time that works. Lessons are in Santa Cruz.</p>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((d) => (
            <label key={d} className={`${choice} min-w-16 items-center px-3 py-2`}>
              <input type="checkbox" name="days" value={d} className="sr-only" />
              <span className="font-medium">{d}</span>
            </label>
          ))}
        </div>
        <label className="flex flex-col gap-1">
          <span className="font-medium">Times that work</span>
          <span className="text-sm text-stone-600">For example: weekdays after 4pm, Saturday mornings.</span>
          <textarea name="preferredTimes" maxLength={300} className={area} />
        </label>
        <FieldError state={state} name="preferredDays" />
      </fieldset>

      <AboutYouFields state={state} level={level} />
      <GuardianFields state={state} />

      <div className="flex flex-col gap-2">
        <button type="submit" disabled={pending} className={submit}>
          {pending ? "Sending…" : "Send to Bill"}
        </button>
        <p className="text-sm text-stone-600">
          Nothing is charged now. Bill will contact you to set your lesson time and arrange payment.
        </p>
      </div>
    </form>
  )
}
