// Join actions - send the Online or In-Person student form
// src\app\(protected)\account\join\actions.ts
//
// Checked here and by the database: a member can only send a request for themselves, only one
// can wait at a time, and only Bill can approve it (src/db/schema/applications.ts).

"use server"

import { redirect } from "next/navigation"
import { withRls } from "@/db"
import { studentApplications } from "@/db/schema"
import { readCommonFields, readDays, type FieldErrors } from "@/lib/applications"
import { getAuthState } from "@/lib/auth/dal"
import { hasFullAccess } from "@/lib/auth/roles"
import { IN_PERSON_PLANS, isLessonMinutes, ONLINE_PLANS } from "@/lib/plans"
import type { InPersonPlan, OnlinePlan } from "@/db/schema"

export type JoinState = { error?: string; fields?: FieldErrors } | undefined

const FIX_BELOW = "Please fix the highlighted answers below."

// Who may send a form: signed in, not already an active student, not staff, not a preview
async function sender() {
  const state = await getAuthState()
  if (state.status !== "signed-in") return { error: "Please sign in again." } as const
  const { user, claims } = state
  if (user.preview) return { error: "This is a preview, so the form wasn't sent. Stop previewing to send one for real." } as const
  if (user.role !== "student" && user.role !== "free_member") return { error: "Staff accounts don't need a student form." } as const
  if (hasFullAccess(user)) return { error: "You're already a student with every lesson open." } as const
  return { user, claims } as const
}

function savedOrError(error: unknown): JoinState {
  const code = (error as { code?: string; cause?: { code?: string } })?.cause?.code ?? (error as { code?: string })?.code
  if (code === "23505") return { error: "You already have a request waiting for Bill. He'll be in touch soon." }
  console.error("[join] Couldn't save the request.", error)
  return { error: "Something went wrong saving your request. Please try again." }
}

export async function sendOnlineRequest(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const who = await sender()
  if ("error" in who) return { error: who.error }

  const fields: FieldErrors = {}
  const plan = String(formData.get("plan") ?? "") as OnlinePlan
  if (!ONLINE_PLANS.includes(plan)) fields.plan = "Please pick monthly or yearly."
  const timeZone = String(formData.get("timeZone") ?? "").trim().slice(0, 64) || null
  const common = readCommonFields(formData, fields)
  if (Object.keys(fields).length) return { error: FIX_BELOW, fields }

  try {
    await withRls(who.claims, (tx) =>
      tx.insert(studentApplications).values({ studentId: who.user.id, kind: "online", onlinePlan: plan, timeZone, ...common }),
    )
  } catch (error) {
    return savedOrError(error)
  }
  redirect("/account/join?sent=1")
}

export async function sendInPersonRequest(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const who = await sender()
  if ("error" in who) return { error: who.error }

  const fields: FieldErrors = {}
  const plan = String(formData.get("plan") ?? "") as InPersonPlan
  if (!IN_PERSON_PLANS.includes(plan)) fields.plan = "Please pick a plan."
  const minutes = Number(formData.get("minutes"))
  if (!isLessonMinutes(minutes)) fields.minutes = "Please pick a lesson length."
  const preferredDays = readDays(formData)
  const preferredTimes = String(formData.get("preferredTimes") ?? "").trim().slice(0, 300) || null
  if (!preferredDays.length && !preferredTimes) fields.preferredDays = "Please tell Bill which days or times suit you."
  const common = readCommonFields(formData, fields)
  if (Object.keys(fields).length) return { error: FIX_BELOW, fields }

  try {
    await withRls(who.claims, (tx) =>
      tx.insert(studentApplications).values({
        studentId: who.user.id,
        kind: "in_person",
        inPersonPlan: plan,
        lessonMinutes: minutes,
        preferredDays,
        preferredTimes,
        ...common,
      }),
    )
  } catch (error) {
    return savedOrError(error)
  }
  redirect("/account/join?sent=1")
}
