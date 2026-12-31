// Plans and prices - DRAFT, shown on the student forms
// src\lib\plans.ts
//
// These are the draft prices from the notes (Santa Cruz market). In step 4 they move into an
// admin-editable Plans and Prices list in the database; until then, change them here.
// Nothing is charged yet: Bill arranges payment himself before approving a request.

import type { InPersonPlan, OnlinePlan } from "@/db/schema"

export const ONLINE_PLANS: OnlinePlan[] = ["monthly", "yearly"]
export const IN_PERSON_PLANS: InPersonPlan[] = ["single", "pack_4", "pack_10", "weekly"]
export const LESSON_MINUTES = [30, 45, 60] as const
export type LessonMinutes = (typeof LESSON_MINUTES)[number]

export const ONLINE_PLAN_INFO: Record<OnlinePlan, { label: string; price: number; per: string; note: string }> = {
  monthly: { label: "Monthly", price: 24.99, per: "a month", note: "Cancel any time." },
  yearly: { label: "Yearly", price: 199, per: "a year", note: "About 2 months free." },
}

export const IN_PERSON_PLAN_INFO: Record<InPersonPlan, { label: string; note: string }> = {
  single: { label: "Single lesson", note: "Pay as you go." },
  pack_4: { label: "4-lesson pack", note: "Use within 6 weeks." },
  pack_10: { label: "10-lesson pack", note: "Use within 16 weeks." },
  weekly: { label: "Weekly plan", note: "Same time each week, billed every 4 weeks." },
}

// Price of each in-person plan, by lesson length in minutes
export const IN_PERSON_PRICES: Record<InPersonPlan, Record<LessonMinutes, number>> = {
  single: { 30: 45, 45: 60, 60: 75 },
  pack_4: { 30: 160, 45: 220, 60: 280 },
  pack_10: { 30: 380, 45: 520, 60: 650 },
  weekly: { 30: 150, 45: 205, 60: 260 },
}

export const IN_PERSON_INCLUDES =
  "Every in-person option includes your filmed lessons and the full online lesson library while it's active."

export const IN_PERSON_POLICIES = [
  "24-hour notice to cancel or move a lesson.",
  "One free make-up lesson a month on the weekly plan.",
  "10% off for brothers and sisters.",
]

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const

export const formatPrice = (amount: number) =>
  amount.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: amount % 1 ? 2 : 0 })

export const isLessonMinutes = (value: number): value is LessonMinutes => (LESSON_MINUTES as readonly number[]).includes(value)
