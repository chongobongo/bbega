// Relations - how tables connect, for Drizzle's relational queries (db.query...)
// src\db\relations.ts
//
// Profiles is the only table so far, and its one link (to Supabase's auth.users)
// is a database foreign key, not something we query through Drizzle.
// As tables are added, define their relations here, for example:
//
//   export const profilesRelations = relations(profiles, ({ many }) => ({
//     notes: many(notes),
//   }))
//   export const notesRelations = relations(notes, ({ one }) => ({
//     student: one(profiles, { fields: [notes.studentId], references: [profiles.id] }),
//     lesson: one(lessons, { fields: [notes.lessonId], references: [lessons.id] }),
//   }))

export {}
