// Roles and levels - the access rules, in one place
// src\lib\auth\roles.ts
//
// Safe to use on the server and in the browser. The database enforces the same rules
// (see can_open_lesson in src/db/migrations/0009), so these checks are for showing the
// right pages and buttons; the database is what actually protects the data.

import type { AppRole, MembershipStatus, SkillLevel, StudentType } from "@/db/schema/enums"

export type { AppRole, MembershipStatus, SkillLevel, StudentType }

export const ROLES: AppRole[] = ["admin", "instructor", "moderator", "student", "free_member"]
export const STUDENT_TYPES: StudentType[] = ["online", "in_person"]
export const LEVELS: SkillLevel[] = ["beginner", "intermediate", "advanced"]
export const MEMBERSHIP_STATUSES: MembershipStatus[] = ["none", "active", "expired", "cancelled"]

export const STAFF_ROLES: AppRole[] = ["admin", "instructor", "moderator"]
export const STUDENT_ROLES: AppRole[] = ["student", "free_member"]

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: "Admin",
  instructor: "Instructor",
  moderator: "Moderator",
  student: "Student",
  free_member: "Free Member",
}

export const STUDENT_TYPE_LABELS: Record<StudentType, string> = {
  online: "Online Student",
  in_person: "In-Person Student",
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

export type AccessInfo = {
  role: AppRole
  studentType: StudentType | null
  level: SkillLevel | null
  membershipStatus: MembershipStatus
}

export const isStaff = (role: AppRole) => STAFF_ROLES.includes(role)

// What to call someone: "Online Student", "In-Person Student", "Free Member", "Admin"...
export function accountLabel(user: Pick<AccessInfo, "role" | "studentType">) {
  if (user.role === "student") return user.studentType ? STUDENT_TYPE_LABELS[user.studentType] : ROLE_LABELS.student
  return ROLE_LABELS[user.role]
}

// Staff, and students with an active membership, open every lesson at every level.
// The student's level is only a recommendation; it doesn't lock anything.
export function hasFullAccess(user: Pick<AccessInfo, "role" | "membershipStatus">) {
  return isStaff(user.role) || (user.role === "student" && user.membershipStatus === "active")
}

// Lesson 1 of each level is free for anyone signed in
export const isFreeLesson = (lesson: { number: number; part: number }) => lesson.number === 1 && lesson.part === 0

// Whether this person can open a lesson's content. The database enforces the same rule
// (can_open_lesson in migration 0009); this decides what the pages show.
export function canOpenLesson(user: Pick<AccessInfo, "role" | "membershipStatus">, lesson: { number: number; part: number }) {
  return hasFullAccess(user) || isFreeLesson(lesson)
}

// Where each role's "home" is: the logo, the Home link, the role badge and /home all go here.
// Signed-out visitors' home is the cover page at "/".
export function roleHomeHref(user: Pick<AccessInfo, "role">): string {
  switch (user.role) {
    case "admin":
      return "/admin"
    case "instructor":
      return "/instructor"
    case "moderator":
      return "/moderator"
    case "student":
    case "free_member":
      return "/account" // the student's personal dashboard
  }
}
