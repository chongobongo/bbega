"use client"

// Online Student Form - plan, time zone, about you, and a guardian for under-18s
// src\components\join\OnlineForm.tsx

import { startTransition, useActionState, useEffect, useRef } from "react"
import { sendOnlineRequest } from "@/app/(protected)/account/join/actions"
import type { SkillLevel } from "@/lib/auth/roles"
import { formatPrice, ONLINE_PLAN_INFO, ONLINE_PLANS } from "@/lib/plans"
import { AboutYouFields, choice, field, FieldError, fieldset, FormMessage, GuardianFields, legend, submit } from "./FormParts"

export function OnlineForm({ level }: { level: SkillLevel | null }) {
  const [state, action, pending] = useActionState(sendOnlineRequest, undefined)

  // Fill in the time zone from the browser; they can change it
  const timeZone = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (timeZone.current && !timeZone.current.value) {
      timeZone.current.value = Intl.DateTimeFormat().resolvedOptions().timeZone
    }
  }, [])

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
        <legend className={legend}>Your plan</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {ONLINE_PLANS.map((p) => {
            const info = ONLINE_PLAN_INFO[p]
            return (
              <label key={p} className={choice}>
                <span className="flex items-center gap-3">
                  <input type="radio" name="plan" value={p} defaultChecked={p === "monthly"} required className="size-5 accent-blue-600" />
                  <span className="text-lg font-semibold">{info.label}</span>
                </span>
                <span className="text-2xl font-semibold">
                  {formatPrice(info.price)} <span className="text-base font-normal text-stone-600">{info.per}</span>
                </span>
                <span className="text-sm text-stone-600">{info.note}</span>
              </label>
            )
          })}
        </div>
        <FieldError state={state} name="plan" />
        <label className="flex flex-col gap-1">
          <span className="font-medium">Your time zone</span>
          <span className="text-sm text-stone-600">So live streams show in your local time.</span>
          <input ref={timeZone} name="timeZone" maxLength={64} className={field} />
        </label>
      </fieldset>

      <AboutYouFields state={state} level={level} />
      <GuardianFields state={state} />

      <div className="flex flex-col gap-2">
        <button type="submit" disabled={pending} className={submit}>
          {pending ? "Sending…" : "Send to Bill"}
        </button>
        <p className="text-sm text-stone-600">
          Nothing is charged now. Bill will contact you to arrange payment, then open your lessons.
        </p>
      </div>
    </form>
  )
}
