// Students actions - Bill edits a student's name
// src\app\(protected)\admin\students\actions.ts
//
// Account type, student type, level and membership use the same form as the Users tab
// (updateUserAccess in ../actions.ts). Checked twice: requireRole() here, and the database's rules.

"use server"

import { and, eq, inArray } from "drizzle-orm"
import { refresh } from "next/cache"
import { withRls } from "@/db"
import { profiles } from "@/db/schema"
import { requireRole } from "@/lib/auth/dal"

export type RenameState = { error?: string; saved?: boolean } | undefined

export async function renameStudent(_prev: RenameState, formData: FormData): Promise<RenameState> {
  let claims
  try {
    ;({ claims } = await requireRole(["admin"]))
  } catch {
    return { error: "Only admins can change names." }
  }
  const id = String(formData.get("id") ?? "")
  const name = String(formData.get("displayName") ?? "").trim().slice(0, 60)
  try {
    const rows = await withRls(claims, (tx) =>
      tx
        .update(profiles)
        .set({ displayName: name || null, updatedAt: new Date() })
        .where(and(eq(profiles.id, id), inArray(profiles.role, ["student", "free_member"])))
        .returning({ id: profiles.id }),
    )
    if (!rows.length) return { error: "That student wasn't found." }
  } catch {
    return { error: "Couldn't save. Please try again." }
  }
  refresh()
  return { saved: true }
}
