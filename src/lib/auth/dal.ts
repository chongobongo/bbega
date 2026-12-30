// Data Access Layer - the one place the server reads who is signed in
// src\lib\auth\dal.ts
//
// Server-only. Every protected page and every Server Action checks the user through here,
// never through anything the browser sends.
//
// Supabase handles sign-in; Drizzle (src/db) reads the database, running as the signed-in
// user so the database's security rules apply.
//
// With Cache Components on, anything that calls these must sit inside a <Suspense> boundary.

import "server-only"
import { eq } from "drizzle-orm"
import { io } from "next/cache"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"
import { withRls, type SessionClaims } from "@/db"
import { profiles } from "@/db/schema"
import { createClient } from "@/lib/supabase/server"
import { hasRole, isPreview, previewAccess, type AppRole, type MembershipStatus, type Preview, type SkillLevel, type StudentType } from "./roles"

export type CurrentUser = {
  id: string
  email: string
  displayName: string | null
  role: AppRole
  studentType: StudentType | null
  level: SkillLevel | null // the recommended level
  membershipStatus: MembershipStatus
  // Developers only: isDeveloper stays true while previewing, and preview says as whom.
  // While previewing, role, studentType and membershipStatus are the previewed account's.
  isDeveloper: boolean
  preview: Preview | null
}

export const PREVIEW_COOKIE = "bbega-preview"

// The verified sign-in token, or null when signed out.
// getClaims() checks the token's signature - never trust getSession() on the server.
export const getSessionClaims = cache(async (): Promise<SessionClaims | null> => {
  // getClaims() checks the token's expiry against the current time. io() tells Next.js
  // to do this at request time, never while prerendering (Cache Components requirement).
  await io()
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const claims = data?.claims
  return claims?.sub ? (claims as SessionClaims) : null
})

// Where the visitor stands:
//   signed-out  - no valid sign-in
//   no-profile  - signed in, but their profile row is missing (e.g. they signed up before
//                 the database was set up). Must not be treated as signed out, or the
//                 sign-in page and the account page would redirect to each other forever.
//   signed-in   - signed in with a profile
export type AuthState =
  | { status: "signed-out" }
  | { status: "no-profile"; claims: SessionClaims }
  | { status: "signed-in"; claims: SessionClaims; user: CurrentUser }

// cache() means a page that asks several times only looks the user up once per request
export const getAuthState = cache(async (): Promise<AuthState> => {
  const claims = await getSessionClaims()
  if (!claims) return { status: "signed-out" }

  let profile
  try {
    ;[profile] = await withRls(claims, (tx) =>
      tx.select().from(profiles).where(eq(profiles.id, claims.sub)).limit(1),
    )
  } catch (error) {
    console.error("[auth] Couldn't read the profile from the database. Check DATABASE_URL.", error)
    throw error
  }

  if (!profile) {
    console.error(`[auth] Signed in as ${claims.sub}, but there's no row in public.profiles for this user.`)
    return { status: "no-profile", claims }
  }

  const user: CurrentUser = {
    id: profile.id,
    email: profile.email,
    displayName: profile.displayName,
    role: profile.role,
    studentType: profile.studentType,
    level: profile.level,
    membershipStatus: profile.membershipStatus,
    isDeveloper: profile.role === "developer",
    preview: null,
  }

  // A developer previewing another account type sees the pages as that account would
  if (user.isDeveloper) {
    const preview = (await cookies()).get(PREVIEW_COOKIE)?.value
    if (isPreview(preview)) {
      Object.assign(user, previewAccess(preview), { preview })
      if (user.role === "student" && !user.level) user.level = "beginner"
    }
  }

  return { status: "signed-in", claims, user }
})

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const state = await getAuthState()
  return state.status === "signed-in" ? state.user : null
}

// Use in protected pages: sends signed-out visitors to sign in, then back here
export async function requireUser(returnTo: string): Promise<CurrentUser> {
  const state = await getAuthState()
  if (state.status === "signed-out") redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`)
  if (state.status === "no-profile") redirect("/account-problem")
  return state.user
}

// Use in Server Actions that only certain roles may run.
// Returns the user and their token, so the action can query the database as them.
export async function requireRole(roles: AppRole[]): Promise<{ user: CurrentUser; claims: SessionClaims }> {
  const state = await getAuthState()
  if (state.status !== "signed-in" || !hasRole(state.user.role, roles)) {
    throw new Error("You don't have permission to do that.")
  }
  return { user: state.user, claims: state.claims }
}
