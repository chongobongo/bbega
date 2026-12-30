// Preview Actions - lets a developer see the site as another account type
// src\lib\auth\preview-actions.ts
//
// Only a developer may preview, and only what's shown changes (see getAuthState in dal.ts).
// The choice lives in a cookie for this browser session; "Stop" clears it.

"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { getAuthState, PREVIEW_COOKIE } from "./dal"
import { isPreview, previewAccess, roleHomeHref } from "./roles"

export async function setPreview(formData: FormData) {
  const state = await getAuthState()
  if (state.status !== "signed-in" || !state.user.isDeveloper) throw new Error("You don't have permission to do that.")

  const value = String(formData.get("preview") ?? "")
  const jar = await cookies()

  if (!isPreview(value)) {
    jar.delete(PREVIEW_COOKIE)
    redirect("/admin")
  }

  jar.set(PREVIEW_COOKIE, value, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" })
  redirect(roleHomeHref(previewAccess(value)))
}
