// Role Badge - shows the signed-in user's role next to the logo, and links to their area
// src\components\auth\RoleBadge.tsx
//
// Server Component that reads the sign-in cookie, so it must sit inside <Suspense>
// (SiteHeader does this). Shows nothing to signed-out visitors.
//
// Colours are set per role here rather than with shadcn theme colours, so each role is
// easy to tell apart and the badge works whether or not the theme is installed.

import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { getAuthState } from "@/lib/auth/dal"
import { accountLabel, roleHomeHref, type AppRole } from "@/lib/auth/roles"

const ROLE_COLOURS: Record<AppRole, string> = {
  admin: "bg-stone-900 text-white hover:bg-stone-700",
  instructor: "bg-blue-600 text-white hover:bg-blue-700",
  moderator: "bg-amber-400 text-stone-900 hover:bg-amber-300",
  student: "bg-green-600 text-white hover:bg-green-700",
  free_member: "bg-stone-200 text-stone-800 hover:bg-stone-300",
  developer: "bg-purple-700 text-white hover:bg-purple-800",
}

const DESTINATION_NAMES: Record<AppRole, string> = {
  admin: "the admin dashboard",
  instructor: "the instructor dashboard",
  moderator: "the moderator dashboard",
  student: "your dashboard",
  free_member: "your dashboard",
  developer: "the admin dashboard",
}

export async function RoleBadge() {
  let state
  try {
    state = await getAuthState()
  } catch {
    // A database hiccup shouldn't break the header on every page - just hide the badge
    return null
  }
  if (state.status !== "signed-in") return null

  const { role } = state.user
  const label = accountLabel(state.user)

  return (
    <Link
      href={roleHomeHref(state.user)}
      aria-label={`Signed in as ${label}. Go to ${DESTINATION_NAMES[role]}`}
      className="rounded-md focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      <Badge className={`border-transparent shadow-none ${ROLE_COLOURS[role]}`}>{label}</Badge>
    </Link>
  )
}
