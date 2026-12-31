// Requests actions - Bill approves or declines a student form
// src\app\(protected)\admin\requests\actions.ts
//
// Approving makes the person a student in one step: role Student, the form's student type
// (online or in-person), the level Bill confirms, and an active membership.
// Checked twice: requireRole() here, and the database's own rules (admins only).

"use server"

import { and, eq } from "drizzle-orm"
import { refresh } from "next/cache"
import { withRls } from "@/db"
import { profiles, studentApplications } from "@/db/schema"
import { requireRole } from "@/lib/auth/dal"
import { LEVELS, type SkillLevel } from "@/lib/auth/roles"

export type ReviewState = { error?: string; done?: "approved" | "declined" } | undefined

class ReviewError extends Error {}

export async function reviewRequest(_prev: ReviewState, formData: FormData): Promise<ReviewState> {
  let user, claims
  try {
    ;({ user, claims } = await requireRole(["admin"]))
  } catch {
    return { error: "Only admins can approve requests." }
  }

  const id = String(formData.get("id") ?? "")
  const decision = String(formData.get("decision") ?? "")
  const note = String(formData.get("note") ?? "").trim().slice(0, 1000) || null
  const levelValue = String(formData.get("level") ?? "")
  const level = LEVELS.includes(levelValue as SkillLevel) ? (levelValue as SkillLevel) : null

  if (!id || (decision !== "approve" && decision !== "decline")) return { error: "Something in that form wasn't valid." }
  if (decision === "decline" && !note) return { error: "Please add a short note saying why. The person will see it." }

  try {
    await withRls(claims, async (tx) => {
      const [request] = await tx
        .select()
        .from(studentApplications)
        .where(and(eq(studentApplications.id, id), eq(studentApplications.status, "pending")))
        .for("update")
      if (!request) throw new ReviewError("This request was already decided, or it no longer exists.")

      if (decision === "approve") {
        const [person] = await tx.select({ role: profiles.role }).from(profiles).where(eq(profiles.id, request.studentId))
        if (!person) throw new ReviewError("That person's account no longer exists.")
        if (person.role !== "student" && person.role !== "free_member") {
          throw new ReviewError("That account is a staff account, so it can't become a student.")
        }
        await tx
          .update(profiles)
          .set({ role: "student", studentType: request.kind, level: level ?? request.level, membershipStatus: "active" })
          .where(eq(profiles.id, request.studentId))
      }

      await tx
        .update(studentApplications)
        .set({
          status: decision === "approve" ? "approved" : "declined",
          level: decision === "approve" ? (level ?? request.level) : request.level,
          decisionNote: note,
          reviewedBy: user.id,
          reviewedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(studentApplications.id, id))
    })
  } catch (error) {
    if (error instanceof ReviewError) return { error: error.message }
    console.error("[requests] Couldn't save the decision.", error)
    return { error: "Couldn't save. Please try again." }
  }

  refresh()
  return { done: decision === "approve" ? "approved" : "declined" }
}
