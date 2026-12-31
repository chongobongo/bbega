// Student requests - reading and checking what the Online and In-Person forms send
// src\lib\applications.ts
//
// Server-only. Every query runs inside withRls, so members only ever see their own requests
// and admins see all of them (the rules are in src/db/schema/applications.ts).

import "server-only"
import { count, desc, eq, ne } from "drizzle-orm"
import type { Transaction } from "@/db"
import { profiles, studentApplications, type StudentApplication } from "@/db/schema"
import { LEVELS, type SkillLevel } from "@/lib/auth/roles"
import { DAYS, IN_PERSON_PLAN_INFO, IN_PERSON_PRICES, isLessonMinutes, ONLINE_PLAN_INFO, formatPrice } from "@/lib/plans"

export type RequestWithPerson = StudentApplication & { name: string | null; email: string }

// The newest request this person sent, if any
export async function getMyLatestRequest(tx: Transaction, userId: string): Promise<StudentApplication | null> {
  const [row] = await tx
    .select()
    .from(studentApplications)
    .where(eq(studentApplications.studentId, userId))
    .orderBy(desc(studentApplications.createdAt))
    .limit(1)
  return row ?? null
}

// Admins: waiting requests (oldest first) or decided ones (newest first)
export async function listRequests(tx: Transaction, which: "pending" | "decided", limit = 50): Promise<RequestWithPerson[]> {
  const rows = await tx
    .select({ request: studentApplications, name: profiles.displayName, email: profiles.email })
    .from(studentApplications)
    .innerJoin(profiles, eq(profiles.id, studentApplications.studentId))
    .where(which === "pending" ? eq(studentApplications.status, "pending") : ne(studentApplications.status, "pending"))
    .orderBy(which === "pending" ? studentApplications.createdAt : desc(studentApplications.reviewedAt))
    .limit(limit)
  return rows.map((r) => ({ ...r.request, name: r.name, email: r.email }))
}

export async function countPendingRequests(tx: Transaction): Promise<number> {
  const [row] = await tx.select({ n: count() }).from(studentApplications).where(eq(studentApplications.status, "pending"))
  return row?.n ?? 0
}

// "Online · Monthly ($24.99 a month)" or "In-person · 45 min · 4-lesson pack ($220)"
export function describePlan(r: Pick<StudentApplication, "kind" | "onlinePlan" | "inPersonPlan" | "lessonMinutes">): string {
  if (r.kind === "online" && r.onlinePlan) {
    const p = ONLINE_PLAN_INFO[r.onlinePlan]
    return `Online · ${p.label} (${formatPrice(p.price)} ${p.per})`
  }
  if (r.kind === "in_person" && r.inPersonPlan && r.lessonMinutes && isLessonMinutes(r.lessonMinutes)) {
    const price = IN_PERSON_PRICES[r.inPersonPlan][r.lessonMinutes]
    return `In-person · ${r.lessonMinutes} min · ${IN_PERSON_PLAN_INFO[r.inPersonPlan].label} (${formatPrice(price)})`
  }
  return r.kind === "online" ? "Online" : "In-person"
}

// ---------- Checking what a form sent ----------

export type FieldErrors = Record<string, string>

const text = (formData: FormData, name: string, max: number) => String(formData.get(name) ?? "").trim().slice(0, max)
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// The parts both forms share: level, experience, goals and the guardian for under-18s
export function readCommonFields(formData: FormData, errors: FieldErrors) {
  const levelValue = text(formData, "level", 20)
  const level = LEVELS.includes(levelValue as SkillLevel) ? (levelValue as SkillLevel) : null
  const isMinor = formData.get("isMinor") === "on"
  const guardianName = text(formData, "guardianName", 100) || null
  const guardianEmail = text(formData, "guardianEmail", 200) || null
  const guardianPhone = text(formData, "guardianPhone", 40) || null

  if (isMinor) {
    if (!guardianName) errors.guardianName = "Please add a parent or guardian's name."
    if (!guardianEmail) errors.guardianEmail = "Please add a parent or guardian's email."
    else if (!EMAIL.test(guardianEmail)) errors.guardianEmail = "That email doesn't look right."
  }

  return {
    level,
    experience: text(formData, "experience", 1000) || null,
    goals: text(formData, "goals", 1000) || null,
    isMinor,
    guardianName: isMinor ? guardianName : null,
    guardianEmail: isMinor ? guardianEmail : null,
    guardianPhone: isMinor ? guardianPhone : null,
  }
}

export function readDays(formData: FormData): string[] {
  const picked = formData.getAll("days").map(String)
  return DAYS.filter((d) => picked.includes(d))
}
