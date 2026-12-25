// Enums - fixed lists of values the database accepts
// src\db\schema\enums.ts

import { pgEnum } from "drizzle-orm/pg-core"

export const appRole = pgEnum("app_role", ["admin", "instructor", "moderator", "member", "trial"])
export const skillLevel = pgEnum("skill_level", ["beginner", "intermediate", "advanced"])
export const membershipStatus = pgEnum("membership_status", ["none", "active", "expired", "cancelled"])

export type AppRole = (typeof appRole.enumValues)[number]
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
