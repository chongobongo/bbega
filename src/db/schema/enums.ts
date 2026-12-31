// Enums - fixed lists of values the database accepts
// src\db\schema\enums.ts

import { pgEnum } from "drizzle-orm/pg-core"

// Accounts: staff (admin, instructor, moderator), paying students, and free members who
// signed up but haven't joined yet. Renamed from "member" and "trial" in migration 0009.
// "developer" (migration 0011) sees everything, can preview any account type, and is hidden from
// the app's menus and lists. It can only be set in the database.
export const appRole = pgEnum("app_role", ["admin", "instructor", "moderator", "student", "free_member", "developer"])
// A student learns online (video lessons) or in person (lessons with Bill, filmed for them)
export const studentType = pgEnum("student_type", ["online", "in_person"])
export const skillLevel = pgEnum("skill_level", ["beginner", "intermediate", "advanced"])
export const membershipStatus = pgEnum("membership_status", ["none", "active", "expired", "cancelled"])

export type AppRole = (typeof appRole.enumValues)[number]
export type StudentType = (typeof studentType.enumValues)[number]
export type SkillLevel = (typeof skillLevel.enumValues)[number]
export type MembershipStatus = (typeof membershipStatus.enumValues)[number]

// Lessons
//   draft       - never published; only admins see it
//   published   - live in its level's Lesson List
//   unpublished - hidden from students, keeps its number reserved
//   repository  - replaced by another lesson; kept until an admin deletes it
export const lessonStatus = pgEnum("lesson_status", ["draft", "published", "unpublished", "repository"])
export const lessonVideoKind = pgEnum("lesson_video_kind", ["main", "extra"])
export const lessonVideoStatus = pgEnum("lesson_video_status", ["empty", "uploading", "processing", "ready", "error"])
export const lessonAction = pgEnum("lesson_action", [
  "created",
  "published",
  "unpublished",
  "republished",
  "replaced",
  "restored",
  "draft_discarded",
  "deleted",
])

export type LessonStatus = (typeof lessonStatus.enumValues)[number]
export type LessonVideoKind = (typeof lessonVideoKind.enumValues)[number]
export type LessonVideoStatus = (typeof lessonVideoStatus.enumValues)[number]
export type LessonAction = (typeof lessonAction.enumValues)[number]

// Student requests (the Online and In-Person student forms)
//   pending  - waiting for Bill
//   approved - Bill made them a student
//   declined - Bill said no, with a note
export const applicationStatus = pgEnum("application_status", ["pending", "approved", "declined"])
export const onlinePlan = pgEnum("online_plan", ["monthly", "yearly"])
export const inPersonPlan = pgEnum("in_person_plan", ["single", "pack_4", "pack_10", "weekly"])

export type ApplicationStatus = (typeof applicationStatus.enumValues)[number]
export type OnlinePlan = (typeof onlinePlan.enumValues)[number]
export type InPersonPlan = (typeof inPersonPlan.enumValues)[number]

// Calendar
//   in_person   - a one-on-one lesson at one of Bill's locations
//   online      - a one-on-one video-call lesson
//   event       - a recital, workshop or jam night
//   live_stream - a group lesson streamed online
//   closure     - days the studio is closed (all day)
export const calendarKind = pgEnum("calendar_kind", ["in_person", "online", "event", "live_stream", "closure"])
// Who sees an item: only the student it's for (lessons), anyone (shown on the tour too),
// anyone signed in, or students with an active membership
export const calendarAudience = pgEnum("calendar_audience", ["private", "public", "members", "students"])
// What happened: still to come, attended, cancelled, or a no-show
export const calendarStatus = pgEnum("calendar_status", ["scheduled", "attended", "cancelled", "no_show"])

export type CalendarKind = (typeof calendarKind.enumValues)[number]
export type CalendarAudience = (typeof calendarAudience.enumValues)[number]
export type CalendarStatus = (typeof calendarStatus.enumValues)[number]
