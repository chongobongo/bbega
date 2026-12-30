// Lessons - video lessons for each level, with drafts, history and student progress
// src\db\schema\lessons.ts
//
// How the tables fit together:
//   lessons          one row per lesson "slot": its place in a level's list and its status
//   lesson_versions  the content (title, notes, tab...). A lesson has a published version and,
//                    while Bill is editing, a draft version. Publishing swaps the draft in.
//   lesson_videos    the main video and extra videos of one version
//   lesson_history   every publish, unpublish, replace, restore and delete
//   lesson_progress  which lessons each student has completed
//
// Numbering: lesson 5 is number 5, part 0. Lesson 5.10 is number 5, part 10.
// Stored as two whole numbers so 5.9 -> 5.10 -> 5.11 -> 6 always sort correctly.
//
// Security rules: admins do everything. Students see only published lessons at levels
// they can open (can_access_level), and only their own progress.

import { sql } from "drizzle-orm"
import {
  check,
  index,
  integer,
  pgPolicy,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core"
import { authenticatedRole, authUid } from "drizzle-orm/supabase"
import { lessonAction, lessonStatus, lessonVideoKind, lessonVideoStatus, skillLevel } from "./enums"
import { profiles } from "./profiles"

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}

const adminOnly = sql`public.is_admin()`

// ---------- lessons ------------------------------------------------------

export const lessons = pgTable(
  "lessons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Where the lesson sits. Set when it's first published; null for drafts never published.
    level: skillLevel("level"),
    number: integer("number"),
    part: integer("part"),
    status: lessonStatus("status").notNull().default("draft"),
    publishedVersionId: uuid("published_version_id").references((): AnyPgColumn => lessonVersions.id, {
      onDelete: "set null",
    }),
    draftVersionId: uuid("draft_version_id").references((): AnyPgColumn => lessonVersions.id, {
      onDelete: "set null",
    }),
    unpublishNote: text("unpublish_note"),
    createdBy: uuid("created_by").references(() => profiles.id, { onDelete: "set null" }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    check("lessons_number_positive", sql`${t.number} is null or ${t.number} >= 1`),
    check("lessons_part_not_negative", sql`${t.part} is null or ${t.part} >= 0`),
    // Only one live or reserved lesson per level and number (drafts and the Repository don't count)
    uniqueIndex("lessons_live_number_unique")
      .on(t.level, t.number, t.part)
      .where(sql`${t.status} in ('published', 'unpublished')`),
    pgPolicy("Admins manage lessons", { for: "all", to: authenticatedRole, using: adminOnly, withCheck: adminOnly }),
    // Everyone signed in sees the published list; the content is locked below (migration 0009)
    pgPolicy("Signed-in users read published lessons", {
      for: "select",
      to: authenticatedRole,
      using: sql`${t.status} = 'published'`,
    }),
  ],
).enableRLS()

// ---------- lesson_versions ----------------------------------------------

export const lessonVersions = pgTable(
  "lesson_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    lessonId: uuid("lesson_id")
      .notNull()
      .references((): AnyPgColumn => lessons.id, { onDelete: "cascade" }),
    level: skillLevel("level").notNull().default("beginner"),
    number: integer("number"),
    part: integer("part").notNull().default(0),
    title: text("title").notNull().default(""),
    description: text("description").notNull().default(""),
    notes: text("notes").notNull().default(""), // Markdown
    tabTex: text("tab_tex"), // alphaTex; tab file uploads come later
    coverPath: text("cover_path"), // Supabase Storage path; comes later
    ...timestamps,
  },
  (t) => [
    index("lesson_versions_lesson_idx").on(t.lessonId),
    pgPolicy("Admins manage lesson versions", { for: "all", to: authenticatedRole, using: adminOnly, withCheck: adminOnly }),
    // The content: staff and active students open every lesson; anyone signed in opens Lesson 1
    pgPolicy("Students read published versions they can open", {
      for: "select",
      to: authenticatedRole,
      using: sql`exists (select 1 from public.lessons l where l.published_version_id = ${t.id} and l.status = 'published' and public.can_open_lesson(l.number, l.part))`,
    }),
  ],
).enableRLS()

// ---------- lesson_videos ------------------------------------------------

export const lessonVideos = pgTable(
  "lesson_videos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    versionId: uuid("version_id")
      .notNull()
      .references(() => lessonVersions.id, { onDelete: "cascade" }),
    kind: lessonVideoKind("kind").notNull(),
    title: text("title").notNull().default(""),
    position: integer("position").notNull().default(0),
    tabTex: text("tab_tex"), // extra videos can have their own tab
    // Filled in by the video service (src/lib/video). provider is "mux" today.
    provider: text("provider"),
    providerUploadId: text("provider_upload_id"), // the upload in progress
    providerAssetId: text("provider_asset_id"), // the stored video
    playbackId: text("playback_id"), // used for private playback links
    status: lessonVideoStatus("status").notNull().default("empty"),
    errorMessage: text("error_message"),
    durationSeconds: integer("duration_seconds"),
    aspectRatio: text("aspect_ratio"), // e.g. "16:9", read from the video
    coverTimeSeconds: integer("cover_time_seconds"), // which moment is the cover image
    source: text("source"), // "recording" (made in the dashboard recorder) or "upload"; null for older videos
    ...timestamps,
  },
  (t) => [
    index("lesson_videos_version_idx").on(t.versionId),
    index("lesson_videos_upload_idx").on(t.providerUploadId),
    index("lesson_videos_asset_idx").on(t.providerAssetId),
    pgPolicy("Admins manage lesson videos", { for: "all", to: authenticatedRole, using: adminOnly, withCheck: adminOnly }),
    pgPolicy("Students read videos of published versions", {
      for: "select",
      to: authenticatedRole,
      using: sql`exists (select 1 from public.lesson_versions v where v.id = ${t.versionId})`,
    }),
  ],
).enableRLS()

// ---------- lesson_history -----------------------------------------------

export const lessonHistory = pgTable(
  "lesson_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Kept after a lesson is deleted, so the label records what it was
    lessonId: uuid("lesson_id").references(() => lessons.id, { onDelete: "set null" }),
    lessonLabel: text("lesson_label").notNull(),
    action: lessonAction("action").notNull(),
    note: text("note"),
    actorId: uuid("actor_id").references(() => profiles.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("lesson_history_lesson_idx").on(t.lessonId),
    pgPolicy("Admins manage lesson history", { for: "all", to: authenticatedRole, using: adminOnly, withCheck: adminOnly }),
  ],
).enableRLS()

// ---------- lesson_progress ----------------------------------------------

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    studentId: uuid("student_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.studentId, t.lessonId] }),
    pgPolicy("Students read their own progress", {
      for: "select",
      to: authenticatedRole,
      using: sql`${t.studentId} = ${authUid} or public.is_staff()`,
    }),
    pgPolicy("Students record their own progress", {
      for: "insert",
      to: authenticatedRole,
      withCheck: sql`${t.studentId} = ${authUid} and exists (select 1 from public.lessons l where l.id = ${t.lessonId} and l.status = 'published' and public.can_open_lesson(l.number, l.part))`,
    }),
    pgPolicy("Students clear their own progress", {
      for: "delete",
      to: authenticatedRole,
      using: sql`${t.studentId} = ${authUid}`,
    }),
    pgPolicy("Admins manage progress", { for: "all", to: authenticatedRole, using: adminOnly, withCheck: adminOnly }),
  ],
).enableRLS()

export type Lesson = typeof lessons.$inferSelect
export type LessonVersion = typeof lessonVersions.$inferSelect
export type LessonVideo = typeof lessonVideos.$inferSelect
