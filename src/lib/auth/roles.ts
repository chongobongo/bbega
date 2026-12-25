// Roles and levels - the access rules, in one place
// src\lib\auth\roles.ts
//
// Safe to use on the server and in the browser. The database enforces the same rules
// (see can_access_level in src/db/migrations), so these checks are for showing the
// right pages and buttons; the database is what actually protects the data.

import type { AppRole, MembershipStatus, SkillLevel } from "@/db/schema/enums"

export type { AppRole, MembershipStatus, SkillLevel }

export const ROLES: AppRole[] = ["admin", "instructor", "moderator", "member", "trial"]
export const LEVELS: SkillLevel[] = ["beginner", "intermediate", "advanced"]
export const MEMBERSHIP_STATUSES: MembershipStatus[] = ["none", "active", "expired", "cancelled"]

export const STAFF_ROLES: AppRole[] = ["admin", "instructor", "moderator"]

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: "Admin",
  instructor: "Instructor",
  moderator: "Moderator",
  member: "Member",
  trial: "Trial",
}

export const LEVEL_LABELS: Record<SkillLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
}

export const MEMBERSHIP_LABELS: Record<MembershipStatus, string> = {
  none: "No membership",
  active: "Active",
  expired: "Expired",
  cancelled: "Cancelled",
}

const LEVEL_RANK: Record<SkillLevel, number> = { beginner: 1, intermediate: 2, advanced: 3 }

type AccessInfo = { role: AppRole; level: SkillLevel | null; membershipStatus: MembershipStatus }

export const isStaff = (role: AppRole) => STAFF_ROLES.includes(role)

// Staff open every level. Active members open their own level and every level below it.
export function canAccessLevel(user: AccessInfo, required: SkillLevel) {
  if (isStaff(user.role)) return true
  return (
    user.role === "member" &&
    user.membershipStatus === "active" &&
    user.level !== null &&
    LEVEL_RANK[user.level] >= LEVEL_RANK[required]
  )
}

// Where each role's "home" is - used by the role badge in the header
export function roleHomeHref(user: AccessInfo): string {
  switch (user.role) {
    case "admin":
      return "/admin"
    case "instructor":
      return "/instructor"
    case "moderator":
      return "/moderator"
    case "member":
      // Straight to their lessons when they're placed and active, otherwise their account
      return user.level && user.membershipStatus === "active" ? `/${user.level}` : "/account"
    case "trial":
      return "/tour"
  }
}
