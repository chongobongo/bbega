"use server"

// Admin Server Actions
// src\app\(protected)\admin\actions.ts
//
// Checked twice: requireRole() here, and the database's own rules (only admins may change
// role, level or membership), so a forged request still can't change anything.

import { eq } from "drizzle-orm"
import { refresh } from "next/cache"
import { withRls } from "@/db"
import { profiles } from "@/db/schema"
import { requireRole } from "@/lib/auth/dal"
import { LEVELS, MEMBERSHIP_STATUSES, ROLES } from "@/lib/auth/roles"
import type { AppRole, MembershipStatus, SkillLevel } from "@/lib/auth/roles"

export type UpdateAccessState = { error?: string; saved?: boolean } | undefined

export async function updateUserAccess(_prev: UpdateAccessState, formData: FormData): Promise<UpdateAccessState> {
  let claims
  try {
    ;({ claims } = await requireRole(["admin"]))
  } catch {
    return { error: "Only admins can change access." }
  }

  const userId = String(formData.get("userId") ?? "")
  const role = String(formData.get("role") ?? "") as AppRole
  const levelValue = String(formData.get("level") ?? "")
  const membershipStatus = String(formData.get("membershipStatus") ?? "") as MembershipStatus

  // Accept only known values
  if (!userId || !ROLES.includes(role) || !MEMBERSHIP_STATUSES.includes(membershipStatus)) {
    return { error: "Something in that form wasn't valid." }
  }
  const level = levelValue === "" ? null : (levelValue as SkillLevel)
  if (level !== null && !LEVELS.includes(level)) return { error: "Unknown level." }

  try {
    const updated = await withRls(claims, (tx) =>
      tx
        .update(profiles)
        .set({ role, level, membershipStatus })
        .where(eq(profiles.id, userId))
        .returning({ id: profiles.id }),
    )
    if (updated.length === 0) return { error: "That user wasn't found." }
  } catch {
    return { error: "Couldn't save. Please try again." }
  }

  refresh()
  return { saved: true }
}
