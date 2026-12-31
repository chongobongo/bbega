// Student requests - what the Online and In-Person student forms send
// src\db\schema\applications.ts
//
// A Free Member fills in a form; it waits here until Bill approves it (which makes them a
// student) or declines it. Until online payments are added (Stripe, step 6), Bill arranges
// payment himself before approving.
//
// Security rules: members send and read only their own requests, one waiting at a time;
// admins read and decide all of them.

import { sql } from "drizzle-orm"
import { boolean, check, index, integer, pgPolicy, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core"
import { authenticatedRole, authUid } from "drizzle-orm/supabase"
import { applicationStatus, inPersonPlan, onlinePlan, skillLevel, studentType } from "./enums"
import { profiles } from "./profiles"

const adminOnly = sql`public.is_admin()`

export const studentApplications = pgTable(
  "student_applications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    kind: studentType("kind").notNull(), // which form: online or in_person
    status: applicationStatus("status").notNull().default("pending"),

    // Online form
    onlinePlan: onlinePlan("online_plan"),
    timeZone: text("time_zone"),

    // In-Person form
    inPersonPlan: inPersonPlan("in_person_plan"),
    lessonMinutes: integer("lesson_minutes"),
    preferredDays: text("preferred_days").array(),
    preferredTimes: text("preferred_times"),

    // Both forms
    level: skillLevel("level"), // the level they think fits (or the placement test's); Bill confirms
    experience: text("experience"),
    goals: text("goals"),
    isMinor: boolean("is_minor").notNull().default(false),
    guardianName: text("guardian_name"),
    guardianEmail: text("guardian_email"),
    guardianPhone: text("guardian_phone"),

    // Bill's decision
    decisionNote: text("decision_note"),
    reviewedBy: uuid("reviewed_by").references(() => profiles.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("applications_online_has_plan", sql`${t.kind} <> 'online' or ${t.onlinePlan} is not null`),
    check(
      "applications_in_person_has_plan",
      sql`${t.kind} <> 'in_person' or (${t.inPersonPlan} is not null and ${t.lessonMinutes} in (30, 45, 60))`,
    ),
    check("applications_minor_has_guardian", sql`not ${t.isMinor} or (${t.guardianName} is not null and ${t.guardianEmail} is not null)`),
    // One waiting request per person
    uniqueIndex("applications_one_pending").on(t.studentId).where(sql`${t.status} = 'pending'`),
    index("applications_status_idx").on(t.status, t.createdAt),
    pgPolicy("Admins manage student requests", { for: "all", to: authenticatedRole, using: adminOnly, withCheck: adminOnly }),
    pgPolicy("Members send their own request", {
      for: "insert",
      to: authenticatedRole,
      withCheck: sql`${t.studentId} = ${authUid} and ${t.status} = 'pending' and ${t.reviewedBy} is null
        and ${t.reviewedAt} is null and ${t.decisionNote} is null`,
    }),
    pgPolicy("Members read their own requests", {
      for: "select",
      to: authenticatedRole,
      using: sql`${t.studentId} = ${authUid}`,
    }),
  ],
).enableRLS()

export type StudentApplication = typeof studentApplications.$inferSelect
