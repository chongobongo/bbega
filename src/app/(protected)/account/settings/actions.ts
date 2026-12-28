"use server"

// Account Settings actions - change your own display name and password
// src\app\(protected)\account\settings\actions.ts
//
// Anyone signed in, for their own account only. Role, level, membership and email are changed
// by an admin (a database rule blocks everyone else from changing them).

import { eq } from "drizzle-orm"
import { refresh } from "next/cache"
import { withRls } from "@/db"
import { profiles } from "@/db/schema"
import { getAuthState } from "@/lib/auth/dal"
import { createClient } from "@/lib/supabase/server"

export type SettingsState = { ok: boolean; message: string } | null

export async function updateNameAction(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const state = await getAuthState()
  if (state.status !== "signed-in") return { ok: false, message: "Please sign in again." }
  const name = String(formData.get("displayName") ?? "").trim().replace(/\s+/g, " ")
  if (name.length > 60) return { ok: false, message: "Please keep your name to 60 characters or fewer." }

  await withRls(state.claims, (tx) =>
    tx
      .update(profiles)
      .set({ displayName: name || null })
      .where(eq(profiles.id, state.user.id)),
  )
  refresh()
  return { ok: true, message: name ? "Your name is saved." : "Your name was removed." }
}

export async function changePasswordAction(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const state = await getAuthState()
  if (state.status !== "signed-in") return { ok: false, message: "Please sign in again." }
  const password = String(formData.get("password") ?? "")
  const confirm = String(formData.get("confirm") ?? "")
  if (password.length < 8) return { ok: false, message: "Use at least 8 characters." }
  if (password !== confirm) return { ok: false, message: "The two passwords don't match." }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password })
  if (error) {
    switch (error.code) {
      case "same_password":
        return { ok: false, message: "That's your current password. Choose a new one." }
      case "weak_password":
        return { ok: false, message: "That password is too easy to guess. Try a longer one." }
      case "reauthentication_needed":
        return { ok: false, message: "For your security, sign out and sign in again, then change your password." }
      default:
        console.error("[settings] password change", error)
        return { ok: false, message: "Your password couldn't be changed. Please try again." }
    }
  }
  return { ok: true, message: "Your password is changed." }
}
