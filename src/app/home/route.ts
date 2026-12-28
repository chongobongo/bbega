// Home - sends each signed-in person to their own home page
// src\app\home\route.ts
//
// Admins go to /admin, instructors to /instructor, moderators to /moderator, and members and
// trial members to their dashboard at /account (see roleHomeHref in src/lib/auth/roles.ts).
// src/proxy.ts sends signed-out visitors to sign in first, and signed-in visitors to "/" here.

import { redirect } from "next/navigation"
import { getAuthState } from "@/lib/auth/dal"
import { roleHomeHref } from "@/lib/auth/roles"

export async function GET() {
  const state = await getAuthState()
  if (state.status === "signed-out") redirect("/sign-in?next=/home")
  if (state.status === "no-profile") redirect("/account-problem")
  redirect(roleHomeHref(state.user))
}
