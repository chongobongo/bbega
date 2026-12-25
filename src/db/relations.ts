// Relations - how tables connect, for Drizzle's relational queries (db.query...)
// src\db\relations.ts

import { relations } from "drizzle-orm"
import { lessonHistory, lessonProgress, lessons, lessonVersions, lessonVideos, profiles } from "./schema"

export const profilesRelations = relations(profiles, ({ many }) => ({
  lessonProgress: many(lessonProgress),
}))

export const lessonsRelations = relations(lessons, ({ one, many }) => ({
  publishedVersion: one(lessonVersions, {
    fields: [lessons.publishedVersionId],
    references: [lessonVersions.id],
    relationName: "publishedVersion",
  }),
  draftVersion: one(lessonVersions, {
    fields: [lessons.draftVersionId],
    references: [lessonVersions.id],
    relationName: "draftVersion",
  }),
  versions: many(lessonVersions, { relationName: "versions" }),
  history: many(lessonHistory),
  progress: many(lessonProgress),
}))

export const lessonVersionsRelations = relations(lessonVersions, ({ one, many }) => ({
  lesson: one(lessons, { fields: [lessonVersions.lessonId], references: [lessons.id], relationName: "versions" }),
  videos: many(lessonVideos),
}))

export const lessonVideosRelations = relations(lessonVideos, ({ one }) => ({
  version: one(lessonVersions, { fields: [lessonVideos.versionId], references: [lessonVersions.id] }),
}))

export const lessonHistoryRelations = relations(lessonHistory, ({ one }) => ({
  lesson: one(lessons, { fields: [lessonHistory.lessonId], references: [lessons.id] }),
  actor: one(profiles, { fields: [lessonHistory.actorId], references: [profiles.id] }),
}))

export const lessonProgressRelations = relations(lessonProgress, ({ one }) => ({
  student: one(profiles, { fields: [lessonProgress.studentId], references: [profiles.id] }),
  lesson: one(lessons, { fields: [lessonProgress.lessonId], references: [lessons.id] }),
}))
